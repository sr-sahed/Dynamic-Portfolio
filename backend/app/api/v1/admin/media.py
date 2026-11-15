import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.core.database import get_db_session
from app.models.media import MediaAsset
from app.schemas.media import MediaAssetResponse
from app.services.media import MediaStorageService

router = APIRouter(prefix="/media", tags=["Admin - Media Management"])


@router.get("", response_model=List[MediaAssetResponse])
async def list_media_assets(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all media assets in the portfolio media library."""
    stmt = (
        select(MediaAsset)
        .where(MediaAsset.portfolio_id == context.portfolio.id)
        .order_by(MediaAsset.created_at.desc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("/upload", response_model=MediaAssetResponse, status_code=status.HTTP_201_CREATED)
async def upload_media_file(
    file: UploadFile = File(...),
    alt_text: Optional[str] = Form(None),
    category: Optional[str] = Form("media"),
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Upload an image or document (PDF) to object/local storage."""
    media_asset, _ = await MediaStorageService.save_upload(
        file=file,
        portfolio_id=context.portfolio.id,
        alt_text=alt_text,
        category=category or "media",
        db=db,
    )
    await db.commit()
    await db.refresh(media_asset)
    return media_asset


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_media_asset(
    asset_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete a media asset."""
    asset = await db.get(MediaAsset, asset_id)
    if not asset or asset.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media asset not found")

    MediaStorageService.delete_file(asset.storage_key)
    await db.delete(asset)
    await db.commit()
