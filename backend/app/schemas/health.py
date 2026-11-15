from datetime import datetime
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(default="ok", json_schema_extra={"example": "ok"})
    app_name: str
    environment: str
    version: str
    timestamp: datetime
    database: str = Field(default="connected", json_schema_extra={"example": "connected"})
