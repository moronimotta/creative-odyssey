import { useMemo, useRef, useState } from "react";
import { key, stripAccents } from "../lib/greek";
import { Gk } from "../lib/text";
import { useT } from "../i18n";
import type { Lesson, ReadingLine, Vocab } from "../lib/types";

type Entry = Vocab & { from: number };
type Lookup = { gloss: string } | { entry: Entry; exact: boolean } | null;

/** Index of every word taught up to and including this lesson, for tap-a-word lookups. */
function buildIndex(earlier: Lesson[]): Map<string, Entry> {
  const index = new Map<string, Entry>();
  const add = (k: string, e: Entry) => {
    if (k && !index.has(k)) index.set(k, e);
  };
  [...earlier].reverse().forEach((l) =>
    (l.vocab ?? []).forEach((v) => {
      const entry = { ...v, from: l.n };
      v.gr.split(/[,\s]+/).forEach((w) => {
        const k = key(w);
        if (k.length > 1 && !/^(ο|η|το|οι|αι|τα)$/.test(k)) add(k, entry);
      });
      if (v.lemma) add(key(v.lemma), entry);
    })
  );
  return index;
}

function lookup(index: Map<string, Entry>, word: string, line: ReadingLine): Lookup {
  const k = key(word);
  for (const [gw, en] of Object.entries(line.gloss ?? {})) if (key(gw) === k) return { gloss: en };
  const exact = index.get(k);
  if (exact) return { entry: exact, exact: true };
  // Inflected forms: longest shared beginning with a known word.
  let best: Entry | null = null;
  let bestLen = 0;
  for (const [vk, entry] of index) {
    let p = 0;
    while (p < k.length && p < vk.length && k[p] === vk[p]) p++;
    if (p >= 3 && p >= Math.min(k.length, vk.length) - 2 && p > bestLen) {
      best = entry;
      bestLen = p;
    }
  }
  return best ? { entry: best, exact: false } : null;
}

export function Reader({ lesson, earlier, onFinishedHidden }: { lesson: Lesson; earlier: Lesson[]; onFinishedHidden(): void }) {
  const t = useT();
  const lines = lesson.reading?.lines ?? [];
  const index = useMemo(() => buildIndex(earlier), [earlier]);
  const [opts, setOpts] = useState({ english: false, glosses: false, accents: true, cover: false });
  const [uncovered, setUncovered] = useState<Set<number>>(new Set());
  const [active, setActive] = useState<{ line: number; word: number; text: string } | null>(null);
  const [aloud, setAloud] = useState(-1);
  const [status, setStatus] = useState("");
  const rows = useRef<(HTMLLIElement | null)[]>([]);

  const toggle = (k: keyof typeof opts, label: string) => (
    <label className="toggle">
      <input type="checkbox" checked={opts[k]} onChange={(e) => { setOpts((o) => ({ ...o, [k]: e.target.checked })); setUncovered(new Set()); }} />
      {label}
    </label>
  );

  function step(d: number) {
    const nextLine = Math.min(lines.length, Math.max(0, aloud + d));
    if (nextLine >= lines.length) {
      setAloud(-1);
      if (!opts.english) {
        setStatus(t("Finished with the English hidden ✓"));
        onFinishedHidden();
      } else {
        setStatus(t("Finished. Try once more with the English hidden to tick it off."));
      }
      return;
    }
    setAloud(nextLine);
    setStatus(t("Line {n} of {total} — say it out loud.", { n: nextLine + 1, total: lines.length }));
    rows.current[nextLine]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const result = active ? lookup(index, active.text, lines[active.line]) : null;

  return (
    <div className="reader">
      <div className="reader-tools">
        {toggle("english", t("English"))}
        {toggle("glosses", t("Glosses"))}
        {toggle("accents", t("Accents"))}
        {toggle("cover", t("Cover the Greek"))}
      </div>

      <ol className={`verse-lines${opts.english ? " show-trans" : ""}${opts.glosses ? " show-gloss" : ""}${opts.cover ? " cover-greek" : ""}`}>
        {lines.map((line, li) => {
          const parts = line.gr.match(/[\p{L}\p{M}᾽’']+|[^\p{L}\p{M}᾽’']+/gu) ?? [];
          return (
            <li
              key={line.n}
              value={line.n}
              ref={(el) => {
                rows.current[li] = el;
              }}
              className={`${li === aloud ? "aloud" : ""} ${uncovered.has(li) ? "uncovered" : ""}`}
              onClick={(e) => {
                if (opts.cover && !(e.target as HTMLElement).closest(".w")) setUncovered((s) => new Set(s).add(li));
              }}
            >
              {line.speaker && <span className="speaker">{line.speaker}:</span>}
              <div className="verse-greek" lang="grc">
                {parts.map((p, wi) =>
                  /\p{L}/u.test(p) ? (
                    <button
                      key={wi}
                      type="button"
                      className={`w${active?.line === li && active.word === wi ? " active" : ""}`}
                      onClick={() => setActive({ line: li, word: wi, text: p })}
                    >
                      {opts.accents ? p : stripAccents(p)}
                    </button>
                  ) : (
                    <span key={wi}>{p}</span>
                  )
                )}
              </div>
              {line.gloss && Object.keys(line.gloss).length > 0 && (
                <div className="verse-gloss">
                  {Object.entries(line.gloss).map(([a, b], gi) => (
                    <span key={a}>
                      {gi > 0 && " · "}
                      <span lang="grc">{a}</span> = <Gk text={b} />
                    </span>
                  ))}
                </div>
              )}
              <div className="verse-trans">{line.en}</div>
            </li>
          );
        })}
      </ol>

      <div className="aloud-bar">
        <button type="button" className="btn btn-sm btn-ghost-dark" disabled={aloud <= 0} onClick={() => step(-1)}>← {t("Prev line")}</button>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => step(1)}>
          {aloud === -1 ? (status ? t("Read again") : t("Start reading aloud")) : aloud === lines.length - 1 ? t("Finish ✓") : t("Next line →")}
        </button>
        <span className="muted" aria-live="polite">{status}</span>
      </div>

      <div className="gloss" aria-live="polite">
        {!active ? (
          <p className="gloss-empty">{t("Tap any Greek word to see its meaning.")}</p>
        ) : (
          <>
            <div className="gloss-word" lang="grc">{active.text}</div>
            {!result ? (
              <p className="gloss-empty">{t("Not in the word lists yet — it may be a form of a word you know. Check the grammar section.")}</p>
            ) : "gloss" in result ? (
              <>
                <div><strong><Gk text={result.gloss} /></strong></div>
                <div className="gloss-meta">{t("glossed for this line (no need to learn it yet)")}</div>
              </>
            ) : (
              <>
                <div>
                  <strong>{result.entry.en}</strong> — <span lang="grc">{result.entry.gr}</span>
                </div>
                <div className="gloss-meta">
                  <Gk text={[result.exact ? null : t("probably a form of this word"), result.entry.note, t("vocabulary of Lesson {n}", { n: result.entry.from })].filter(Boolean).join(" · ")} />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
