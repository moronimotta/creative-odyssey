import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { GreekInput } from "../../context/GreekKeyboard";
import { dealMatch, FIELD_NAMES, fieldOptions, gradeUnit, initialAnswer, isGraded, TAGS, unitsFor, type Ctx, type MatchAnswer, type Result, type Unit } from "../../lib/grading";
import { msg, useI18n, useT } from "../../i18n";
import { isAutoGraded, shuffle } from "../../lib/mastery";
import { Gk } from "../../lib/text";
import type { Exercise as ExerciseData, Paradigm } from "../../lib/types";

const TYPE_LABEL: Record<string, string> = {
  match: msg("Match"), mcq: msg("Choose"), fill_blank: msg("Fill the gap"), label: msg("Label"), parse: msg("Parse"),
  translate_gr_en: msg("Greek → English"), translate_en_gr: msg("English → Greek"), conjugate: msg("Conjugate"),
  decline: msg("Decline"), stem_id: msg("Stem + ending"), word_study: msg("Word study"), comprehension: msg("Comprehension"),
  capstone: msg("Capstone"), flashcard: msg("Flashcards"),
};

/** Lower case without accents, for loose checks of typed English/Portuguese. */
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

// ---------- shared bits ----------

function Feedback({ result }: { result?: Result | null }) {
  const t = useT();
  if (!result) return null;
  const text = result.msg ?? (result.ok ? `✓ ${t("Correct")}` : `✗ ${t("Not quite")}`);
  return (
    <p className="fb" aria-live="polite">
      <Gk text={text} />
    </p>
  );
}

const stateClass = (ok?: boolean) => (ok == null ? "" : ok ? "correct" : "wrong");

/** Type an answer → compare with the model → rate yourself. Never auto-graded (spec §6.5 rule 7). */
export function SelfCheck({
  prompt,
  model,
  mustInclude = [],
  short,
  forceReveal,
  onRate,
}: {
  prompt: ReactNode;
  model: string;
  mustInclude?: string[];
  short?: boolean;
  forceReveal?: boolean;
  onRate?(ok: boolean): void;
}) {
  const t = useT();
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const [rated, setRated] = useState<boolean | null>(null);
  const reveal = shown || !!forceReveal;
  const missing = mustInclude.filter((w) => !plain(text).includes(plain(String(w))));

  return (
    <div className={`item self ${rated == null ? "" : rated ? "is-right" : "is-wrong"}`}>
      {prompt}
      {short ? (
        <input className="text-input" placeholder={t("What does it mean?")} value={text} onChange={(e) => setText(e.target.value)} />
      ) : (
        <textarea className="text-input" rows={2} placeholder={t("Your answer…")} value={text} onChange={(e) => setText(e.target.value)} />
      )}
      {!reveal && !forceReveal && (
        <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => setShown(true)}>
          {t("Compare with model")}
        </button>
      )}
      {reveal && (
        <>
          {text.trim() && missing.length > 0 && <p className="nudge">{t("Hint: did your answer mention “{words}”?", { words: missing.join("”, “") })}</p>}
          <div className="model">
            <strong>{t("Model:")}</strong> <Gk text={model} />
          </div>
          <div className="rate">
            {rated == null ? (
              <>
                <span>{t("How did you do?")}</span>
                <button type="button" className="btn btn-sm btn-olive" onClick={() => { setRated(true); onRate?.(true); }}>{t("Got it")}</button>
                <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => { setRated(false); onRate?.(false); }}>{t("Not yet")}</button>
              </>
            ) : (
              <span>{rated ? t("Marked as got it ✓") : t("Marked to review again")}</span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ---------- unit views ----------

interface UnitProps<A> {
  unit: Unit;
  answer: A;
  setAnswer(a: A): void;
  result?: Result | null;
}

function ChoiceView({ unit, answer, setAnswer, result }: UnitProps<number | null>) {
  const name = useMemo(() => `c-${Math.random().toString(36).slice(2)}`, []);
  if (unit.kind !== "choice") return null;
  const q = unit.item.q ?? "";
  return (
    <div className={`item ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>
      <p className="q">
        {unit.blank
          ? q.split("___").map((part, i) => (
              <span key={i}>
                {i > 0 && <span className="blank">＿＿</span>}
                <Gk text={part} />
              </span>
            ))
          : <Gk text={q} />}
      </p>
      <div className="options">
        {unit.options.map((o, i) => (
          <label key={i} className={`option ${result && i === unit.item.a ? "correct" : ""} ${result && !result.ok && i === answer ? "wrong" : ""}`}>
            <input type="radio" name={name} checked={answer === i} onChange={() => setAnswer(i)} />
            <Gk text={o} />
          </label>
        ))}
      </div>
      <Feedback result={result} />
    </div>
  );
}

function LabelView({ unit, answer, setAnswer, result }: UnitProps<Record<string, string>>) {
  const t = useT();
  if (unit.kind !== "label") return null;
  return (
    <div className={`item ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>
      <p className="q"><Gk text={unit.item.gr} /></p>
      <div className="label-rows">
        {Object.keys(unit.item.tags ?? {}).map((chunk) => (
          <div key={chunk} className={`label-row ${stateClass(result?.marks?.[chunk])}`}>
            <span className="chunk greek" lang="grc">{chunk}</span>
            <select aria-label={t("Function of {word}", { word: chunk })} value={answer[chunk] ?? ""} onChange={(e) => setAnswer({ ...answer, [chunk]: e.target.value })}>
              <option value="">—</option>
              {TAGS.map(([code, d]) => <option key={code} value={code}>{code} — {t(d)}</option>)}
            </select>
          </div>
        ))}
      </div>
      <Feedback result={result} />
    </div>
  );
}

function ParseView({ unit, answer, setAnswer, result }: UnitProps<Record<string, string>>) {
  const t = useT();
  if (unit.kind !== "parse") return null;
  return (
    <div className={`item ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>
      <p className="q"><Gk text={unit.item.gr} /></p>
      <div className="parse-fields">
        {Object.entries(unit.item.answer ?? {}).map(([field, value]) => (
          <label key={field} className={`parse-field ${stateClass(result?.marks?.[field])}`}>
            <span>{field === "lemma" ? t("dictionary form") : FIELD_NAMES[field] ? t(FIELD_NAMES[field]) : field}</span>
            {field === "lemma" ? (
              <GreekInput value={answer[field] ?? ""} onChange={(v) => setAnswer({ ...answer, [field]: v })} placeholder={t("dictionary form")} ariaLabel={t("dictionary form")} />
            ) : (
              <select aria-label={FIELD_NAMES[field] ? t(FIELD_NAMES[field]) : field} value={answer[field] ?? ""} onChange={(e) => setAnswer({ ...answer, [field]: e.target.value })}>
                <option value="">—</option>
                {fieldOptions(field, String(value)).map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
              </select>
            )}
          </label>
        ))}
      </div>
      <Feedback result={result} />
    </div>
  );
}

function TextAnswerView({ unit, answer, setAnswer, result }: UnitProps<string>) {
  const t = useT();
  if (unit.kind !== "en_gr" && unit.kind !== "exact") return null;
  return (
    <div className={`item ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>
      {unit.kind === "en_gr" ? (
        <>
          <p className="q">{unit.item.en ? unit.item.en : <Gk text={unit.item.prompt} />}</p>
          <GreekInput value={answer} onChange={setAnswer} placeholder={t("Type Greek, or use Beta Code: a)/nqrwpos")} ariaLabel={t("Your Greek answer")} />
        </>
      ) : (
        <>
          <p className="q"><Gk text={unit.item.gr} /></p>
          <input className="text-input" placeholder={t("English spelling")} value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </>
      )}
      <Feedback result={result} />
    </div>
  );
}

function StemView({ unit, answer, setAnswer, result }: UnitProps<{ stem: string; ending: string }>) {
  const t = useT();
  if (unit.kind !== "stem") return null;
  return (
    <div className={`item ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>
      <p className="q"><Gk text={unit.item.form} /></p>
      <div className="stem-row">
        <label className={stateClass(result?.marks?.stem)}>{t("Stem")} <GreekInput value={answer.stem} onChange={(v) => setAnswer({ ...answer, stem: v })} placeholder={t("stem")} ariaLabel={t("stem")} /></label>
        <label className={stateClass(result?.marks?.ending)}>{t("Ending")} <GreekInput value={answer.ending} onChange={(v) => setAnswer({ ...answer, ending: v })} placeholder={t("ending")} ariaLabel={t("ending")} /></label>
      </div>
      <Feedback result={result} />
    </div>
  );
}

const PERSONS = ["1sg", "2sg", "3sg", "1pl", "2pl", "3pl"];
const CASES = ["nom", "gen", "dat", "acc", "voc"];
const CELL_LABEL: Record<string, string> = {
  "1sg": msg("1st sg"), "2sg": msg("2nd sg"), "3sg": msg("3rd sg"), "1pl": msg("1st pl"), "2pl": msg("2nd pl"), "3pl": msg("3rd pl"),
  imp2sg: msg("command, sg"), imp2pl: msg("command, pl"), inf: msg("infinitive"),
  nom: msg("Nominative"), gen: msg("Genitive"), dat: msg("Dative"), acc: msg("Accusative"), voc: msg("Vocative"),
};
const CELL_WORDS: Record<string, string> = { mid: msg("middle"), m: msg("masc."), f: msg("fem."), n: msg("neut."), sg: msg("sg"), pl: msg("pl") };
/** "nom_sg" → "Nominative sg", "mid_1sg" → "middle 1st sg", in the reader's language. */
const cellLabel = (k: string, t: (s: string) => string) =>
  CELL_LABEL[k] ? t(CELL_LABEL[k]) : k.split("_").map((w) => (CELL_LABEL[w] ? t(CELL_LABEL[w]) : CELL_WORDS[w] ? t(CELL_WORDS[w]) : w)).join(" ");

function ParadigmView({ unit, answer, setAnswer, result }: UnitProps<Record<string, string>>) {
  const t = useT();
  if (unit.kind !== "paradigm") return null;
  const p: Paradigm = unit.paradigm;
  const cells = p.cells ?? {};
  const keys = Object.keys(cells);
  const first = keys[0];

  const cell = (k: string) => {
    if (!cells[k]) return <td key={k}>—</td>;
    if (k === first) return <td key={k}><span className="given greek" lang="grc">{cells[k]}</span></td>;
    return (
      <td key={k} className={stateClass(result?.marks?.[k])}>
        <GreekInput value={answer[k] ?? ""} onChange={(v) => setAnswer({ ...answer, [k]: v })} ariaLabel={cellLabel(k, t)} />
        {result?.corrections?.[k] && <span className="cell-answer greek" lang="grc">{result.corrections[k]}</span>}
      </td>
    );
  };

  let table: ReactNode;
  if (p.kind === "noun") {
    const rows = CASES.filter((c) => keys.some((k) => k.startsWith(c + "_")));
    table = (
      <table className="para-table">
        <thead><tr><th /><th>{t("Singular")}</th><th>{t("Plural")}</th></tr></thead>
        <tbody>{rows.map((c) => <tr key={c}><th scope="row">{cellLabel(c, t)}</th>{cell(`${c}_sg`)}{cell(`${c}_pl`)}</tr>)}</tbody>
      </table>
    );
  } else if (p.kind === "adjective") {
    const rows = [...new Set(keys.map((k) => k.replace(/_[mfn]$/, "")))];
    table = (
      <table className="para-table">
        <thead><tr><th /><th>{t("Masc.")}</th><th>{t("Fem.")}</th><th>{t("Neut.")}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r}><th scope="row">{cellLabel(r, t)}</th>{cell(`${r}_m`)}{cell(`${r}_f`)}{cell(`${r}_n`)}</tr>)}</tbody>
      </table>
    );
  } else if (p.kind === "list") {
    table = (
      <table className="para-table">
        <tbody>
          {(p.items ?? []).map(([gr]) => (
            <tr key={gr}>
              <th scope="row"><Gk text={gr} /></th>
              <td className={stateClass(result?.marks?.[gr])}>
                <input className="text-input" value={answer[gr] ?? ""} onChange={(e) => setAnswer({ ...answer, [gr]: e.target.value })} aria-label={t("Meaning of {word}", { word: gr })} />
                {result?.corrections?.[gr] && <span className="cell-answer">{result.corrections[gr]}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  } else {
    const personKeys = keys.filter((k) => PERSONS.includes(k));
    const other = keys.filter((k) => !PERSONS.includes(k));
    const grid = personKeys.length >= 4;
    table = (
      <table className="para-table">
        {grid && <thead><tr><th /><th>{t("Singular")}</th><th>{t("Plural")}</th></tr></thead>}
        <tbody>
          {grid
            ? ["1", "2", "3"].map((n) => <tr key={n}><th scope="row">{n === "1" ? t("1st") : n === "2" ? t("2nd") : t("3rd")}</th>{cell(`${n}sg`)}{cell(`${n}pl`)}</tr>)
            : personKeys.map((k) => <tr key={k}><th scope="row">{cellLabel(k, t)}</th>{cell(k)}</tr>)}
          {other.map((k) => <tr key={k}><th scope="row">{cellLabel(k, t)}</th>{cell(k)}</tr>)}
        </tbody>
      </table>
    );
  }

  return (
    <div className={`item ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>
      <p className="q">
        <Gk text={p.lemma} />
        {p.stem && <span className="muted"> · {t("stem")} <Gk text={p.stem} /></span>}
        {p.gender && <span className="muted"> · {t(({ m: "masculine", f: "feminine", n: "neuter" } as Record<string, string>)[p.gender] ?? p.gender)}</span>}
      </p>
      <div className="table-wrap">{table}</div>
      <Feedback result={result} />
    </div>
  );
}

function MatchView({ unit, answer, setAnswer, result }: UnitProps<MatchAnswer>) {
  const t = useT();
  const rights = useMemo(() => shuffle(answer.deal.map(([gr, en]) => (answer.reversed ? gr : en))), [answer.deal, answer.reversed]);
  if (unit.kind !== "match") return null;
  return (
    <div className={`ex-body-match ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`}>
      <div className="match-controls">
        <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => setAnswer(dealMatch(unit.pairs, answer.reversed))}>
          {unit.pairs.length > 8 ? t("New set") : t("Shuffle")}
        </button>
        <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => setAnswer(dealMatch(unit.pairs, !answer.reversed))}>
          {t("Swap direction")}
        </button>
      </div>
      <div className="match-rows">
        {answer.deal.map(([gr, en]) => {
          const left = answer.reversed ? en : gr;
          return (
            <div key={left} className={`match-row ${stateClass(result?.marks?.[left])}`}>
              <span className="match-left"><Gk text={left} /></span>
              <span aria-hidden="true">→</span>
              <select aria-label={t("Match for {word}", { word: left })} value={answer.picks[left] ?? ""} onChange={(e) => setAnswer({ ...answer, picks: { ...answer.picks, [left]: e.target.value } })}>
                <option value="">—</option>
                {rights.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          );
        })}
      </div>
      <Feedback result={result} />
    </div>
  );
}

/** Renders any unit. Used by lesson exercises and by the module test. */
export function UnitView(props: UnitProps<unknown> & { forceReveal?: boolean; onRate?(ok: boolean): void }) {
  const { unit } = props;
  switch (unit.kind) {
    case "choice": return <ChoiceView {...(props as UnitProps<number | null>)} />;
    case "label": return <LabelView {...(props as UnitProps<Record<string, string>>)} />;
    case "parse": return <ParseView {...(props as UnitProps<Record<string, string>>)} />;
    case "en_gr":
    case "exact": return <TextAnswerView {...(props as UnitProps<string>)} />;
    case "stem": return <StemView {...(props as UnitProps<{ stem: string; ending: string }>)} />;
    case "paradigm": return <ParadigmView {...(props as UnitProps<Record<string, string>>)} />;
    case "match": return <MatchView {...(props as UnitProps<MatchAnswer>)} />;
    case "self":
      return (
        <SelfCheck
          prompt={<p className="q">{unit.word ? <><strong>{unit.word}</strong>{unit.prompt && <span className="muted"> — <Gk text={unit.prompt} /></span>}</> : <Gk text={unit.prompt} />}</p>}
          model={unit.model}
          mustInclude={unit.mustInclude}
          short={unit.short}
          forceReveal={props.forceReveal}
          onRate={props.onRate}
        />
      );
    case "info":
      return <p className="muted">{unit.text}</p>;
  }
}

// ---------- a whole exercise (lesson page) ----------

export function Exercise({
  ex,
  ctx,
  onResult,
  onSelf,
}: {
  ex: ExerciseData;
  ctx: Ctx;
  onResult?(exId: string, right: number, total: number): void;
  onSelf?(exId: string, idx: string, ok: boolean): void;
}) {
  const { t } = useI18n();
  const units = useMemo(() => unitsFor(ex, ctx), [ex, ctx]);
  const [answers, setAnswers] = useState<Record<string, unknown>>(() => Object.fromEntries(units.map((u) => [u.key, initialAnswer(u)])));
  const [results, setResults] = useState<Record<string, Result | null>>({});
  const [summary, setSummary] = useState<{ right: number; total: number } | null>(null);
  const graded = units.filter(isGraded);
  const auto = isAutoGraded(ex);

  function check() {
    const next: Record<string, Result | null> = {};
    let right = 0;
    let total = 0;
    for (const u of graded) {
      const r = gradeUnit(u, answers[u.key], ex, ctx);
      next[u.key] = r;
      if (r) {
        right += r.right;
        total += r.total;
      }
    }
    setResults(next);
    setSummary({ right, total });
    onResult?.(ex.id, right, total);
  }

  const pct = summary && summary.total ? Math.round((summary.right / summary.total) * 100) : 0;

  return (
    <section className="exercise card" id={ex.id}>
      <header className="ex-head">
        <span className="tag tag-wine">{TYPE_LABEL[ex.type] ? t(TYPE_LABEL[ex.type]) : ex.type}</span>
        <h3>{ex.title ?? (TYPE_LABEL[ex.type] ? t(TYPE_LABEL[ex.type]) : t("Exercise"))}</h3>
        {!auto && ex.type !== "capstone" && <span className="tag">{t("self-check")}</span>}
      </header>
      {ex.instructions && ex.type !== "capstone" && <p className="ex-instr"><Gk text={ex.instructions} /></p>}

      <div className="ex-body">
        {ex.type === "capstone" ? (
          <>
            <p>{t("The readings of Lessons 1–7 are joined into one continuous story: no line numbers, no glosses. Read it aloud once, then answer the questions.")}</p>
            <ol className="outline-qs">{(ex.outline_questions ?? []).map((q) => <li key={q}>{q}</li>)}</ol>
            <Link className="btn btn-primary" to="/module-1/story">{t("Read the whole story →")}</Link>
          </>
        ) : ex.type === "flashcard" ? (
          <a className="btn btn-ghost-dark" href="#vocabulary">{t("Open the flashcards")}</a>
        ) : units.length === 0 ? (
          <p className="muted">{t("Exercise type “{type}” is not supported yet.", { type: ex.type })}</p>
        ) : (
          units.map((u) => (
            <UnitView
              key={u.key}
              unit={u}
              answer={answers[u.key]}
              setAnswer={(a) => {
                setAnswers((prev) => ({ ...prev, [u.key]: a }));
                setResults((prev) => ({ ...prev, [u.key]: null })); // editing clears that item's mark
              }}
              result={results[u.key]}
              onRate={(ok) => onSelf?.(ex.id, u.key, ok)}
            />
          ))
        )}
      </div>

      {graded.length > 0 && (
        <footer className="ex-foot">
          <button type="button" className="btn btn-primary" onClick={check}>{t("Check answers")}</button>
          {summary && (
            <p className={`ex-result ${pct >= 80 ? "good" : "meh"}`} aria-live="polite">
              {summary.right} / {summary.total} ({pct}%) — {pct >= 80 ? <><span lang="grc">Εὖ γε!</span> {t("Well done.")}</> : t("keep rowing; 80% counts toward mastery.")}
            </p>
          )}
        </footer>
      )}
    </section>
  );
}
