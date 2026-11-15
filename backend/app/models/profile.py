import uuid
from typing import Any, Dict, List, Optional, TYPE_CHECKING
from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.portfolio import Portfolio
    from app.models.media import MediaAsset


class Profile(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Owner profile and biography model (1-to-1 with portfolio)."""
    __tablename__ = "profiles"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    headline: Mapped[str] = mapped_column(String(255), nullable=False)
    sub_headline: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    hero_badge: Mapped[Optional[str]] = mapped_column(String(200), nullable=True, default="ARCHITECTING SCALABLE CLOUD SYSTEMS")
    hero_title: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, default="Engineering Autonomous, Resilient Platforms")
    job_availability: Mapped[str] = mapped_column(String(50), default="Available", nullable=False)
    bio_markdown: Mapped[str] = mapped_column(Text, nullable=False, default="")
    core_identity: Mapped[Dict[str, Any]] = mapped_column(JSONB, default=dict, nullable=False)
    avatar_media_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("media_assets.id", ondelete="SET NULL"),
        nullable=True,
    )
    cv_media_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("media_assets.id", ondelete="SET NULL"),
        nullable=True,
    )
    location: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    contact_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    social_links: Mapped[List[Dict[str, Any]]] = mapped_column(
        JSONB,
        default=list,
        nullable=False,
    )
    meta_keywords: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    meta_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="profile")
    avatar: Mapped[Optional["MediaAsset"]] = relationship(
        "MediaAsset",
        foreign_keys=[avatar_media_id],
    )
    cv: Mapped[Optional["MediaAsset"]] = relationship(
        "MediaAsset",
        foreign_keys=[cv_media_id],
    )
