import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Loading, useDocumentTitle } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { fromBeta, key } from "../lib/greek";
import { Gk } from "../lib/text";

export interface DictEntry {
  id: string;
  headword: string;
  forms: string;
  en: string;
  pos: string;
  gender?: string;
  note?: string;
  lessons: number[];
  origin?: string;
  english?: string[];
}

const POS: Record<string, string> = {
  v: "verb", n: "noun", adj: "adjective", adv: "adverb", prep: "preposition", pron: "pronoun",
  conj: "conjunction", part: "particle", num: "number", name: "name",
};
const GENDER: Record<string, string> = { m: "masculine", f: "feminine", n: "neuter" };

let cache: Promise<DictEntry[]> | null = null;
const loadDictionary = () => (cache ??= api<DictEntry[]>("GET", "/api/dictionary").catch((e) => { cache = null; throw e; }));

// Looser Greek key for transliterations: "pater" should find πατήρ, "anthropos" ἄνθρωπος.
const loose = (s: string) => key(s).replace(/η/g, "ε").replace(/ω/g, "ο");

/** Ordinary transliteration (anthropos, theos, psyche, hemera) → Beta Code letters. */
const translit = (q: string) =>
  q.toLowerCase().replace(/^h/, "").replace(/th/g, "q").replace(/ph/g, "f").replace(/ch|kh/g, "x").replace(/ps/g, "y").replace(/rh/g, "r");

const words = (s: string) => s.toLowerCase().split(/[^\p{L}-]+/u).filter(Boolean);

/** How well an entry matches the query (0 = not at all). Greek, Beta Code and English all work. */
export function score(e: DictEntry, query: string): number {
  const q = query.trim();
  if (!q) return 0;
  let best = 0;
  // Greek (typed directly, or as Beta Code like "lo/gos"), ignoring accents and breathings.
  const latin = /\p{Script=Latin}/u.test(q);
  for (const g of new Set([key(fromBeta(q)), latin ? key(fromBeta(translit(q))) : ""])) {
    if (!g) continue;
    const hw = key(e.headword);
    const l = loose(g);
    const s =
      hw === g ? 100
      : hw.startsWith(g) ? 80
      : key(e.forms).includes(g) ? 60
      : loose(e.headword).startsWith(l) ? 55
      : l.length > 2 && loose(e.forms).includes(l) ? 45
      : 0;
    best = Math.max(best, s);
  }
  // English: the meaning, then English words that come from it, then the origin note.
  const lq = q.toLowerCase();
  if (latin) {
    const meaning = words(e.en);
    if (meaning.includes(lq)) best = Math.max(best, 70);
    else if (meaning.some((w) => w.startsWith(lq)) || e.en.toLowerCase().includes(lq)) best = Math.max(best, 50);
    const derived = (e.english ?? []).map((w) => w.toLowerCase());
    if (derived.some((w) => w === lq)) best = Math.max(best, 65);
    else if (derived.some((w) => w.startsWith(lq))) best = Math.max(best, 40);
    if (lq.length > 3 && e.origin?.toLowerCase().includes(lq)) best = Math.max(best, 10);
  }
  return best;
}

export function search(entries: DictEntry[], query: string): DictEntry[] {
  if (!query.trim()) return [...entries].sort((a, b) => key(a.headword).localeCompare(key(b.headword), "el"));
  return entries
    .map((e) => [e, score(e, query)] as const)
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1] || key(a[0].headword).localeCompare(key(b[0].headword), "el"))
    .map(([e]) => e);
}

const EXAMPLES = ["θεός", "anthropos", "ship", "telephone", "fire", "pater"];

export function Dictionary() {
  useDocumentTitle("Dictionary");
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const [entries, setEntries] = useState<DictEntry[] | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    loadDictionary().then(setEntries, setError);
  }, []);

  const results = useMemo(() => (entries ? search(entries, query) : []), [entries, query]);
  const setQuery = (q: string) => setParams(q ? { q } : {}, { replace: true });

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <h1>Dictionary</h1>
          <p className="greek banner-greek" lang="grc">τὸ λεξικόν · look up a word, its meaning and its story</p>
        </div>
      </section>

      <main className="container dict">
        <div className="dict-search">
          <label className="search" htmlFor="dict-q">
            <span aria-hidden="true">🔍</span>
            <input
              id="dict-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Greek, English, or Latin letters (lo/gos)…"
              autoComplete="off"
              spellCheck={false}
              autoFocus
            />
          </label>
          <p className="dict-hint">
            Try{" "}
            {EXAMPLES.map((ex, i) => (
              <span key={ex}>
                {i > 0 && ", "}
                <button type="button" className="link-btn" onClick={() => setQuery(ex)}>
                  <Gk text={ex} />
                </button>
              </span>
            ))}
            . Accents don't matter.
          </p>
        </div>

        {error ? (
          <div className="card"><p>{error.message}</p></div>
        ) : !entries ? (
          <Loading label="Opening the lexicon…" />
        ) : (
          <>
            <p className="dict-count" role="status">
              {query.trim() ? `${results.length} ${results.length === 1 ? "word" : "words"} found` : `All ${entries.length} words from Module 1`}
            </p>
            {results.length === 0 && (
              <div className="card">
                <p>
                  Nothing in our word list yet. This dictionary grows with the course, so for now try{" "}
                  <a href={`https://logeion.uchicago.edu/${encodeURIComponent(fromBeta(query))}`} target="_blank" rel="noopener noreferrer">Logeion</a> or{" "}
                  <a href={`https://en.wiktionary.org/wiki/${encodeURIComponent(fromBeta(query))}`} target="_blank" rel="noopener noreferrer">Wiktionary</a>.
                </p>
              </div>
            )}
            <ul className="dict-list">
              {results.map((e) => (
                <li key={e.id} className="card dict-entry">
                  <div className="dict-head">
                    <h2 lang="grc" className="greek">{e.headword}</h2>
                    <span className="dict-pos">
                      {POS[e.pos] ?? e.pos}
                      {e.gender && `, ${GENDER[e.gender] ?? e.gender}`}
                    </span>
                  </div>
                  {e.forms !== e.headword && <p className="dict-forms" lang="grc">{e.forms}</p>}
                  <p className="dict-en">{e.en}</p>
                  {e.note && <p className="dict-note"><Gk text={e.note} /></p>}
                  {e.origin && (
                    <div className="dict-origin">
                      <h3>Origin</h3>
                      <p><Gk text={e.origin} /></p>
                    </div>
                  )}
                  {!!e.english?.length && (
                    <p className="dict-derived">
                      <strong>In English:</strong> {e.english.join(", ")}
                    </p>
                  )}
                  <p className="dict-lesson">
                    {e.lessons.map((n, i) => (
                      <span key={n}>
                        {i > 0 && " · "}
                        <Link to={user ? `/module-1/lesson-${n}` : "/signup"}>Lesson {n}</Link>
                      </span>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
