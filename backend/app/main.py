import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from app.api.v1.router import api_v1_router
from app.core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager for startup and shutdown routines."""
    # Ensure local uploads directory exists
    if settings.MEDIA_STORAGE_BACKEND == "local":
        os.makedirs(settings.MEDIA_LOCAL_DIR, exist_ok=True)
    yield
    # Clean shutdown tasks (if any)


def create_application() -> FastAPI:
    """FastAPI application factory."""
    app = FastAPI(
        title=settings.PROJECT_NAME,
        version="0.1.0",
        description="Headless, database-driven Portfolio Management Platform backend.",
        docs_url="/docs" if settings.DEBUG else None,
        redoc_url="/redoc" if settings.DEBUG else None,
        openapi_url="/openapi.json" if settings.DEBUG else None,
        lifespan=lifespan,
    )

    # CORS Middleware configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Mount static media directory for local development storage
    if settings.MEDIA_STORAGE_BACKEND == "local":
        os.makedirs(settings.MEDIA_LOCAL_DIR, exist_ok=True)
        app.mount(
            "/uploads",
            StaticFiles(directory=settings.MEDIA_LOCAL_DIR),
            name="uploads",
        )

    # Global structured exception handler
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        if settings.DEBUG:
            import traceback
            traceback.print_exc()
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": {
                    "code": "INTERNAL_SERVER_ERROR",
                    "message": "An unexpected server error occurred."
                    if not settings.DEBUG
                    else str(exc),
                }
            },
        )

    # Include Versioned API Routes
    app.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)

    # Convenient Root Health Check Probe
    @app.get("/health", tags=["Health & System"], include_in_schema=False)
    @app.get("/api/health", tags=["Health & System"], include_in_schema=False)
    async def root_health_check():
        return {"status": "ok", "app": settings.PROJECT_NAME, "version": "0.1.0"}

    return app


app = create_application()
