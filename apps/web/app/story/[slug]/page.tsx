import Link from "next/link";
import { notFound } from "next/navigation";
import { Frame } from "../../discovery/frame";
import { catalog } from "../../discovery/catalog";
import { passage } from "../../discovery/genesis";

export default async function Story({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { people } = await catalog();
  const id = Object.keys(people).find(
    (key) => slug.slice(0, slug.lastIndexOf("-")) === key,
  );
  if (!id) notFound();
  const person = people[id];
  const index = person.episodes.findIndex(
    (_, i) => slug === id + "-" + (i + 1),
  );
  if (index < 0) notFound();
  const [title, ref, summary, prompt, ...tags] = person.episodes[index];
  const next = person.episodes[index + 1];
  return (
    <Frame active="People">
      <article className="sheet reveal" key={slug}>
        <Link className="kicker" href={"/being/" + id}>
          ←　{person.name}　/　{index + 1} of {person.episodes.length}
        </Link>
        <div className="progress">
          {person.episodes.map(([name], i) => (
            <Link
              key={name}
              aria-label={name}
              href={`/story/${id}-${i + 1}`}
              aria-current={i === index ? "step" : undefined}
            />
          ))}
        </div>
        <small>{tags.join(" · ")}</small>
        <h1>{title}</h1>
        <p className="narrative">{summary}</p>
        <a
          className="pill"
          href={passage(ref)}
          target="_blank"
          rel="noreferrer"
        >
          Read {ref}
        </a>
        <blockquote>{prompt}</blockquote>
        <div className="options">
          {index > 0 && (
            <Link className="pill" href={`/story/${id}-${index}`}>
              ← Previous
            </Link>
          )}
          <Link
            className="pill primary"
            href={next ? `/story/${id}-${index + 2}` : "/graph?focus=" + id}
          >
            {next ? next[0] : "Explore the family tree"}　→
          </Link>
        </div>
      </article>
    </Frame>
  );
}
