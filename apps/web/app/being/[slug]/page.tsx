import Link from "next/link";
import { notFound } from "next/navigation";
import { Frame } from "../../discovery/frame";
import { catalog } from "../../discovery/catalog";
import { Relations } from "../../discovery/relations";
export default async function Profile({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await catalog();
  if (!Object.hasOwn(data.people, slug)) notFound();
  const person = data.people[slug];
  return (
    <Frame active="People">
      <section className="sheet reveal">
        <Link className="kicker" href="/journeys">
          ←　People of Scripture
        </Link>
        <h1>{person.name}</h1>
        <Link className="pill" href={"/graph?focus=" + slug}>
          View family tree
        </Link>
        {person.episodes.length ? (
          <div className="timeline">
            {person.episodes.map(([title, ref, summary], i) => (
              <Link className="row" key={ref} href={`/story/${slug}-${i + 1}`}>
                <small>
                  {i + 1}　/　{ref}
                </small>
                <h3>{title}　→</h3>
                <p>{summary}</p>
              </Link>
            ))}
          </div>
        ) : (
          <p>{person.description}</p>
        )}
        <h2>Family connections</h2>
        <Relations id={slug} data={data} />
      </section>
    </Frame>
  );
}
