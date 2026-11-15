import enum
import uuid
from typing import Any, Dict, Optional, TYPE_CHECKING
from sqlalchemy import Boolean, Enum, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.portfolio import Portfolio


class SectionType(str, enum.Enum):
    """Supported portfolio section types in the Section Registry."""
    HERO = "hero"
    ABOUT = "about"
    SKILLS = "skills"
    PROJECTS = "projects"
    EXPERIENCE = "experience"
    EDUCATION = "education"
    RESEARCH = "research"
    PUBLICATIONS = "publications"
    CERTIFICATIONS = "certifications"
    ACHIEVEMENTS = "achievements"
    BLOG = "blog"
    STARTUP = "startup"
    SERVICES = "services"
    CONTACT = "contact"


class Section(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Section configuration and presentation model."""
    __tablename__ = "sections"
    __table_args__ = (
        UniqueConstraint("portfolio_id", "section_type", name="uq_portfolio_section"),
    )

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    section_type: Mapped[SectionType] = mapped_column(
        Enum(SectionType, name="section_type_enum"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    subtitle: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    is_visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)
    layout_variant: Mapped[str] = mapped_column(String(50), default="default", nullable=False)
    settings: Mapped[Dict[str, Any]] = mapped_column(JSONB, default=dict, nullable=False)

    # Relationships
    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="sections")
