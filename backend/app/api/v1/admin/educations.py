import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import Education
from app.schemas.content import (
    EducationCreate,
    EducationResponse,
    EducationUpdate,
    ReorderItemsRequest,
)

router = APIRouter(prefix="/educations", tags=["Admin - Education"])


@router.get("", response_model=List[EducationResponse])
async def list_educations(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all education entries."""
    stmt = (
        select(Education)
        .where(Education.portfolio_id == context.portfolio.id)
        .order_by(Education.sort_order.asc(), Education.start_date.desc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("", response_model=EducationResponse, status_code=status.HTTP_201_CREATED)
async def create_education(
    payload: EducationCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create education entry."""
    edu = Education(
        portfolio_id=context.portfolio.id,
        institution=payload.institution,
        degree=payload.degree,
        field_of_study=payload.field_of_study,
        start_date=payload.start_date,
        end_date=payload.end_date,
        start_year=payload.start_year,
        end_year=payload.end_year,
        is_current=payload.is_current,
        grade_or_gpa=payload.grade_or_gpa,
        description_markdown=payload.description_markdown,
        sort_order=payload.sort_order,
    )
    db.add(edu)
    await db.commit()
    await db.refresh(edu)

    await bump_draft_version(context.portfolio, db)
    return edu


@router.put("/{edu_id}", response_model=EducationResponse)
async def update_education(
    edu_id: uuid.UUID,
    payload: EducationUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update education entry."""
    edu = await db.get(Education, edu_id)
    if not edu or edu.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Education not found")

    if payload.institution is not None:
        edu.institution = payload.institution
    if payload.degree is not None:
        edu.degree = payload.degree
    if payload.field_of_study is not None:
        edu.field_of_study = payload.field_of_study
    if payload.start_date is not None:
        edu.start_date = payload.start_date
    if payload.end_date is not None:
        edu.end_date = payload.end_date
    if payload.start_year is not None:
        edu.start_year = payload.start_year
    if payload.end_year is not None:
        edu.end_year = payload.end_year
    if payload.is_current is not None:
        edu.is_current = payload.is_current
    if payload.grade_or_gpa is not None:
        edu.grade_or_gpa = payload.grade_or_gpa
    if payload.description_markdown is not None:
        edu.description_markdown = payload.description_markdown
    if payload.sort_order is not None:
        edu.sort_order = payload.sort_order

    db.add(edu)
    await db.commit()
    await db.refresh(edu)

    await bump_draft_version(context.portfolio, db)
    return edu


@router.delete("/{edu_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_education(
    edu_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete education entry."""
    edu = await db.get(Education, edu_id)
    if not edu or edu.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Education not found")

    await db.delete(edu)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_educations(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder educations."""
    for index, item_id in enumerate(payload.ordered_ids):
        edu = await db.get(Education, item_id)
        if edu and edu.portfolio_id == context.portfolio.id:
            edu.sort_order = index
            db.add(edu)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Educations reordered successfully"}
