"""Rank published stories and cited family edges before passage selection."""

import asyncio
import hashlib
import json
import logging
import math
import re

from google.genai.errors import APIError as GeminiError
from httpx import HTTPError
from openai import OpenAIError

from app.embeddings.registry import get_embedding_provider
from app.infra.redis import get_cache, update_cache
from config import settings

logger = logging.getLogger(__name__)


async def similarities(query, documents, provider):
    # Cache only public catalog vectors. Never persist readers' questions.
    digest = hashlib.sha256(json.dumps(documents).encode()).hexdigest()
    key = f"stories:{provider.provider_name}:{provider.model_name}:{digest}"
    vectors = await get_cache(key)
    if vectors is None or len(vectors) != len(documents):
        vectors = [r.vector for r in await provider.embed(documents)]
        if len(vectors) != len(documents):
            raise ValueError("Incomplete embedding batch")
        await update_cache(key, vectors, ttl=86400)
    question = (await provider.embed([query]))[0].vector
    return [
        sum(a * b for a, b in zip(question, vector, strict=True))
        / (math.hypot(*question) * math.hypot(*vector))
        for vector in vectors
    ]


async def retrieve(query, catalog):
    people = catalog["people"]
    words = set(re.findall(r"[a-z]+", query.lower()))
    named = {slug for slug in people if slug.split("-")[0] in words}
    nearby = {
        slug
        for edge in catalog["links"]
        if named.intersection((edge["source"], edge["target"]))
        for slug in (edge["source"], edge["target"])
    }
    edges = []
    for edge in catalog["links"]:
        a, b = edge["source"], edge["target"]
        hits = len(named.intersection((a, b)))
        if hits or (edge["kind"] == "parent_of" and b in nearby):
            relation = "parent of" if edge["kind"] == "parent_of" else "spouse of"
            edges.append(
                (
                    hits,
                    f"{people[a]['name']} is a {relation} {people[b]['name']} ({edge['ref']})",
                )
            )

    stories = [
        (slug, ref, f"{person['name']} — {title}. {summary} {' '.join(tags)}")
        for slug, person in people.items()
        for title, ref, summary, _, *tags in person["episodes"]
    ]
    scores = [0.0] * len(stories)
    if stories and getattr(
        settings, settings.EMBEDDING_PROVIDER.upper() + "_API_KEY", ""
    ):
        try:
            scores = await asyncio.wait_for(
                similarities(query, [s[2] for s in stories], get_embedding_provider()),
                6,
            )
        except (
            GeminiError,
            OpenAIError,
            HTTPError,
            TimeoutError,
            ValueError,
            ZeroDivisionError,
        ) as exc:
            logger.warning("Story embeddings unavailable (%s)", type(exc).__name__)
    ranked = []
    terms = {w for w in words if len(w) > 4}
    for (slug, ref, text), similarity in zip(stories, scores):
        overlap = len(terms.intersection(re.findall(r"[a-z]+", text.lower())))
        score = (
            similarity
            + 0.25 * overlap
            + (0.4 if slug in named else 0.1 if slug in nearby else 0)
        )
        if score >= 0.2:
            ranked.append((score, f"{text} ({ref})"))
    context = [text for _, text in sorted(edges, reverse=True)[:12]]
    context.extend(text for _, text in sorted(ranked, reverse=True)[:5])
    logger.info(
        "Ask retrieval edges=%d stories=%d", min(12, len(edges)), min(5, len(ranked))
    )
    return context
