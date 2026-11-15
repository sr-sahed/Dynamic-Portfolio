import datetime
import uuid
from typing import Any, Dict, List, Optional, TYPE_CHECKING
from sqlalchemy import Boolean, Date, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.portfolio import Portfolio
    from app.models.media import MediaAsset


class Skill(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Skill entity model."""
    __tablename__ = "skills"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str] = mapped_column(String(100), default="General", nullable=False, index=True)
    proficiency_percent: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    short_note: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    icon_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="skills")


class Project(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Project showcase model."""
    __tablename__ = "projects"
    __table_args__ = (
        UniqueConstraint("portfolio_id", "slug", name="uq_portfolio_project_slug"),
    )

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    slug: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    summary: Mapped[str] = mapped_column(String(300), nullable=False)
    description_markdown: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    cover_media_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("media_assets.id", ondelete="SET NULL"),
        nullable=True,
    )
    demo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    repo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    tech_stack: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    start_date: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    end_date: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="projects")
    cover_image: Mapped[Optional["MediaAsset"]] = relationship(
        "MediaAsset",
        foreign_keys=[cover_media_id],
    )


class Experience(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Career experience / employment history model."""
    __tablename__ = "experiences"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role: Mapped[str] = mapped_column(String(150), nullable=False)
    company: Mapped[str] = mapped_column(String(150), nullable=False)
    company_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    location: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    start_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    end_date: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    description_markdown: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    highlights: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="experiences")


class Education(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Academic education model."""
    __tablename__ = "educations"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    institution: Mapped[str] = mapped_column(String(200), nullable=False)
    degree: Mapped[str] = mapped_column(String(150), nullable=False)
    field_of_study: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    start_date: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    end_date: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    start_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    end_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    grade_or_gpa: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    description_markdown: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="educations")


class ResearchPublication(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Research paper and publication model."""
    __tablename__ = "research_publications"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    authors: Mapped[str] = mapped_column(String(500), nullable=False)
    venue: Mapped[Optional[str]] = mapped_column(String(250), nullable=True)
    publication_date: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    doi: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    paper_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    abstract_markdown: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="research_publications")


class Certification(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Professional certification and credential model."""
    __tablename__ = "certifications"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    issuing_organization: Mapped[str] = mapped_column(String(200), nullable=False)
    issue_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    issue_date: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    expiry_date: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    credential_id: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    credential_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    badge_media_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("media_assets.id", ondelete="SET NULL"),
        nullable=True,
    )
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="certifications")
    badge_media: Mapped[Optional["MediaAsset"]] = relationship(
        "MediaAsset",
        foreign_keys=[badge_media_id],
    )


class Achievement(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Honors, awards, and hackathon achievements."""
    __tablename__ = "achievements"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    issuer: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    date_awarded: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    description_markdown: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="achievements")


class BlogPost(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Blog and article publication model."""
    __tablename__ = "blog_posts"
    __table_args__ = (
        UniqueConstraint("portfolio_id", "slug", name="uq_portfolio_blog_slug"),
    )

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    slug: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(250), nullable=False)
    summary: Mapped[Optional[str]] = mapped_column(String(400), nullable=True)
    content_markdown: Mapped[str] = mapped_column(Text, nullable=False, default="")
    cover_media_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("media_assets.id", ondelete="SET NULL"),
        nullable=True,
    )
    tags: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    reading_time_minutes: Mapped[Optional[int]] = mapped_column(Integer, default=5, nullable=True)
    published_at: Mapped[Optional[datetime.date]] = mapped_column(Date, nullable=True)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="blog_posts")
    cover_image: Mapped[Optional["MediaAsset"]] = relationship(
        "MediaAsset",
        foreign_keys=[cover_media_id],
    )


class StartupShowcase(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Venture / startup promotion showcase model."""
    __tablename__ = "startup_showcases"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    tagline: Mapped[str] = mapped_column(String(250), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    website_url: Mapped[str] = mapped_column(String(500), nullable=False)
    badge_text: Mapped[Optional[str]] = mapped_column(String(100), default="Featured Venture", nullable=True)
    logo_media_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("media_assets.id", ondelete="SET NULL"),
        nullable=True,
    )
    metrics: Mapped[List[Dict[str, Any]]] = mapped_column(JSONB, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="startup_showcases")
    logo_media: Mapped[Optional["MediaAsset"]] = relationship(
        "MediaAsset",
        foreign_keys=[logo_media_id],
    )


class Service(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Services and technical consulting offerings model."""
    __tablename__ = "services"

    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    icon_name: Mapped[Optional[str]] = mapped_column(String(100), default="Sparkles", nullable=True)
    features: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    technologies: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    pricing_hint: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)

    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="services")
