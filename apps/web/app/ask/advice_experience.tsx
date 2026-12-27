"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./advice.module.css";
import {
  QUERY_MAX_LENGTH,
  QUERY_MIN_LENGTH,
  requestScriptureAdvice,
} from "./api";
import {
  ScriptureAdviceError,
  type AdviceExchange,
  type ScriptureCitation,
} from "./types";
import { Frame } from "../discovery/frame";
import { ThinkingOrb } from "thinking-orbs";

const SUGGESTIONS = [
  "How do I forgive someone who hasn't asked for it?",
  "What does Scripture say about burnout and rest?",
  "How should I respond to unexpected betrayal?",
  "Where do I find peace when anxiety takes over?",
] as const;

type Status = "idle" | "loading" | "error";

export default function AdviceExperience() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const answers = useRef<HTMLDivElement>(null);
  const [exchanges, setExchanges] = useState<AdviceExchange[]>([]);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const trimmedLength = query.trim().length;
  const overLimit = trimmedLength > QUERY_MAX_LENGTH;
  const canSubmit =
    status !== "loading" &&
    trimmedLength >= QUERY_MIN_LENGTH &&
    trimmedLength <= QUERY_MAX_LENGTH;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    const askedQuery = query.trim();
    setStatus("loading");
    setErrorMessage(null);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await requestScriptureAdvice(
        askedQuery,
        controller.signal,
      );
      const exchange: AdviceExchange = {
        id: `${Date.now()}`,
        query: askedQuery,
        response,
        askedAt: Date.now(),
      };
      setExchanges((prev) => [exchange, ...prev]);
      setQuery("");
      requestAnimationFrame(() => answers.current?.focus());
      setStatus("idle");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      const message =
        err instanceof ScriptureAdviceError
          ? err.message
          : "Something went wrong. Try again.";
      setErrorMessage(message);
      setStatus("error");
    }
  }

  return (
    <Frame active="Ask">
      <section className={styles.page}>
        <div className="reveal">
          <div className="kicker">✦　Ask Scripture</div>
          <h1>
            What are you
            <br />
            <em>carrying?</em>
          </h1>
          <p>
            Bring a question from your life. Read a reflection alongside the
            passages it draws from.
          </p>
        </div>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.composer}>
            <textarea
              aria-label="Your question"
              ref={input}
              placeholder="How do I hold on to hope while I wait?"
              rows={4}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={status === "loading"}
              aria-invalid={overLimit}
            />
            <div className={styles.actions}>
              <span className={overLimit ? styles.limit : undefined}>
                {trimmedLength} / {QUERY_MAX_LENGTH}
              </span>
              <button disabled={!canSubmit} type="submit">
                {status === "loading" ? "Seeking…" : "Ask Scripture　↑"}
              </button>
            </div>
          </div>
          <p className={styles.note}>
            Your question goes to an AI service. Leave out identifying details.
          </p>
          {status !== "loading" && !exchanges.length && (
            <div className={styles.suggestions}>
              <small>Questions to start with</small>
              {SUGGESTIONS.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => {
                    setQuery(s);
                    input.current?.focus();
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {status === "loading" && (
            <div className={styles.loading} role="status">
              <div aria-hidden="true">
                <ThinkingOrb state="searching" />
              </div>
              Finding passages and preparing your reflection…
            </div>
          )}
          {status === "error" && (
            <div className={styles.error} role="alert">
              <p>{errorMessage}</p>
              <button disabled={!canSubmit} type="submit">
                Try again
              </button>
            </div>
          )}
        </form>
        <div className={styles.answers} tabIndex={-1} ref={answers}>
          {exchanges.map((exchange) => (
            <ExchangeView key={exchange.id} exchange={exchange} />
          ))}
        </div>
      </section>
    </Frame>
  );
}

function ExchangeView({ exchange }: { exchange: AdviceExchange }) {
  return (
    <article className={styles.exchange}>
      <small>Your question</small>
      <h2 className={styles.question}>{exchange.query}</h2>
      <div className={styles.adviceCard}>
        <p className={styles.adviceText}>{exchange.response.advice}</p>
      </div>

      <p className={styles.citationsHeading}>
        Explore {exchange.response.citations.length}{" "}
        {exchange.response.citations.length === 1 ? "reference" : "references"}
      </p>

      {exchange.response.citations.length === 0 ? (
        <p className={styles.citationsEmpty}>
          No reference cleared verification for this specific answer.
        </p>
      ) : (
        <div className={styles.citationList}>
          {exchange.response.citations.map((citation, i) => (
            <CitationRow key={i} citation={citation} />
          ))}
        </div>
      )}
    </article>
  );
}

function CitationRow({ citation }: { citation: ScriptureCitation }) {
  const ref = citation.verse_end
    ? `${citation.book} ${citation.chapter}:${citation.verse_start}-${citation.verse_end}`
    : `${citation.book} ${citation.chapter}:${citation.verse_start}`;

  return (
    <details className={styles.citation}>
      <summary className={styles.citationSummary}>
        <span className={styles.citationRef}>{ref}</span>
        <span className={styles.citationTranslation}>
          {citation.translation}
        </span>
        <span className={styles.verifiedTag}>Read</span>
      </summary>
      <p className={styles.citationText}>{citation.text}</p>
    </details>
  );
}
