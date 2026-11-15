import uuid
from dataclasses import dataclass
from typing import Optional
from fastapi import Cookie, Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.database import get_db_session
from app.core.security import decode_session_token
from app.models.auth import User
from app.models.portfolio import Portfolio


@dataclass
class PortfolioContext:
    """Authenticated context holding the active user and their verified portfolio."""
    user: User
    portfolio: Portfolio


async def get_current_user(
    request: Request,
    authorization: Optional[str] = Header(None),
    db: AsyncSession = Depends(get_db_session),
) -> User:
    """Extract, verify, and resolve the authenticated owner from session cookie or header."""
    token: Optional[str] = request.cookies.get(settings.SESSION_COOKIE_NAME)

    # Fallback to Authorization: Bearer <token> if cookie not present (for test suites and tooling)
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication session required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_session_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user_id = uuid.UUID(payload["sub"])
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed session subject identifier",
        )

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User associated with this session no longer exists",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated",
        )

    # Invalidate session if token_version doesn't match active user token_version
    if "token_version" in payload and payload["token_version"] != user.token_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session invalidated. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


async def require_superuser(
    current_user: User = Depends(get_current_user),
) -> User:
    """Authorize only authenticated SuperAdmins."""
    role_str = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role)
    if not current_user.is_superuser and role_str != "superadmin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges required to access this resource",
        )
    return current_user


async def get_active_portfolio_context(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
) -> PortfolioContext:
    """Resolve the active portfolio belonging to the authenticated owner and enforce ownership."""
    query = (
        select(Portfolio)
        .where(Portfolio.owner_id == current_user.id)
        .order_by(Portfolio.is_default.desc(), Portfolio.created_at.asc())
    )
    result = await db.execute(query)
    portfolio = result.scalars().first()

    if not portfolio:
        # If owner has no portfolio yet, dynamically generate unique slug and seed defaults
        from app.services.provisioning import generate_unique_slug, initialize_portfolio_defaults

        unique_slug = await generate_unique_slug(current_user.full_name, db)
        portfolio = Portfolio(
            owner_id=current_user.id,
            slug=unique_slug,
            title=f"{current_user.full_name}'s Portfolio",
            is_default=False,
            draft_version=1,
        )
        db.add(portfolio)
        await db.flush()
        await initialize_portfolio_defaults(portfolio, current_user, db)
        await db.commit()
        await db.refresh(portfolio)

    if portfolio.is_suspended:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This portfolio has been suspended. Please contact platform administration.",
        )

    # Enforce strict ownership boundary
    if portfolio.owner_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: You do not own this portfolio",
        )

    return PortfolioContext(user=current_user, portfolio=portfolio)

