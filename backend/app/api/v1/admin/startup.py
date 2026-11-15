import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import StartupShowcase
from app.models.media import MediaAsset
from app.schemas.content import (
    ReorderItemsRequest,
    StartupShowcaseCreate,
    StartupShowcaseResponse,
    StartupShowcaseUpdate,
)
from app.services.media import get_public_url

router = APIRouter(prefix="/startup", tags=["Admin - Startup & Ventures"])


def format_startup_response(startup: StartupShowcase, logo_asset: MediaAsset = None) -> StartupShowcaseResponse:
    logo_url = get_public_url(logo_asset.storage_key) if logo_asset else (
        get_public_url(startup.logo_media.storage_key) if startup.logo_media else None
    )
    return StartupShowcaseResponse(
        id=startup.id,
        portfolio_id=startup.portfolio_id,
        name=startup.name,
        tagline=startup.tagline,
        description=startup.description,
        website_url=startup.website_url,
        badge_text=startup.badge_text,
        logo_media_id=startup.logo_media_id,
        logo_media_url=logo_url,
        metrics=startup.metrics or [],
        is_active=startup.is_active,
        sort_order=startup.sort_order,
        created_at=startup.created_at,
    )


@router.get("", response_model=List[StartupShowcaseResponse])
async def list_startups(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all startup showcases for active portfolio."""
    stmt = (
        select(StartupShowcase)
        .where(StartupShowcase.portfolio_id == context.portfolio.id)
        .order_by(StartupShowcase.sort_order.asc(), StartupShowcase.created_at.desc())
    )
    res = await db.execute(stmt)
    startups = res.scalars().all()

    media_ids = [s.logo_media_id for s in startups if s.logo_media_id]
    media_map = {}
    if media_ids:
        media_stmt = select(MediaAsset).where(MediaAsset.id.in_(media_ids))
        m_res = await db.execute(media_stmt)
        media_map = {m.id: m for m in m_res.scalars().all()}

    return [format_startup_response(s, media_map.get(s.logo_media_id)) for s in startups]


@router.post("", response_model=StartupShowcaseResponse, status_code=status.HTTP_201_CREATED)
async def create_startup(
    payload: StartupShowcaseCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create a new startup showcase entry."""
    startup = StartupShowcase(
        portfolio_id=context.portfolio.id,
        name=payload.name,
        tagline=payload.tagline,
        description=payload.description,
        website_url=payload.website_url,
        badge_text=payload.badge_text,
        logo_media_id=payload.logo_media_id,
        metrics=payload.metrics,
        is_active=payload.is_active,
        sort_order=payload.sort_order,
    )
    db.add(startup)
    await db.commit()
    await db.refresh(startup)

    await bump_draft_version(context.portfolio, db)
    logo = await db.get(MediaAsset, startup.logo_media_id) if startup.logo_media_id else None
    return format_startup_response(startup, logo)


@router.put("/{startup_id}", response_model=StartupShowcaseResponse)
async def update_startup(
    startup_id: uuid.UUID,
    payload: StartupShowcaseUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update an existing startup showcase."""
    startup = await db.get(StartupShowcase, startup_id)
    if not startup or startup.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup showcase not found")

    if payload.name is not None:
        startup.name = payload.name
    if payload.tagline is not None:
        startup.tagline = payload.tagline
    if payload.description is not None:
        startup.description = payload.description
    if payload.website_url is not None:
        startup.website_url = payload.website_url
    if payload.badge_text is not None:
        startup.badge_text = payload.badge_text
    if payload.logo_media_id is not None:
        startup.logo_media_id = payload.logo_media_id
    if payload.metrics is not None:
        startup.metrics = payload.metrics
    if payload.is_active is not None:
        startup.is_active = payload.is_active
    if payload.sort_order is not None:
        startup.sort_order = payload.sort_order

    db.add(startup)
    await db.commit()
    await db.refresh(startup)

    await bump_draft_version(context.portfolio, db)
    logo = await db.get(MediaAsset, startup.logo_media_id) if startup.logo_media_id else None
    return format_startup_response(startup, logo)


@router.delete("/{startup_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_startup(
    startup_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete a startup showcase."""
    startup = await db.get(StartupShowcase, startup_id)
    if not startup or startup.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup showcase not found")

    await db.delete(startup)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_startups(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder startups."""
    for index, item_id in enumerate(payload.ordered_ids):
        startup = await db.get(StartupShowcase, item_id)
        if startup and startup.portfolio_id == context.portfolio.id:
            startup.sort_order = index
            db.add(startup)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Startup showcases reordered successfully"}
