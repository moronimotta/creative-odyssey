import { Link } from "react-router";
import { ErrorCard, Loading, TextSize, useDocumentTitle } from "../components/Layout";
import { useProgress } from "../context/ProgressContext";
import { sources, useContent } from "../lib/content";

export function StoryPage() {
  const lessons = useContent(sources.allLessons());
  const progress = useProgress();
  useDocumentTitle("The whole story");
  if (lessons.error) return <ErrorCard error={lessons.error} />;
  if (!lessons.data) return <Loading />;

  const capstone = lessons.data.flatMap((l) => l.exercises ?? []).find((e) => e.type === "capstone");
  const from = capstone?.compile_from ?? lessons.data.filter((l) => l.n > 0).map((l) => l.id);
  const paragraphs = from.map((id) => lessons.data!.find((l) => l.id === id)).filter((l) => l?.reading);
  const read = progress.get("m1-story").readingDone;

  return (
    <>
      <section className="page-banner">
        <div className="container banner-row">
          <div>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link><span>/</span><Link to="/module-1">Module 1</Link><span>/</span>The whole story
            </nav>
            <h1>Read the whole story at sight</h1>
            <p className="greek banner-greek" lang="grc">ὁ Ὀδυσσεὺς καὶ ὁ Κύκλωψ</p>
          </div>
          <TextSize />
        </div>
      </section>

      <main className="container narrow">
        <section className="card">
          <p className="muted">
            Every reading from Lessons 1–7, joined into one text: no numbers, no glosses, no English. Read it aloud once from start to finish. If a word
            stops you, keep going — the story will carry you.
          </p>
          <div className="story-text" lang="grc">
            {paragraphs.map((l) => <p key={l!.id}>{l!.reading!.lines.map((line) => line.gr).join(" ")}</p>)}
          </div>
          <div className="lesson-pager">
            <button type="button" className="btn btn-primary" disabled={read} onClick={() => progress.update("m1-story", (r) => void (r.readingDone = true))}>
              {read ? "Marked as read ✓" : "I read it aloud ✓"}
            </button>
          </div>
        </section>

        <section className="card" style={{ marginTop: "1.5rem" }}>
          <span className="eyebrow">Then answer</span>
          <h2>Questions on the story</h2>
          <p className="muted">Answer in English. There's no answer key here: check yourself against the story, or ask in the Agora.</p>
          <ol className="outline-qs">
            {(capstone?.outline_questions ?? []).map((q) => (
              <li key={q}>
                <p>{q}</p>
                <textarea className="text-input" rows={2} aria-label={q} />
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
