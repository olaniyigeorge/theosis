"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Frame } from "./discovery/frame";
import { discover, labels, type People } from "./discovery/genesis";

export default function Home({ people }: { people: People }) {
  const importedPeople = Object.entries(people)
    .filter(([, p]) => !p.episodes.length)
    .map(([id, p]) => [id, p.name]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ReturnType<typeof discover> | null>(
    null,
  );
  const [matchedNames, setMatchedNames] = useState<typeof importedPeople>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  function search(value: string) {
    if (!value.trim()) return;
    setQuery(value);
    setMatchedNames(
      importedPeople.filter(([, name]) =>
        value
          .toLowerCase()
          .split(/[^a-z]+/)
          .includes(name.split(",")[0].toLowerCase()),
      ),
    );
    setResults(discover(value, people));
    requestAnimationFrame(() => heading.current?.focus());
  }

  
  return (
    <Frame active="Discover">
      <section className="intro reveal">
        <div className="kicker">✦　 Discover your season</div>
        <h1>
          Find your story
          <br />
          <em>in Scripture.</em>
        </h1>
        <p>
          Share what you’re going through. Meet someone in Genesis who walked a
          similar path.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            search(query);
          }}
        >
          <input
            aria-label="What are you going through?"
            placeholder="I feel forgotten by someone I helped…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={1000}
            required
            pattern=".*\S.*"
          />
          <button aria-label="Find my story">→</button>
        </form>
        <div className="options">
          {["Waiting", "Betrayal", "Grief", "Calling", "Reconciliation"].map(
            (t) => (
              <button key={t} onClick={() => search(t)}>
                {t}
              </button>
            ),
          )}
        </div>
      </section>
      <div className="footnote">
        <span>Private · Matched on this device</span>
        <Link href="/being/joseph">Follow Joseph’s journey</Link>
      </div>
      {results && (
        <section
          className="results"
          key={JSON.stringify(results.map((m) => [m.id, m.index]))}
        >
          <div className="kicker">Genesis　/　Story matches</div>
          <h2 tabIndex={-1} ref={heading}>
            {results.length
              ? "Stories to explore"
              : matchedNames.length
                ? "Family connections"
                : "Try another season"}
          </h2>
          <p>
            {results.length
              ? "These parallels are invitations to reflect. Only you can discern how they fit your life."
              : matchedNames.length
                ? "These people appear in our lineage records."
                : "We couldn’t match those words to our current stories. Choose a theme to explore."}
          </p>
          {matchedNames.map(([id, name]) => (
            <Link className="row" key={id} href={"/being/" + id}>
              <h3>{name} · Family connections →</h3>
            </Link>
          ))}
          {!results.length && !matchedNames.length && (
            <div className="options">
              {labels.map((t) => (
                <button key={t} onClick={() => search(t)}>
                  {t}
                </button>
              ))}
            </div>
          )}
          {results.map(({ id, index, episode, shared }) => (
            <Link
              key={id}
              className="row reveal"
              href={`/story/${id}-${index + 1}`}
            >
              <small>
                {shared.join(" · ") || people[id].name}　/　{episode[1]}
              </small>
              <h3>
                {people[id].name} · {episode[0]}　→
              </h3>
              <p>{episode[2]}</p>
            </Link>
          ))}
          <a className="pill" href="#">
            ↑　Search again
          </a>
        </section>
      )}
    </Frame>
  );
}
