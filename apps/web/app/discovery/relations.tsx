import Link from "next/link";
import { passage } from "./genesis";
import { generations, type Catalog } from "./lineage";

export function Relations({ id, data }: { id: string; data: Catalog }) {
  const { people, links } = data;
  const { parents, spouses, levels } = generations(id, links);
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
  return (
    <div className="family">
      {!!parents.length && (
        <section>
          <small>Parents</small>
          <div className="kin">{parents.map((e) => leaf(e.source, e.ref))}</div>
        </section>
      )}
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
      {levels.map((level, index) => (
        <section key={index}>
          <small>
            {["Children", "Grandchildren", "Great-grandchildren"][index]}
          </small>
          {Array.from(new Set(level.map((e) => e.source))).map((parent) => (
            <div className="house" key={parent}>
              {index > 0 && (
                <Link href={"/graph?focus=" + parent}>
                  Through {people[parent].name}
                </Link>
              )}
              <div className="kin">
                {level
                  .filter((e) => e.source === parent)
                  .map((e) => leaf(e.target, e.ref))}
              </div>
            </div>
          ))}
        </section>
      ))}
      {levels.length < 3 && (
        <p>Further descendants haven’t been recorded here yet.</p>
      )}
    </div>
  );
}
