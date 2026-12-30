from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.schemas.scripture_advice import SuggestedReference
from app.services import retrieval
from app.services import scripture_advice_service as advice


async def test_graph_and_semantic_retrieval(monkeypatch):
    catalog = {
        "people": {
            "moses": {"name": "Moses", "episodes": []},
            "amram": {"name": "Amram", "episodes": []},
            "joseph": {
                "name": "Joseph",
                "episodes": [
                    ["Reunion", "Genesis 50:15-21", "Forgiveness", "", "Peace"],
                    ["Prison", "Genesis 39:7-23", "Injustice", "", "Testing"],
                ],
            },
        },
        "links": [
            {
                "source": "amram",
                "target": "moses",
                "kind": "parent_of",
                "ref": "Exodus 6:20",
            }
        ],
    }
    vector = lambda x, y: SimpleNamespace(vector=[x, y])
    provider = SimpleNamespace(
        provider_name="openai",
        model_name="fake",
        embed=AsyncMock(side_effect=[[vector(1, 0), vector(0, 1)], [vector(1, 0)]]),
    )
    monkeypatch.setattr(retrieval.settings, "EMBEDDING_PROVIDER", "openai")
    monkeypatch.setattr(retrieval.settings, "OPENAI_API_KEY", "mock")
    monkeypatch.setattr(retrieval, "get_embedding_provider", lambda: provider)
    monkeypatch.setattr(retrieval, "get_cache", AsyncMock(return_value=None))
    cache = AsyncMock()
    monkeypatch.setattr(retrieval, "update_cache", cache)
    query = "Moses and making amends"
    results = await retrieval.retrieve(query, catalog)
    assert "Amram is a parent of Moses" in results[0]
    assert "Genesis 50:15-21" in results[1]
    assert len(results) == 2
    assert query not in str(cache.await_args)
    provider.embed.side_effect = TimeoutError()
    assert await retrieval.retrieve("Moses", catalog) == results[:1]


def passage():
    verse = SimpleNamespace(
        book_name="Exodus", chapter=6, verse=20, text="Verified text"
    )
    return SimpleNamespace(verses=[verse], translation_name="KJV")


def reference():
    return SuggestedReference(
        book="Exodus", chapter=6, verse_start=20, relevance="Parents"
    )


async def test_only_verified_passages_reach_composition(monkeypatch):
    llm = AsyncMock()
    llm.generate_structured.side_effect = [
        {
            "references": [
                reference(),
                reference(),
                reference().model_copy(update={"chapter": 7}),
            ]
        },
        {"paragraphs": [{"text": "Consider his parents.", "passage": 1}]},
    ]
    monkeypatch.setattr(advice, "get_llm_provider", lambda: llm)
    bible = AsyncMock()
    bible.get_passage.return_value = passage()
    result = await advice.ScriptureAdviceService(bible).get_advice(
        "Who raised Moses?", ["Catalog clue"]
    )
    assert result.advice == "Consider his parents. (Exodus 6:20)"
    assert len(result.citations) == 1
    assert bible.get_passage.await_count == 2
    first, second = llm.generate_structured.await_args_list
    assert "Catalog clue" in first.kwargs["user_prompt"]
    prompt = second.kwargs["user_prompt"]
    assert (
        "Verified text" in prompt
        and "Catalog clue" not in prompt
        and "7:20" not in prompt
    )


@pytest.mark.parametrize(
    "change", [{"verse_end": 21}, {"book": "Genesis"}, {"verse_start": 0}]
)
async def test_drop_partial_or_wrong_passage(change):
    bible = AsyncMock()
    bible.get_passage.return_value = passage()
    service = advice.ScriptureAdviceService(bible)
    assert not await service._verify_references([reference().model_copy(update=change)])


@pytest.mark.parametrize("index,text", [(2, "Text"), (0, "Text"), (1, "See John 3:16")])
async def test_reject_unsupported_citations(index, text):
    bible = AsyncMock()
    bible.get_passage.return_value = passage()
    service = advice.ScriptureAdviceService(bible)
    llm = AsyncMock()
    llm.generate_structured.return_value = {
        "paragraphs": [{"text": text, "passage": index}]
    }
    with pytest.raises(advice.ScriptureAdviceGenerationError):
        await service._compose_advice(
            llm, "Question", await service._verify_references([reference()])
        )
