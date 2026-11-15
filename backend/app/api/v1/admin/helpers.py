from sqlalchemy.ext.asyncio import AsyncSession
from app.models.portfolio import Portfolio


async def bump_draft_version(portfolio: Portfolio, db: AsyncSession):
    """Increment portfolio draft_version to mark draft state modified."""
    portfolio.draft_version += 1
    db.add(portfolio)
    await db.commit()
    await db.refresh(portfolio)
