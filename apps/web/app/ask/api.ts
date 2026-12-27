import { ScriptureAdviceError, type AdviceExchange } from "./types";

export const QUERY_MIN_LENGTH = 3;
export const QUERY_MAX_LENGTH = 1000;

export async function requestScriptureAdvice(
  query: string,
  signal: AbortSignal,
): Promise<AdviceExchange["response"]> {
  const response = await fetch("/api/ai/advice", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
    signal,
  });
  const data = await response.json();
  if (!response.ok)
    throw new ScriptureAdviceError(
      typeof data.detail === "string"
        ? data.detail
        : "Could not retrieve advice. Please try again.",
    );
  return data;
}
