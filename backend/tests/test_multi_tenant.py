import os
import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.security import get_password_hash
from app.models.auth import User, UserRole
from app.models.portfolio import Portfolio
from app.models.content import Project

_ADMIN_EMAIL = os.environ["ADMIN_EMAIL"]
_ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]


@pytest.mark.asyncio
async def test_superadmin_user_provisioning_and_tenant_isolation(
    client: AsyncClient,
    db_session: AsyncSession,
):
    """Test full multi-user flow: SuperAdmin provisions user, user logs in, data isolation verified."""
    # 1. Seed or get SuperAdmin
    admin_stmt = select(User).where(User.email == _ADMIN_EMAIL)
    admin_user = (await db_session.execute(admin_stmt)).scalar_one_or_none()
    if not admin_user:
        admin_user = User(
            email=_ADMIN_EMAIL,
            hashed_password=get_password_hash(_ADMIN_PASSWORD),
            full_name="Portfolio Owner",
            is_active=True,
            is_superuser=True,
            role=UserRole.SUPERADMIN,
            token_version=1,
        )
        db_session.add(admin_user)
        await db_session.commit()
        await db_session.refresh(admin_user)
    else:
        admin_user.is_superuser = True
        admin_user.role = UserRole.SUPERADMIN
        admin_user.is_active = True
        await db_session.commit()

    # 2. Login as SuperAdmin
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": _ADMIN_EMAIL, "password": _ADMIN_PASSWORD},
    )
    assert login_res.status_code == 200, login_res.text
    admin_cookie = login_res.cookies.get("sr_portfolio_session")

    # 3. SuperAdmin creates a new tenant user
    tenant_email = "alex.rivera@example.com"
    # Ensure clean state if previously created
    existing = (await db_session.execute(select(User).where(User.email == tenant_email))).scalar_one_or_none()
    if existing:
        await db_session.delete(existing)
        await db_session.commit()

    create_payload = {
        "email": tenant_email,
        "full_name": "Alex Rivera",
        "password": "TenantSecret2026!",
        "role": "portfolio_owner",
        "portfolio_slug": "alex-rivera",
        "portfolio_title": "Alex Rivera | Cloud Systems Architect",
    }
    create_res = await client.post(
        "/api/v1/admin/users",
        json=create_payload,
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert create_res.status_code == 201, create_res.text
    created_data = create_res.json()
    assert created_data["user"]["email"] == tenant_email
    assert created_data["portfolio"]["slug"] == "alex-rivera"
    tenant_user_id = created_data["user"]["id"]

    # 4. Attempt duplicate slug creation -> must fail with 400
    dup_res = await client.post(
        "/api/v1/admin/users",
        json={
            "email": "another@example.com",
            "full_name": "Another User",
            "password": "Password123!",
            "portfolio_slug": "alex-rivera",
        },
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert dup_res.status_code == 400
    assert "already in use" in dup_res.json()["detail"]

    # 5. List users as SuperAdmin
    list_res = await client.get(
        "/api/v1/admin/users",
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert list_res.status_code == 200
    user_list = list_res.json()
    assert any(u["user"]["email"] == tenant_email for u in user_list)

    # 6. Login as the newly created tenant user
    tenant_login = await client.post(
        "/api/v1/auth/login",
        json={"email": tenant_email, "password": "TenantSecret2026!"},
    )
    assert tenant_login.status_code == 200
    tenant_cookie = tenant_login.cookies.get("sr_portfolio_session")
    assert tenant_login.json()["portfolio"]["slug"] == "alex-rivera"

    # 7. Non-admin tenant CANNOT access user management -> 403 Forbidden
    forbidden_res = await client.get(
        "/api/v1/admin/users",
        cookies={"sr_portfolio_session": tenant_cookie},
    )
    assert forbidden_res.status_code == 403

    # 8. Tenant creates a personal project
    proj_res = await client.post(
        "/api/v1/admin/projects",
        json={
            "title": "Autonomous Kubernetes Operator",
            "slug": "k8s-operator",
            "summary": "Custom controller for multi-cloud deployments",
            "tech_stack": ["Go", "Kubernetes", "gRPC"],
        },
        cookies={"sr_portfolio_session": tenant_cookie},
    )
    assert proj_res.status_code == 201
    tenant_proj_id = proj_res.json()["id"]

    # 9. Cross-tenant isolation: SuperAdmin switches context to their own portfolio,
    # tenant's project is NOT in SuperAdmin's project list
    admin_projs_res = await client.get(
        "/api/v1/admin/projects",
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert admin_projs_res.status_code == 200
    admin_proj_ids = [p["id"] for p in admin_projs_res.json()]
    assert tenant_proj_id not in admin_proj_ids

    # 10. Self-service password change for tenant
    pwd_res = await client.patch(
        "/api/v1/auth/password",
        json={"current_password": "TenantSecret2026!", "new_password": "NewSecret2026!Updated"},
        cookies={"sr_portfolio_session": tenant_cookie},
    )
    assert pwd_res.status_code == 200
    new_tenant_cookie = pwd_res.cookies.get("sr_portfolio_session")
    assert new_tenant_cookie != tenant_cookie

    # 11. Old tenant cookie is now REJECTED (token_version mismatch)
    old_cookie_res = await client.get(
        "/api/v1/auth/me",
        cookies={"sr_portfolio_session": tenant_cookie},
    )
    assert old_cookie_res.status_code == 401
    assert "Session invalidated" in old_cookie_res.json()["detail"]

    # 12. New cookie succeeds
    new_cookie_res = await client.get(
        "/api/v1/auth/me",
        cookies={"sr_portfolio_session": new_tenant_cookie},
    )
    assert new_cookie_res.status_code == 200

    # 13. SuperAdmin deactivates tenant account
    deactivate_res = await client.patch(
        f"/api/v1/admin/users/{tenant_user_id}",
        json={"is_active": False},
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert deactivate_res.status_code == 200
    assert deactivate_res.json()["is_active"] is False

    # 14. Deactivated tenant login fails with 403
    deact_login = await client.post(
        "/api/v1/auth/login",
        json={"email": tenant_email, "password": "NewSecret2026!Updated"},
    )
    assert deact_login.status_code == 403
    assert "inactive" in deact_login.json()["detail"].lower()

    # Clean up test tenant
    cleanup_user = await db_session.get(User, tenant_user_id)
    if cleanup_user:
        await db_session.delete(cleanup_user)
        await db_session.commit()


@pytest.mark.asyncio
async def test_superadmin_password_reset_suspension_and_deletion(
    client: AsyncClient,
    db_session: AsyncSession,
):
    """Test SuperAdmin password reset, portfolio suspension public blocking, and tenant account deletion."""
    # Ensure SuperAdmin exists
    admin_stmt = select(User).where(User.email == _ADMIN_EMAIL)
    admin_user = (await db_session.execute(admin_stmt)).scalar_one_or_none()
    assert admin_user is not None
    admin_user.is_superuser = True
    admin_user.role = UserRole.SUPERADMIN
    admin_user.is_active = True
    await db_session.commit()

    # Login as SuperAdmin
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": _ADMIN_EMAIL, "password": _ADMIN_PASSWORD},
    )
    assert login_res.status_code == 200
    admin_cookie = login_res.cookies.get("sr_portfolio_session")

    # Clean existing test user if present
    target_email = "maria.chen@example.com"
    existing = (await db_session.execute(select(User).where(User.email == target_email))).scalar_one_or_none()
    if existing:
        await db_session.delete(existing)
        await db_session.commit()

    # Create tenant
    create_res = await client.post(
        "/api/v1/admin/users",
        json={
            "email": target_email,
            "full_name": "Maria Chen",
            "password": "InitialPassword123!",
            "role": "portfolio_owner",
            "portfolio_slug": "maria-chen",
            "portfolio_title": "Maria Chen | Systems Engineer",
        },
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert create_res.status_code == 201
    tenant_id = create_res.json()["user"]["id"]
    portfolio_id = create_res.json()["portfolio"]["id"]

    # 1. SuperAdmin resets tenant password
    reset_res = await client.post(
        f"/api/v1/admin/users/{tenant_id}/reset-password",
        json={"new_password": "NewResetPassword2026!"},
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert reset_res.status_code == 200
    assert "Password reset successfully" in reset_res.json()["message"]

    # 2. Login with new password works
    tenant_login = await client.post(
        "/api/v1/auth/login",
        json={"email": target_email, "password": "NewResetPassword2026!"},
    )
    assert tenant_login.status_code == 200
    tenant_cookie = tenant_login.cookies.get("sr_portfolio_session")

    # 3. SuperAdmin suspends tenant portfolio
    suspend_res = await client.patch(
        f"/api/v1/admin/users/{tenant_id}",
        json={"is_suspended": True},
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert suspend_res.status_code == 200

    # 4. Tenant's admin calls now rejected with 403 Suspended
    admin_call = await client.get(
        "/api/v1/admin/projects",
        cookies={"sr_portfolio_session": tenant_cookie},
    )
    assert admin_call.status_code == 403
    assert "suspended" in admin_call.json()["detail"].lower()

    # 5. Public delivery is blocked with 403 Suspended
    pub_res = await client.get("/api/v1/public/portfolio/maria-chen")
    assert pub_res.status_code == 403
    assert "suspended" in pub_res.json()["detail"].lower()

    # 6. Public contact message submission is blocked with 403 Suspended
    contact_res = await client.post(
        "/api/v1/public/contact/maria-chen",
        json={
            "name": "Recruiter",
            "email": "recruiter@hiring.com",
            "subject": "Interview",
            "message": "Let's talk",
        },
    )
    assert contact_res.status_code == 403
    assert "suspended" in contact_res.json()["detail"].lower()

    # 7. SuperAdmin unsuspends portfolio
    unsuspend_res = await client.patch(
        f"/api/v1/admin/users/{tenant_id}",
        json={"is_suspended": False},
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert unsuspend_res.status_code == 200

    # Tenant admin call now succeeds
    admin_call2 = await client.get(
        "/api/v1/admin/projects",
        cookies={"sr_portfolio_session": tenant_cookie},
    )
    assert admin_call2.status_code == 200

    # 8. SuperAdmin cannot delete themselves
    self_delete = await client.delete(
        f"/api/v1/admin/users/{admin_user.id}",
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert self_delete.status_code == 400
    assert "cannot delete your own" in self_delete.json()["detail"].lower()

    # 9. SuperAdmin deletes tenant user
    del_res = await client.delete(
        f"/api/v1/admin/users/{tenant_id}",
        cookies={"sr_portfolio_session": admin_cookie},
    )
    assert del_res.status_code == 204

    # 10. Tenant login fails
    del_login = await client.post(
        "/api/v1/auth/login",
        json={"email": target_email, "password": "NewResetPassword2026!"},
    )
    assert del_login.status_code == 401

