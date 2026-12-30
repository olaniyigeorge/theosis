"""Only run on a disposable database with a separate test Redis instance."""

import asyncio
import os
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.scripts.import_catalog import main, records


@pytest.mark.skipif(
    os.getenv("TEST_CATALOG_DATABASE") != "1", reason="Requires test services"
)
def test_import_and_public_catalog():
    asyncio.run(main())
    asyncio.run(main())
    (_, nodes), (_, edges), _ = records()
    with TestClient(app) as client:
        assert client.get("/ready").status_code == 200
        with patch.object(app.state.redis, "ping", AsyncMock(side_effect=TimeoutError)):
            assert client.get("/ready").status_code == 503
            assert client.get("/health").status_code == 200
        catalog = client.get("/catalog").raise_for_status().json()
        people = catalog["people"]
        episodes = sum(len(person["episodes"]) for person in people.values())
        assert len(people) + episodes == len(nodes)
        assert len(catalog["links"]) + episodes == len(edges)
        assert all(edge["ref"] for edge in catalog["links"])
        assert any(
            edge["source"] == "amram" and edge["target"] == "moses"
            for edge in catalog["links"]
        )

        llm = AsyncMock()
        llm.generate_structured.side_effect = [
            {
                "references": [
                    {
                        "book": "Exodus",
                        "chapter": 6,
                        "verse_start": 20,
                        "relevance": "Parents",
                    }
                ]
            },
            {"paragraphs": [{"text": "Moses was a son of Amram.", "passage": 1}]},
        ]
        bible = AsyncMock()
        bible.get_passage.return_value = SimpleNamespace(
            translation_name="KJV",
            verses=[
                SimpleNamespace(
                    book_name="Exodus", chapter=6, verse=20, text="Test passage"
                )
            ],
        )
        service = "app.services.scripture_advice_service"
        with (
            patch(service + ".get_llm_provider", return_value=llm),
            patch(service + ".get_bible_provider", return_value=bible),
            patch("app.services.retrieval.settings.EMBEDDING_PROVIDER", "disabled"),
        ):
            answer = client.post(
                "/ai/advice", json={"query": "Who was the father of Moses?"}
            )
        assert answer.raise_for_status().json()["advice"].endswith("(Exodus 6:20)")
        assert (
            "Amram is a parent of Moses"
            in llm.generate_structured.await_args_list[0].kwargs["user_prompt"]
        )
