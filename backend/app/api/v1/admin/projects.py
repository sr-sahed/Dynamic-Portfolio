import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import Project
from app.models.media import MediaAsset
from app.schemas.content import ProjectCreate, ProjectResponse, ProjectUpdate, ReorderItemsRequest
from app.services.media import get_public_url

router = APIRouter(prefix="/projects", tags=["Admin - Projects Showcase"])


def format_project_response(project: Project, cover_image: MediaAsset = None) -> ProjectResponse:
    cover_url = get_public_url(cover_image.storage_key) if cover_image else (
        get_public_url(project.cover_image.storage_key) if project.cover_image else None
    )
    return ProjectResponse(
        id=project.id,
        portfolio_id=project.portfolio_id,
        slug=project.slug,
        title=project.title,
        summary=project.summary,
        description_markdown=project.description_markdown,
        cover_media_id=project.cover_media_id,
        cover_image_url=cover_url,
        demo_url=project.demo_url,
        repo_url=project.repo_url,
        tech_stack=project.tech_stack or [],
        sort_order=project.sort_order,
        is_featured=project.is_featured,
        start_date=project.start_date,
        end_date=project.end_date,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", response_model=List[ProjectResponse])
async def list_projects(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all projects in the portfolio ordered by sort_order."""
    stmt = (
        select(Project)
        .where(Project.portfolio_id == context.portfolio.id)
        .order_by(Project.sort_order.asc(), Project.created_at.desc())
    )
    res = await db.execute(stmt)
    projects = res.scalars().all()

    result = []
    for proj in projects:
        cover = await db.get(MediaAsset, proj.cover_media_id) if proj.cover_media_id else None
        result.append(format_project_response(proj, cover))
    return result


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create a new project in the portfolio."""
    # Check slug uniqueness within portfolio
    stmt = select(Project).where(
        Project.portfolio_id == context.portfolio.id,
        Project.slug == payload.slug.strip().lower(),
    )
    existing = (await db.execute(stmt)).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Project with slug '{payload.slug}' already exists in this portfolio",
        )

    # Validate cover media if given
    if payload.cover_media_id:
        cover = await db.get(MediaAsset, payload.cover_media_id)
        if not cover or cover.portfolio_id != context.portfolio.id:
            raise HTTPException(status_code=400, detail="Invalid cover media asset ID")

    project = Project(
        portfolio_id=context.portfolio.id,
        slug=payload.slug.strip().lower(),
        title=payload.title,
        summary=payload.summary,
        description_markdown=payload.description_markdown,
        cover_media_id=payload.cover_media_id,
        demo_url=payload.demo_url,
        repo_url=payload.repo_url,
        tech_stack=payload.tech_stack,
        sort_order=payload.sort_order,
        is_featured=payload.is_featured,
        start_date=payload.start_date,
        end_date=payload.end_date,
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)

    await bump_draft_version(context.portfolio, db)
    cover = await db.get(MediaAsset, project.cover_media_id) if project.cover_media_id else None
    return format_project_response(project, cover)


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: uuid.UUID,
    payload: ProjectUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update an existing project."""
    project = await db.get(Project, project_id)
    if not project or project.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if payload.slug and payload.slug.strip().lower() != project.slug:
        check_stmt = select(Project).where(
            Project.portfolio_id == context.portfolio.id,
            Project.slug == payload.slug.strip().lower(),
            Project.id != project_id,
        )
        if (await db.execute(check_stmt)).scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Project with slug '{payload.slug}' already exists",
            )
        project.slug = payload.slug.strip().lower()

    if payload.cover_media_id is not None:
        if payload.cover_media_id:
            cover = await db.get(MediaAsset, payload.cover_media_id)
            if not cover or cover.portfolio_id != context.portfolio.id:
                raise HTTPException(status_code=400, detail="Invalid cover media asset ID")
        project.cover_media_id = payload.cover_media_id

    if payload.title is not None:
        project.title = payload.title
    if payload.summary is not None:
        project.summary = payload.summary
    if payload.description_markdown is not None:
        project.description_markdown = payload.description_markdown
    if payload.demo_url is not None:
        project.demo_url = payload.demo_url
    if payload.repo_url is not None:
        project.repo_url = payload.repo_url
    if payload.tech_stack is not None:
        project.tech_stack = payload.tech_stack
    if payload.sort_order is not None:
        project.sort_order = payload.sort_order
    if payload.is_featured is not None:
        project.is_featured = payload.is_featured
    if payload.start_date is not None:
        project.start_date = payload.start_date
    if payload.end_date is not None:
        project.end_date = payload.end_date

    db.add(project)
    await db.commit()
    await db.refresh(project)

    await bump_draft_version(context.portfolio, db)
    cover = await db.get(MediaAsset, project.cover_media_id) if project.cover_media_id else None
    return format_project_response(project, cover)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete a project from the portfolio."""
    project = await db.get(Project, project_id)
    if not project or project.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    await db.delete(project)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_projects(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder projects by list of ordered UUIDs."""
    for index, item_id in enumerate(payload.ordered_ids):
        proj = await db.get(Project, item_id)
        if proj and proj.portfolio_id == context.portfolio.id:
            proj.sort_order = index
            db.add(proj)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Projects reordered successfully"}
