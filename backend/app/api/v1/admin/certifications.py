import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import PortfolioContext, get_active_portfolio_context
from app.api.v1.admin.helpers import bump_draft_version
from app.core.database import get_db_session
from app.models.content import Certification
from app.models.media import MediaAsset
from app.schemas.content import (
    CertificationCreate,
    CertificationResponse,
    CertificationUpdate,
    ReorderItemsRequest,
)
from app.services.media import get_public_url

router = APIRouter(prefix="/certifications", tags=["Admin - Certifications"])


def format_cert_response(cert: Certification, badge_asset: MediaAsset = None) -> CertificationResponse:
    badge_url = get_public_url(badge_asset.storage_key) if badge_asset else (
        get_public_url(cert.badge_media.storage_key) if cert.badge_media else None
    )
    derived_year = cert.issue_year or (cert.issue_date.year if cert.issue_date else None)
    return CertificationResponse(
        id=cert.id,
        portfolio_id=cert.portfolio_id,
        name=cert.name,
        issuing_organization=cert.issuing_organization,
        issue_year=derived_year,
        issue_date=cert.issue_date,
        expiry_date=cert.expiry_date,
        credential_id=cert.credential_id,
        credential_url=cert.credential_url,
        badge_media_id=cert.badge_media_id,
        badge_media_url=badge_url,
        sort_order=cert.sort_order,
    )


@router.get("", response_model=List[CertificationResponse])
async def list_certifications(
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """List all certifications."""
    stmt = (
        select(Certification)
        .where(Certification.portfolio_id == context.portfolio.id)
        .order_by(Certification.sort_order.asc(), Certification.created_at.desc())
    )
    res = await db.execute(stmt)
    certs = res.scalars().all()
    result = []
    for c in certs:
        badge = await db.get(MediaAsset, c.badge_media_id) if c.badge_media_id else None
        result.append(format_cert_response(c, badge))
    return result


@router.post("", response_model=CertificationResponse, status_code=status.HTTP_201_CREATED)
async def create_certification(
    payload: CertificationCreate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Create certification entry."""
    if payload.badge_media_id:
        badge = await db.get(MediaAsset, payload.badge_media_id)
        if not badge or badge.portfolio_id != context.portfolio.id:
            raise HTTPException(status_code=400, detail="Invalid badge media asset ID")

    issue_year = payload.issue_year or (payload.issue_date.year if payload.issue_date else None)
    issue_date = payload.issue_date
    if issue_year and not issue_date:
        import datetime
        issue_date = datetime.date(issue_year, 1, 1)

    cert = Certification(
        portfolio_id=context.portfolio.id,
        name=payload.name,
        issuing_organization=payload.issuing_organization,
        issue_year=issue_year,
        issue_date=issue_date,
        expiry_date=payload.expiry_date,
        credential_id=payload.credential_id,
        credential_url=payload.credential_url,
        badge_media_id=payload.badge_media_id,
        sort_order=payload.sort_order,
    )
    db.add(cert)
    await db.commit()
    await db.refresh(cert)

    await bump_draft_version(context.portfolio, db)
    badge = await db.get(MediaAsset, cert.badge_media_id) if cert.badge_media_id else None
    return format_cert_response(cert, badge)


@router.put("/{cert_id}", response_model=CertificationResponse)
async def update_certification(
    cert_id: uuid.UUID,
    payload: CertificationUpdate,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Update certification entry."""
    cert = await db.get(Certification, cert_id)
    if not cert or cert.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification not found")

    if payload.badge_media_id is not None:
        if payload.badge_media_id:
            badge = await db.get(MediaAsset, payload.badge_media_id)
            if not badge or badge.portfolio_id != context.portfolio.id:
                raise HTTPException(status_code=400, detail="Invalid badge media asset ID")
        cert.badge_media_id = payload.badge_media_id

    if payload.name is not None:
        cert.name = payload.name
    if payload.issuing_organization is not None:
        cert.issuing_organization = payload.issuing_organization
    if payload.issue_year is not None:
        cert.issue_year = payload.issue_year
        if not cert.issue_date:
            import datetime
            cert.issue_date = datetime.date(payload.issue_year, 1, 1)
    if payload.issue_date is not None:
        cert.issue_date = payload.issue_date
        if cert.issue_date and not cert.issue_year:
            cert.issue_year = cert.issue_date.year
    if payload.expiry_date is not None:
        cert.expiry_date = payload.expiry_date
    if payload.credential_id is not None:
        cert.credential_id = payload.credential_id
    if payload.credential_url is not None:
        cert.credential_url = payload.credential_url
    if payload.sort_order is not None:
        cert.sort_order = payload.sort_order

    db.add(cert)
    await db.commit()
    await db.refresh(cert)

    await bump_draft_version(context.portfolio, db)
    badge = await db.get(MediaAsset, cert.badge_media_id) if cert.badge_media_id else None
    return format_cert_response(cert, badge)


@router.delete("/{cert_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_certification(
    cert_id: uuid.UUID,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Delete certification."""
    cert = await db.get(Certification, cert_id)
    if not cert or cert.portfolio_id != context.portfolio.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification not found")

    await db.delete(cert)
    await db.commit()
    await bump_draft_version(context.portfolio, db)


@router.put("/reorder/batch", status_code=status.HTTP_200_OK)
async def reorder_certifications(
    payload: ReorderItemsRequest,
    context: PortfolioContext = Depends(get_active_portfolio_context),
    db: AsyncSession = Depends(get_db_session),
):
    """Batch reorder certifications."""
    for index, item_id in enumerate(payload.ordered_ids):
        cert = await db.get(Certification, item_id)
        if cert and cert.portfolio_id == context.portfolio.id:
            cert.sort_order = index
            db.add(cert)

    await db.commit()
    await bump_draft_version(context.portfolio, db)
    return {"message": "Certifications reordered successfully"}
