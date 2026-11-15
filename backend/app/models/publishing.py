import datetime
import uuid
from typing import Any, Dict, Optional, TYPE_CHECKING
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.portfolio import Portfolio
    from app.models.auth import User


class PublishedVersion(Base, UUIDPrimaryKeyMixin):
    """Immutable published snapshot and version history model."""
    __tablename__ = "published_versions"
    __table_args__ = (
        UniqueConstraint("portfolio_id", "version_number", name="uq_portfolio_version"),
    )

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    snapshot_data: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False)
    changelog_note: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    published_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    published_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    restored_from_version_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("published_versions.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Relationships
    portfolio: Mapped["Portfolio"] = relationship(
        "Portfolio",
        back_populates="published_versions",
        foreign_keys=[portfolio_id],
    )
    publisher: Mapped["User"] = relationship("User")
