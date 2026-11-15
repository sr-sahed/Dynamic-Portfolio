import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.theme import Theme
from app.schemas.presentation import (
    ThemeCreate,
    ThemeResponse,
    ThemeUpdate,
)

router = APIRouter(prefix="/themes", tags=["Admin - Themes & Design Tokens"])

PRESET_THEMES = [
    {
        "name": "Cyber Dark",
        "is_active": True,
        "tokens": {
            "mode": "dark",
            "bg_primary": "#0B0F17",
            "bg_secondary": "#111827",
            "card_bg": "#131D31",
            "text_primary": "#F9FAFB",
            "text_secondary": "#94A3B8",
            "accent": "#3B82F6",
            "accent_hover": "#2563EB",
            "border": "#1E293B",
            "font_sans": "Inter, sans-serif",
            "font_mono": "JetBrains Mono, monospace",
            "radius": "0.75rem",
            "badge": "bg-blue-950/60 text-blue-300 border-blue-800/60",
        },
    },
    {
        "name": "Synthwave Sunset",
        "is_active": False,
        "tokens": {
            "mode": "dark",
            "bg_primary": "#12072B",
            "bg_secondary": "#1E0B38",
            "card_bg": "#2A114E",
            "text_primary": "#FDF2F8",
            "text_secondary": "#F472B6",
            "accent": "#EC4899",
            "accent_hover": "#F43F5E",
            "border": "#4A1856",
            "font_sans": "Inter, sans-serif",
            "font_mono": "JetBrains Mono, monospace",
            "radius": "0.75rem",
            "badge": "bg-pink-950/60 text-pink-300 border-pink-800/60",
        },
    },
    {
        "name": "Pure Noir (B&W)",
        "is_active": False,
        "tokens": {
            "mode": "dark",
            "bg_primary": "#000000",
            "bg_secondary": "#0A0A0A",
            "card_bg": "#121212",
            "text_primary": "#FFFFFF",
            "text_secondary": "#A3A3A3",
            "accent": "#FFFFFF",
            "accent_hover": "#E5E5E5",
            "border": "#262626",
            "font_sans": "Inter, sans-serif",
            "font_mono": "JetBrains Mono, monospace",
            "radius": "0.5rem",
            "badge": "bg-zinc-900 text-white border-zinc-700",
        },
    },
    {
        "name": "Emerald Terminal",
        "is_active": False,
        "tokens": {
            "mode": "dark",
            "bg_primary": "#041510",
            "bg_secondary": "#082019",
            "card_bg": "#0D2C23",
            "text_primary": "#ECFDF5",
            "text_secondary": "#6EE7B7",
            "accent": "#10B981",
            "accent_hover": "#059669",
            "border": "#134E39",
            "font_sans": "JetBrains Mono, monospace",
            "font_mono": "JetBrains Mono, monospace",
            "radius": "0.375rem",
            "badge": "bg-emerald-950/60 text-emerald-300 border-emerald-800/60",
        },
    },
    {
        "name": "Violet Twilight",
        "is_active": False,
        "tokens": {
            "mode": "dark",
            "bg_primary": "#0D0A1A",
            "bg_secondary": "#17122C",
            "card_bg": "#201A3D",
            "text_primary": "#FAF5FF",
            "text_secondary": "#C084FC",
            "accent": "#8B5CF6",
            "accent_hover": "#7C3AED",
            "border": "#3B2D71",
            "font_sans": "Inter, sans-serif",
            "font_mono": "JetBrains Mono, monospace",
            "radius": "1rem",
            "badge": "bg-purple-950/60 text-purple-300 border-purple-800/60",
        },
    },
]


async def ensure_default_themes(portfolio_id: uuid.UUID, db: AsyncSession):
    """Seed initial curated presets if missing."""
    stmt = select(Theme).where(Theme.portfolio_id == portfolio_id)
    res = await db.execute(stmt)
    existing_themes = res.scalars().all()
    existing_names = {t.name for t in existing_themes}
    has_active = any(t.is_active for t in existing_themes)

    new_themes = []
    for p in PRESET_THEMES:
        if p["name"] not in existing_names:
            new_themes.append(
                Theme(
                    portfolio_id=portfolio_id,
                    name=p["name"],
                    is_active=False if has_active else p["is_active"],
                    tokens=p["tokens"],
                )
            )

    if new_themes:
        db.add_all(new_themes)
        await db.commit()


@router.get("", response_model=List[ThemeResponse])
async def list_themes(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all available design themes for the active portfolio."""
    await ensure_default_themes(context.portfolio.id, db)

    stmt = (
        select(Theme)
        .where(Theme.portfolio_id == context.portfolio.id)
        .order_by(Theme.created_at.asc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("", response_model=ThemeResponse, status_code=status.HTTP_201_CREATED)
async def create_theme(
    payload: ThemeCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create a new custom design theme."""
    if payload.is_active:
        # Deactivate existing active themes
        await db.execute(
            update(Theme)
            .where(Theme.portfolio_id == context.portfolio.id)
            .values(is_active=False)
        )

    theme = Theme(
        portfolio_id=context.portfolio.id,
        name=payload.name,
        tokens=payload.tokens,
        is_active=payload.is_active,
    )
    db.add(theme)
    await bump_draft_version(context.portfolio, db)
    await db.commit()
    await db.refresh(theme)
    return theme


@router.put("/{theme_id}", response_model=ThemeResponse)
async def update_theme(
    theme_id: uuid.UUID,
    payload: ThemeUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update design tokens or theme name."""
    theme = await db.get(Theme, theme_id)
    if not theme or theme.portfolio_id != context.portfolio.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Theme not found",
        )

    if payload.name is not None:
        theme.name = payload.name
    if payload.tokens is not None:
        theme.tokens = payload.tokens

    await bump_draft_version(context.portfolio, db)
    await db.commit()
    await db.refresh(theme)
    return theme


@router.post("/{theme_id}/activate", response_model=ThemeResponse)
async def activate_theme(
    theme_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Activate the specified theme as the default presentation style."""
    theme = await db.get(Theme, theme_id)
    if not theme or theme.portfolio_id != context.portfolio.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Theme not found",
        )

    # Deactivate all others
    await db.execute(
        update(Theme)
        .where(Theme.portfolio_id == context.portfolio.id)
        .values(is_active=False)
    )

    theme.is_active = True
    await bump_draft_version(context.portfolio, db)
    await db.commit()
    await db.refresh(theme)
    return theme


@router.delete("/{theme_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_theme(
    theme_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete a custom theme (cannot delete active theme)."""
    theme = await db.get(Theme, theme_id)
    if not theme or theme.portfolio_id != context.portfolio.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Theme not found",
        )

    if theme.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete the currently active theme. Activate another theme first.",
        )

    await db.delete(theme)
    await bump_draft_version(context.portfolio, db)
    await db.commit()
