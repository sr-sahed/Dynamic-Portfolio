import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import Service
from app.schemas.content import (
    ReorderItemsRequest,
    ServiceCreate,
    ServiceResponse,
    ServiceUpdate,
)

router = APIRouter(prefix="/services", tags=["Admin - Services & Solutions"])


@router.get("", response_model=List[ServiceResponse])
async def list_services(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all services offered in active portfolio."""
    stmt = (
        select(Service)
        .where(Service.portfolio_id == context.portfolio.id)
        .order_by(Service.sort_order.asc(), Service.created_at.desc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("", response_model=ServiceResponse, status_code=status.HTTP_201_CREATED)
async def create_service(
    payload: ServiceCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create a new service offering."""
    service = Service(
        portfolio_id=context.portfolio.id,
        title=payload.title,
        description=payload.description,
        icon_name=payload.icon_name,
        features=payload.features,
        technologies=payload.technologies,
        pricing_hint=payload.pricing_hint,
        is_featured=payload.is_featured,
        sort_order=payload.sort_order,
    )
    db.add(service)
    await db.commit()
    await db.refresh(service)

    await bump_draft_version(context.portfolio, db)
    return service


@router.put("/{service_id}", response_model=ServiceResponse)
async def update_service(
    service_id: uuid.UUID,
    payload: ServiceUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update an existing service offering."""
    service = await db.get(Service, service_id)
    if not service or service.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")

    if payload.title is not None:
        service.title = payload.title
    if payload.description is not None:
        service.description = payload.description
    if payload.icon_name is not None:
        service.icon_name = payload.icon_name
    if payload.features is not None:
        service.features = payload.features
    if payload.technologies is not None:
        service.technologies = payload.technologies
    if payload.pricing_hint is not None:
        service.pricing_hint = payload.pricing_hint
    if payload.is_featured is not None:
        service.is_featured = payload.is_featured
    if payload.sort_order is not None:
        service.sort_order = payload.sort_order

    db.add(service)
    await db.commit()
    await db.refresh(service)

    await bump_draft_version(context.portfolio, db)
    return service


@router.delete("/{service_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_service(
    service_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete a service offering."""
    service = await db.get(Service, service_id)
    if not service or service.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")

    await db.delete(service)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_services(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder services."""
    for index, item_id in enumerate(payload.ordered_ids):
        service = await db.get(Service, item_id)
        if service and service.portfolio_id == context.portfolio.id:
            service.sort_order = index
            db.add(service)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Services reordered successfully"}
