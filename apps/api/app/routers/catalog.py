from fastapi import APIRouter

from app.db.dependencies import async_db_session_dependency
from app.services.catalog import published_catalog

router = APIRouter(tags=["catalog"])


@router.get("/catalog")
async def catalog(session: async_db_session_dependency):
    return await published_catalog(session)
