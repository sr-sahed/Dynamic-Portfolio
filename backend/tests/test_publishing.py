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
async def test_private_preview(client: AsyncClient):
    """Verify generating live draft snapshot without affecting public version."""
    headers = await get_auth_cookie(client)

    res = await client.get("/api/v1/admin/publishing/preview", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "draft_version" in data
    assert "snapshot_data" in data

    snapshot = data["snapshot_data"]
    assert "profile" in snapshot
    assert "theme" in snapshot
    assert "sections" in snapshot
    assert len(snapshot["sections"]) >= 1


@pytest.mark.asyncio
async def test_publish_and_public_delivery(client: AsyncClient):
    """Verify atomic publication and zero-join public delivery with ETag caching."""
    headers = await get_auth_cookie(client)

    # 1. Publish version 1
    publish_res = await client.post(
        "/api/v1/admin/publishing/publish",
        headers=headers,
        json={"changelog_note": "Initial automated test release"},
    )
    assert publish_res.status_code == 201
    pub_data = publish_res.json()
    assert pub_data["is_active"] is True
    assert pub_data["version_number"] >= 1
    v1_id = pub_data["id"]
    v1_number = pub_data["version_number"]

    # 2. Public Unauthenticated Delivery
    pub_url = "/api/v1/public/portfolio/sahed"
    public_res = await client.get(pub_url)
    assert public_res.status_code == 200
    public_data = public_res.json()
    assert public_data["version_number"] == v1_number
    assert public_data["changelog_note"] == "Initial automated test release"
    assert "profile" in public_data
    assert "theme" in public_data
    assert "ETag" in public_res.headers

    # 3. HTTP 304 ETag verification
    etag = public_res.headers["ETag"]
    cached_res = await client.get(pub_url, headers={"If-None-Match": etag})
    assert cached_res.status_code == 304

    # 4. Publish version 2
    pub2_res = await client.post(
        "/api/v1/admin/publishing/publish",
        headers=headers,
        json={"changelog_note": "Second release with updated tags"},
    )
    assert pub2_res.status_code == 201
    pub2_data = pub2_res.json()
    assert pub2_data["version_number"] == v1_number + 1

    # 5. Check History
    history_res = await client.get("/api/v1/admin/publishing/history", headers=headers)
    assert history_res.status_code == 200
    history = history_res.json()
    assert len(history) >= 2
    assert history[0]["id"] == pub2_data["id"]
    assert history[0]["is_active"] is True
    assert history[1]["is_active"] is False

    # 6. Rollback to version 1
    rollback_res = await client.post(
        f"/api/v1/admin/publishing/rollback/{v1_id}",
        headers=headers,
    )
    assert rollback_res.status_code == 200
    rolled_back = rollback_res.json()
    assert rolled_back["is_active"] is True
    assert rolled_back["restored_from_version_id"] == v1_id
    assert rolled_back["version_number"] == pub2_data["version_number"] + 1

    # 7. Check public delivery reflects restored snapshot
    pub_after_rollback = await client.get(pub_url)
    assert pub_after_rollback.status_code == 200
    assert pub_after_rollback.json()["version_number"] == rolled_back["version_number"]

    # 8. Re-publish latest active draft to leave production in sync
    final_pub = await client.post(
        "/api/v1/admin/publishing/publish",
        headers=headers,
        json={"changelog_note": "Latest production state restored"},
    )
    assert final_pub.status_code == 201
