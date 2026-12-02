import { useMemo, useState } from "react";
import { Link } from "react-router";
import { UnitView } from "../components/exercises/Exercise";
import { ErrorCard, Loading, TextSize, useDocumentTitle } from "../components/Layout";
import { useProgress } from "../context/ProgressContext";
import { sources, useContent } from "../lib/content";
import { useT } from "../i18n";
import { gradeUnit, initialAnswer, unitsFor, type Ctx, type Result, type Unit } from "../lib/grading";
import type { Lesson, Module, ModuleTest } from "../lib/types";

export function TestPage() {
  const test = useContent(sources.test());
  const mod = useContent(sources.module());
  const lessons = useContent(sources.allLessons());
  useDocumentTitle("Module 1 test");
  const error = test.error ?? mod.error ?? lessons.error;
  if (error) return <ErrorCard error={error} />;
  if (!test.data || !mod.data || !lessons.data) return <Loading />;
  return <TestView test={test.data} mod={mod.data} lesson={lessons.data[0]} />;
}

function TestView({ test, mod, lesson }: { test: ModuleTest; mod: Module; lesson: Lesson }) {
  const t = useT();
  const progress = useProgress();
  // The test says "Accents required".
  const ctx: Ctx = useMemo(() => ({ lesson, paradigms: mod.paradigms, mode: "strict" }), [lesson, mod.paradigms]);
  const units = useMemo(
    () => test.items.map((item, i): Unit => ({ ...unitsFor({ id: `test-${i}`, type: item.type, items: [item] }, ctx)[0], key: `${i}` })),
    [test.items, ctx]
  );
  const [answers, setAnswers] = useState<Record<string, unknown>>(() => Object.fromEntries(units.map((u) => [u.key, initialAnswer(u)])));
  const [results, setResults] = useState<Record<string, Result | null> | null>(null);

  const scored = results
    ? Object.values(results).reduce((acc, r) => (r ? { right: acc.right + r.right, total: acc.total + r.total } : acc), { right: 0, total: 0 })
    : null;
  const score = scored && scored.total ? scored.right / scored.total : 0;
  const passed = score >= test.pass_mark;
  const selfCount = units.filter((u) => u.kind === "self").length;

  function submit() {
    const next: Record<string, Result | null> = {};
    let right = 0;
    let total = 0;
    for (const u of units) {
      const r = gradeUnit(u, answers[u.key], {}, ctx);
      next[u.key] = r;
      if (r) {
        right += r.right;
        total += r.total;
      }
    }
    setResults(next);
    const s = total ? right / total : 0;
    progress.update("m1-test", (r) => {
      r.ex.test = { last: s, best: Math.max(r.ex.test?.best ?? 0, s) };
    });
  }

  return (
    <>
      <section className="page-banner">
        <div className="container banner-row">
          <div>
            <nav className="breadcrumb" aria-label={t("Breadcrumb")}>
              <Link to="/">{t("Home")}</Link><span>/</span><Link to="/module-1">{t("Module 1")}</Link><span>/</span>{t("Test")}
            </nav>
            <h1>{test.title}</h1>
            <p className="banner-meta">{t("{n} questions · pass mark {pass}%", { n: test.items.length, pass: Math.round(test.pass_mark * 100) })} · {test.instructions}</p>
          </div>
          <TextSize />
        </div>
      </section>

      <main className="container narrow">
        <ol className="test-list">
          {units.map((u) => (
            <li className="test-item" key={u.key}>
              <UnitView
                unit={u}
                answer={answers[u.key]}
                setAnswer={(a) => setAnswers((prev) => ({ ...prev, [u.key]: a }))}
                result={results?.[u.key]}
                forceReveal={!!results}
              />
            </li>
          ))}
        </ol>
        <div className="card test-submit">
          <button type="button" className="btn btn-primary" onClick={submit}>{results ? t("Re-check answers") : t("Submit test")}</button>
          {scored && (
            <div aria-live="polite">
              <p className={`test-score ${passed ? "good" : "meh"}`}>
                {t("{score}% on the auto-graded parts ({right}/{total})", { score: Math.round(score * 100), right: scored.right, total: scored.total })} —{" "}
                {passed ? <>{t("passed!")} <span lang="grc">Ἰθάκη</span> {t("is in sight.")}</> : t("not yet 80%. Review and try again.")}
              </p>
              {selfCount > 0 && <p className="muted">{t("{n} translation questions are self-checked: compare with the model answers now shown under each one.", { n: selfCount })}</p>}
              <Link className="btn btn-ghost-dark" to="/module-1">← {t("Back to the module")}</Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
