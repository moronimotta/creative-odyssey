import { Link } from "react-router";
import { ErrorCard, Loading, useDocumentTitle } from "../components/Layout";
import { useProgress } from "../context/ProgressContext";
import { sources, useContent } from "../lib/content";
import { masteryFor } from "../lib/mastery";
import { useT } from "../i18n";

export function ModulePage() {
  const mod = useContent(sources.module());
  const lessons = useContent(sources.allLessons());
  const progress = useProgress();
  const t = useT();
  useDocumentTitle("Module 1 · The Cyclops");

  const error = mod.error ?? lessons.error;
  if (error) return <ErrorCard error={error} back="/" />;
  if (!mod.data || !lessons.data) return <Loading />;

  const all = lessons.data.map((l) => ({ l, m: masteryFor(l, progress.get(l.id)) }));
  const mastered = all.filter((x) => x.m.mastered).length;
  const story = progress.get("m1-story");
  const test = progress.get("m1-test").ex.test;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumb" aria-label={t("Breadcrumb")}><Link to="/">{t("Home")}</Link><span>/</span>{t("Module 1")}</nav>
          <h1>{mod.data.title}</h1>
          <p className="greek banner-greek" lang="grc">Ὀδύσσεια ι · ὁ Κύκλωψ</p>
          <p className="banner-meta">{mod.data.subtitle}</p>
          <div className="progress">
            <div className="progress-label"><span>{t("Lessons mastered")}</span><span>{t("{done} of {total}", { done: mastered, total: all.length })}</span></div>
            <div className="progress-bar"><span style={{ width: `${Math.round((mastered / all.length) * 100)}%` }} /></div>
          </div>
        </div>
      </section>

      <main className="container module-page">
        <section className="card recap">
          <span className="eyebrow">{t("The story so far")}</span>
          <h2>{t("Where are we?")}</h2>
          <p>{mod.data.story_recap_en}</p>
        </section>

        <section aria-labelledby="lessons-h">
          <h2 id="lessons-h" className="section-title">{t("Lessons")}</h2>
          <ol className="lesson-cards">
            {all.map(({ l, m }) => {
              const done = m.items.filter((i) => i.done).length;
              const [label, cls] = m.mastered ? [t("Mastered"), "tag-open"] : m.started ? [t("In progress · {done}/{total}", { done, total: m.items.length }), "tag-pinned"] : [t("Not started"), ""];
              return (
                <li key={l.id}>
                  <Link className={`card lesson-card${m.mastered ? " is-done" : ""}`} to={`/module-1/lesson-${l.n}`}>
                    <span className="lesson-num">{m.mastered ? "✓" : l.n}</span>
                    <div>
                      <h3>{l.title}</h3>
                      <p className="greek" lang="grc">{l.greek_title}</p>
                      <p className="muted">{[l.odyssey_ref, l.est_minutes && `${l.est_minutes} min`].filter(Boolean).join(" · ")}</p>
                    </div>
                    <span className={`tag ${cls}`}>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="capstones">
          <Link className="card capstone-card" to="/module-1/story">
            <span className="eyebrow">{t("Capstone")}</span>
            <h3>{t("Read the whole story")}</h3>
            <p>{t("Every reading from Lessons 1–7 joined into one continuous tale, read at sight.")}</p>
            <span className={`tag${story.readingDone ? " tag-open" : ""}`}>{story.readingDone ? t("Read ✓") : t("Not read yet")}</span>
          </Link>
          <Link className="card capstone-card" to="/module-1/test">
            <span className="eyebrow">{t("Module test")}</span>
            <h3>{t("Prove your seamanship")}</h3>
            <p>{t("18 questions across the whole module. Pass mark 80%. Accents required.")}</p>
            <span className={`tag${test && test.best >= 0.8 ? " tag-open" : ""}`}>
              {test ? t("Best score {score}%", { score: Math.round(test.best * 100) }) + (test.best >= 0.8 ? ` · ${t("passed ✓")}` : "") : t("Not taken yet")}
            </span>
          </Link>
        </section>

        <section className="card upcoming">
          <span className="eyebrow">{t("Coming next")}</span>
          <div className="upcoming-grid">
            <div><h3>{t("Module 2 · Calypso and the Raft")}</h3><p className="muted">{t("Odyssey 5 — imperfect, aorist, participles.")}</p></div>
            <div><h3>{t("Module 3 · Nausicaa")}</h3><p className="muted">{t("Odyssey 6 — purpose clauses, comparatives, polite requests.")}</p></div>
          </div>
        </section>
      </main>
    </>
  );
}
