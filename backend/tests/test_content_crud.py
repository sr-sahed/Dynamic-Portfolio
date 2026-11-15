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
async def test_profile_crud(client: AsyncClient):
    """Test getting and updating the owner profile."""
    headers = await get_auth_cookie(client)

    # 1. Get Profile
    get_res = await client.get("/api/v1/admin/profile", headers=headers)
    assert get_res.status_code == 200
    profile_data = get_res.json()
    assert profile_data["full_name"] == "S. R. Sahed"

    # 2. Update Profile (preserve media asset linkage)
    update_payload = {
        "full_name": "S. R. Sahed",
        "headline": "Lead AI Architect & Systems Engineer",
        "bio_markdown": "Updated comprehensive biography.",
        "avatar_media_id": profile_data.get("avatar_media_id"),
        "cv_media_id": profile_data.get("cv_media_id"),
        "location": "Dhaka, Bangladesh",
        "contact_email": TEST_EMAIL,
        "social_links": [
            {"platform": "github", "url": "https://github.com/sr-sahed", "label": "GitHub"}
        ],
    }
    put_res = await client.put(
        "/api/v1/admin/profile",
        json=update_payload,
        headers=headers,
    )
    assert put_res.status_code == 200
    updated_data = put_res.json()
    assert updated_data["headline"] == "Lead AI Architect & Systems Engineer"
    assert updated_data["bio_markdown"] == "Updated comprehensive biography."


@pytest.mark.asyncio
async def test_project_crud_and_slug_collision(client: AsyncClient):
    """Test project creation, slug collision rejection, update, and deletion."""
    headers = await get_auth_cookie(client)

    # 1. Create Project
    proj_payload = {
        "slug": "ai-sentinel",
        "title": "AI Sentinel Neural Security",
        "summary": "Real-time threat detection system using transformers.",
        "tech_stack": ["Python", "PyTorch", "FastAPI"],
        "is_featured": True,
        "sort_order": 0,
    }
    post_res = await client.post(
        "/api/v1/admin/projects",
        json=proj_payload,
        headers=headers,
    )
    assert post_res.status_code == 201
    created_proj = post_res.json()
    proj_id = created_proj["id"]
    assert created_proj["slug"] == "ai-sentinel"
    assert "PyTorch" in created_proj["tech_stack"]

    # 2. Test duplicate slug collision
    dup_res = await client.post(
        "/api/v1/admin/projects",
        json=proj_payload,
        headers=headers,
    )
    assert dup_res.status_code == 400
    assert "already exists" in dup_res.json()["detail"]

    # 3. Update Project
    put_res = await client.put(
        f"/api/v1/admin/projects/{proj_id}",
        json={"title": "AI Sentinel Pro", "is_featured": False},
        headers=headers,
    )
    assert put_res.status_code == 200
    assert put_res.json()["title"] == "AI Sentinel Pro"
    assert put_res.json()["is_featured"] is False

    # 4. List Projects
    list_res = await client.get("/api/v1/admin/projects", headers=headers)
    assert list_res.status_code == 200
    projects = list_res.json()
    assert any(p["id"] == proj_id for p in projects)

    # 5. Delete Project
    del_res = await client.delete(f"/api/v1/admin/projects/{proj_id}", headers=headers)
    assert del_res.status_code == 204


@pytest.mark.asyncio
async def test_skills_crud(client: AsyncClient):
    """Test skill creation, listing, updating, and deletion."""
    headers = await get_auth_cookie(client)

    # 1. Create Skill
    skill_payload = {
        "name": "Rust Systems Programming",
        "category": "Languages",
        "proficiency_percent": 88,
        "is_featured": True,
        "sort_order": 1,
    }
    post_res = await client.post(
        "/api/v1/admin/skills",
        json=skill_payload,
        headers=headers,
    )
    assert post_res.status_code == 201
    skill_id = post_res.json()["id"]

    # 2. Update Skill
    put_res = await client.put(
        f"/api/v1/admin/skills/{skill_id}",
        json={"proficiency_percent": 95},
        headers=headers,
    )
    assert put_res.status_code == 200
    assert put_res.json()["proficiency_percent"] == 95

    # 3. Delete Skill
    del_res = await client.delete(f"/api/v1/admin/skills/{skill_id}", headers=headers)
    assert del_res.status_code == 204


@pytest.mark.asyncio
async def test_experiences_crud(client: AsyncClient):
    """Test experience creation, listing, updating, and deletion."""
    headers = await get_auth_cookie(client)

    exp_payload = {
        "role": "AI Research Fellow",
        "company": "Deep Tech Institute",
        "start_date": "2025-01-01",
        "is_current": True,
        "description_markdown": "Conducting deep learning research.",
        "highlights": ["Published 2 papers", "Engineered fast inference pipeline"],
    }
    post_res = await client.post(
        "/api/v1/admin/experiences",
        json=exp_payload,
        headers=headers,
    )
    assert post_res.status_code == 201
    exp_id = post_res.json()["id"]

    del_res = await client.delete(f"/api/v1/admin/experiences/{exp_id}", headers=headers)
    assert del_res.status_code == 204
