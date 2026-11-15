import io
import os
import uuid
import pytest
from httpx import AsyncClient
from app.core.config import settings

TEST_ADMIN_EMAIL = os.environ["ADMIN_EMAIL"]
TEST_ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]


async def get_admin_auth_cookie(client: AsyncClient) -> dict:
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    assert res.status_code == 200
    token = res.cookies.get(settings.SESSION_COOKIE_NAME)
    return {"Cookie": f"{settings.SESSION_COOKIE_NAME}={token}"}


@pytest.mark.asyncio
async def test_user_provisioning_with_avatar_and_cv(client: AsyncClient):
    """Test provisioning a user with profile image and CV PDF uploads."""
    headers = await get_admin_auth_cookie(client)

    # 1. Prepare valid image and PDF bytes
    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    fake_pdf = b"%PDF-1.4\n1 0 obj\n<< /Title (Test CV) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"

    uid = uuid.uuid4().hex[:6]
    user_email = f"alex.{uid}@example.com"
    user_slug = f"alex-{uid}"

    data = {
        "email": user_email,
        "full_name": "Alex Creator",
        "password": "SecurePassword2026!",
        "role": "portfolio_owner",
        "portfolio_slug": user_slug,
        "portfolio_title": "Alex's Innovative Portfolio",
        "headline": "Lead Systems Architect & Security Specialist",
    }
    files = {
        "avatar_file": ("alex_avatar.png", io.BytesIO(fake_png), "image/png"),
        "cv_file": ("Alex_Creator_Resume.pdf", io.BytesIO(fake_pdf), "application/pdf"),
    }

    create_res = await client.post(
        "/api/v1/admin/users",
        data=data,
        files=files,
        headers=headers,
    )
    assert create_res.status_code == 201, create_res.text
    created_user = create_res.json()
    assert created_user["user"]["email"] == user_email
    assert created_user["portfolio"]["slug"] == user_slug
    user_id = created_user["user"]["id"]

    # 2. Verify user details & profile summary
    detail_res = await client.get(f"/api/v1/admin/users/{user_id}", headers=headers)
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["profile"] is not None
    assert detail["profile"]["avatar_url"] is not None
    assert detail["profile"]["cv_url"] is not None
    assert detail["profile"]["cv_filename"] == "Alex_Creator_Resume.pdf"
    assert detail["profile"]["headline"] == "Lead Systems Architect & Security Specialist"

    # 3. Verify authorized CV download
    cv_download_res = await client.get(f"/api/v1/admin/users/{user_id}/cv", headers=headers)
    assert cv_download_res.status_code == 200
    assert cv_download_res.headers.get("content-type") == "application/pdf"
    assert cv_download_res.headers.get("x-content-type-options") == "nosniff"
    assert fake_pdf in cv_download_res.content

    # 4. Verify unauthorized CV download is blocked when no session cookie is provided
    client.cookies.clear()
    unauth_res = await client.get(f"/api/v1/admin/users/{user_id}/cv")
    assert unauth_res.status_code == 401

    # Restore admin authentication
    headers = await get_admin_auth_cookie(client)

    # 5. Edit user: replace avatar and remove CV
    new_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x02\x00\x00\x00\x02\x08\x06\x00\x00\x00"
    edit_data = {
        "full_name": "Alexander Creator, Ph.D.",
        "headline": "Distinguished Principal Architect",
        "remove_cv": "true",
    }
    edit_files = {
        "avatar_file": ("alex_updated.png", io.BytesIO(new_png), "image/png"),
    }
    edit_res = await client.patch(
        f"/api/v1/admin/users/{user_id}",
        data=edit_data,
        files=edit_files,
        headers=headers,
    )
    assert edit_res.status_code == 200
    updated_user = edit_res.json()
    assert updated_user["full_name"] == "Alexander Creator, Ph.D."
    assert updated_user["profile"]["headline"] == "Distinguished Principal Architect"
    assert updated_user["profile"]["cv_media_id"] is None
    assert updated_user["profile"]["cv_url"] is None

    # 6. Verify CV download now returns 404
    cv_removed_res = await client.get(f"/api/v1/admin/users/{user_id}/cv", headers=headers)
    assert cv_removed_res.status_code == 404

    # Clean up test user
    del_res = await client.delete(f"/api/v1/admin/users/{user_id}", headers=headers)
    assert del_res.status_code == 204


@pytest.mark.asyncio
async def test_file_security_and_validation_rejections(client: AsyncClient):
    """Test security checks: fake PDF, malicious scripts, disallowed extensions."""
    headers = await get_admin_auth_cookie(client)

    # 1. Fake PDF signature rejection
    uid = uuid.uuid4().hex[:6]
    fake_pdf_data = {
        "email": f"fake.pdf.{uid}@example.com",
        "full_name": "Fake PDF User",
        "password": "SecurePassword2026!",
        "role": "portfolio_owner",
        "portfolio_slug": f"fake-pdf-{uid}",
    }
    # Plain text claiming to be PDF
    fake_pdf_files = {
        "cv_file": ("resume.pdf", io.BytesIO(b"Not a real PDF! Just text."), "application/pdf"),
    }
    bad_pdf_res = await client.post(
        "/api/v1/admin/users",
        data=fake_pdf_data,
        files=fake_pdf_files,
        headers=headers,
    )
    assert bad_pdf_res.status_code == 400
    assert "Invalid PDF file" in bad_pdf_res.json()["detail"]

    # 2. Malicious script file rejection in avatar
    uid2 = uuid.uuid4().hex[:6]
    malicious_files = {
        "avatar_file": ("avatar.php", io.BytesIO(b"<?php system($_GET['cmd']); ?>"), "application/x-php"),
    }
    bad_avatar_res = await client.post(
        "/api/v1/admin/users",
        data={
            "email": f"hacker.{uid2}@example.com",
            "full_name": "Hacker",
            "password": "SecurePassword2026!",
            "role": "portfolio_owner",
            "portfolio_slug": f"hacker-{uid2}",
        },
        files=malicious_files,
        headers=headers,
    )
    assert bad_avatar_res.status_code == 400
    assert "forbidden" in bad_avatar_res.json()["detail"].lower()

    # 3. SVG with embedded XSS script rejection
    uid3 = uuid.uuid4().hex[:6]
    bad_svg = b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert('xss')</script></svg>"
    bad_svg_files = {
        "avatar_file": ("avatar.svg", io.BytesIO(bad_svg), "image/svg+xml"),
    }
    bad_svg_res = await client.post(
        "/api/v1/admin/users",
        data={
            "email": f"svg.xss.{uid3}@example.com",
            "full_name": "SVG XSS",
            "password": "SecurePassword2026!",
            "role": "portfolio_owner",
            "portfolio_slug": f"svg-xss-{uid3}",
        },
        files=bad_svg_files,
        headers=headers,
    )
    assert bad_svg_res.status_code == 400
    assert "malicious" in bad_svg_res.json()["detail"].lower()
