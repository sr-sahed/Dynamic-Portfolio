import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.sections import Section, SectionType
from app.schemas.presentation import (
    SectionReorderRequest,
    SectionResponse,
    SectionUpdate,
)

router = APIRouter(prefix="/sections", tags=["Admin - Section Registry"])

DEFAULT_SECTIONS = [
    (SectionType.HERO, "Hero / Welcome", "Introduction and dynamic terminal headline", 0),
    (SectionType.ABOUT, "About & Philosophy", "Engineering philosophy and background", 1),
    (SectionType.SKILLS, "Skills & Tech Stack", "Categorized technologies and tools", 2),
    (SectionType.PROJECTS, "Featured Projects", "Engineering showcases, repos & live deployments", 3),
    (SectionType.EXPERIENCE, "Work Experience", "Professional history and timeline", 4),
    (SectionType.EDUCATION, "Education & Research", "Academic qualifications and study", 5),
    (SectionType.PUBLICATIONS, "Publications & Papers", "Scientific articles and conference papers", 6),
    (SectionType.CERTIFICATIONS, "Certifications & Honors", "Verified cloud and technical licenses", 7),
    (SectionType.CONTACT, "Get In Touch", "Direct contact form and social connectivity", 8),
]


async def ensure_default_sections(portfolio_id: uuid.UUID, db: AsyncSession):
    """Seed system default sections for a newly initialized portfolio."""
    stmt = select(Section).where(Section.portfolio_id == portfolio_id)
    res = await db.execute(stmt)
    existing = {s.section_type for s in res.scalars().all()}

    new_sections = []
    for s_type, title, subtitle, sort_order in DEFAULT_SECTIONS:
        if s_type not in existing:
            new_sections.append(
                Section(
                    portfolio_id=portfolio_id,
                    section_type=s_type,
                    title=title,
                    subtitle=subtitle,
                    sort_order=sort_order,
                    is_visible=True,
                    layout_variant="default",
                    settings={},
                )
            )

    if new_sections:
        db.add_all(new_sections)
        await db.commit()


@router.get("", response_model=List[SectionResponse])
async def list_sections(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all registered sections in sort order."""
    await ensure_default_sections(context.portfolio.id, db)

    stmt = (
        select(Section)
        .where(Section.portfolio_id == context.portfolio.id)
        .order_by(Section.sort_order.asc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.put("/reorder", response_model=List[SectionResponse])
async def reorder_sections(
    payload: SectionReorderRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update sort order for all sections atomically."""
    for item in payload.items:
        sec = await db.get(Section, item.id)
        if sec and sec.portfolio_id == context.portfolio.id:
            sec.sort_order = item.sort_order

    await bump_draft_version(context.portfolio, db)
    await db.commit()

    stmt = (
        select(Section)
        .where(Section.portfolio_id == context.portfolio.id)
        .order_by(Section.sort_order.asc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.put("/{section_id}", response_model=SectionResponse)
async def update_section(
    section_id: uuid.UUID,
    payload: SectionUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update section configuration, visibility, or layout."""
    sec = await db.get(Section, section_id)
    if not sec or sec.portfolio_id == context.portfolio.id is False:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found",
        )

    if payload.title is not None:
        sec.title = payload.title
    if payload.subtitle is not None:
        sec.subtitle = payload.subtitle
    if payload.is_visible is not None:
        sec.is_visible = payload.is_visible
    if payload.layout_variant is not None:
        sec.layout_variant = payload.layout_variant
    if payload.settings is not None:
        sec.settings = payload.settings

    await bump_draft_version(context.portfolio, db)
    await db.commit()
    await db.refresh(sec)
    return sec


@router.post("/{section_id}/toggle-visibility", response_model=SectionResponse)
async def toggle_section_visibility(
    section_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Toggle visibility flag of a section."""
    sec = await db.get(Section, section_id)
    if not sec or sec.portfolio_id != context.portfolio.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found",
        )

    sec.is_visible = not sec.is_visible
    await bump_draft_version(context.portfolio, db)
    await db.commit()
    await db.refresh(sec)
    return sec
