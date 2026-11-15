import argparse
import asyncio
import os
import sys
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.core.security import get_password_hash
from app.models.auth import User, UserRole
from app.models.portfolio import Portfolio
from app.models.profile import Profile
from app.models.sections import Section, SectionType
from app.models.theme import Theme

DEFAULT_EMAIL = os.getenv("ADMIN_EMAIL", "")
DEFAULT_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
DEFAULT_NAME = os.getenv("ADMIN_NAME", "Portfolio Owner")


async def seed(email: str, password: str, full_name: str):
    """Seed initial administrator, default portfolio, initial profile, sections, and theme."""
    print(f"🚀 Seeding SR Portfolio OS owner account: {email}...")

    async with AsyncSessionLocal() as session:
        # 1. User Account
        stmt = select(User).where(User.email == email.lower())
        res = await session.execute(stmt)
        user = res.scalar_one_or_none()

        if user:
            print(f"ℹ️ User {email} already exists. Updating credentials and role...")
            user.hashed_password = get_password_hash(password)
            user.full_name = full_name
            user.is_active = True
            user.is_superuser = True
            user.role = UserRole.SUPERADMIN
            if not user.token_version:
                user.token_version = 1
        else:
            print(f"✨ Creating owner user: {full_name} ({email})")
            user = User(
                email=email.lower(),
                hashed_password=get_password_hash(password),
                full_name=full_name,
                is_active=True,
                is_superuser=True,
                role=UserRole.SUPERADMIN,
                token_version=1,
            )
            session.add(user)
            await session.flush()

        # 2. Portfolio Entity
        port_stmt = select(Portfolio).where(Portfolio.owner_id == user.id)
        port_res = await session.execute(port_stmt)
        portfolio = port_res.scalars().first()

        if not portfolio:
            print("✨ Creating default portfolio: sahed")
            portfolio = Portfolio(
                owner_id=user.id,
                slug="sahed",
                title=f"{full_name}'s Portfolio",
                is_default=True,
                draft_version=1,
            )
            session.add(portfolio)
            await session.flush()
        else:
            print(f"ℹ️ Portfolio already exists: {portfolio.slug}")

        # 3. Profile & Bio
        prof_stmt = select(Profile).where(Profile.portfolio_id == portfolio.id)
        prof_res = await session.execute(prof_stmt)
        profile = prof_res.scalar_one_or_none()

        if not profile:
            print("✨ Initializing default Profile & Biography")
            profile = Profile(
                portfolio_id=portfolio.id,
                full_name=full_name,
                headline="Computer Science Student | AI Enthusiast | Future Tech Innovator",
                sub_headline="Building intelligent systems, high-concurrency architectures, and secure applications.",
                bio_markdown="Passionate computer science scholar and software engineer focused on Artificial Intelligence, Machine Learning, Cybersecurity, and Modern Full-Stack Web Architecture.",
                location="Bangladesh",
                contact_email=email,
                social_links=[
                    {"platform": "github", "url": "https://github.com/sr-sahed", "label": "GitHub"},
                    {"platform": "linkedin", "url": "https://linkedin.com/in/sr-sahed", "label": "LinkedIn"},
                ],
                meta_keywords="S. R. Sahed, AI Developer, Computer Science, Cybersecurity, Portfolio",
                meta_description="S. R. Sahed - Computer Science Student, AI Enthusiast, and Future Tech Innovator.",
            )
            session.add(profile)

        # 4. Section Registry Initial Seed
        sec_stmt = select(Section).where(Section.portfolio_id == portfolio.id)
        existing_sections = (await session.execute(sec_stmt)).scalars().all()
        existing_types = {s.section_type for s in existing_sections}

        default_sections = [
            (SectionType.HERO, "Welcome", "Introduction & Headline", 1, "split"),
            (SectionType.ABOUT, "About Me", "Academic and Engineering Journey", 2, "default"),
            (SectionType.SKILLS, "Technical Expertise", "Languages, Frameworks, and Tools", 3, "grouped_categories"),
            (SectionType.PROJECTS, "Featured Work", "Key Software Engineering & AI Projects", 4, "featured_grid"),
            (SectionType.EXPERIENCE, "Experience", "Career & Research Appointments", 5, "timeline"),
            (SectionType.EDUCATION, "Education", "Academic Degrees and Achievements", 6, "timeline"),
            (SectionType.RESEARCH, "Research", "Areas of Focus and Scholarly Inquiries", 7, "default"),
            (SectionType.PUBLICATIONS, "Publications", "Peer-Reviewed Papers & Preprints", 8, "default"),
            (SectionType.CERTIFICATIONS, "Certifications", "Verified Industry & Academic Credentials", 9, "default"),
            (SectionType.ACHIEVEMENTS, "Achievements & Honors", "Competitions, Awards, & Recognitions", 10, "default"),
            (SectionType.CONTACT, "Get in Touch", "Direct Inquiries and Collaboration", 11, "default"),
        ]

        for sec_type, title, subtitle, sort_order, layout_variant in default_sections:
            if sec_type not in existing_types:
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
                session.add(sec)

        # 5. Theme Seed
        theme_stmt = select(Theme).where(Theme.portfolio_id == portfolio.id)
        theme_res = await session.execute(theme_stmt)
        theme = theme_res.scalars().first()

        if not theme:
            print("✨ Seeding approved design theme: Obsidian Slate")
            theme = Theme(
                portfolio_id=portfolio.id,
                name="Obsidian Slate",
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
            session.add(theme)

        await session.commit()
        print("✅ Seeding completed successfully!")
        print(f"👉 Owner Email: {email}")
        print(f"👉 Default Password: {password}")


def main():
    parser = argparse.ArgumentParser(description="Seed initial SR Portfolio OS owner account.")
    parser.add_argument("--email", default=DEFAULT_EMAIL, help="Admin owner email")
    parser.add_argument("--password", default=DEFAULT_PASSWORD, help="Admin owner password")
    parser.add_argument("--name", default=DEFAULT_NAME, help="Admin owner full name")
    args = parser.parse_args()

    if not args.email:
        print("❌ Error: Admin email is required. Set ADMIN_EMAIL env var or pass --email.")
        sys.exit(1)
    if not args.password:
        print("❌ Error: Admin password is required. Set ADMIN_PASSWORD env var or pass --password.")
        sys.exit(1)

    asyncio.run(seed(args.email, args.password, args.name))


if __name__ == "__main__":
    main()
