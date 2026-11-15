import datetime
import uuid
from typing import Any, Dict, Optional
from fastapi import HTTPException, status
from fastapi.encoders import jsonable_encoder
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.content import (
    Certification,
    Education,
    Experience,
    Project,
    ResearchPublication,
    Skill,
    BlogPost,
    StartupShowcase,
    Service,
)
from app.models.media import MediaAsset
from app.models.portfolio import Portfolio
from app.models.profile import Profile
from app.models.publishing import PublishedVersion
from app.models.sections import Section
from app.models.theme import Theme
from app.services.media import get_public_url


class PublishValidationError(HTTPException):
    def __init__(self, detail: str):
        super().__init__(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)


def to_str_date(val: Any) -> Optional[str]:
    if val is None:
        return None
    if isinstance(val, (datetime.date, datetime.datetime)):
        return val.isoformat()
    return str(val)


async def assemble_portfolio_snapshot(
    portfolio: Portfolio,
    db: AsyncSession,
) -> Dict[str, Any]:
    """Assemble all live draft tables into a self-contained, immutable JSON snapshot."""
    portfolio_id = portfolio.id

    # 1. Profile
    profile_stmt = select(Profile).where(Profile.portfolio_id == portfolio_id)
    profile_res = await db.execute(profile_stmt)
    profile = profile_res.scalar_one_or_none()

    if not profile or not profile.full_name:
        raise PublishValidationError(
            "Portfolio profile is incomplete. A full name is required before publishing."
        )

    avatar_url = None
    if profile.avatar_media_id:
        avatar_asset = await db.get(MediaAsset, profile.avatar_media_id)
        if avatar_asset:
            avatar_url = get_public_url(avatar_asset.storage_key)

    cv_url = None
    if profile.cv_media_id:
        cv_asset = await db.get(MediaAsset, profile.cv_media_id)
        if cv_asset:
            cv_url = get_public_url(cv_asset.storage_key)

    profile_data = {
        "full_name": profile.full_name,
        "headline": profile.headline,
        "sub_headline": profile.sub_headline,
        "job_availability": profile.job_availability or "Available",
        "hero_badge": profile.hero_badge or "ARCHITECTING SCALABLE CLOUD SYSTEMS",
        "hero_title": profile.hero_title or "Engineering Autonomous, Resilient Platforms",
        "core_identity": profile.core_identity or {},
        "bio_markdown": profile.bio_markdown,
        "avatar_url": avatar_url,
        "cv_url": cv_url,
        "location": profile.location,
        "contact_email": profile.contact_email,
        "phone": profile.phone,
        "social_links": profile.social_links or [],
        "meta_keywords": profile.meta_keywords,
        "meta_description": profile.meta_description,
    }

    # 2. Sections
    sections_stmt = (
        select(Section)
        .where(Section.portfolio_id == portfolio_id)
        .order_by(Section.sort_order.asc())
    )
    sections_res = await db.execute(sections_stmt)
    sections = sections_res.scalars().all()

    visible_sections = [s for s in sections if s.is_visible]
    if not visible_sections:
        raise PublishValidationError(
            "At least one section must be visible and enabled before publishing."
        )

    sections_data = [
        {
            "id": str(s.id),
            "section_type": s.section_type.value if hasattr(s.section_type, "value") else str(s.section_type),
            "title": s.title,
            "subtitle": s.subtitle,
            "is_visible": s.is_visible,
            "sort_order": s.sort_order,
            "layout_variant": s.layout_variant,
            "settings": s.settings or {},
        }
        for s in sections
    ]

    # 3. Active Theme & Available Themes
    theme_stmt = select(Theme).where(
        Theme.portfolio_id == portfolio_id,
        Theme.is_active == True,
    )
    theme_res = await db.execute(theme_stmt)
    active_theme = theme_res.scalar_one_or_none()
    if not active_theme:
        # Fallback to first theme
        fallback_theme_res = await db.execute(
            select(Theme).where(Theme.portfolio_id == portfolio_id).limit(1)
        )
        active_theme = fallback_theme_res.scalar_one_or_none()

    all_themes_res = await db.execute(
        select(Theme).where(Theme.portfolio_id == portfolio_id).order_by(Theme.created_at.asc())
    )
    all_themes = all_themes_res.scalars().all()

    theme_data = {
        "name": active_theme.name if active_theme else "Default Dark",
        "tokens": active_theme.tokens if active_theme else {},
        "available_themes": [
            {
                "id": str(t.id),
                "name": t.name,
                "is_active": t.is_active,
                "tokens": t.tokens,
            }
            for t in all_themes
        ],
    }

    # 4. Projects
    projects_stmt = (
        select(Project)
        .where(Project.portfolio_id == portfolio_id)
        .order_by(Project.sort_order.asc(), Project.created_at.desc())
    )
    projects_res = await db.execute(projects_stmt)
    projects = projects_res.scalars().all()

    projects_data = []
    for p in projects:
        cover_url = None
        if p.cover_media_id:
            cover_asset = await db.get(MediaAsset, p.cover_media_id)
            if cover_asset:
                cover_url = get_public_url(cover_asset.storage_key)

        projects_data.append({
            "id": str(p.id),
            "slug": p.slug,
            "title": p.title,
            "summary": p.summary,
            "description_markdown": p.description_markdown,
            "cover_image_url": cover_url,
            "demo_url": p.demo_url,
            "repo_url": p.repo_url,
            "tech_stack": p.tech_stack or [],
            "sort_order": p.sort_order,
            "is_featured": p.is_featured,
        })

    # 5. Skills
    skills_stmt = (
        select(Skill)
        .where(Skill.portfolio_id == portfolio_id)
        .order_by(Skill.sort_order.asc())
    )
    skills_res = await db.execute(skills_stmt)
    skills = skills_res.scalars().all()
    skills_data = [
        {
            "id": str(sk.id),
            "name": sk.name,
            "category": sk.category,
            "proficiency_percent": sk.proficiency_percent,
            "short_note": sk.short_note,
            "icon_name": sk.icon_name,
            "sort_order": sk.sort_order,
            "is_featured": sk.is_featured,
        }
        for sk in skills
    ]

    # 6. Experiences
    exp_stmt = (
        select(Experience)
        .where(Experience.portfolio_id == portfolio_id)
        .order_by(Experience.sort_order.asc(), Experience.start_date.desc())
    )
    exp_res = await db.execute(exp_stmt)
    experiences = exp_res.scalars().all()
    exp_data = [
        {
            "id": str(e.id),
            "role": e.role,
            "company": e.company,
            "company_url": e.company_url,
            "location": e.location,
            "start_date": to_str_date(e.start_date),
            "end_date": to_str_date(e.end_date),
            "is_current": e.is_current,
            "description_markdown": e.description_markdown,
            "highlights": e.highlights or [],
            "sort_order": e.sort_order,
        }
        for e in experiences
    ]

    # 7. Educations
    edu_stmt = (
        select(Education)
        .where(Education.portfolio_id == portfolio_id)
        .order_by(Education.sort_order.asc())
    )
    edu_res = await db.execute(edu_stmt)
    educations = edu_res.scalars().all()
    edu_data = [
        {
            "id": str(ed.id),
            "institution": ed.institution,
            "degree": ed.degree,
            "field_of_study": ed.field_of_study,
            "start_date": to_str_date(ed.start_date),
            "end_date": to_str_date(ed.end_date),
            "start_year": ed.start_year,
            "end_year": ed.end_year,
            "is_current": ed.is_current,
            "grade_or_gpa": ed.grade_or_gpa,
            "description_markdown": ed.description_markdown,
            "sort_order": ed.sort_order,
        }
        for ed in educations
    ]

    # 8. Publications
    pub_stmt = (
        select(ResearchPublication)
        .where(ResearchPublication.portfolio_id == portfolio_id)
        .order_by(ResearchPublication.sort_order.asc(), ResearchPublication.publication_date.desc())
    )
    pub_res = await db.execute(pub_stmt)
    publications = pub_res.scalars().all()
    pub_data = [
        {
            "id": str(pub.id),
            "title": pub.title,
            "authors": pub.authors,
            "venue": pub.venue,
            "publication_date": to_str_date(pub.publication_date),
            "doi": pub.doi,
            "paper_url": pub.paper_url,
            "abstract_markdown": pub.abstract_markdown,
            "sort_order": pub.sort_order,
            "is_featured": pub.is_featured,
        }
        for pub in publications
    ]

    # 9. Certifications
    cert_stmt = (
        select(Certification)
        .where(Certification.portfolio_id == portfolio_id)
        .order_by(Certification.sort_order.asc(), Certification.issue_date.desc())
    )
    cert_res = await db.execute(cert_stmt)
    certifications = cert_res.scalars().all()
    cert_data = []
    for c in certifications:
        badge_url = None
        if c.badge_media_id:
            badge_asset = await db.get(MediaAsset, c.badge_media_id)
            if badge_asset:
                badge_url = get_public_url(badge_asset.storage_key)
        cert_data.append({
            "id": str(c.id),
            "name": c.name,
            "issuing_organization": c.issuing_organization,
            "issue_year": c.issue_year if c.issue_year is not None else (c.issue_date.year if c.issue_date else None),
            "issue_date": to_str_date(c.issue_date),
            "credential_id": c.credential_id,
            "credential_url": c.credential_url,
            "badge_media_url": badge_url,
            "sort_order": c.sort_order,
        })

    # 10. Blog Posts
    blog_stmt = (
        select(BlogPost)
        .where(BlogPost.portfolio_id == portfolio_id, BlogPost.is_published == True)
        .order_by(BlogPost.sort_order.asc(), BlogPost.published_at.desc())
    )
    blog_res = await db.execute(blog_stmt)
    blog_posts = blog_res.scalars().all()
    blog_data = []
    for bp in blog_posts:
        cover_url = None
        if bp.cover_media_id:
            cover_asset = await db.get(MediaAsset, bp.cover_media_id)
            if cover_asset:
                cover_url = get_public_url(cover_asset.storage_key)
        blog_data.append({
            "id": str(bp.id),
            "slug": bp.slug,
            "title": bp.title,
            "summary": bp.summary,
            "content_markdown": bp.content_markdown,
            "cover_image_url": cover_url,
            "tags": bp.tags or [],
            "reading_time_minutes": bp.reading_time_minutes,
            "published_at": to_str_date(bp.published_at),
            "sort_order": bp.sort_order,
        })

    # 11. Startup Showcases
    startup_stmt = (
        select(StartupShowcase)
        .where(StartupShowcase.portfolio_id == portfolio_id, StartupShowcase.is_active == True)
        .order_by(StartupShowcase.sort_order.asc(), StartupShowcase.created_at.desc())
    )
    startup_res = await db.execute(startup_stmt)
    startups = startup_res.scalars().all()
    startup_data = []
    for st in startups:
        logo_url = None
        if st.logo_media_id:
            logo_asset = await db.get(MediaAsset, st.logo_media_id)
            if logo_asset:
                logo_url = get_public_url(logo_asset.storage_key)
        startup_data.append({
            "id": str(st.id),
            "name": st.name,
            "tagline": st.tagline,
            "description": st.description,
            "website_url": st.website_url,
            "badge_text": st.badge_text,
            "logo_media_url": logo_url,
            "metrics": st.metrics or [],
            "sort_order": st.sort_order,
        })

    # 12. Services
    service_stmt = (
        select(Service)
        .where(Service.portfolio_id == portfolio_id)
        .order_by(Service.sort_order.asc(), Service.created_at.desc())
    )
    service_res = await db.execute(service_stmt)
    services = service_res.scalars().all()
    service_data = [
        {
            "id": str(sv.id),
            "title": sv.title,
            "description": sv.description,
            "icon_name": sv.icon_name,
            "features": sv.features or [],
            "technologies": sv.technologies or [],
            "pricing_hint": sv.pricing_hint,
            "is_featured": sv.is_featured,
            "sort_order": sv.sort_order,
        }
        for sv in services
    ]

    snapshot = {
        "metadata": {
            "portfolio_id": str(portfolio.id),
            "slug": portfolio.slug,
            "title": portfolio.title,
            "draft_version": portfolio.draft_version,
            "generated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        },
        "profile": profile_data,
        "theme": theme_data,
        "sections": sections_data,
        "projects": projects_data,
        "skills": skills_data,
        "experiences": exp_data,
        "educations": edu_data,
        "publications": pub_data,
        "certifications": cert_data,
        "blog_posts": blog_data,
        "startup_showcases": startup_data,
        "services": service_data,
    }

    return jsonable_encoder(snapshot)


async def publish_portfolio(
    portfolio_id: uuid.UUID,
    user_id: uuid.UUID,
    changelog_note: Optional[str],
    db: AsyncSession,
) -> PublishedVersion:
    """Execute atomic transaction with row locking to create and activate a new publication."""
    # 1. Row Lock on Portfolio
    lock_stmt = (
        select(Portfolio)
        .where(Portfolio.id == portfolio_id)
        .with_for_update()
    )
    res = await db.execute(lock_stmt)
    portfolio = res.scalar_one_or_none()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    # 2. Assemble and Validate Snapshot
    snapshot = await assemble_portfolio_snapshot(portfolio, db)

    # 3. Determine Next Version Number
    max_stmt = select(func.max(PublishedVersion.version_number)).where(
        PublishedVersion.portfolio_id == portfolio_id
    )
    max_res = await db.execute(max_stmt)
    max_ver = max_res.scalar() or 0
    next_ver = max_ver + 1

    # 4. Deactivate All Prior Published Versions
    await db.execute(
        update(PublishedVersion)
        .where(PublishedVersion.portfolio_id == portfolio_id)
        .values(is_active=False)
    )

    # 5. Create New Immutable Published Snapshot
    new_published_version = PublishedVersion(
        portfolio_id=portfolio_id,
        version_number=next_ver,
        snapshot_data=snapshot,
        changelog_note=changelog_note,
        published_by=user_id,
        is_active=True,
    )
    db.add(new_published_version)
    await db.flush()

    # 6. Update Portfolio Active Version Pointer
    portfolio.active_published_version_id = new_published_version.id
    await db.commit()
    await db.refresh(new_published_version)

    return new_published_version


async def rollback_to_version(
    portfolio_id: uuid.UUID,
    target_version_id: uuid.UUID,
    user_id: uuid.UUID,
    db: AsyncSession,
) -> PublishedVersion:
    """Restore target publication snapshot atomically with audit linkage."""
    # 1. Row lock on Portfolio
    lock_stmt = select(Portfolio).where(Portfolio.id == portfolio_id).with_for_update()
    res = await db.execute(lock_stmt)
    portfolio = res.scalar_one_or_none()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    # 2. Fetch Target Version
    target = await db.get(PublishedVersion, target_version_id)
    if not target or target.portfolio_id != portfolio_id:
        raise HTTPException(status_code=404, detail="Target published version not found")

    # 3. Determine Next Version Number
    max_stmt = select(func.max(PublishedVersion.version_number)).where(
        PublishedVersion.portfolio_id == portfolio_id
    )
    max_res = await db.execute(max_stmt)
    max_ver = max_res.scalar() or 0
    next_ver = max_ver + 1

    # 4. Deactivate All Prior Versions
    await db.execute(
        update(PublishedVersion)
        .where(PublishedVersion.portfolio_id == portfolio_id)
        .values(is_active=False)
    )

    # 5. Create Restored Published Version
    restored_version = PublishedVersion(
        portfolio_id=portfolio_id,
        version_number=next_ver,
        snapshot_data=target.snapshot_data,
        changelog_note=f"Rollback to v{target.version_number}: {target.changelog_note or 'Previous stable release'}",
        published_by=user_id,
        is_active=True,
        restored_from_version_id=target.id,
    )
    db.add(restored_version)
    await db.flush()

    # 6. Update Portfolio Active Pointer
    portfolio.active_published_version_id = restored_version.id
    await db.commit()
    await db.refresh(restored_version)

    return restored_version
