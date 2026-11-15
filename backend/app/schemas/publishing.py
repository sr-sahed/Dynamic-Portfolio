import datetime
import uuid
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class PublishRequest(BaseModel):
    """Payload to create an atomic public publication."""
    changelog_note: Optional[str] = Field(
        None,
        max_length=255,
        description="Optional human-readable description of changes in this release",
    )


class PublishedVersionResponse(BaseModel):
    """Representation of an immutable published release."""
    id: uuid.UUID
    portfolio_id: uuid.UUID
    version_number: int
    changelog_note: Optional[str] = None
    published_by: uuid.UUID
    published_at: datetime.datetime
    is_active: bool
    restored_from_version_id: Optional[uuid.UUID] = None

    model_config = {"from_attributes": True}


class PreviewResponse(BaseModel):
    """Real-time draft snapshot before publication."""
    draft_version: int
    snapshot_data: Dict[str, Any]
