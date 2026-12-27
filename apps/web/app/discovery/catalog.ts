import type { Catalog } from "./lineage";

export async function catalog(): Promise<Catalog> {
  const base = (process.env.BACKEND_URL || "http://127.0.0.1:8000").replace(
    /\/(ai\/?)?$/,
    "",
  );
  const response = await fetch(base + "/catalog", {
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Unable to load the Scripture catalog");
  return response.json();
}
