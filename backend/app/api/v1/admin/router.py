from fastapi import APIRouter
from app.api.v1.admin.profile import router as profile_router
from app.api.v1.admin.projects import router as projects_router
from app.api.v1.admin.skills import router as skills_router
from app.api.v1.admin.experiences import router as experiences_router
from app.api.v1.admin.educations import router as educations_router
from app.api.v1.admin.publications import router as publications_router
from app.api.v1.admin.certifications import router as certifications_router
from app.api.v1.admin.media import router as media_router
from app.api.v1.admin.sections import router as sections_router
from app.api.v1.admin.themes import router as themes_router
from app.api.v1.admin.publishing import router as publishing_router
from app.api.v1.admin.blog import router as blog_router
from app.api.v1.admin.startup import router as startup_router
from app.api.v1.admin.services import router as services_router
from app.api.v1.admin.messages import router as messages_router
from app.api.v1.admin.users import router as users_router

admin_router = APIRouter(prefix="/admin")

# Attach sub-routers
admin_router.include_router(profile_router)
admin_router.include_router(projects_router)
admin_router.include_router(skills_router)
admin_router.include_router(experiences_router)
admin_router.include_router(educations_router)
admin_router.include_router(publications_router)
admin_router.include_router(certifications_router)
admin_router.include_router(media_router)
admin_router.include_router(sections_router)
admin_router.include_router(themes_router)
admin_router.include_router(publishing_router)
admin_router.include_router(blog_router)
admin_router.include_router(startup_router)
admin_router.include_router(services_router)
admin_router.include_router(messages_router)
admin_router.include_router(users_router)
