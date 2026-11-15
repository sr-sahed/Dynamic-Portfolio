import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.core.database import get_db_session
from app.models.publishing import PublishedVersion
from app.schemas.publishing import (
    PreviewResponse,
    PublishRequest,
    PublishedVersionResponse,
)
from app.services.publishing import (
    assemble_portfolio_snapshot,
    publish_portfolio,
    rollback_to_version,
)

router = APIRouter(prefix="/publishing", tags=["Admin - Publishing & Snapshots"])


@router.get("/preview", response_model=PreviewResponse)
async def get_private_preview(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Generate real-time live preview snapshot from draft tables."""
    snapshot = await assemble_portfolio_snapshot(context.portfolio, db)
    return PreviewResponse(
        draft_version=context.portfolio.draft_version,
        snapshot_data=snapshot,
    )


@router.get("/history", response_model=List[PublishedVersionResponse])
async def get_publication_history(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Retrieve chronologically ordered list of published immutable releases."""
    stmt = (
        select(PublishedVersion)
        .where(PublishedVersion.portfolio_id == context.portfolio.id)
        .order_by(PublishedVersion.version_number.desc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("/publish", response_model=PublishedVersionResponse, status_code=status.HTTP_201_CREATED)
async def publish_snapshot(
    payload: PublishRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Execute atomic publication workflow with row locking and snapshot creation."""
    published = await publish_portfolio(
        portfolio_id=context.portfolio.id,
        user_id=context.user.id,
        changelog_note=payload.changelog_note,
        db=db,
    )
    return published


@router.post("/rollback/{version_id}", response_model=PublishedVersionResponse)
async def rollback_snapshot(
    version_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Restore a previous snapshot as the active live version."""
    restored = await rollback_to_version(
        portfolio_id=context.portfolio.id,
        target_version_id=version_id,
        user_id=context.user.id,
        db=db,
    )
    return restored


@router.delete("/history/{version_id}")
async def delete_publication_snapshot(
    version_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete an archived immutable release snapshot to reclaim database storage."""
    stmt = select(PublishedVersion).where(
        PublishedVersion.id == version_id,
        PublishedVersion.portfolio_id == context.portfolio.id,
    )
    res = await db.execute(stmt)
    version = res.scalar_one_or_none()
    if not version:
        raise HTTPException(status_code=404, detail="Publication release snapshot not found")
    if version.is_active:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete the currently active live release snapshot.",
        )

    await db.delete(version)
    await db.commit()
    return {
        "message": f"Release v{version.version_number} deleted successfully",
        "deleted_id": str(version_id),
    }


@router.post("/prune")
async def prune_outdated_publications(
    keep_recent: int = 2,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Prune unnecessary outdated publication releases to reduce database storage.
    Preserves the currently active release and up to `keep_recent` recent historical releases."""
    stmt = (
        select(PublishedVersion)
        .where(PublishedVersion.portfolio_id == context.portfolio.id)
        .order_by(PublishedVersion.version_number.desc())
    )
    res = await db.execute(stmt)
    all_versions = res.scalars().all()

    inactive_versions = [v for v in all_versions if not v.is_active]
    # Keep the newest `keep_recent` inactive versions for rollback capability
    versions_to_delete = inactive_versions[keep_recent:]

    deleted_count = 0
    for v in versions_to_delete:
        await db.delete(v)
        deleted_count += 1

    await db.commit()
    return {
        "pruned_count": deleted_count,
        "remaining_count": len(all_versions) - deleted_count,
        "message": f"Successfully pruned {deleted_count} outdated publication releases.",
    }
