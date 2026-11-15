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
async def test_list_sections_auto_seeds(client: AsyncClient):
    """Verify that listing sections auto-provisions default system sections."""
    headers = await get_auth_cookie(client)

    res = await client.get("/api/v1/admin/sections", headers=headers)
    assert res.status_code == 200
    sections = res.json()
    assert len(sections) >= 9

    types = [s["section_type"] for s in sections]
    assert "hero" in types
    assert "about" in types
    assert "skills" in types
    assert "projects" in types
    assert "experience" in types
    assert "contact" in types

    # Verify sorted
    orders = [s["sort_order"] for s in sections]
    assert orders == sorted(orders)


@pytest.mark.asyncio
async def test_update_and_reorder_sections(client: AsyncClient):
    """Verify updating section settings and atomic reordering."""
    headers = await get_auth_cookie(client)

    # Fetch initial sections
    res = await client.get("/api/v1/admin/sections", headers=headers)
    sections = res.json()
    sec0 = sections[0]

    # Update section title and visibility
    update_res = await client.put(
        f"/api/v1/admin/sections/{sec0['id']}",
        headers=headers,
        json={"title": "Custom Master Hero", "is_visible": False, "layout_variant": "terminal"},
    )
    assert update_res.status_code == 200
    updated_sec = update_res.json()
    assert updated_sec["title"] == "Custom Master Hero"
    assert updated_sec["is_visible"] is False
    assert updated_sec["layout_variant"] == "terminal"

    # Toggle visibility
    toggle_res = await client.post(
        f"/api/v1/admin/sections/{sec0['id']}/toggle-visibility",
        headers=headers,
    )
    assert toggle_res.status_code == 200
    assert toggle_res.json()["is_visible"] is True

    # Reorder sections
    reordered_payload = {
        "items": [
            {"id": sections[0]["id"], "sort_order": 5},
            {"id": sections[1]["id"], "sort_order": 0},
        ]
    }
    reorder_res = await client.put(
        "/api/v1/admin/sections/reorder",
        headers=headers,
        json=reordered_payload,
    )
    assert reorder_res.status_code == 200
    reordered = reorder_res.json()
    reordered_dict = {s["id"]: s["sort_order"] for s in reordered}
    assert reordered_dict[sections[0]["id"]] == 5
    assert reordered_dict[sections[1]["id"]] == 0

    # Cleanup: restore original title and sort orders
    await client.put(
        f"/api/v1/admin/sections/{sec0['id']}",
        headers=headers,
        json={"title": sec0["title"], "is_visible": True, "layout_variant": "default"},
    )
    await client.put(
        "/api/v1/admin/sections/reorder",
        headers=headers,
        json={
            "items": [
                {"id": sections[0]["id"], "sort_order": sections[0]["sort_order"]},
                {"id": sections[1]["id"], "sort_order": sections[1]["sort_order"]},
            ]
        },
    )


@pytest.mark.asyncio
async def test_themes_lifecycle(client: AsyncClient):
    """Verify listing presets, activating themes, and creating custom tokens."""
    headers = await get_auth_cookie(client)

    # List themes (auto-seeds presets)
    res = await client.get("/api/v1/admin/themes", headers=headers)
    assert res.status_code == 200
    themes = res.json()
    assert len(themes) >= 4

    # Cyber dark should initially be active (or another if toggled)
    active_themes = [t for t in themes if t["is_active"]]
    assert len(active_themes) >= 1

    # Activate Emerald Terminal
    emerald = next((t for t in themes if t["name"] == "Emerald Terminal"), None)
    assert emerald is not None
    act_res = await client.post(
        f"/api/v1/admin/themes/{emerald['id']}/activate",
        headers=headers,
    )
    assert act_res.status_code == 200
    assert act_res.json()["is_active"] is True

    # Verify only emerald is now active
    res2 = await client.get("/api/v1/admin/themes", headers=headers)
    active_themes2 = [t for t in res2.json() if t["is_active"]]
    assert len(active_themes2) == 1
    assert active_themes2[0]["name"] == "Emerald Terminal"

    # Create custom theme
    custom_res = await client.post(
        "/api/v1/admin/themes",
        headers=headers,
        json={
            "name": "Synthwave Sunset",
            "is_active": True,
            "tokens": {
                "mode": "dark",
                "bg_primary": "#1A102F",
                "accent": "#FF71CE",
                "font_sans": "Outfit, sans-serif",
            },
        },
    )
    assert custom_res.status_code == 201
    custom_theme = custom_res.json()
    assert custom_theme["name"] == "Synthwave Sunset"
    assert custom_theme["is_active"] is True

    # Check themes list again - Synthwave should be the sole active theme
    res3 = await client.get("/api/v1/admin/themes", headers=headers)
    active_themes3 = [t for t in res3.json() if t["is_active"]]
    assert len(active_themes3) == 1
    assert active_themes3[0]["name"] == "Synthwave Sunset"

    # Cleanup: reactivate Cyber Dark and delete temporary Synthwave Sunset
    cyber_dark = next((t for t in themes if t["name"] == "Cyber Dark"), None)
    if cyber_dark:
        await client.post(f"/api/v1/admin/themes/{cyber_dark['id']}/activate", headers=headers)
    await client.delete(f"/api/v1/admin/themes/{custom_theme['id']}", headers=headers)
