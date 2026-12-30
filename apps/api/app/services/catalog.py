from sqlalchemy import select
from sqlalchemy.orm import aliased

from app.db.models import (
    Edge,
    Node,
    NodeType,
    ReviewStatus,
    ScriptureEntityType,
    ScriptureRef,
)


async def published_catalog(session):
    """Only public, cited connections between published nodes."""
    published = ReviewStatus.PUBLISHED
    profiles = await session.scalars(
        select(Node)
        .where(
            Node.review_status == published,
            Node.type == NodeType.BEING,
            Node.data["slug"].astext.is_not(None),
        )
        .order_by(Node.created_at, Node.data["slug"].astext)
    )
    people = {}
    slugs = {}
    for node in profiles:
        slug = node.data["slug"]
        slugs[node.id] = slug
        people[slug] = {
            "name": node.data["name"],
            "description": node.data["description"],
            "episodes": [],
        }

    target = aliased(Node)
    statement = (
        select(Edge, target, ScriptureRef)
        .join(target, target.id == Edge.target_id)
        .join(ScriptureRef, ScriptureRef.entity_id == Edge.id)
        .where(
            Edge.review_status == published,
            target.review_status == published,
            Edge.relationship_type.in_(["appears_in", "parent_of", "spouse_of"]),
            ScriptureRef.entity_type == ScriptureEntityType.EDGE,
        )
        .order_by(Edge.id, ScriptureRef.created_at, ScriptureRef.id)
    )
    links, seen, episodes = [], set(), []
    for edge, node, source in (await session.execute(statement)).all():
        slug = slugs.get(edge.source_id)
        if not slug or edge.id in seen:
            continue
        seen.add(edge.id)
        ref = f"{source.book} {source.chapter_start}:{source.verse_start}"
        if source.verse_end:
            ref += f"-{source.verse_end}"
        if edge.relationship_type == "appears_in" and node.type == NodeType.STORY_SLOT:
            data = node.data
            episode = [
                data["title"],
                ref,
                data["summary"],
                data.get("reflection") or "",
                *data.get("themes", []),
            ]
            episodes.append((data.get("narrative_order") or 0, slug, episode))
        elif node.id in slugs and edge.relationship_type in ("parent_of", "spouse_of"):
            links.append(
                {
                    "source": slug,
                    "target": slugs[node.id],
                    "kind": edge.relationship_type,
                    "ref": ref,
                }
            )
    for _, slug, episode in sorted(episodes):
        people[slug]["episodes"].append(episode)
    return {"people": people, "links": links}
