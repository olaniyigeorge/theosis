import Link from "next/link";
import { notFound } from "next/navigation";
import { Frame } from "../discovery/frame";
import { catalog } from "../discovery/catalog";
import { Relations } from "../discovery/relations";

export default async function Tree({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string }>;
}) {
  const { focus } = await searchParams;
  const data = await catalog();
  const id = focus || "abraham";
  if (!Object.hasOwn(data.people, id)) notFound();
  return (
    <Frame active="Lineage">
      <section className="sheet tree reveal" key={id}>
        <Link className="kicker" href="/journeys">
          ←　People of Scripture
        </Link>
        <h1>{data.people[id].name}’s family</h1>
        <p>
          Choose a relative to follow their branch. Open a verse to read the
          connection.
        </p>
        <Relations id={id} data={data} />
      </section>
    </Frame>
  );
}
