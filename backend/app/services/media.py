import os
import re
import uuid
from typing import Optional, Tuple
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.models.media import MediaAsset

ALLOWED_MIME_TYPES = {
    "image/jpeg": "image",
    "image/png": "image",
    "image/webp": "image",
    "image/svg+xml": "image",
    "image/gif": "image",
    "application/pdf": "document",
}

ALLOWED_EXTENSIONS = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".gif": "image/gif",
    ".pdf": "application/pdf",
}

DANGEROUS_EXTENSIONS = {
    ".exe", ".sh", ".bash", ".bat", ".cmd", ".php", ".py", ".pl", ".cgi",
    ".js", ".mjs", ".html", ".htm", ".phtml", ".phar", ".vbs", ".dll", ".so",
    ".bin", ".msi", ".jar", ".app", ".scr", ".com", ".tar", ".gz", ".zip"
}


def sanitize_filename(filename: str) -> str:
    """Sanitize filename to prevent directory traversal and preserve valid extension."""
    clean = os.path.basename(filename)
    name, ext = os.path.splitext(clean)
    safe_name = re.sub(r"[^a-zA-Z0-9_-]", "_", name)[:80]
    safe_ext = re.sub(r"[^a-zA-Z0-9.]", "", ext).lower()[:10]
    return f"{safe_name}{safe_ext}" if safe_name else f"file{safe_ext}"


def validate_file_security(
    file_bytes: bytes,
    filename: str,
    content_type: str,
    category: Optional[str] = None,
) -> Tuple[str, str]:
    """Validate file bytes against magic signatures, check extension safety, and enforce category constraints."""
    if len(file_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes).",
        )

    _, ext = os.path.splitext(filename.lower())
    if ext in DANGEROUS_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: Executable or script file extension '{ext}' is forbidden.",
        )

    if ext and ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: File extension '{ext}' is not permitted. Allowed: {list(ALLOWED_EXTENSIONS.keys())}",
        )

    # Normalize content_type if ambiguous (e.g. application/octet-stream)
    resolved_mime = content_type
    if resolved_mime not in ALLOWED_MIME_TYPES and ext in ALLOWED_EXTENSIONS:
        resolved_mime = ALLOWED_EXTENSIONS[ext]

    if resolved_mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: {resolved_mime}. Allowed types: {list(ALLOWED_MIME_TYPES.keys())}",
        )

    # Signature / Magic bytes validation
    if resolved_mime == "application/pdf":
        if not file_bytes.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid PDF file: corrupted header or fake PDF signature.",
            )
    elif resolved_mime == "image/png":
        if not file_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid PNG image: corrupted header.",
            )
    elif resolved_mime == "image/jpeg":
        if not file_bytes.startswith(b"\xff\xd8\xff"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid JPEG image: corrupted header.",
            )
    elif resolved_mime == "image/gif":
        if not (file_bytes.startswith(b"GIF87a") or file_bytes.startswith(b"GIF89a")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid GIF image: corrupted header.",
            )
    elif resolved_mime == "image/webp":
        if not (file_bytes.startswith(b"RIFF") and len(file_bytes) >= 12 and file_bytes[8:12] == b"WEBP"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid WebP image: corrupted header.",
            )
    elif resolved_mime == "image/svg+xml":
        # Scan for malicious script execution patterns
        content_lower = file_bytes[:4096].lower()
        if b"<svg" not in content_lower:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid SVG image: missing <svg> element.",
            )
        malicious_patterns = [b"<script", b"javascript:", b"onload=", b"onerror=", b"<iframe", b"<object", b"<embed"]
        for pat in malicious_patterns:
            if pat in content_lower or pat in file_bytes.lower():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Security violation: SVG file contains potentially malicious embedded scripts or active content.",
                )

    file_category = ALLOWED_MIME_TYPES[resolved_mime]

    # Category enforcement
    if category in ("avatar", "image") and file_category != "image":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file for profile avatar: expected an image (JPEG, PNG, WebP, GIF), received {resolved_mime}.",
        )
    elif category in ("cv", "document") and resolved_mime != "application/pdf":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file for CV / resume: expected a PDF document (application/pdf), received {resolved_mime}.",
        )

    return resolved_mime, file_category


def get_public_url(storage_key: str) -> str:
    """Resolve the public access URL for a media asset based on the storage driver."""
    if settings.MEDIA_STORAGE_BACKEND == "local":
        return f"/uploads/{storage_key}"
    elif settings.S3_PUBLIC_DOMAIN:
        return f"{settings.S3_PUBLIC_DOMAIN.rstrip('/')}/{storage_key}"
    else:
        return f"/uploads/{storage_key}"


class MediaStorageService:
    """Handles file validation, storage dispatch, and metadata tracking."""

    @staticmethod
    async def save_upload(
        file: UploadFile,
        portfolio_id: uuid.UUID,
        alt_text: Optional[str] = None,
        category: Optional[str] = None,
        db: Optional[AsyncSession] = None,
    ) -> Tuple[MediaAsset, str]:
        """Validate, store file on local disk or S3, and create a MediaAsset database record."""
        # 1. Read bytes
        file_bytes = await file.read()
        file_size = len(file_bytes)

        # 2. Security validation: Magic bytes, extension, MIME, XSS scan, category
        content_type = file.content_type or ""
        filename = file.filename or "file"
        resolved_mime, file_category = validate_file_security(
            file_bytes=file_bytes,
            filename=filename,
            content_type=content_type,
            category=category,
        )

        # 3. Validate size limits
        if file_category == "image" and file_size > settings.MAX_IMAGE_FILE_SIZE_BYTES:
            max_mb = settings.MAX_IMAGE_FILE_SIZE_BYTES / (1024 * 1024)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Image exceeds maximum permitted size of {max_mb:.0f} MB.",
            )
        elif file_category == "document" and file_size > settings.MAX_DOCUMENT_FILE_SIZE_BYTES:
            max_mb = settings.MAX_DOCUMENT_FILE_SIZE_BYTES / (1024 * 1024)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Document exceeds maximum permitted size of {max_mb:.0f} MB.",
            )

        # 4. Create unique storage key
        safe_name = sanitize_filename(filename)
        unique_id = uuid.uuid4().hex
        storage_key = f"{portfolio_id}/{unique_id}_{safe_name}"

        # 4. Save to target storage
        if settings.MEDIA_STORAGE_BACKEND == "local":
            dest_path = os.path.join(settings.MEDIA_LOCAL_DIR, storage_key)
            os.makedirs(os.path.dirname(dest_path), exist_ok=True)
            with open(dest_path, "wb") as f:
                f.write(file_bytes)
        else:
            # S3 / Cloudflare R2 Upload
            import boto3

            s3_client = boto3.client(
                "s3",
                endpoint_url=settings.S3_ENDPOINT_URL or None,
                aws_access_key_id=settings.S3_ACCESS_KEY_ID,
                aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
            )
            s3_client.put_object(
                Bucket=settings.S3_BUCKET_NAME,
                Key=storage_key,
                Body=file_bytes,
                ContentType=content_type,
            )

        # 5. Create database record
        media_asset = MediaAsset(
            portfolio_id=portfolio_id,
            file_name=safe_name,
            storage_key=storage_key,
            mime_type=content_type,
            file_size_bytes=file_size,
            alt_text=alt_text,
        )

        if db:
            db.add(media_asset)
            await db.flush()
            await db.refresh(media_asset)

        public_url = get_public_url(storage_key)
        return media_asset, public_url

    @staticmethod
    def delete_file(storage_key: str):
        """Remove file from storage backend."""
        if settings.MEDIA_STORAGE_BACKEND == "local":
            path = os.path.join(settings.MEDIA_LOCAL_DIR, storage_key)
            if os.path.exists(path):
                try:
                    os.remove(path)
                except OSError:
                    pass
        elif settings.S3_ACCESS_KEY_ID:
            import boto3

            s3_client = boto3.client(
                "s3",
                endpoint_url=settings.S3_ENDPOINT_URL or None,
                aws_access_key_id=settings.S3_ACCESS_KEY_ID,
                aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
            )
            s3_client.delete_object(Bucket=settings.S3_BUCKET_NAME, Key=storage_key)
