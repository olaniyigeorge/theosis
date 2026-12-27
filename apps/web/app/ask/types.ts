export class ScriptureAdviceError extends Error {}
export type ScriptureCitation = {
  book: string;
  chapter: number;
  verse_start: number;
  verse_end: number | null;
  translation: string;
  text: string;
};
export type AdviceExchange = {
  id: string;
  query: string;
  response: { advice: string; citations: ScriptureCitation[] };
  askedAt: number;
};
