import datetime
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context, get_current_user
from app.core.config import settings
from app.core.database import get_db_session
from app.core.security import create_session_token, get_password_hash, verify_password
from app.models.auth import User
from app.models.portfolio import Portfolio
from app.schemas.auth import (
    ChangePasswordRequest,
    CurrentUserContextResponse,
    LoginRequest,
    LoginResponse,
    PortfolioSummary,
    UpdateProfileRequest,
    UserResponse,
)
from app.services.provisioning import generate_unique_slug, initialize_portfolio_defaults

router = APIRouter(prefix="/auth", tags=["Authentication & Session"])


@router.post("/login", response_model=LoginResponse)
async def login_owner(
    payload: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db_session),
):
    """Authenticate portfolio user, issue a secure HttpOnly session cookie."""
    # Find user by email
    result = await db.execute(select(User).where(User.email == payload.email.lower()))
    user = result.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive. Please contact platform administration.",
        )

    # Record login timestamp
    user.last_login_at = datetime.datetime.now(datetime.timezone.utc)

    # Resolve or initialize the user's active portfolio
    port_query = (
        select(Portfolio)
        .where(Portfolio.owner_id == user.id)
        .order_by(Portfolio.is_default.desc(), Portfolio.created_at.asc())
    )
    port_res = await db.execute(port_query)
    portfolio = port_res.scalars().first()

    if not portfolio:
        unique_slug = await generate_unique_slug(user.full_name, db)
        portfolio = Portfolio(
            owner_id=user.id,
            slug=unique_slug,
            title=f"{user.full_name}'s Portfolio",
            is_default=False,
            draft_version=1,
        )
        db.add(portfolio)
        await db.flush()
        await initialize_portfolio_defaults(portfolio, user, db)

    await db.commit()
    await db.refresh(portfolio)

    role_str = user.role.value if hasattr(user.role, "value") else str(user.role)

    # Generate cryptographically signed JWT session token with tenant versioning
    session_token = create_session_token(
        subject=str(user.id),
        email=user.email,
        token_version=user.token_version,
        role=role_str,
    )

    # Set hardened HttpOnly cookie
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=session_token,
        max_age=settings.SESSION_EXPIRE_SECONDS,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
    )

    return LoginResponse(
        user=UserResponse.model_validate(user),
        portfolio=PortfolioSummary.model_validate(portfolio),
        message="Authentication successful",
    )


@router.post("/logout")
async def logout_owner(response: Response):
    """Clear session cookie and invalidate client state."""
    response.delete_cookie(
        key=settings.SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        samesite=settings.COOKIE_SAMESITE,
    )
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=CurrentUserContextResponse)
async def get_current_session(
    context: PortfolioContext = Depends(get_active_portfolio_context),
):
    """Retrieve verified user profile and portfolio metadata for the active session."""
    return CurrentUserContextResponse(
        user=UserResponse.model_validate(context.user),
        portfolio=PortfolioSummary.model_validate(context.portfolio),
    )


@router.patch("/password")
async def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
):
    """Self-service password update. Increments token_version to invalidate previous sessions."""
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password does not match records",
        )

    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password",
        )

    current_user.hashed_password = get_password_hash(payload.new_password)
    current_user.token_version += 1
    await db.commit()
    await db.refresh(current_user)

    # Re-issue cookie with updated token version for uninterrupted current session
    role_str = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role)
    new_token = create_session_token(
        subject=str(current_user.id),
        email=current_user.email,
        token_version=current_user.token_version,
        role=role_str,
    )

    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=new_token,
        max_age=settings.SESSION_EXPIRE_SECONDS,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
    )

    return {"message": "Password changed successfully. All other active sessions have been invalidated."}


@router.patch("/profile", response_model=UserResponse)
async def update_account_profile(
    payload: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
):
    """Self-service account profile details update."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
        await db.commit()
        await db.refresh(current_user)

    return UserResponse.model_validate(current_user)

