import datetime
import uuid
from typing import Optional
from pydantic import BaseModel, computed_field
from app.services.media import get_public_url


class MediaAssetResponse(BaseModel):
    id: uuid.UUID
    portfolio_id: uuid.UUID
    file_name: str
    storage_key: str
    mime_type: str
    file_size_bytes: int
    alt_text: Optional[str] = None
    created_at: datetime.datetime

    @computed_field
    @property
    def url(self) -> str:
        return get_public_url(self.storage_key)

    @computed_field
    @property
    def public_url(self) -> str:
        return self.url

    model_config = {"from_attributes": True}
