import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import BlogPost
from app.models.media import MediaAsset
from app.schemas.content import (
    BlogPostCreate,
    BlogPostResponse,
    BlogPostUpdate,
    ReorderItemsRequest,
)
from app.services.media import get_public_url

router = APIRouter(prefix="/blog", tags=["Admin - Blog & Articles"])


def format_blog_response(post: BlogPost, cover_asset: MediaAsset = None) -> BlogPostResponse:
    cover_url = get_public_url(cover_asset.storage_key) if cover_asset else (
        get_public_url(post.cover_image.storage_key) if post.cover_image else None
    )
    return BlogPostResponse(
        id=post.id,
        portfolio_id=post.portfolio_id,
        slug=post.slug,
        title=post.title,
        summary=post.summary,
        content_markdown=post.content_markdown,
        cover_media_id=post.cover_media_id,
        cover_image_url=cover_url,
        tags=post.tags or [],
        reading_time_minutes=post.reading_time_minutes,
        published_at=post.published_at,
        is_published=post.is_published,
        sort_order=post.sort_order,
        created_at=post.created_at,
        updated_at=post.updated_at,
    )


@router.get("", response_model=List[BlogPostResponse])
async def list_blog_posts(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all blog posts in active portfolio."""
    stmt = (
        select(BlogPost)
        .where(BlogPost.portfolio_id == context.portfolio.id)
        .order_by(BlogPost.sort_order.asc(), BlogPost.created_at.desc())
    )
    res = await db.execute(stmt)
    posts = res.scalars().all()

    # Preload media assets
    media_ids = [p.cover_media_id for p in posts if p.cover_media_id]
    media_map = {}
    if media_ids:
        media_stmt = select(MediaAsset).where(MediaAsset.id.in_(media_ids))
        m_res = await db.execute(media_stmt)
        media_map = {m.id: m for m in m_res.scalars().all()}

    return [format_blog_response(p, media_map.get(p.cover_media_id)) for p in posts]


@router.post("", response_model=BlogPostResponse, status_code=status.HTTP_201_CREATED)
async def create_blog_post(
    payload: BlogPostCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create a new blog post."""
    # Check slug uniqueness within portfolio
    stmt = select(BlogPost).where(
        BlogPost.portfolio_id == context.portfolio.id,
        BlogPost.slug == payload.slug.strip().lower(),
    )
    res = await db.execute(stmt)
    if res.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A blog post with slug '{payload.slug}' already exists",
        )

    post = BlogPost(
        portfolio_id=context.portfolio.id,
        slug=payload.slug.strip().lower(),
        title=payload.title,
        summary=payload.summary,
        content_markdown=payload.content_markdown,
        cover_media_id=payload.cover_media_id,
        tags=payload.tags,
        reading_time_minutes=payload.reading_time_minutes,
        published_at=payload.published_at,
        is_published=payload.is_published,
        sort_order=payload.sort_order,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)

    await bump_draft_version(context.portfolio, db)
    cover = await db.get(MediaAsset, post.cover_media_id) if post.cover_media_id else None
    return format_blog_response(post, cover)


@router.put("/{post_id}", response_model=BlogPostResponse)
async def update_blog_post(
    post_id: uuid.UUID,
    payload: BlogPostUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update an existing blog post."""
    post = await db.get(BlogPost, post_id)
    if not post or post.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Blog post not found")

    if payload.slug is not None:
        new_slug = payload.slug.strip().lower()
        if new_slug != post.slug:
            stmt = select(BlogPost).where(
                BlogPost.portfolio_id == context.portfolio.id,
                BlogPost.slug == new_slug,
            )
            res = await db.execute(stmt)
            if res.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"A blog post with slug '{new_slug}' already exists",
                )
            post.slug = new_slug

    if payload.title is not None:
        post.title = payload.title
    if payload.summary is not None:
        post.summary = payload.summary
    if payload.content_markdown is not None:
        post.content_markdown = payload.content_markdown
    if payload.cover_media_id is not None:
        post.cover_media_id = payload.cover_media_id
    if payload.tags is not None:
        post.tags = payload.tags
    if payload.reading_time_minutes is not None:
        post.reading_time_minutes = payload.reading_time_minutes
    if payload.published_at is not None:
        post.published_at = payload.published_at
    if payload.is_published is not None:
        post.is_published = payload.is_published
    if payload.sort_order is not None:
        post.sort_order = payload.sort_order

    db.add(post)
    await db.commit()
    await db.refresh(post)

    await bump_draft_version(context.portfolio, db)
    cover = await db.get(MediaAsset, post.cover_media_id) if post.cover_media_id else None
    return format_blog_response(post, cover)


@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_blog_post(
    post_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete a blog post."""
    post = await db.get(BlogPost, post_id)
    if not post or post.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Blog post not found")

    await db.delete(post)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_blog_posts(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder blog posts."""
    for index, item_id in enumerate(payload.ordered_ids):
        post = await db.get(BlogPost, item_id)
        if post and post.portfolio_id == context.portfolio.id:
            post.sort_order = index
            db.add(post)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Blog posts reordered successfully"}
