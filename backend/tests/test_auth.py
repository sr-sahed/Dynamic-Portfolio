import os
import pytest
from httpx import AsyncClient
from app.core.config import settings

TEST_EMAIL = os.environ["ADMIN_EMAIL"]
TEST_PASSWORD = os.environ["ADMIN_PASSWORD"]


@pytest.mark.asyncio
async def test_owner_login_success(client: AsyncClient):
    """Test successful owner login sets HttpOnly session cookie and returns portfolio context."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == TEST_EMAIL
    assert data["portfolio"]["slug"] == "sahed"

    # Verify session cookie was set in headers
    cookie = response.cookies.get(settings.SESSION_COOKIE_NAME)
    assert cookie is not None


@pytest.mark.asyncio
async def test_owner_login_invalid_password(client: AsyncClient):
    """Test login failure when incorrect password is provided."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": TEST_EMAIL, "password": "WrongPassword999!"},
    )
    assert response.status_code == 401
    data = response.json()
    assert data["detail"] == "Invalid email or password"


@pytest.mark.asyncio
async def test_owner_login_nonexistent_email(client: AsyncClient):
    """Test login failure when unknown email is provided."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "nonexistent@example.com", "password": "RandomPassword123!"},
    )
    assert response.status_code == 401
    data = response.json()
    assert data["detail"] == "Invalid email or password"


@pytest.mark.asyncio
async def test_auth_me_with_cookie(client: AsyncClient):
    """Test session verification via session cookie."""
    # 1. Login first to get cookie
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD},
    )
    assert login_res.status_code == 200
    token = login_res.cookies.get(settings.SESSION_COOKIE_NAME)

    # 2. Call /api/v1/auth/me with Cookie header
    me_res = await client.get(
        "/api/v1/auth/me",
        headers={"Cookie": f"{settings.SESSION_COOKIE_NAME}={token}"},
    )
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["user"]["email"] == TEST_EMAIL
    assert me_data["portfolio"]["slug"] == "sahed"


@pytest.mark.asyncio
async def test_auth_me_with_bearer_token(client: AsyncClient):
    """Test session verification via Bearer token header."""
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD},
    )
    token = login_res.cookies.get(settings.SESSION_COOKIE_NAME)

    me_res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["user"]["email"] == TEST_EMAIL


@pytest.mark.asyncio
async def test_auth_me_unauthorized(client: AsyncClient):
    """Test /api/v1/auth/me denies unauthenticated access."""
    response = await client.get("/api/v1/auth/me")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_auth_me_tampered_token(client: AsyncClient):
    """Test /api/v1/auth/me rejects tampered session token."""
    response = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer tampered.fake.jwt.token"},
    )
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_owner_logout(client: AsyncClient):
    """Test logout clears session cookie."""
    response = await client.post("/api/v1/auth/logout")
    assert response.status_code == 200
    assert response.json()["message"] == "Logged out successfully"
