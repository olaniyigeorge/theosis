import Link from "next/link";
import { passage } from "./genesis";
import { generations, type Catalog } from "./lineage";

export function Relations({ id, data }: { id: string; data: Catalog }) {
  const { people, links } = data;
  const { ancestors, spouses, levels } = generations(id, links);
  function leaf(key: string, ref: string) {
    return (
      <div key={key}>
        <Link className="leaf" href={"/graph?focus=" + key}>
          {people[key].name}
        </Link>
        <a className="verse" href={passage(ref)}>
          {ref}
        </a>
      </div>
    );
  }
  function branches(rows: typeof levels, upward: boolean) {
    const through = upward ? "target" : "source";
    const relative = upward ? "source" : "target";
    const labels = upward
      ? ["Parents", "Grandparents", "Great-grandparents"]
      : ["Children", "Grandchildren", "Great-grandchildren"];
    return rows.map((level, index) => (
      <section key={labels[index]}>
        <small>{labels[index]}</small>
        {Array.from(new Set(level.map((e) => e[through]))).map((via) => (
          <div className="house" key={via}>
            {index > 0 && (
              <Link href={"/graph?focus=" + via}>Through {people[via].name}</Link>
            )}
            <div className="kin">
              {level.filter((e) => e[through] === via)
                .map((e) => leaf(e[relative], e.ref))}
            </div>
          </div>
        ))}
      </section>
    ));
  }
  return (
    <div className="family">
      {branches(ancestors, true).reverse()}
      <section>
        <Link className="pill primary" href={"/being/" + id}>
          {people[id].name} · Profile
        </Link>
        {!!spouses.length && (
          <>
            <small>Spouse{spouses.length > 1 ? "s" : ""}</small>
            <div className="kin">
              {spouses.map((e) =>
                leaf(e.source === id ? e.target : e.source, e.ref),
              )}
            </div>
          </>
        )}
      </section>
      {branches(levels, false)}
      {levels.length < 3 && (
        <p>Further descendants haven’t been recorded here yet.</p>
      )}
    </div>
  );
}
