import asyncio

from google import genai
from google.genai import types

from .base import EmbeddingProvider, EmbeddingResult


class GeminiEmbeddingProvider(EmbeddingProvider):
    provider_name = "gemini"
    model_name = "gemini-embedding-2"
    dimension = 1536  # truncated via output_dimensionality - must match OpenAI's dim

    def __init__(self, api_key: str):
        self.client = genai.Client(api_key=api_key)

    async def embed(self, texts: list[str]) -> list[EmbeddingResult]:
        # Bound concurrent requests and preserve input order for cosine ranking.
        limit = asyncio.Semaphore(4)

        async def one(text):
            async with limit:
                resp = await self.client.aio.models.embed_content(
                    model=self.model_name,
                    contents=text,
                    config=types.EmbedContentConfig(
                        output_dimensionality=self.dimension
                    ),
                )
                return EmbeddingResult(
                    resp.embeddings[0].values,
                    self.provider_name,
                    self.model_name,
                    self.dimension,
                )

        return await asyncio.gather(*(one(text) for text in texts))
