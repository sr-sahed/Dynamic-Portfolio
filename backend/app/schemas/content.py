import datetime
import uuid
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


# ============================================================================
# Reordering helper
# ============================================================================
class ReorderItemsRequest(BaseModel):
    ordered_ids: List[uuid.UUID] = Field(..., min_length=1)


# ============================================================================
# Profile & Biography
# ============================================================================
class SocialLinkItem(BaseModel):
    platform: str
    url: str
    label: Optional[str] = None


class ProfileUpdate(BaseModel):
    full_name: str = Field(..., max_length=150)
    headline: str = Field(..., max_length=255)
    sub_headline: Optional[str] = None
    hero_badge: Optional[str] = Field("ARCHITECTING SCALABLE CLOUD SYSTEMS", max_length=200)
    hero_title: Optional[str] = Field("Engineering Autonomous, Resilient Platforms", max_length=255)
    job_availability: Optional[str] = Field("Available", max_length=50)
    bio_markdown: str = ""
    core_identity: Dict[str, Any] = {}
    avatar_media_id: Optional[uuid.UUID] = None
    cv_media_id: Optional[uuid.UUID] = None
    location: Optional[str] = Field(None, max_length=150)
    contact_email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=50)
    social_links: List[SocialLinkItem] = []
    meta_keywords: Optional[str] = Field(None, max_length=255)
    meta_description: Optional[str] = None

    @field_validator("contact_email", mode="before")
    @classmethod
    def clean_empty_email(cls, v):
        if v == "" or (isinstance(v, str) and not v.strip()):
            return None
        return v


class ProfileResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    full_name: str
    headline: str
    sub_headline: Optional[str] = None
    hero_badge: Optional[str] = None
    hero_title: Optional[str] = None
    job_availability: Optional[str] = "Available"
    bio_markdown: str
    core_identity: Dict[str, Any] = {}
    avatar_media_id: Optional[uuid.UUID] = None
    avatar_url: Optional[str] = None
    cv_media_id: Optional[uuid.UUID] = None
    cv_url: Optional[str] = None
    cv_filename: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[str] = None
    phone: Optional[str] = None
    social_links: List[Dict[str, Any]] = []
    meta_keywords: Optional[str] = None
    meta_description: Optional[str] = None
    updated_at: datetime.datetime

    model_config = {"from_attributes": True}


# ============================================================================
# Projects
# ============================================================================
class ProjectCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=2, max_length=200)
    summary: str = Field(..., max_length=300)
    description_markdown: Optional[str] = None
    cover_media_id: Optional[uuid.UUID] = None
    demo_url: Optional[str] = None
    repo_url: Optional[str] = None
    tech_stack: List[str] = []
    is_featured: bool = False
    sort_order: int = 0
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None


class ProjectUpdate(BaseModel):
    slug: Optional[str] = Field(None, min_length=2, max_length=120)
    title: Optional[str] = Field(None, min_length=2, max_length=200)
    summary: Optional[str] = Field(None, max_length=300)
    description_markdown: Optional[str] = None
    cover_media_id: Optional[uuid.UUID] = None
    demo_url: Optional[str] = None
    repo_url: Optional[str] = None
    tech_stack: Optional[List[str]] = None
    is_featured: Optional[bool] = None
    sort_order: Optional[int] = None
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None


class ProjectResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    slug: str
    title: str
    summary: str
    description_markdown: Optional[str] = None
    cover_media_id: Optional[uuid.UUID] = None
    cover_image_url: Optional[str] = None
    demo_url: Optional[str] = None
    repo_url: Optional[str] = None
    tech_stack: List[str] = []
    sort_order: int
    is_featured: bool
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    created_at: datetime.datetime
    updated_at: datetime.datetime

    model_config = {"from_attributes": True}


# ============================================================================
# Skills
# ============================================================================
class SkillCreate(BaseModel):
    name: str = Field(..., max_length=100)
    category: str = Field(default="General", max_length=100)
    proficiency_percent: Optional[int] = Field(None, ge=1, le=100)
    short_note: Optional[str] = Field(None, max_length=255)
    icon_name: Optional[str] = None
    sort_order: int = 0
    is_featured: bool = False


class SkillUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    category: Optional[str] = Field(None, max_length=100)
    proficiency_percent: Optional[int] = Field(None, ge=1, le=100)
    short_note: Optional[str] = Field(None, max_length=255)
    icon_name: Optional[str] = None
    sort_order: Optional[int] = None
    is_featured: Optional[bool] = None


class SkillResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    name: str
    category: str
    proficiency_percent: Optional[int] = None
    short_note: Optional[str] = None
    icon_name: Optional[str] = None
    sort_order: int
    is_featured: bool

    model_config = {"from_attributes": True}


# ============================================================================
# Career Experience
# ============================================================================
class ExperienceCreate(BaseModel):
    role: str = Field(..., max_length=150)
    company: str = Field(..., max_length=150)
    company_url: Optional[str] = None
    location: Optional[str] = None
    start_date: datetime.date
    end_date: Optional[datetime.date] = None
    is_current: bool = False
    description_markdown: Optional[str] = None
    highlights: List[str] = []
    sort_order: int = 0


class ExperienceUpdate(BaseModel):
    role: Optional[str] = Field(None, max_length=150)
    company: Optional[str] = Field(None, max_length=150)
    company_url: Optional[str] = None
    location: Optional[str] = None
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    is_current: Optional[bool] = None
    description_markdown: Optional[str] = None
    highlights: Optional[List[str]] = None
    sort_order: Optional[int] = None


class ExperienceResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    role: str
    company: str
    company_url: Optional[str] = None
    location: Optional[str] = None
    start_date: datetime.date
    end_date: Optional[datetime.date] = None
    is_current: bool
    description_markdown: Optional[str] = None
    highlights: List[str] = []
    sort_order: int

    model_config = {"from_attributes": True}


# ============================================================================
# Education
# ============================================================================
class EducationCreate(BaseModel):
    institution: str = Field(..., max_length=200)
    degree: str = Field(..., max_length=150)
    field_of_study: Optional[str] = None
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    is_current: bool = False
    grade_or_gpa: Optional[str] = None
    description_markdown: Optional[str] = None
    sort_order: int = 0


class EducationUpdate(BaseModel):
    institution: Optional[str] = Field(None, max_length=200)
    degree: Optional[str] = Field(None, max_length=150)
    field_of_study: Optional[str] = None
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    is_current: Optional[bool] = None
    grade_or_gpa: Optional[str] = None
    description_markdown: Optional[str] = None
    sort_order: Optional[int] = None


class EducationResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    institution: str
    degree: str
    field_of_study: Optional[str] = None
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    is_current: bool
    grade_or_gpa: Optional[str] = None
    description_markdown: Optional[str] = None
    sort_order: int

    model_config = {"from_attributes": True}


# ============================================================================
# Research & Publications
# ============================================================================
class PublicationCreate(BaseModel):
    title: str = Field(..., max_length=300)
    authors: str = Field(..., max_length=500)
    venue: Optional[str] = None
    publication_date: Optional[datetime.date] = None
    doi: Optional[str] = None
    paper_url: Optional[str] = None
    abstract_markdown: Optional[str] = None
    sort_order: int = 0
    is_featured: bool = False


class PublicationUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=300)
    authors: Optional[str] = Field(None, max_length=500)
    venue: Optional[str] = None
    publication_date: Optional[datetime.date] = None
    doi: Optional[str] = None
    paper_url: Optional[str] = None
    abstract_markdown: Optional[str] = None
    sort_order: Optional[int] = None
    is_featured: Optional[bool] = None


class PublicationResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    title: str
    authors: str
    venue: Optional[str] = None
    publication_date: Optional[datetime.date] = None
    doi: Optional[str] = None
    paper_url: Optional[str] = None
    abstract_markdown: Optional[str] = None
    sort_order: int
    is_featured: bool

    model_config = {"from_attributes": True}


# ============================================================================
# Certifications & Achievements
# ============================================================================
class CertificationCreate(BaseModel):
    name: str = Field(..., max_length=200)
    issuing_organization: str = Field(..., max_length=200)
    issue_year: Optional[int] = None
    issue_date: Optional[datetime.date] = None
    expiry_date: Optional[datetime.date] = None
    credential_id: Optional[str] = None
    credential_url: Optional[str] = None
    badge_media_id: Optional[uuid.UUID] = None
    sort_order: int = 0


class CertificationUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    issuing_organization: Optional[str] = Field(None, max_length=200)
    issue_year: Optional[int] = None
    issue_date: Optional[datetime.date] = None
    expiry_date: Optional[datetime.date] = None
    credential_id: Optional[str] = None
    credential_url: Optional[str] = None
    badge_media_id: Optional[uuid.UUID] = None
    sort_order: Optional[int] = None


class CertificationResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    name: str
    issuing_organization: str
    issue_year: Optional[int] = None
    issue_date: Optional[datetime.date] = None
    expiry_date: Optional[datetime.date] = None
    credential_id: Optional[str] = None
    credential_url: Optional[str] = None
    badge_media_id: Optional[uuid.UUID] = None
    badge_media_url: Optional[str] = None
    sort_order: int

    model_config = {"from_attributes": True}


class AchievementCreate(BaseModel):
    title: str = Field(..., max_length=200)
    issuer: Optional[str] = None
    date_awarded: Optional[datetime.date] = None
    description_markdown: Optional[str] = None
    sort_order: int = 0


class AchievementUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    issuer: Optional[str] = None
    date_awarded: Optional[datetime.date] = None
    description_markdown: Optional[str] = None
    sort_order: Optional[int] = None


class AchievementResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    title: str
    issuer: Optional[str] = None
    date_awarded: Optional[datetime.date] = None
    description_markdown: Optional[str] = None
    sort_order: int

    model_config = {"from_attributes": True}


# ============================================================================
# Blog Posts
# ============================================================================
class BlogPostCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=150)
    title: str = Field(..., min_length=2, max_length=250)
    summary: Optional[str] = Field(None, max_length=400)
    content_markdown: str = ""
    cover_media_id: Optional[uuid.UUID] = None
    tags: List[str] = []
    reading_time_minutes: Optional[int] = 5
    published_at: Optional[datetime.date] = None
    is_published: bool = True
    sort_order: int = 0


class BlogPostUpdate(BaseModel):
    slug: Optional[str] = Field(None, min_length=2, max_length=150)
    title: Optional[str] = Field(None, min_length=2, max_length=250)
    summary: Optional[str] = Field(None, max_length=400)
    content_markdown: Optional[str] = None
    cover_media_id: Optional[uuid.UUID] = None
    tags: Optional[List[str]] = None
    reading_time_minutes: Optional[int] = None
    published_at: Optional[datetime.date] = None
    is_published: Optional[bool] = None
    sort_order: Optional[int] = None


class BlogPostResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    slug: str
    title: str
    summary: Optional[str] = None
    content_markdown: str
    cover_media_id: Optional[uuid.UUID] = None
    cover_image_url: Optional[str] = None
    tags: List[str] = []
    reading_time_minutes: Optional[int] = None
    published_at: Optional[datetime.date] = None
    is_published: bool
    sort_order: int
    created_at: datetime.datetime
    updated_at: datetime.datetime

    model_config = {"from_attributes": True}


# ============================================================================
# Startup Promotion Showcase
# ============================================================================
class StartupShowcaseCreate(BaseModel):
    name: str = Field(..., max_length=150)
    tagline: str = Field(..., max_length=250)
    description: str
    website_url: str = Field(..., max_length=500)
    badge_text: Optional[str] = Field("Featured Venture", max_length=100)
    logo_media_id: Optional[uuid.UUID] = None
    metrics: List[Dict[str, Any]] = []
    is_active: bool = True
    sort_order: int = 0


class StartupShowcaseUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=150)
    tagline: Optional[str] = Field(None, max_length=250)
    description: Optional[str] = None
    website_url: Optional[str] = Field(None, max_length=500)
    badge_text: Optional[str] = Field(None, max_length=100)
    logo_media_id: Optional[uuid.UUID] = None
    metrics: Optional[List[Dict[str, Any]]] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class StartupShowcaseResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    name: str
    tagline: str
    description: str
    website_url: str
    badge_text: Optional[str] = None
    logo_media_id: Optional[uuid.UUID] = None
    logo_media_url: Optional[str] = None
    metrics: List[Dict[str, Any]] = []
    is_active: bool
    sort_order: int
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


# ============================================================================
# Services
# ============================================================================
class ServiceCreate(BaseModel):
    title: str = Field(..., max_length=150)
    description: str
    icon_name: Optional[str] = Field("Sparkles", max_length=100)
    features: List[str] = []
    technologies: List[str] = []
    pricing_hint: Optional[str] = Field(None, max_length=100)
    is_featured: bool = True
    sort_order: int = 0


class ServiceUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=150)
    description: Optional[str] = None
    icon_name: Optional[str] = Field(None, max_length=100)
    features: Optional[List[str]] = None
    technologies: Optional[List[str]] = None
    pricing_hint: Optional[str] = Field(None, max_length=100)
    is_featured: Optional[bool] = None
    sort_order: Optional[int] = None


class ServiceResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    title: str
    description: str
    icon_name: Optional[str] = None
    features: List[str] = []
    technologies: List[str] = []
    pricing_hint: Optional[str] = None
    is_featured: bool
    sort_order: int
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


# ============================================================================
# Contact Messages (Public & Admin Studio)
# ============================================================================
class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    email: EmailStr
    subject: Optional[str] = Field(None, max_length=250)
    message: str = Field(..., min_length=1, max_length=5000)


class ContactMessageResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    name: str
    email: str
    subject: Optional[str] = None
    message: str
    is_read: bool
    created_at: datetime.datetime

    model_config = {"from_attributes": True}

