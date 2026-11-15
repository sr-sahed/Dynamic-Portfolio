import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import Skill
from app.schemas.content import ReorderItemsRequest, SkillCreate, SkillResponse, SkillUpdate

router = APIRouter(prefix="/skills", tags=["Admin - Skills & Tech"])


@router.get("", response_model=List[SkillResponse])
async def list_skills(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all skills in active portfolio."""
    stmt = (
        select(Skill)
        .where(Skill.portfolio_id == context.portfolio.id)
        .order_by(Skill.category.asc(), Skill.sort_order.asc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("", response_model=SkillResponse, status_code=status.HTTP_201_CREATED)
async def create_skill(
    payload: SkillCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create a new skill."""
    skill = Skill(
        portfolio_id=context.portfolio.id,
        name=payload.name,
        category=payload.category,
        proficiency_percent=payload.proficiency_percent,
        short_note=payload.short_note,
        icon_name=payload.icon_name,
        sort_order=payload.sort_order,
        is_featured=payload.is_featured,
    )
    db.add(skill)
    await db.commit()
    await db.refresh(skill)

    await bump_draft_version(context.portfolio, db)
    return skill


@router.put("/{skill_id}", response_model=SkillResponse)
async def update_skill(
    skill_id: uuid.UUID,
    payload: SkillUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update an existing skill."""
    skill = await db.get(Skill, skill_id)
    if not skill or skill.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found")

    if payload.name is not None:
        skill.name = payload.name
    if payload.category is not None:
        skill.category = payload.category
    if payload.proficiency_percent is not None:
        skill.proficiency_percent = payload.proficiency_percent
    if payload.short_note is not None:
        skill.short_note = payload.short_note
    if payload.icon_name is not None:
        skill.icon_name = payload.icon_name
    if payload.sort_order is not None:
        skill.sort_order = payload.sort_order
    if payload.is_featured is not None:
        skill.is_featured = payload.is_featured

    db.add(skill)
    await db.commit()
    await db.refresh(skill)

    await bump_draft_version(context.portfolio, db)
    return skill


@router.delete("/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_skill(
    skill_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete a skill."""
    skill = await db.get(Skill, skill_id)
    if not skill or skill.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found")

    await db.delete(skill)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_skills(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder skills."""
    for index, item_id in enumerate(payload.ordered_ids):
        skill = await db.get(Skill, item_id)
        if skill and skill.portfolio_id == context.portfolio.id:
            skill.sort_order = index
            db.add(skill)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Skills reordered successfully"}
