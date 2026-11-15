from functools import lru_cache
from typing import List, Literal
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # General Environment
    PROJECT_NAME: str = "SR Portfolio OS"
    ENVIRONMENT: Literal["development", "production", "testing"] = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"

    # Security & Tokens
    SECRET_KEY: str = Field(
        default="dev-insecure-secret-key-sr-portfolio-os-min-32-chars-long",
        description="Secret key for signing session tokens and crypto operations",
    )
    SESSION_COOKIE_NAME: str = "sr_portfolio_session"
    SESSION_EXPIRE_SECONDS: int = 60 * 60 * 24 * 7  # 7 days
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"

    # Database
    DATABASE_URL: str = Field(
        default="postgresql+asyncpg://s.r.sahed@localhost:5432/portfolio_os",
        description="Async SQLAlchemy database connection string",
    )
    SYNC_DATABASE_URL: str = Field(
        default="postgresql+psycopg://s.r.sahed@localhost:5432/portfolio_os",
        description="Sync database connection string used by Alembic migrations",
    )

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]

    # Media Storage Configuration
    MEDIA_STORAGE_BACKEND: Literal["local", "s3"] = "local"
    MEDIA_LOCAL_DIR: str = "./uploads"
    MAX_IMAGE_FILE_SIZE_BYTES: int = 5 * 1024 * 1024  # 5 MB
    MAX_DOCUMENT_FILE_SIZE_BYTES: int = 15 * 1024 * 1024  # 15 MB

    # S3 / Cloudflare R2 Credentials
    S3_BUCKET_NAME: str = "sr-portfolio-media"
    S3_ENDPOINT_URL: str = ""
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_PUBLIC_DOMAIN: str = ""

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v):
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            return v
        return v


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
