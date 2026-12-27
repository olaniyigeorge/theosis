"""Load reviewed seed data without replacing any existing database edits."""
import asyncio
import json
import os
import re
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

from dotenv import load_dotenv
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import create_async_engine

from app.db.models import Base, Node, Edge, ScriptureRef, NodeType, ReviewStatus, ScriptureEntityType

SEED = Path(__file__).resolve().parents[1] / "seed"


def uid(key):
    return uuid5(NAMESPACE_URL, "theosis:catalog:" + key)


def records():
    seed = json.loads((SEED / "stories.json").read_text())
    batches = json.loads((SEED / "lineages.json").read_text())
    people = seed["people"]
    links = []
    for family in seed["families"]:
        a, b = family["couple"]
        links.append((a, b, "spouse_of", "Genesis " + family["marriage"]))
        for child, ref in family["children"]:
            for parent in (a, b):
                links.append((parent, child, "parent_of", "Genesis " + ref))
    for batch in batches.values():
        for row in batch:
            links.append((row["parent"], row["child"], "parent_of", row["ref"]))
    for src, dst, _, _ in links:
        for slug in (src, dst):
            name, _, father = slug.partition("-")
            label = name.title() + (", son of " + father.title() if father else "")
            people.setdefault(slug, {"name": label, "episodes": []})

    nodes, edges, refs = [], [], {}
    status = dict(confidence="confirmed", review_status=ReviewStatus.PUBLISHED)

    def cite(kind, entity, ref):
        book, chapter, verse, end = re.fullmatch(r"(.+) (\d+):(\d+)(?:-(\d+))?", ref).groups()
        key = uid(f"ref:{entity}:{ref}")
        refs[key] = dict(id=key, entity_type=kind, entity_id=entity, book=book,
                         chapter_start=int(chapter), verse_start=int(verse),
                         verse_end=int(end) if end else None)

    for slug, person in people.items():
        episodes = person["episodes"]
        nodes.append(dict(id=uid(slug), type=NodeType.BEING, **status, data={
            "node_type": "being", "slug": slug, "name": person["name"], "nature": "human",
            "description": episodes[0][2] if episodes else f"{person['name']} appears in the biblical genealogies.",
            "themes": sorted({tag for ep in episodes for tag in ep[4:]}),
        }))
        for order, (title, ref, summary, reflection, *themes) in enumerate(episodes, 1):
            key = f"story:{slug}:{order}"
            nodes.append(dict(id=uid(key), type=NodeType.STORY_SLOT, **status, data={
                "node_type": "story_slot", "title": title, "summary": summary,
                "reflection": reflection, "themes": themes, "kind": "narrative",
                "granularity": "episode", "narrative_order": order,
            }))
            links.append((slug, key, "appears_in", "Genesis " + ref))

    for src, dst, relation, ref in links:
        key = uid(f"{src}:{relation}:{dst}")
        edges.append(dict(id=key, source_id=uid(src), target_id=uid(dst),
                          relationship_type=relation, **status))
        cite(ScriptureEntityType.EDGE, key, ref)
        for endpoint in (src, dst):
            cite(ScriptureEntityType.NODE, uid(endpoint), ref)
    return [(Node, nodes), (Edge, edges), (ScriptureRef, list(refs.values()))]


async def main():
    load_dotenv(SEED.parents[1] / ".env")
    url = os.environ["DATABASE_URL"].replace("postgresql://", "postgresql+asyncpg://", 1)
    engine = create_async_engine(url)
    try:
        async with engine.begin() as conn:
            tables = [model.__table__ for model in (Node, Edge, ScriptureRef)]
            await conn.run_sync(Base.metadata.create_all, tables=tables)
            for model, rows in records():
                result = await conn.execute(insert(model).values(rows).on_conflict_do_nothing(index_elements=["id"]))
                print(model.__tablename__, result.rowcount, "inserted")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
