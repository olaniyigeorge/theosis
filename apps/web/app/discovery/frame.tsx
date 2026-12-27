import Link from "next/link";
import Dawn from "./dawn";

export function Frame({
  active,
  children,
}: {
  active: string;
  children: React.ReactNode;
}) {
  return (
    <div className={active === "Discover" ? "world home" : "world inner"}>
      <Dawn />
      <header className="bar">
        <Link className="brand" href="/">
          <svg
            width="32"
            height="36"
            viewBox="0 0 32 36"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path d="M2 33V16a14 14 0 0 1 28 0v17zM6 33V16a10 10 0 0 1 20 0v17M2 33q8-13 24-10M30 33q-5-7-12-9" />
            <path
              fill="currentColor"
              d="M16 10q0 6 5 6-5 0-5 6 0-6-5-6 5 0 5-6"
            />
          </svg>
          Theosis
        </Link>
        <nav>
          {[
            ["Discover", "/"],
            ["People", "/journeys"],
            ["Lineage", "/graph"],
            ["Ask", "/ask"],
          ].map(([name, url]) => (
            <Link
              key={name}
              aria-current={active === name ? "page" : undefined}
              href={url}
            >
              {name}
            </Link>
          ))}
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}
