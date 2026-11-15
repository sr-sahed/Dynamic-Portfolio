import datetime
import uuid
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    """Payload for owner login."""
    email: EmailStr = Field(..., description="Registered owner email address")
    password: str = Field(..., min_length=8, description="Plaintext password")


class UserResponse(BaseModel):
    """Safe public user information."""
    id: uuid.UUID
    email: EmailStr
    full_name: str
    role: str = "portfolio_owner"
    is_active: bool
    is_superuser: bool
    token_version: int = 1
    last_login_at: Optional[datetime.datetime] = None
    created_by_id: Optional[uuid.UUID] = None
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class PortfolioSummary(BaseModel):
    """Brief metadata about the owner's active portfolio."""
    id: uuid.UUID
    slug: str
    title: str
    is_default: bool
    is_suspended: bool = False
    custom_domain: Optional[str] = None
    draft_version: int

    model_config = {"from_attributes": True}


class LoginResponse(BaseModel):
    """Response returned upon successful authentication."""
    user: UserResponse
    portfolio: PortfolioSummary
    message: str = "Authenticated successfully"


class CurrentUserContextResponse(BaseModel):
    """Full session state returned by /auth/me."""
    user: UserResponse
    portfolio: PortfolioSummary


class ChangePasswordRequest(BaseModel):
    """Payload for authenticated user password change."""
    current_password: str = Field(..., min_length=1, description="Current plaintext password")
    new_password: str = Field(..., min_length=8, description="New secure password")


class UpdateProfileRequest(BaseModel):
    """Payload for updating user profile details."""
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)


class AdminUserCreateRequest(BaseModel):
    """Payload for SuperAdmin provisioning a new tenant user."""
    email: EmailStr = Field(..., description="Unique email address for the user")
    full_name: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=8, description="Initial secure password")
    role: str = Field("portfolio_owner", description="User role: superadmin, portfolio_owner, or editor")
    portfolio_slug: str = Field(..., min_length=3, max_length=50, pattern=r"^[a-z0-9-]+$", description="Unique URL slug")
    portfolio_title: Optional[str] = Field(None, description="Title for the initial portfolio")
    headline: Optional[str] = Field(None, description="Optional professional headline")


class AdminUserProfileSummary(BaseModel):
    """Profile summary for admin user management."""
    id: uuid.UUID
    headline: Optional[str] = None
    avatar_url: Optional[str] = None
    avatar_media_id: Optional[uuid.UUID] = None
    cv_url: Optional[str] = None
    cv_media_id: Optional[uuid.UUID] = None
    cv_filename: Optional[str] = None
    job_availability: Optional[str] = None

    model_config = {"from_attributes": True}


class AdminUserUpdateRequest(BaseModel):
    """Payload for SuperAdmin updating user account attributes."""
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    role: Optional[str] = None
    is_active: Optional[bool] = None
    is_suspended: Optional[bool] = None
    portfolio_title: Optional[str] = None
    headline: Optional[str] = None
    avatar_media_id: Optional[uuid.UUID] = None
    cv_media_id: Optional[uuid.UUID] = None


class AdminUserUpdateResponse(UserResponse):
    """SuperAdmin response after updating user attributes with attached portfolio and profile summaries."""
    portfolio: Optional[PortfolioSummary] = None
    profile: Optional[AdminUserProfileSummary] = None


class AdminResetPasswordRequest(BaseModel):
    """Payload for SuperAdmin overriding a user's password."""
    new_password: str = Field(..., min_length=8, description="New password set by administrator")


