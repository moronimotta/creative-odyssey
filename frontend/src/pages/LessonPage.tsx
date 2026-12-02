import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { Exercise } from "../components/exercises/Exercise";
import { Flashcards } from "../components/Flashcards";
import { ErrorCard, Loading, TextSize, useDocumentTitle } from "../components/Layout";
import { Reader } from "../components/Reader";
import { useProgress } from "../context/ProgressContext";
import { sources, useContent } from "../lib/content";
import type { Ctx } from "../lib/grading";
import { masteryFor } from "../lib/mastery";
import { Gk, InlineMd, TrustedHtml } from "../lib/text";
import type { GlossedText, Lesson, Module } from "../lib/types";
import { useT } from "../i18n";

export function LessonPage() {
  const { lessonSlug = "" } = useParams();
  const n = Number(/^lesson-(\d+)$/.exec(lessonSlug)?.[1] ?? NaN);
  const mod = useContent(sources.module());
  const lessons = useContent(sources.allLessons());
  const t = useT();

  const error = mod.error ?? lessons.error;
  if (error) return <ErrorCard error={error} />;
  if (!mod.data || !lessons.data) return <Loading label={t("Loading lesson…")} />;
  const lesson = lessons.data.find((l) => l.n === n);
  if (!lesson) return <ErrorCard error={new Error(t("There is no lesson with that number."))} />;
  return <LessonView mod={mod.data} lesson={lesson} earlier={lessons.data.filter((l) => l.n <= n)} all={lessons.data} />;
}

function GlossList({ gloss }: { gloss?: Record<string, string> }) {
  if (!gloss || !Object.keys(gloss).length) return null;
  return (
    <dl className="gloss-list">
      {Object.entries(gloss).map(([gr, en]) => (
        <div key={gr} style={{ display: "contents" }}>
          <dt lang="grc">{gr}</dt>
          <dd><Gk text={en} /></dd>
        </div>
      ))}
    </dl>
  );
}

function Task({ text }: { text?: string }) {
  const t = useT();
  return text ? <p className="task"><strong>{t("Task:")}</strong> <Gk text={text} /></p> : null;
}

function LessonView({ mod, lesson, earlier, all }: { mod: Module; lesson: Lesson; earlier: Lesson[]; all: Lesson[] }) {
  const progress = useProgress();
  const t = useT();
  const rec = progress.get(lesson.id);
  const n = lesson.n;
  const mode = n <= 3 ? "accents_optional" : "strict"; // spec §3.2 rule 6
  const [captionShown, setCaptionShown] = useState(false);
  useDocumentTitle(`${t("Lesson {n}", { n })} · ${lesson.title}`);

  const { update } = progress;
  useEffect(() => {
    if (!progress.get(lesson.id).visited) update(lesson.id, (r) => void (r.visited = true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  const ctx: Ctx = useMemo(() => ({ lesson, paradigms: mod.paradigms, mode }), [lesson, mod.paradigms, mode]);
  const onResult = useCallback(
    (exId: string, right: number, total: number) =>
      update(lesson.id, (r) => {
        const score = total ? right / total : 0;
        r.ex[exId] = { last: score, best: Math.max(r.ex[exId]?.best ?? 0, score) };
      }),
    [lesson.id, update]
  );
  const onSelf = useCallback(
    (exId: string, idx: string, ok: boolean) => update(lesson.id, (r) => void (r.self[exId] = { ...(r.self[exId] ?? {}), [idx]: ok })),
    [lesson.id, update]
  );

  const mastery = masteryFor(lesson, rec);
  const prev = mod.lesson_summaries.find((l) => l.n === n - 1);
  const next = mod.lesson_summaries.find((l) => l.n === n + 1);

  // Sections in spec §5.3 order; each one also gets a table-of-contents entry.
  const sections: { id: string; title: string; eyebrow?: string; body: ReactNode; className?: string }[] = [];
  const add = (id: string, title: string, eyebrow: string | undefined, body: ReactNode, className?: string) => sections.push({ id, title, eyebrow, body, className });

  add("where", t("Where are we?"), lesson.odyssey_ref, (
    <>
      <p>{lesson.story_context}</p>
      {n > 0 && (
        <p className="muted">
          <strong>{t("The Odyssey so far:")} </strong>
          {mod.story_recap_en.split(". ").slice(0, 2).join(". ")}.
        </p>
      )}
    </>
  ));

  if (lesson.caption) {
    add("picture", t("Picture and caption"), t("Guess first"), (
      <>
        {/* Illustrations aren't licensed yet (see LAUNCH.md); until then the caption stands on its own. */}
        <figure className="picture">
          <figcaption><p className="caption-gr" lang="grc">{lesson.caption.gr}</p></figcaption>
        </figure>
        <div className="guess-row">
          <input className="text-input" placeholder={t("Your guess…")} aria-label={t("Your guess at the caption's meaning")} />
          {!captionShown && <button type="button" className="btn btn-ghost-dark btn-sm" onClick={() => setCaptionShown(true)}>{t("Reveal meaning")}</button>}
        </div>
        {captionShown && <p className="caption-en reveal-in">“{lesson.caption.en}”</p>}
      </>
    ));
  }

  if (lesson.alphabet) {
    add("alphabet", t("The alphabet"), t("24 letters"), (
      <>
        <div className="table-wrap">
          <table className="md-table alphabet">
            <thead><tr><th>{t("Upper")}</th><th>{t("Lower")}</th><th>{t("Name")}</th><th>{t("Sound (approx.)")}</th><th>{t("IPA")}</th></tr></thead>
            <tbody>
              {lesson.alphabet.map((a) => (
                <tr key={a.lower}>
                  <td className="big greek" lang="grc">{a.upper}</td>
                  <td className="big greek" lang="grc">{a.lower}</td>
                  <td><Gk text={a.name} /></td>
                  <td><InlineMd text={a.sound} /></td>
                  <td className="muted">{a.ipa}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TrustedHtml html={lesson.alphabet_html} />
      </>
    ));
  }

  if (lesson.vocab?.length) {
    const hasTranslit = lesson.vocab.some((v) => v.translit);
    add("vocabulary", t("Vocabulary"), t("{n} words", { n: lesson.vocab.length }), (
      <>
        <div className="table-wrap">
          <table className="vocab-table">
            <thead><tr><th>{t("Greek")}</th><th>{t("Meaning")}</th>{hasTranslit && <th>{t("Say it")}</th>}<th>{t("Notes")}</th></tr></thead>
            <tbody>
              {lesson.vocab.map((v) => (
                <tr key={v.id}>
                  <td lang="grc">{v.gr}</td>
                  <td>{v.en}</td>
                  {hasTranslit && <td className="muted">{v.translit}</td>}
                  <td className="muted">
                    <Gk text={[v.lemma && v.lemma !== v.gr ? t("from {lemma}", { lemma: v.lemma }) : "", v.note, v.freq_tier === "extra" && n > 0 ? t("recognition only") : ""].filter(Boolean).join(" · ")} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Flashcards vocab={lesson.vocab} seen={rec.flashSeen} onSeen={(id) => update(lesson.id, (r) => void (r.flashSeen.includes(id) || r.flashSeen.push(id)))} />
      </>
    ));
  }

  if (lesson.reading?.lines.length) {
    add("reading", `${t("Reading")} · ${lesson.reading.title ?? ""}`, t("Read aloud first"), (
      <Reader lesson={lesson} earlier={earlier} onFinishedHidden={() => update(lesson.id, (r) => void (r.readingDone = true))} />
    ));
  }

  if (lesson.word_study?.items.length) {
    add("word-study", t("Word study"), t("Greek inside English"), (
      <ul className="word-study">
        {lesson.word_study.items.map((w) => (
          <li key={w.word}>
            <strong>{w.word}</strong> <span className="muted">— <Gk text={w.parts} /></span>{" "}
            <details><summary>{t("meaning")}</summary><span>{w.a}</span></details>
          </li>
        ))}
      </ul>
    ));
  }

  if (lesson.grammar_html) add("grammar", t("Grammar"), (lesson.grammar_focus ?? []).slice(0, 3).join(" · "), <TrustedHtml html={lesson.grammar_html} />);

  if (lesson.exercises?.length) {
    add("exercises", t("Exercises"), t("{n} sets", { n: lesson.exercises.length }), (
      <>
        {lesson.exercises.map((ex) => <Exercise key={ex.id} ex={ex} ctx={ctx} onResult={onResult} onSelf={onSelf} />)}
      </>
    ), "exercises-wrap");
  }

  const glossed = (g: GlossedText, extra: ReactNode) => (
    <>
      {extra}
      <GlossList gloss={g.gloss} />
      <details><summary>{t("Translation")}</summary><p>{g.en}</p></details>
      {g.note && <p><Gk text={g.note} /></p>}
      <Task text={g.task} />
    </>
  );

  if (lesson.homer) {
    const h = lesson.homer;
    add("homer", t("Homer Window"), h.ref, (
      <>
        {glossed(h, (
          <>
            <p className="muted">{t("Real lines of Homer's hexameter. Read them aloud; tap through the glosses. No need to master the forms yet.")}</p>
            <ol className="homer-lines">{h.lines?.map((l) => <li key={l.n} value={l.n} lang="grc">{l.gr}</li>)}</ol>
          </>
        ))}
        <p className="source">{t("Source:")} {h.source}</p>
      </>
    ));
  }

  if (lesson.nt) {
    const nt = lesson.nt;
    add("nt", t("Biblical Greek corner"), nt.ref, (
      <>
        {glossed(nt, (
          <>
            <p className="verse" lang="grc">{nt.text}</p>
            {nt.translit && <p className="muted">{nt.translit}</p>}
          </>
        ))}
        <p className="source">{t("Further reading: Mounce, {chapters}. Text: {source}.", { chapters: nt.mounce_chapters ?? "", source: nt.source_text ?? "" })}</p>
      </>
    ));
  }

  if (lesson.wisdom) {
    const w = lesson.wisdom;
    add("wisdom", t("Greek wisdom"), w.attribution, (
      <>
        <p className="verse" lang="grc">{w.text}</p>
        <GlossList gloss={w.gloss} />
        <p><em>“{w.en}”</em></p>
      </>
    ));
  }

  if (lesson.culture) add("culture", lesson.culture.title ?? t("Culture note"), t("Culture note"), <p className="culture">{lesson.culture.text}</p>);

  add("mastery", t("Mastery check"), t("Progress, not a score"), (
    <>
      <TrustedHtml html={lesson.mastery_html} />
      <ul className="checklist">
        {mastery.items.map((i) => (
          <li key={i.label} className={i.done ? "done" : ""}>
            <span className="tick" aria-hidden="true">{i.done ? "✓" : "○"}</span>
            {i.label}
          </li>
        ))}
      </ul>
      <div className="lesson-pager">
        {prev ? <Link className="btn btn-ghost-dark" to={`/module-1/lesson-${prev.n}`}>← {t("Lesson {n}", { n: prev.n })}</Link> : <Link className="btn btn-ghost-dark" to="/module-1">← {t("Module overview")}</Link>}
        {next ? (
          <Link className="btn btn-primary" to={`/module-1/lesson-${next.n}`}>{mastery.mastered ? "" : `${t("Suggested next:")} `}{t("Lesson {n}", { n: next.n })} · {next.title} →</Link>
        ) : (
          <Link className="btn btn-primary" to="/module-1/test">{t("Take the Module 1 test →")}</Link>
        )}
      </div>
    </>
  ));

  return (
    <>
      <section className="page-banner">
        <div className="container banner-row">
          <div>
            <nav className="breadcrumb" aria-label={t("Breadcrumb")}>
              <Link to="/">{t("Home")}</Link><span>/</span><Link to="/module-1">{t("Module 1 · The Cyclops")}</Link><span>/</span>{t("Lesson {n}", { n })}
            </nav>
            <h1>{t("Lesson {n}", { n })} · {lesson.title}</h1>
            <p className="greek banner-greek" lang="grc">{lesson.greek_title}</p>
            <p className="banner-meta">
              {[lesson.est_minutes && t("about {n} min", { n: lesson.est_minutes }), lesson.odyssey_ref, mode === "strict" ? t("accents required in typed Greek") : t("accents optional in typed Greek")].filter(Boolean).join(" · ")}
            </p>
          </div>
          <TextSize />
        </div>
      </section>

      <main className="container course-layout">
        <aside className="lesson-side">
          <nav className="card lesson-nav" aria-label={t("Lessons in this module")}>
            <h2>{t("Module 1 lessons")}</h2>
            <ol>
              {all.map((l) => {
                const m = masteryFor(l, progress.get(l.id));
                return (
                  <li key={l.id} className={l.n === n ? "current" : m.mastered ? "done" : ""}>
                    <Link to={`/module-1/lesson-${l.n}`} aria-current={l.n === n ? "page" : undefined}>
                      <span className="n">{m.mastered ? "✓" : l.n}</span>
                      <span>{l.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>
          <nav className="card lesson-nav toc" aria-label={t("On this page")}>
            <h2>{t("On this page")}</h2>
            <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
          </nav>
        </aside>

        <div className="lesson-main">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className={`card lesson-section ${s.className ?? ""}`} aria-labelledby={`${s.id}-h`}>
              {s.eyebrow && <span className="eyebrow">{s.eyebrow}</span>}
              <h2 id={`${s.id}-h`}>{s.title}</h2>
              {s.body}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
