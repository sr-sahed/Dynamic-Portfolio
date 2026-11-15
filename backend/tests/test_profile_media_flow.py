import io
import os
import uuid
import pytest
from httpx import AsyncClient
from app.core.config import settings

TEST_ADMIN_EMAIL = os.environ["ADMIN_EMAIL"]
TEST_ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]


async def get_auth_cookie(client: AsyncClient, email: str, password: str) -> dict:
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    token = res.cookies.get(settings.SESSION_COOKIE_NAME)
    return {"Cookie": f"{settings.SESSION_COOKIE_NAME}={token}"}


@pytest.mark.asyncio
async def test_logged_in_user_avatar_and_cv_workflow(client: AsyncClient):
    """
    Test that authenticated users (portfolio owners) can:
    1. Upload and update their own profile picture via POST /api/v1/admin/profile/avatar.
    2. Upload and update their own CV document via POST /api/v1/admin/profile/cv.
    3. View / download their own CV via GET /api/v1/admin/profile/cv and GET /api/v1/admin/users/{id}/cv.
    4. Ensure another user CANNOT download their CV (403 Forbidden).
    5. Save profile with contact_email="" without 422 Unprocessable Entity.
    6. Remove avatar and CV via DELETE endpoints.
    7. File type and size validations.
    """
    # Step 0: Create two tenant users using admin credentials
    admin_headers = await get_auth_cookie(client, TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD)

    uid1 = uuid.uuid4().hex[:6]
    email1 = f"dev1.{uid1}@example.com"
    pass1 = "UserPassword2026!1"
    slug1 = f"dev1-{uid1}"

    res1 = await client.post(
        "/api/v1/admin/users",
        data={
            "email": email1,
            "full_name": "Dev One",
            "password": pass1,
            "role": "portfolio_owner",
            "portfolio_slug": slug1,
            "portfolio_title": "Dev One Space",
        },
        headers=admin_headers,
    )
    assert res1.status_code == 201, res1.text
    user1_id = res1.json()["user"]["id"]

    uid2 = uuid.uuid4().hex[:6]
    email2 = f"dev2.{uid2}@example.com"
    pass2 = "UserPassword2026!2"
    slug2 = f"dev2-{uid2}"

    res2 = await client.post(
        "/api/v1/admin/users",
        data={
            "email": email2,
            "full_name": "Dev Two",
            "password": pass2,
            "role": "portfolio_owner",
            "portfolio_slug": slug2,
            "portfolio_title": "Dev Two Space",
        },
        headers=admin_headers,
    )
    assert res2.status_code == 201, res2.text
    user2_id = res2.json()["user"]["id"]

    # Step 1: Login as user 1
    client.cookies.clear()
    user1_headers = await get_auth_cookie(client, email1, pass1)

    # Step 2: Upload avatar as logged-in user 1
    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    avatar_upload_res = await client.post(
        "/api/v1/admin/profile/avatar",
        files={"file": ("my_avatar.png", io.BytesIO(fake_png), "image/png")},
        headers=user1_headers,
    )
    assert avatar_upload_res.status_code == 200, avatar_upload_res.text
    avatar_data = avatar_upload_res.json()
    assert avatar_data["avatar_url"] is not None
    assert avatar_data["avatar_media_id"] is not None
    assert "/uploads/" in avatar_data["avatar_url"]

    # Step 3: Upload CV as logged-in user 1
    fake_pdf = b"%PDF-1.4\n1 0 obj\n<< /Title (Dev One CV) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
    cv_upload_res = await client.post(
        "/api/v1/admin/profile/cv",
        files={"file": ("Dev_One_Resume.pdf", io.BytesIO(fake_pdf), "application/pdf")},
        headers=user1_headers,
    )
    assert cv_upload_res.status_code == 200, cv_upload_res.text
    cv_data = cv_upload_res.json()
    assert cv_data["cv_url"] is not None
    assert cv_data["cv_media_id"] is not None
    assert cv_data["cv_filename"] == "Dev_One_Resume.pdf"

    # Step 4: Verify profile fetch contains both files
    profile_res = await client.get("/api/v1/admin/profile", headers=user1_headers)
    assert profile_res.status_code == 200
    profile = profile_res.json()
    assert profile["avatar_url"] == avatar_data["avatar_url"]
    assert profile["cv_url"] == cv_data["cv_url"]
    assert profile["cv_filename"] == "Dev_One_Resume.pdf"

    # Step 5: User 1 views/downloads their own CV via /profile/cv
    own_cv_res = await client.get("/api/v1/admin/profile/cv", headers=user1_headers)
    assert own_cv_res.status_code == 200
    assert own_cv_res.headers.get("content-type") == "application/pdf"
    assert own_cv_res.headers.get("x-content-type-options") == "nosniff"
    assert b"%PDF-1.4" in own_cv_res.content

    # User 1 also views CV via /users/{user1_id}/cv
    own_user_cv_res = await client.get(f"/api/v1/admin/users/{user1_id}/cv", headers=user1_headers)
    assert own_user_cv_res.status_code == 200

    # Step 6: User 2 logs in and attempts to access User 1's CV -> MUST be 403 Forbidden
    client.cookies.clear()
    user2_headers = await get_auth_cookie(client, email2, pass2)

    cross_cv_res = await client.get(f"/api/v1/admin/users/{user1_id}/cv", headers=user2_headers)
    assert cross_cv_res.status_code == 403, f"Expected 403 Forbidden for cross-user CV access, got: {cross_cv_res.status_code}"

    # Step 7: Saving profile with empty contact_email="" succeeds without 422
    update_res = await client.put(
        "/api/v1/admin/profile",
        json={
            "full_name": "Dev One Updated",
            "headline": "Senior Platform Engineer",
            "contact_email": "",  # Empty string should be converted to None by validator
            "bio_markdown": "# About Dev One\nPassionate about cloud architecture.",
        },
        headers=user1_headers,
    )
    assert update_res.status_code == 200, f"Expected 200 OK, got: {update_res.status_code} - {update_res.text}"
    updated_profile = update_res.json()
    assert updated_profile["full_name"] == "Dev One Updated"
    assert updated_profile["contact_email"] is None
    # Verify avatar and CV were not cleared
    assert updated_profile["avatar_url"] == avatar_data["avatar_url"]
    assert updated_profile["cv_url"] == cv_data["cv_url"]

    # Step 8: User 1 deletes avatar
    del_avatar_res = await client.delete("/api/v1/admin/profile/avatar", headers=user1_headers)
    assert del_avatar_res.status_code == 200
    assert del_avatar_res.json()["avatar_url"] is None

    # Step 9: User 1 deletes CV
    del_cv_res = await client.delete("/api/v1/admin/profile/cv", headers=user1_headers)
    assert del_cv_res.status_code == 200
    assert del_cv_res.json()["cv_url"] is None
    assert del_cv_res.json()["cv_filename"] is None

    # Step 10: Validation tests - reject invalid file types
    # A text file pretending to be an avatar
    invalid_avatar = io.BytesIO(b"Hello I am text")
    bad_avatar_res = await client.post(
        "/api/v1/admin/profile/avatar",
        files={"file": ("fake.txt", invalid_avatar, "text/plain")},
        headers=user1_headers,
    )
    assert bad_avatar_res.status_code == 400

    # A text file pretending to be a CV
    invalid_cv = io.BytesIO(b"Not a real PDF document")
    bad_cv_res = await client.post(
        "/api/v1/admin/profile/cv",
        files={"file": ("fake_cv.txt", invalid_cv, "text/plain")},
        headers=user1_headers,
    )
    assert bad_cv_res.status_code == 400
