import os
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse, RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.config import settings
from app.core.database import get_db_session
from app.models.media import MediaAsset
from app.models.profile import Profile
from app.schemas.content import ProfileResponse, ProfileUpdate
from app.services.media import MediaStorageService, get_public_url

router = APIRouter(prefix="/profile", tags=["Admin - Profile & Bio"])


def format_profile_response(
    profile: Profile,
    avatar_asset: MediaAsset = None,
    cv_asset: MediaAsset = None,
) -> ProfileResponse:
    avatar_url = (
        get_public_url(avatar_asset.storage_key)
        if avatar_asset
        else (get_public_url(profile.avatar.storage_key) if profile.avatar else None)
    )
    cv_url = (
        get_public_url(cv_asset.storage_key)
        if cv_asset
        else (get_public_url(profile.cv.storage_key) if profile.cv else None)
    )
    cv_filename = (
        cv_asset.file_name
        if cv_asset
        else (profile.cv.file_name if profile.cv else None)
    )

    return ProfileResponse(
        id=profile.id,
        portfolio_id=profile.portfolio_id,
        full_name=profile.full_name,
        headline=profile.headline,
        sub_headline=profile.sub_headline,
        hero_badge=profile.hero_badge,
        hero_title=profile.hero_title,
        job_availability=profile.job_availability or "Available",
        bio_markdown=profile.bio_markdown,
        core_identity=profile.core_identity or {},
        avatar_media_id=profile.avatar_media_id,
        avatar_url=avatar_url,
        cv_media_id=profile.cv_media_id,
        cv_url=cv_url,
        cv_filename=cv_filename,
        location=profile.location,
        contact_email=profile.contact_email,
        phone=profile.phone,
        social_links=profile.social_links or [],
        meta_keywords=profile.meta_keywords,
        meta_description=profile.meta_description,
        updated_at=profile.updated_at,
    )


@router.get("", response_model=ProfileResponse)
async def get_profile(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Retrieve owner profile & bio for active portfolio."""
    stmt = select(Profile).where(Profile.portfolio_id == context.portfolio.id)
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()

    if not profile:
        profile = Profile(
            portfolio_id=context.portfolio.id,
            full_name=context.user.full_name,
            headline="Software Engineer",
            bio_markdown="",
        )
        db.add(profile)
        await db.commit()
        await db.refresh(profile)

    # Load media relationships if present
    avatar = await db.get(MediaAsset, profile.avatar_media_id) if profile.avatar_media_id else None
    cv = await db.get(MediaAsset, profile.cv_media_id) if profile.cv_media_id else None

    return format_profile_response(profile, avatar, cv)


@router.put("", response_model=ProfileResponse)
async def update_profile(
    payload: ProfileUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update profile and bio details."""
    stmt = select(Profile).where(Profile.portfolio_id == context.portfolio.id)
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()

    if not profile:
        profile = Profile(
            portfolio_id=context.portfolio.id,
            full_name=payload.full_name,
            headline=payload.headline,
        )
        db.add(profile)

    # Validate media asset references if specified
    if payload.avatar_media_id:
        avatar_exists = await db.get(MediaAsset, payload.avatar_media_id)
        if not avatar_exists or avatar_exists.portfolio_id != context.portfolio.id:
            raise HTTPException(status_code=400, detail="Invalid avatar media asset ID")

    if payload.cv_media_id:
        cv_exists = await db.get(MediaAsset, payload.cv_media_id)
        if not cv_exists or cv_exists.portfolio_id != context.portfolio.id:
            raise HTTPException(status_code=400, detail="Invalid CV media asset ID")

    profile.full_name = payload.full_name
    profile.headline = payload.headline
    profile.sub_headline = payload.sub_headline
    if payload.hero_badge is not None:
        profile.hero_badge = payload.hero_badge
    if payload.hero_title is not None:
        profile.hero_title = payload.hero_title
    if payload.job_availability is not None:
        profile.job_availability = payload.job_availability
    if payload.core_identity is not None:
        profile.core_identity = payload.core_identity
    profile.bio_markdown = payload.bio_markdown
    if "avatar_media_id" in payload.model_fields_set:
        profile.avatar_media_id = payload.avatar_media_id
    if "cv_media_id" in payload.model_fields_set:
        profile.cv_media_id = payload.cv_media_id
    profile.location = payload.location
    profile.contact_email = payload.contact_email
    profile.phone = payload.phone
    profile.social_links = [item.model_dump() for item in payload.social_links]
    profile.meta_keywords = payload.meta_keywords
    profile.meta_description = payload.meta_description

    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    await bump_draft_version(context.portfolio, db)

    avatar = await db.get(MediaAsset, profile.avatar_media_id) if profile.avatar_media_id else None
    cv = await db.get(MediaAsset, profile.cv_media_id) if profile.cv_media_id else None

    return format_profile_response(profile, avatar, cv)


@router.post("/avatar", response_model=ProfileResponse)
async def upload_profile_avatar(
    file: UploadFile = File(...),
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Upload and attach profile image for the active portfolio owner."""
    stmt = select(Profile).where(Profile.portfolio_id == context.portfolio.id)
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()

    if not profile:
        profile = Profile(
            portfolio_id=context.portfolio.id,
            full_name=context.user.full_name,
            headline="Software Engineer",
        )
        db.add(profile)
        await db.flush()

    avatar_asset, _ = await MediaStorageService.save_upload(
        file=file,
        portfolio_id=context.portfolio.id,
        alt_text=f"{profile.full_name}'s Profile Photo",
        category="avatar",
        db=db,
    )

    profile.avatar_media_id = avatar_asset.id
    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    await bump_draft_version(context.portfolio, db)

    cv = await db.get(MediaAsset, profile.cv_media_id) if profile.cv_media_id else None
    return format_profile_response(profile, avatar_asset, cv)


@router.delete("/avatar", response_model=ProfileResponse)
async def delete_profile_avatar(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Remove profile photo for the active portfolio owner."""
    stmt = select(Profile).where(Profile.portfolio_id == context.portfolio.id)
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    profile.avatar_media_id = None
    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    await bump_draft_version(context.portfolio, db)

    cv = await db.get(MediaAsset, profile.cv_media_id) if profile.cv_media_id else None
    return format_profile_response(profile, None, cv)


@router.post("/cv", response_model=ProfileResponse)
async def upload_profile_cv(
    file: UploadFile = File(...),
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Upload and attach official CV document (PDF) for active portfolio owner."""
    stmt = select(Profile).where(Profile.portfolio_id == context.portfolio.id)
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()

    if not profile:
        profile = Profile(
            portfolio_id=context.portfolio.id,
            full_name=context.user.full_name,
            headline="Software Engineer",
        )
        db.add(profile)
        await db.flush()

    cv_asset, _ = await MediaStorageService.save_upload(
        file=file,
        portfolio_id=context.portfolio.id,
        alt_text=f"{profile.full_name}'s CV / Resume",
        category="cv",
        db=db,
    )

    profile.cv_media_id = cv_asset.id
    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    await bump_draft_version(context.portfolio, db)

    avatar = await db.get(MediaAsset, profile.avatar_media_id) if profile.avatar_media_id else None
    return format_profile_response(profile, avatar, cv_asset)


@router.delete("/cv", response_model=ProfileResponse)
async def delete_profile_cv(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Remove CV document for the active portfolio owner."""
    stmt = select(Profile).where(Profile.portfolio_id == context.portfolio.id)
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    profile.cv_media_id = None
    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    await bump_draft_version(context.portfolio, db)

    avatar = await db.get(MediaAsset, profile.avatar_media_id) if profile.avatar_media_id else None
    return format_profile_response(profile, avatar, None)


@router.get("/cv")
async def download_own_cv(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Authorized download of the active portfolio owner's own CV document."""
    stmt = select(Profile).where(Profile.portfolio_id == context.portfolio.id)
    res = await db.execute(stmt)
    profile = res.scalar_one_or_none()

    if not profile or not profile.cv_media_id:
        raise HTTPException(status_code=404, detail="No CV document uploaded for this portfolio.")

    asset = await db.get(MediaAsset, profile.cv_media_id)
    if not asset:
        raise HTTPException(status_code=404, detail="CV media asset record missing.")

    if settings.MEDIA_STORAGE_BACKEND == "local":
        file_path = os.path.join(settings.MEDIA_LOCAL_DIR, asset.storage_key)
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="CV file not found on disk.")
        return FileResponse(
            file_path,
            media_type="application/pdf",
            filename=asset.file_name,
            headers={
                "Content-Disposition": f'inline; filename="{asset.file_name}"',
                "X-Content-Type-Options": "nosniff",
            },
        )
    else:
        public_url = get_public_url(asset.storage_key)
        return RedirectResponse(public_url)
