from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from app.db.dependencies import async_db_session_dependency
from app.db.index import db_manager
from app.schemas.ai_draft import AIDraftRequest, AIDraftResponse
from app.schemas.scripture_advice import ScriptureAdviceRequest, ScriptureAdviceResponse
from app.services.ai_drafts import AIDraftGenerationError, AIDraftService
from app.services.catalog import published_catalog
from app.services.retrieval import retrieve
from app.services.scripture_advice_service import (
    ScriptureAdviceGenerationError,
    ScriptureAdviceService,
)

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post(
    "/draft", response_model=AIDraftResponse, status_code=status.HTTP_201_CREATED
)
async def create_ai_draft(
    payload: AIDraftRequest,
    session: async_db_session_dependency,
) -> AIDraftResponse:
    service = AIDraftService(session)

    try:
        return await service.generate_and_create(payload)
    except AIDraftGenerationError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(error),
        ) from error


@router.post(
    "/advice", response_model=ScriptureAdviceResponse, status_code=status.HTTP_200_OK
)
async def get_scripture_advice(
    payload: ScriptureAdviceRequest,
) -> ScriptureAdviceResponse:
    async with db_manager.get_session() as session:
        catalog = await published_catalog(session)
    context = await retrieve(payload.query, catalog)
    service = ScriptureAdviceService()
    try:
        return await service.get_advice(payload.query, context)
    except ScriptureAdviceGenerationError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to prepare a verified answer. Please try again.",
        ) from error
