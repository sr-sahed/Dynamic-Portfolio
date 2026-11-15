import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import ResearchPublication
from app.schemas.content import (
    PublicationCreate,
    PublicationResponse,
    PublicationUpdate,
    ReorderItemsRequest,
)

router = APIRouter(prefix="/publications", tags=["Admin - Research & Publications"])


@router.get("", response_model=List[PublicationResponse])
async def list_publications(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all research publications."""
    stmt = (
        select(ResearchPublication)
        .where(ResearchPublication.portfolio_id == context.portfolio.id)
        .order_by(ResearchPublication.sort_order.asc(), ResearchPublication.publication_date.desc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("", response_model=PublicationResponse, status_code=status.HTTP_201_CREATED)
async def create_publication(
    payload: PublicationCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create publication entry."""
    pub = ResearchPublication(
        portfolio_id=context.portfolio.id,
        title=payload.title,
        authors=payload.authors,
        venue=payload.venue,
        publication_date=payload.publication_date,
        doi=payload.doi,
        paper_url=payload.paper_url,
        abstract_markdown=payload.abstract_markdown,
        sort_order=payload.sort_order,
        is_featured=payload.is_featured,
    )
    db.add(pub)
    await db.commit()
    await db.refresh(pub)

    await bump_draft_version(context.portfolio, db)
    return pub


@router.put("/{pub_id}", response_model=PublicationResponse)
async def update_publication(
    pub_id: uuid.UUID,
    payload: PublicationUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update publication entry."""
    pub = await db.get(ResearchPublication, pub_id)
    if not pub or pub.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Publication not found")

    if payload.title is not None:
        pub.title = payload.title
    if payload.authors is not None:
        pub.authors = payload.authors
    if payload.venue is not None:
        pub.venue = payload.venue
    if payload.publication_date is not None:
        pub.publication_date = payload.publication_date
    if payload.doi is not None:
        pub.doi = payload.doi
    if payload.paper_url is not None:
        pub.paper_url = payload.paper_url
    if payload.abstract_markdown is not None:
        pub.abstract_markdown = payload.abstract_markdown
    if payload.sort_order is not None:
        pub.sort_order = payload.sort_order
    if payload.is_featured is not None:
        pub.is_featured = payload.is_featured

    db.add(pub)
    await db.commit()
    await db.refresh(pub)

    await bump_draft_version(context.portfolio, db)
    return pub


@router.delete("/{pub_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_publication(
    pub_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete publication entry."""
    pub = await db.get(ResearchPublication, pub_id)
    if not pub or pub.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Publication not found")

    await db.delete(pub)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_publications(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder publications."""
    for index, item_id in enumerate(payload.ordered_ids):
        pub = await db.get(ResearchPublication, item_id)
        if pub and pub.portfolio_id == context.portfolio.id:
            pub.sort_order = index
            db.add(pub)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Publications reordered successfully"}
