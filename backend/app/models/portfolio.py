import uuid
from typing import List, Optional, TYPE_CHECKING
from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.auth import User
    from app.models.profile import Profile
    from app.models.sections import Section
    from app.models.theme import Theme
    from app.models.content import (
        Skill,
        Project,
        Experience,
        Education,
        ResearchPublication,
        Certification,
        Achievement,
        BlogPost,
        StartupShowcase,
        Service,
    )
    from app.models.contact import ContactMessage
    from app.models.media import MediaAsset
    from app.models.publishing import PublishedVersion


class Portfolio(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Portfolio entity model. Every portfolio belongs to an owner."""
    __tablename__ = "portfolios"

    owner_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    custom_domain: Mapped[Optional[str]] = mapped_column(String(255), unique=True, nullable=True)
    is_suspended: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    draft_version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    active_published_version_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("published_versions.id", ondelete="SET NULL", use_alter=True),
        nullable=True,
    )

    # Relationships
    owner: Mapped["User"] = relationship("User", back_populates="portfolios")
    profile: Mapped[Optional["Profile"]] = relationship(
        "Profile",
        back_populates="portfolio",
        uselist=False,
        cascade="all, delete-orphan",
    )
    sections: Mapped[List["Section"]] = relationship(
        "Section",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="Section.sort_order",
    )
    themes: Mapped[List["Theme"]] = relationship(
        "Theme",
        back_populates="portfolio",
        cascade="all, delete-orphan",
    )
    skills: Mapped[List["Skill"]] = relationship(
        "Skill",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="Skill.sort_order",
    )
    projects: Mapped[List["Project"]] = relationship(
        "Project",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="Project.sort_order",
    )
    experiences: Mapped[List["Experience"]] = relationship(
        "Experience",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="Experience.sort_order",
    )
    educations: Mapped[List["Education"]] = relationship(
        "Education",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="Education.sort_order",
    )
    research_publications: Mapped[List["ResearchPublication"]] = relationship(
        "ResearchPublication",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="ResearchPublication.sort_order",
    )
    certifications: Mapped[List["Certification"]] = relationship(
        "Certification",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="Certification.sort_order",
    )
    achievements: Mapped[List["Achievement"]] = relationship(
        "Achievement",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="Achievement.sort_order",
    )
    blog_posts: Mapped[List["BlogPost"]] = relationship(
        "BlogPost",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="BlogPost.sort_order",
    )
    startup_showcases: Mapped[List["StartupShowcase"]] = relationship(
        "StartupShowcase",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="StartupShowcase.sort_order",
    )
    services: Mapped[List["Service"]] = relationship(
        "Service",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="Service.sort_order",
    )
    contact_messages: Mapped[List["ContactMessage"]] = relationship(
        "ContactMessage",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        order_by="ContactMessage.created_at.desc()",
    )
    media_assets: Mapped[List["MediaAsset"]] = relationship(
        "MediaAsset",
        back_populates="portfolio",
        cascade="all, delete-orphan",
    )
    published_versions: Mapped[List["PublishedVersion"]] = relationship(
        "PublishedVersion",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        foreign_keys="PublishedVersion.portfolio_id",
        order_by="PublishedVersion.version_number.desc()",
    )
