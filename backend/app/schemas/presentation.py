import uuid
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from app.models.sections import SectionType


class SectionResponse(BaseModel):
    """Public presentation representation of a configured section."""
    id: uuid.UUID
    portfolio_id: uuid.UUID
    section_type: SectionType
    title: str
    subtitle: Optional[str] = None
    is_visible: bool
    sort_order: int
    layout_variant: str
    settings: Dict[str, Any] = Field(default_factory=dict)

    model_config = {"from_attributes": True}


class SectionUpdate(BaseModel):
    """Payload to modify section metadata, visibility, and layout."""
    title: Optional[str] = None
    subtitle: Optional[str] = None
    is_visible: Optional[bool] = None
    layout_variant: Optional[str] = None
    settings: Optional[Dict[str, Any]] = None


class SectionReorderItem(BaseModel):
    id: uuid.UUID
    sort_order: int


class SectionReorderRequest(BaseModel):
    items: List[SectionReorderItem]


class ThemeResponse(BaseModel):
    """Representation of an active or stored portfolio theme."""
    id: uuid.UUID
    portfolio_id: uuid.UUID
    name: str
    is_active: bool
    tokens: Dict[str, Any]

    model_config = {"from_attributes": True}


class ThemeCreate(BaseModel):
    name: str = Field(..., max_length=100)
    tokens: Dict[str, Any] = Field(..., description="Theme color tokens and font typography variables")
    is_active: bool = False


class ThemeUpdate(BaseModel):
    name: Optional[str] = None
    tokens: Optional[Dict[str, Any]] = None
