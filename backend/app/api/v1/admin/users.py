import os
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import FileResponse, RedirectResponse
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user, require_superuser
from app.core.config import settings
from app.core.database import get_db_session
from app.core.security import get_password_hash
from app.models.auth import User, UserRole
from app.models.media import MediaAsset
from app.models.portfolio import Portfolio
from app.models.profile import Profile
from app.schemas.auth import (
    AdminResetPasswordRequest,
    AdminUserCreateRequest,
    AdminUserProfileSummary,
    AdminUserUpdateRequest,
    AdminUserUpdateResponse,
    PortfolioSummary,
    UserResponse,
)
from app.services.media import MediaStorageService, get_public_url
from app.services.provisioning import initialize_portfolio_defaults, validate_slug

router = APIRouter(prefix="/users", tags=["Admin - SuperAdmin User Management"])


class AdminUserDetailResponse(BaseModel):
    user: UserResponse
    portfolio: Optional[PortfolioSummary] = None
    profile: Optional[AdminUserProfileSummary] = None


async def get_user_profile_summary(
    portfolio_id: Optional[uuid.UUID],
    db: AsyncSession,
) -> Optional[AdminUserProfileSummary]:
    """Retrieve profile metadata with resolved avatar and CV document assets."""
    if not portfolio_id:
        return None

    profile_stmt = select(Profile).where(Profile.portfolio_id == portfolio_id)
    profile = (await db.execute(profile_stmt)).scalar_one_or_none()
    if not profile:
        return None

    avatar_url = None
    if profile.avatar_media_id:
        avatar_asset = await db.get(MediaAsset, profile.avatar_media_id)
        if avatar_asset:
            avatar_url = get_public_url(avatar_asset.storage_key)

    cv_url = None
    cv_filename = None
    if profile.cv_media_id:
        cv_asset = await db.get(MediaAsset, profile.cv_media_id)
        if cv_asset:
            cv_url = get_public_url(cv_asset.storage_key)
            cv_filename = cv_asset.file_name

    return AdminUserProfileSummary(
        id=profile.id,
        headline=profile.headline,
        avatar_url=avatar_url,
        avatar_media_id=profile.avatar_media_id,
        cv_url=cv_url,
        cv_media_id=profile.cv_media_id,
        cv_filename=cv_filename,
        job_availability=profile.job_availability,
    )


@router.get("", response_model=List[AdminUserDetailResponse])
async def list_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: List platform users with attached portfolio and profile summaries."""
    stmt = select(User).order_by(User.created_at.desc()).offset(skip).limit(limit)

    if search:
        search_fmt = f"%{search.strip().lower()}%"
        stmt = stmt.where(
            (func.lower(User.email).like(search_fmt))
            | (func.lower(User.full_name).like(search_fmt))
        )

    if role:
        stmt = stmt.where(User.role == role)

    if is_active is not None:
        stmt = stmt.where(User.is_active == is_active)

    res = await db.execute(stmt)
    users = res.scalars().all()

    response: List[AdminUserDetailResponse] = []
    for u in users:
        port_stmt = (
            select(Portfolio)
            .where(Portfolio.owner_id == u.id)
            .order_by(Portfolio.is_default.desc(), Portfolio.created_at.asc())
        )
        port_res = await db.execute(port_stmt)
        portfolio = port_res.scalars().first()
        profile_summary = await get_user_profile_summary(portfolio.id if portfolio else None, db)

        response.append(
            AdminUserDetailResponse(
                user=UserResponse.model_validate(u),
                portfolio=PortfolioSummary.model_validate(portfolio) if portfolio else None,
                profile=profile_summary,
            )
        )

    return response


def is_upload_file(obj: object) -> bool:
    """Helper to detect if an object is an UploadFile instance (FastAPI or Starlette) with a real filename."""
    return hasattr(obj, "filename") and hasattr(obj, "read") and bool(getattr(obj, "filename", None))


@router.post("", response_model=AdminUserDetailResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    request: Request,
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Provision a new user account with dedicated portfolio, profile, and optional avatar / CV."""
    content_type = request.headers.get("content-type", "")
    avatar_file: Optional[UploadFile] = None
    cv_file: Optional[UploadFile] = None

    if "multipart/form-data" in content_type or "application/x-www-form-urlencoded" in content_type:
        form = await request.form()
        email = str(form.get("email") or "").strip()
        full_name = str(form.get("full_name") or "").strip()
        password = str(form.get("password") or "")
        role = str(form.get("role") or "portfolio_owner").strip()
        portfolio_slug = str(form.get("portfolio_slug") or "").strip()
        raw_title = form.get("portfolio_title")
        portfolio_title = str(raw_title).strip() if raw_title else None
        raw_headline = form.get("headline")
        headline = str(raw_headline).strip() if raw_headline else None

        raw_avatar = form.get("avatar") or form.get("avatar_file")
        if is_upload_file(raw_avatar):
            avatar_file = raw_avatar

        raw_cv = form.get("cv") or form.get("cv_file")
        if is_upload_file(raw_cv):
            cv_file = raw_cv

        try:
            payload = AdminUserCreateRequest(
                email=email,
                full_name=full_name,
                password=password,
                role=role,
                portfolio_slug=portfolio_slug,
                portfolio_title=portfolio_title,
                headline=headline,
            )
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    else:
        try:
            body = await request.json()
            payload = AdminUserCreateRequest.model_validate(body)
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))

    # 1. Validate and sanitize slug
    clean_slug = validate_slug(payload.portfolio_slug)

    # 2. Check for duplicate email
    existing_user_stmt = select(User).where(User.email == payload.email.lower().strip())
    existing_user = (await db.execute(existing_user_stmt)).scalar_one_or_none()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An account with email '{payload.email}' already exists.",
        )

    # 3. Check for duplicate slug
    existing_port_stmt = select(Portfolio).where(Portfolio.slug == clean_slug)
    existing_port = (await db.execute(existing_port_stmt)).scalar_one_or_none()
    if existing_port:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Portfolio slug '{clean_slug}' is already in use by another tenant.",
        )

    # 4. Map role
    assigned_role = UserRole.PORTFOLIO_OWNER
    if payload.role == "superadmin":
        assigned_role = UserRole.SUPERADMIN
    elif payload.role == "editor":
        assigned_role = UserRole.EDITOR

    # 5. Insert User
    new_user = User(
        email=payload.email.lower().strip(),
        hashed_password=get_password_hash(payload.password),
        full_name=payload.full_name.strip(),
        role=assigned_role,
        is_active=True,
        is_superuser=(assigned_role == UserRole.SUPERADMIN),
        token_version=1,
        created_by_id=current_admin.id,
    )
    db.add(new_user)
    await db.flush()

    # 6. Provision Portfolio
    new_portfolio = Portfolio(
        owner_id=new_user.id,
        slug=clean_slug,
        title=payload.portfolio_title or f"{new_user.full_name}'s Portfolio",
        is_default=False,
        is_suspended=False,
        draft_version=1,
    )
    db.add(new_portfolio)
    await db.flush()

    # 7. Seed initial Profile, Section registry and Theme
    profile = await initialize_portfolio_defaults(new_portfolio, new_user, db)
    if payload.headline:
        profile.headline = payload.headline

    # 8. Upload Profile Avatar if provided
    if avatar_file:
        avatar_asset, _ = await MediaStorageService.save_upload(
            file=avatar_file,
            portfolio_id=new_portfolio.id,
            alt_text=f"{new_user.full_name}'s Profile Avatar",
            category="avatar",
            db=db,
        )
        profile.avatar_media_id = avatar_asset.id

    # 9. Upload CV Document if provided
    if cv_file:
        cv_asset, _ = await MediaStorageService.save_upload(
            file=cv_file,
            portfolio_id=new_portfolio.id,
            alt_text=f"{new_user.full_name}'s Resume / CV",
            category="cv",
            db=db,
        )
        profile.cv_media_id = cv_asset.id

    await db.commit()
    await db.refresh(new_user)
    await db.refresh(new_portfolio)
    await db.refresh(profile)

    profile_summary = await get_user_profile_summary(new_portfolio.id, db)

    return AdminUserDetailResponse(
        user=UserResponse.model_validate(new_user),
        portfolio=PortfolioSummary.model_validate(new_portfolio),
        profile=profile_summary,
    )


@router.get("/{user_id}", response_model=AdminUserDetailResponse)
async def get_user_details(
    user_id: uuid.UUID,
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Retrieve detailed user, portfolio, and profile information."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    port_stmt = (
        select(Portfolio)
        .where(Portfolio.owner_id == user.id)
        .order_by(Portfolio.is_default.desc(), Portfolio.created_at.asc())
    )
    portfolio = (await db.execute(port_stmt)).scalars().first()
    profile_summary = await get_user_profile_summary(portfolio.id if portfolio else None, db)

    return AdminUserDetailResponse(
        user=UserResponse.model_validate(user),
        portfolio=PortfolioSummary.model_validate(portfolio) if portfolio else None,
        profile=profile_summary,
    )


@router.patch("/{user_id}", response_model=AdminUserUpdateResponse)
async def update_user(
    user_id: uuid.UUID,
    request: Request,
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Update user attributes, change roles, upload/remove avatar or CV, or toggle active status."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    content_type = request.headers.get("content-type", "")
    avatar_file: Optional[UploadFile] = None
    cv_file: Optional[UploadFile] = None
    remove_avatar = False
    remove_cv = False

    if "multipart/form-data" in content_type or "application/x-www-form-urlencoded" in content_type:
        form = await request.form()
        full_name = form.get("full_name")
        full_name = str(full_name).strip() if full_name is not None and str(full_name).strip() else None
        role = str(form.get("role")).strip() if form.get("role") is not None and str(form.get("role")).strip() else None

        is_active = None
        if "is_active" in form:
            val = form.get("is_active")
            is_active = str(val).lower() in ("true", "1", "yes")

        is_suspended = None
        if "is_suspended" in form:
            val = form.get("is_suspended")
            is_suspended = str(val).lower() in ("true", "1", "yes")

        portfolio_title = str(form.get("portfolio_title")).strip() if form.get("portfolio_title") is not None else None
        headline = str(form.get("headline")).strip() if form.get("headline") is not None else None

        raw_avatar = form.get("avatar") or form.get("avatar_file")
        if is_upload_file(raw_avatar):
            avatar_file = raw_avatar
        if str(form.get("remove_avatar", "")).lower() in ("true", "1", "yes"):
            remove_avatar = True

        raw_cv = form.get("cv") or form.get("cv_file")
        if is_upload_file(raw_cv):
            cv_file = raw_cv
        if str(form.get("remove_cv", "")).lower() in ("true", "1", "yes"):
            remove_cv = True

        payload = AdminUserUpdateRequest(
            full_name=full_name,
            role=role,
            is_active=is_active,
            is_suspended=is_suspended,
            portfolio_title=portfolio_title,
            headline=headline,
        )
    else:
        body = await request.json()
        payload = AdminUserUpdateRequest.model_validate(body)

    # Prevent self-deactivation or self-demotion
    if user.id == current_admin.id:
        if payload.is_active is False:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot deactivate your own administrative account.",
            )
        if payload.role and payload.role != "superadmin":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot demote your own administrative role.",
            )

    port_stmt = (
        select(Portfolio)
        .where(Portfolio.owner_id == user.id)
        .order_by(Portfolio.is_default.desc(), Portfolio.created_at.asc())
    )
    portfolio = (await db.execute(port_stmt)).scalars().first()

    profile = None
    if portfolio:
        prof_stmt = select(Profile).where(Profile.portfolio_id == portfolio.id)
        profile = (await db.execute(prof_stmt)).scalars().first()

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
        if profile:
            profile.full_name = user.full_name

    if payload.role is not None:
        if payload.role == "superadmin":
            user.role = UserRole.SUPERADMIN
            user.is_superuser = True
        elif payload.role == "editor":
            user.role = UserRole.EDITOR
            user.is_superuser = False
        else:
            user.role = UserRole.PORTFOLIO_OWNER
            user.is_superuser = False

    if payload.is_active is not None:
        user.is_active = payload.is_active
        if not payload.is_active:
            user.token_version += 1  # Invalidate all active user sessions

    if payload.is_suspended is not None and portfolio:
        portfolio.is_suspended = payload.is_suspended

    if payload.portfolio_title and portfolio:
        portfolio.title = payload.portfolio_title

    if payload.headline and profile:
        profile.headline = payload.headline

    if profile and portfolio:
        if avatar_file:
            avatar_asset, _ = await MediaStorageService.save_upload(
                file=avatar_file,
                portfolio_id=portfolio.id,
                alt_text=f"{user.full_name}'s Profile Avatar",
                category="avatar",
                db=db,
            )
            profile.avatar_media_id = avatar_asset.id
        elif remove_avatar:
            profile.avatar_media_id = None
        elif payload.avatar_media_id is not None:
            profile.avatar_media_id = payload.avatar_media_id

        if cv_file:
            cv_asset, _ = await MediaStorageService.save_upload(
                file=cv_file,
                portfolio_id=portfolio.id,
                alt_text=f"{user.full_name}'s Resume / CV",
                category="cv",
                db=db,
            )
            profile.cv_media_id = cv_asset.id
        elif remove_cv:
            profile.cv_media_id = None
        elif payload.cv_media_id is not None:
            profile.cv_media_id = payload.cv_media_id

    await db.commit()
    await db.refresh(user)
    if portfolio:
        await db.refresh(portfolio)

    profile_summary = await get_user_profile_summary(portfolio.id if portfolio else None, db)

    return AdminUserUpdateResponse(
        **UserResponse.model_validate(user).model_dump(),
        portfolio=PortfolioSummary.model_validate(portfolio) if portfolio else None,
        profile=profile_summary,
    )


@router.post("/{user_id}/avatar", response_model=AdminUserProfileSummary)
async def upload_user_avatar(
    user_id: uuid.UUID,
    file: UploadFile = File(...),
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Upload a profile avatar for a user."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    port_stmt = select(Portfolio).where(Portfolio.owner_id == user.id)
    portfolio = (await db.execute(port_stmt)).scalars().first()
    if not portfolio:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User portfolio not found")

    prof_stmt = select(Profile).where(Profile.portfolio_id == portfolio.id)
    profile = (await db.execute(prof_stmt)).scalars().first()
    if not profile:
        profile = Profile(portfolio_id=portfolio.id, full_name=user.full_name, headline="Software Engineer")
        db.add(profile)
        await db.flush()

    avatar_asset, _ = await MediaStorageService.save_upload(
        file=file,
        portfolio_id=portfolio.id,
        alt_text=f"{user.full_name}'s Profile Avatar",
        category="avatar",
        db=db,
    )
    profile.avatar_media_id = avatar_asset.id
    await db.commit()

    return await get_user_profile_summary(portfolio.id, db)


@router.delete("/{user_id}/avatar", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user_avatar(
    user_id: uuid.UUID,
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Remove a user's profile avatar."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    port_stmt = select(Portfolio).where(Portfolio.owner_id == user.id)
    portfolio = (await db.execute(port_stmt)).scalars().first()
    if portfolio:
        prof_stmt = select(Profile).where(Profile.portfolio_id == portfolio.id)
        profile = (await db.execute(prof_stmt)).scalars().first()
        if profile and profile.avatar_media_id:
            profile.avatar_media_id = None
            await db.commit()


@router.post("/{user_id}/cv", response_model=AdminUserProfileSummary)
async def upload_user_cv(
    user_id: uuid.UUID,
    file: UploadFile = File(...),
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Upload a CV PDF document for a user."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    port_stmt = select(Portfolio).where(Portfolio.owner_id == user.id)
    portfolio = (await db.execute(port_stmt)).scalars().first()
    if not portfolio:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User portfolio not found")

    prof_stmt = select(Profile).where(Profile.portfolio_id == portfolio.id)
    profile = (await db.execute(prof_stmt)).scalars().first()
    if not profile:
        profile = Profile(portfolio_id=portfolio.id, full_name=user.full_name, headline="Software Engineer")
        db.add(profile)
        await db.flush()

    cv_asset, _ = await MediaStorageService.save_upload(
        file=file,
        portfolio_id=portfolio.id,
        alt_text=f"{user.full_name}'s Resume / CV",
        category="cv",
        db=db,
    )
    profile.cv_media_id = cv_asset.id
    await db.commit()

    return await get_user_profile_summary(portfolio.id, db)


@router.delete("/{user_id}/cv", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user_cv(
    user_id: uuid.UUID,
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Remove a user's CV document."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    port_stmt = select(Portfolio).where(Portfolio.owner_id == user.id)
    portfolio = (await db.execute(port_stmt)).scalars().first()
    if portfolio:
        prof_stmt = select(Profile).where(Profile.portfolio_id == portfolio.id)
        profile = (await db.execute(prof_stmt)).scalars().first()
        if profile and profile.cv_media_id:
            profile.cv_media_id = None
            await db.commit()


@router.get("/{user_id}/cv")
async def get_user_cv_file(
    user_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session),
):
    """Securely download/view a user's CV document (accessible to SuperAdmins and the account owner)."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    role_str = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role)
    if not current_user.is_superuser and role_str != "superadmin" and current_user.id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: You do not have permission to view or download this CV.",
        )

    port_stmt = select(Portfolio).where(Portfolio.owner_id == user.id)
    portfolio = (await db.execute(port_stmt)).scalars().first()
    if not portfolio:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio not found")

    prof_stmt = select(Profile).where(Profile.portfolio_id == portfolio.id)
    profile = (await db.execute(prof_stmt)).scalars().first()
    if not profile or not profile.cv_media_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No CV document uploaded for this user.")

    asset = await db.get(MediaAsset, profile.cv_media_id)
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="CV media asset record missing.")

    if settings.MEDIA_STORAGE_BACKEND == "local":
        file_path = os.path.join(settings.MEDIA_LOCAL_DIR, asset.storage_key)
        if not os.path.exists(file_path):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="CV file not found on storage disk.")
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


@router.post("/{user_id}/reset-password")
async def admin_reset_password(
    user_id: uuid.UUID,
    payload: AdminResetPasswordRequest,
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Override a user's password and force revocation of all existing sessions."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    user.hashed_password = get_password_hash(payload.new_password)
    user.token_version += 1
    await db.commit()

    return {
        "status": "success",
        "message": f"Password reset successfully for {user.email}. All active sessions have been revoked.",
    }


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: uuid.UUID,
    current_admin: User = Depends(require_superuser),
    db: AsyncSession = Depends(get_db_session),
):
    """SuperAdmin: Permanently delete a user account and cascade delete their portfolio."""
    if user_id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own administrative account.",
        )

    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

    await db.delete(user)
    await db.commit()
