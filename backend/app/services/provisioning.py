import re
from typing import List, Tuple
from slugify import slugify
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.auth import User
from app.models.portfolio import Portfolio
from app.models.profile import Profile
from app.models.sections import Section, SectionType
from app.models.theme import Theme

RESERVED_SLUGS = {
    "admin",
    "api",
    "auth",
    "login",
    "logout",
    "preview",
    "health",
    "static",
    "uploads",
    "media",
    "default",
    "public",
    "system",
    "root",
    "me",
}


def validate_slug(slug: str) -> str:
    """Validate that a slug conforms to URL and tenancy rules and isn't reserved."""
    clean_slug = slug.strip().lower()
    if len(clean_slug) < 3 or len(clean_slug) > 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Portfolio slug must be between 3 and 50 characters long.",
        )
    if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", clean_slug):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Portfolio slug can only contain lowercase alphanumeric characters and hyphens, and cannot start or end with a hyphen.",
        )
    if clean_slug in RESERVED_SLUGS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"The slug '{clean_slug}' is reserved by the system. Please select another.",
        )
    return clean_slug


async def generate_unique_slug(base_text: str, db: AsyncSession) -> str:
    """Generate a clean, unique slug from a user's full name or username."""
    base_slug = slugify(base_text)
    if not base_slug or base_slug in RESERVED_SLUGS:
        base_slug = "portfolio"

    candidate = base_slug
    counter = 1

    while True:
        stmt = select(Portfolio.id).where(Portfolio.slug == candidate)
        res = await db.execute(stmt)
        if not res.scalar_one_or_none() and candidate not in RESERVED_SLUGS:
            return candidate
        candidate = f"{base_slug}-{counter}"
        counter += 1


async def initialize_portfolio_defaults(
    portfolio: Portfolio,
    user: User,
    db: AsyncSession,
) -> None:
    """Seed initial Profile, default Sections, and Theme for a newly created portfolio."""
    # 1. Profile Seed
    profile = Profile(
        portfolio_id=portfolio.id,
        full_name=user.full_name,
        headline="Software Engineer & Technology Builder",
        sub_headline="Developing scalable architectures, modern web systems, and innovative platforms.",
        hero_badge="ENGINEERING HIGH-PERFORMANCE SYSTEMS",
        hero_title="Building Resilient, Scalable Platforms",
        job_availability="Available",
        bio_markdown=f"Hello! I'm {user.full_name}. Welcome to my digital portfolio.",
        location="Global",
        contact_email=user.email,
        social_links=[],
        core_identity={
            "disciplines": ["Software Architecture", "Full-Stack Development"],
            "passion": "Building resilient systems and elegant user experiences",
        },
        meta_keywords=f"{user.full_name}, Software Engineer, Portfolio",
        meta_description=f"Professional engineering portfolio of {user.full_name}.",
    )
    db.add(profile)

    # 2. Section Registry Default Seed
    default_sections: List[Tuple[SectionType, str, str, int, str]] = [
        (SectionType.HERO, "Hero", "Introduction & Headline", 1, "split"),
        (SectionType.ABOUT, "About & Philosophy", "Engineering philosophy and background", 2, "default"),
        (SectionType.SERVICES, "Services & Consulting", "Specialized technical capabilities", 3, "grid"),
        (SectionType.STARTUP, "Venture Spotlight", "Featured products and startups", 4, "spotlight"),
        (SectionType.BLOG, "Engineering Blog", "Technical writing and articles", 5, "cards"),
        (SectionType.PROJECTS, "Featured Projects", "Selected software applications and tools", 6, "featured_grid"),
        (SectionType.SKILLS, "Skills & Tech Stack", "Technologies, frameworks, and proficiencies", 7, "grouped_categories"),
        (SectionType.EXPERIENCE, "Work Experience", "Professional history and engineering appointments", 8, "timeline"),
        (SectionType.EDUCATION, "Education & Degrees", "Academic qualifications and study", 9, "timeline"),
        (SectionType.PUBLICATIONS, "Research & Publications", "Academic research papers and technical whitepapers", 10, "default"),
        (SectionType.CERTIFICATIONS, "Certifications & Honors", "Verified cloud and technical licenses", 11, "default"),
        (SectionType.CONTACT, "Get in Touch", "Direct contact inquiries and message dispatch", 12, "default"),
    ]

    for sec_type, title, subtitle, sort_order, layout_variant in default_sections:
        sec = Section(
            portfolio_id=portfolio.id,
            section_type=sec_type,
            title=title,
            subtitle=subtitle,
            sort_order=sort_order,
            layout_variant=layout_variant,
            is_visible=True,
            settings={},
        )
        db.add(sec)

    # 3. Theme Seed
    theme = Theme(
        portfolio_id=portfolio.id,
        name="Cyber Deep Blue",
        is_active=True,
        tokens={
            "colors": {
                "primary": "#3B82F6",
                "background": "#0B0F17",
                "surface": "#131926",
                "text": "#F3F4F6",
                "muted": "#9CA3AF",
                "accent": "#60A5FA",
                "border": "#242F42",
            },
            "typography": {
                "fontHeading": "Inter, sans-serif",
                "fontBody": "Inter, sans-serif",
            },
            "radius": "0.5rem",
        },
    )
    db.add(theme)
    await db.flush()
    return profile
