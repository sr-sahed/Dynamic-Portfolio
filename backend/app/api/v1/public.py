from typing import Any, Dict
from fastapi import APIRouter, Depends, Header, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db_session
from app.models.portfolio import Portfolio
from app.models.publishing import PublishedVersion
from app.models.contact import ContactMessage
from app.schemas.content import ContactMessageCreate

router = APIRouter(prefix="/public", tags=["Public - Portfolio Delivery"])


@router.get("/portfolio/{slug}")
async def get_public_portfolio(
    slug: str,
    response: Response,
    if_none_match: str | None = Header(None),
    db: AsyncSession = Depends(get_db_session),
) -> Dict[str, Any]:
    """Zero-join high-speed public portfolio delivery from immutable snapshot."""
    # 1. Fetch Portfolio by Slug or Default
    if slug == "default":
        stmt = select(Portfolio).where(Portfolio.is_default == True).limit(1)
    else:
        stmt = select(Portfolio).where(Portfolio.slug == slug)

    res = await db.execute(stmt)
    portfolio = res.scalar_one_or_none()
    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Portfolio '{slug}' not found",
        )

    if portfolio.is_suspended:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This portfolio is temporarily suspended. Please contact platform administration.",
        )

    # 2. Check Active Published Snapshot Pointer
    if not portfolio.active_published_version_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio has not been published yet. Please publish from the studio dashboard.",
        )

    # 3. Direct O(1) Fetch of Active Published Snapshot
    published_version = await db.get(PublishedVersion, portfolio.active_published_version_id)
    if not published_version:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Published snapshot record is missing or archived",
        )

    # 4. Handle HTTP ETag / Cache-Control
    etag = f'W/"v{published_version.version_number}"'
    response.headers["ETag"] = etag
    response.headers["Cache-Control"] = "no-cache, must-revalidate"

    if if_none_match and if_none_match == etag:
        response.status_code = status.HTTP_304_NOT_MODIFIED
        return {}

    return {
        "version_number": published_version.version_number,
        "published_at": published_version.published_at.isoformat(),
        "changelog_note": published_version.changelog_note,
        **published_version.snapshot_data,
    }


@router.post("/contact/{slug}", status_code=status.HTTP_201_CREATED)
async def submit_public_contact(
    slug: str,
    payload: ContactMessageCreate,
    db: AsyncSession = Depends(get_db_session),
) -> Dict[str, Any]:
    """Submit a contact inquiry message to the portfolio owner's studio inbox."""
    if slug == "default":
        stmt = select(Portfolio).where(Portfolio.is_default == True).limit(1)
    else:
        stmt = select(Portfolio).where(Portfolio.slug == slug)

    res = await db.execute(stmt)
    portfolio = res.scalar_one_or_none()
    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Portfolio '{slug}' not found",
        )

    if portfolio.is_suspended:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This portfolio is temporarily suspended and cannot receive messages.",
        )

    msg = ContactMessage(
        portfolio_id=portfolio.id,
        name=payload.name.strip(),
        email=payload.email.strip().lower(),
        subject=payload.subject.strip() if payload.subject else None,
        message=payload.message.strip(),
    )
    db.add(msg)
    await db.commit()

    return {
        "status": "success",
        "message": "Your message has been successfully delivered to the portfolio owner's Studio inbox.",
    }
