import Link from "next/link";
import { Frame } from "../discovery/frame";
import { catalog } from "../discovery/catalog";

export default async function People() {
  const { people, links } = await catalog();
  const members = Object.keys(people);
  const ids = members.filter((k) => people[k].episodes.length);
  const importedPeople = members.filter((k) => !people[k].episodes.length);
  return (
    <Frame active="People">
      <section className="sheet reveal">
        <div className="kicker">Scripture　/　{members.length} people</div>
        <h1>People of Scripture</h1>
        <div className="catalog">
          {ids.map((id) => (
            <Link className="row" key={id} href={"/being/" + id}>
              <h3>{people[id].name}</h3>
              <small>{people[id].episodes.map((e) => e[4]).join(" · ")}</small>
            </Link>
          ))}
        </div>
        <h2>Lineage records</h2>
        <div className="catalog">
          {importedPeople.map((id) => (
            <Link key={id} className="row" href={"/being/" + id}>
              <h3>{people[id].name}</h3>
              <small>
                {links.find((e) => e.source === id || e.target === id)?.ref}
              </small>
            </Link>
          ))}
        </div>
      </section>
    </Frame>
  );
}
