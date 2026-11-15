import io
import os
import pytest
from httpx import AsyncClient
from app.core.config import settings

TEST_EMAIL = os.environ["ADMIN_EMAIL"]
TEST_PASSWORD = os.environ["ADMIN_PASSWORD"]


async def get_auth_cookie(client: AsyncClient) -> dict:
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD},
    )
    assert login_res.status_code == 200
    token = login_res.cookies.get(settings.SESSION_COOKIE_NAME)
    return {"Cookie": f"{settings.SESSION_COOKIE_NAME}={token}"}


@pytest.mark.asyncio
async def test_media_upload_and_validation(client: AsyncClient):
    """Test media upload with allowed MIME and rejection of disallowed MIME."""
    headers = await get_auth_cookie(client)

    # 1. Upload valid PNG image
    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    files = {"file": ("test_avatar.png", io.BytesIO(fake_png), "image/png")}
    data = {"alt_text": "Owner Profile Photo"}

    upload_res = await client.post(
        "/api/v1/admin/media/upload",
        files=files,
        data=data,
        headers=headers,
    )
    assert upload_res.status_code == 201
    media_data = upload_res.json()
    assert media_data["mime_type"] == "image/png"
    assert "/uploads/" in media_data["url"]
    media_id = media_data["id"]

    # 2. List media assets
    list_res = await client.get("/api/v1/admin/media", headers=headers)
    assert list_res.status_code == 200
    assets = list_res.json()
    assert any(a["id"] == media_id for a in assets)

    # 3. Reject invalid executable / text file
    invalid_files = {"file": ("script.sh", io.BytesIO(b"#!/bin/bash\necho hello"), "text/x-shellscript")}
    bad_res = await client.post(
        "/api/v1/admin/media/upload",
        files=invalid_files,
        headers=headers,
    )
    assert bad_res.status_code == 400
    assert "Unsupported file type" in bad_res.json()["detail"]

    # 4. Delete media asset
    del_res = await client.delete(f"/api/v1/admin/media/{media_id}", headers=headers)
    assert del_res.status_code == 204
