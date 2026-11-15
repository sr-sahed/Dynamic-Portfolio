import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import Experience
from app.schemas.content import (
    ExperienceCreate,
    ExperienceResponse,
    ExperienceUpdate,
    ReorderItemsRequest,
)

router = APIRouter(prefix="/experiences", tags=["Admin - Career Experience"])


@router.get("", response_model=List[ExperienceResponse])
async def list_experiences(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all career experiences in portfolio."""
    stmt = (
        select(Experience)
        .where(Experience.portfolio_id == context.portfolio.id)
        .order_by(Experience.sort_order.asc(), Experience.start_date.desc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("", response_model=ExperienceResponse, status_code=status.HTTP_201_CREATED)
async def create_experience(
    payload: ExperienceCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create a career experience entry."""
    exp = Experience(
        portfolio_id=context.portfolio.id,
        role=payload.role,
        company=payload.company,
        company_url=payload.company_url,
        location=payload.location,
        start_date=payload.start_date,
        end_date=payload.end_date,
        is_current=payload.is_current,
        description_markdown=payload.description_markdown,
        highlights=payload.highlights,
        sort_order=payload.sort_order,
    )
    db.add(exp)
    await db.commit()
    await db.refresh(exp)

    await bump_draft_version(context.portfolio, db)
    return exp


@router.put("/{exp_id}", response_model=ExperienceResponse)
async def update_experience(
    exp_id: uuid.UUID,
    payload: ExperienceUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update career experience."""
    exp = await db.get(Experience, exp_id)
    if not exp or exp.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Experience not found")

    if payload.role is not None:
        exp.role = payload.role
    if payload.company is not None:
        exp.company = payload.company
    if payload.company_url is not None:
        exp.company_url = payload.company_url
    if payload.location is not None:
        exp.location = payload.location
    if payload.start_date is not None:
        exp.start_date = payload.start_date
    if payload.end_date is not None:
        exp.end_date = payload.end_date
    if payload.is_current is not None:
        exp.is_current = payload.is_current
    if payload.description_markdown is not None:
        exp.description_markdown = payload.description_markdown
    if payload.highlights is not None:
        exp.highlights = payload.highlights
    if payload.sort_order is not None:
        exp.sort_order = payload.sort_order

    db.add(exp)
    await db.commit()
    await db.refresh(exp)

    await bump_draft_version(context.portfolio, db)
    return exp


@router.delete("/{exp_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_experience(
    exp_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete career experience."""
    exp = await db.get(Experience, exp_id)
    if not exp or exp.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Experience not found")

    await db.delete(exp)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_experiences(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder career experiences."""
    for index, item_id in enumerate(payload.ordered_ids):
        exp = await db.get(Experience, item_id)
        if exp and exp.portfolio_id == context.portfolio.id:
            exp.sort_order = index
            db.add(exp)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Experiences reordered successfully"}
