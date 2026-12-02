import { Link } from "react-router";
import { DonateForm } from "../components/Donate";
import { useDocumentTitle } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { msg, Rich, useT } from "../i18n";

const PILLARS = [
  ["α", msg("Read the story"), msg("Each lesson retells part of the Odyssey in simple Greek, with the meaning of every word one tap away. Real lines of Homer appear along the way.")],
  ["λ", msg("Grammar in context"), msg("Cases, verbs and particles arrive when the story needs them, so every rule comes with a reason to learn it.")],
  ["ω", msg("Sail together"), msg("Stuck on a verb form? Ask in the Agora, the forum where learners share translations, questions and notes.")],
] as const;

const MODULES = [
  { num: msg("Module 1 · Odyssey 9"), title: msg("The Cyclops"), greek: "ὁ Κύκλωψ", text: msg("The alphabet, then the cave, the wine and “Nobody”. Present tense, all three declensions, pronouns. 8 lessons + test."), open: true },
  { num: msg("Module 2 · Odyssey 5"), title: msg("Calypso and the Raft"), greek: "Καλυψώ", text: msg("The gods’ council, the raft and Poseidon’s storm. Imperfect, aorist and participles."), open: false },
  { num: msg("Module 3 · Odyssey 6"), title: msg("Nausicaa"), greek: "Ναυσικάα", text: msg("A princess, a laundry trip and a very polite speech. Purpose clauses, comparatives, requests."), open: false },
];

export function Home() {
  const { user } = useAuth();
  const t = useT();
  useDocumentTitle("");

  return (
    <main>
      <section className="hero">
        <div className="container">
          <p className="hero-greek" lang="grc">Ἄνδρα μοι ἔννεπε, Μοῦσα, πολύτροπον…</p>
          <p className="hero-greek-trans">{t("“Tell me, Muse, of the man of many turns…”")}</p>
          <h1>A Creative Odyssey</h1>
          <p className="hero-lede">
            <Rich text={t("Learn Ancient Greek by reading Homer’s *Odyssey*, one adventure at a time. Free, step by step, from the very first letter.")} />
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to={user ? "/module-1" : "/signup"}>
              {user ? t("Continue the voyage →") : t("Begin the voyage →")}
            </Link>
            <Link className="btn btn-ghost" to="/forum">{t("Visit the Agora")}</Link>
          </div>
          <figure className="hero-art">
            <img
              src="/images/hero-cyclops.webp"
              width={1280}
              height={720}
              alt={t("Pixel-art scene in the Cyclops's cave: Odysseus, in a red-crested helmet, offers a bowl of wine to the one-eyed giant Polyphemus, beside a fire, shelves of cheeses and a sleeping sheep.")}
            />
          </figure>
        </div>
        <svg className="hero-waves" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 50 C 180 10 360 90 540 50 S 900 10 1080 50 S 1350 80 1440 45 V90 H0 Z" fill="#f5ecd7" opacity="0.35" />
          <path d="M0 65 C 200 30 380 95 600 62 S 980 30 1180 62 S 1380 80 1440 66 V90 H0 Z" fill="#f5ecd7" />
        </svg>
      </section>

      <section className="section" id="about">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t("What is this?")}</span>
            <h2>{t("A language course with a story to tell")}</h2>
            <p>
              {t("Most Greek courses start with tables and drills. We start with Odysseus walking into a giant’s cave. You read the story first and learn the grammar from it afterwards, a little at a time.")}
            </p>
          </div>
          <div className="pillars">
            {PILLARS.map(([icon, title, text]) => (
              <article className="card pillar" key={title}>
                <div className="pillar-icon" lang="grc">{icon}</div>
                <h3>{t(title)}</h3>
                <p>{t(text)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section goal" id="goal">
        <div className="container goal-grid">
          <div>
            <span className="eyebrow">{t("Our goal")} · <span lang="grc">νόστος</span></span>
            <h2>{t("Bring you home to Homer")}</h2>
            <p>
              {t("Odysseus spent ten years trying to get home. Our journey is shorter: from the alphabet to reading simple Greek prose by the end of Module 1, and from there towards Homer himself.")}
            </p>
            <p>{t("All you need is a free account. The course is built by one learner, for everyone who has ever wanted to read Homer in Greek.")}</p>
            <div className="goal-stats">
              <div><strong>8</strong><span>{t("lessons in Module 1")}</span></div>
              <div><strong>158</strong><span>{t("words to learn")}</span></div>
              <div><strong>1</strong><span>{t("homecoming")}</span></div>
            </div>
          </div>
          <figure className="goal-quote">
            <p className="greek" lang="grc">πολλῶν δ’ ἀνθρώπων ἴδεν ἄστεα καὶ νόον ἔγνω</p>
            <p>{t("“Many were the men whose cities he saw, and whose minds he came to know.”")}</p>
            <cite>— {t("Odyssey 1.3")}</cite>
          </figure>
        </div>
      </section>

      <section className="section" id="voyage">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t("The route")}</span>
            <h2>{t("Your voyage, stage by stage")}</h2>
            <p>{t("Each module retells one episode of the Odyssey in graded Greek. Module 1 is open now; the next two are being written.")}</p>
          </div>
          <div className="voyage">
            {MODULES.map((m) => (
              <article className={`card stage${m.open ? "" : " locked"}`} key={m.title}>
                <span className="stage-num">{t(m.num)}</span>
                <h3>{t(m.title)}</h3>
                <span className="greek" lang="grc">{m.greek}</span>
                <p>{t(m.text)}</p>
                <div className="stage-foot">
                  {m.open ? (
                    <>
                      <span className="tag tag-open">{t("Open")}</span>
                      <Link to="/module-1">{t("Start →")}</Link>
                    </>
                  ) : (
                    <span className="tag tag-soon">{t("Coming soon")}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="coffee" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="coffee">
            <svg className="coffee-cup" viewBox="0 0 96 96" aria-hidden="true">
              <path d="M14 34 H82 C80 52 66 62 48 62 C30 62 16 52 14 34 Z" fill="#b4532a" />
              <path d="M14 34 C6 34 6 44 16 44" fill="none" stroke="#b4532a" strokeWidth="4" />
              <path d="M82 34 C90 34 90 44 80 44" fill="none" stroke="#b4532a" strokeWidth="4" />
              <rect x="44" y="62" width="8" height="12" fill="#8f3f1e" />
              <ellipse cx="48" cy="78" rx="18" ry="4" fill="#8f3f1e" />
              <path d="M24 42 H72" stroke="#2a1d15" strokeWidth="2" strokeDasharray="4 3" />
              <path d="M38 26 c-4 -6 4 -8 0 -14 M48 26 c-4 -6 4 -8 0 -14 M58 26 c-4 -6 4 -8 0 -14" fill="none" stroke="#c8a04a" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <div>
              <span className="eyebrow"><span lang="grc">ξενία</span> · {t("hospitality")}</span>
              <h2>{t("Pour a libation for the crew")}</h2>
              <p>
                {t("In Homer, a good host offers food and drink to every traveller. The course is free, with no ads and no paywall. If it helps you on your journey, you can return the favour with a gift of any size.")}
              </p>
              <DonateForm compact />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
