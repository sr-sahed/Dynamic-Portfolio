import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.core.database import get_db_session
from app.models.contact import ContactMessage
from app.schemas.content import ContactMessageResponse

router = APIRouter(prefix="/messages", tags=["Admin - Contact Inbox"])


@router.get("", response_model=List[ContactMessageResponse])
async def list_messages(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all contact form messages received for active portfolio."""
    stmt = (
        select(ContactMessage)
        .where(ContactMessage.portfolio_id == context.portfolio.id)
        .order_by(ContactMessage.created_at.desc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/unread-count")
async def get_unread_count(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Get count of unread messages."""
    stmt = (
        select(func.count(ContactMessage.id))
        .where(
            ContactMessage.portfolio_id == context.portfolio.id,
            ContactMessage.is_read == False,
        )
    )
    res = await db.execute(stmt)
    count = res.scalar() or 0
    return {"unread_count": count}


@router.patch("/{message_id}/read", response_model=ContactMessageResponse)
async def mark_message_as_read(
    message_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Mark a contact message as read."""
    msg = await db.get(ContactMessage, message_id)
    if not msg or msg.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")

    msg.is_read = True
    db.add(msg)
    await db.commit()
    await db.refresh(msg)
    return msg


@router.delete("/{message_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_message(
    message_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete a contact message."""
    msg = await db.get(ContactMessage, message_id)
    if not msg or msg.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")

    await db.delete(msg)
    await db.commit()
