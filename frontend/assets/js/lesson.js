// Lesson page: renders one lesson (lesson.html?n=0..7) from /api/modules/1/lesson-N.json,
// following the section order in spec §5.3.

document.addEventListener("app:ready", async () => {
  const main = document.querySelector("[data-lesson-main]");
  const n = Number(param("n") ?? 0);
  let mod, lesson, earlier;
  try {
    mod = await Content.module();
    if (!mod.lesson_summaries.some((l) => l.n === n)) throw new Error("There is no lesson with that number.");
    const all = await Content.allLessons();
    lesson = all.find((l) => l.n === n);
    earlier = all.filter((l) => l.n <= n);
  } catch (err) {
    main.innerHTML = "";
    main.append(el("div", { class: "card" }, el("h2", {}, "This lesson couldn't be loaded"), el("p", {}, err.message), el("a", { href: "module.html" }, "← Back to the module")));
    return;
  }

  Progress.update(lesson.id, (r) => (r.visited = true));
  const mode = n <= 3 ? "accents_optional" : "strict"; // spec §3.2 rule 6

  // ---------- banner ----------
  document.title = `Lesson ${n} · ${lesson.title} — A Creative Odyssey`;
  document.querySelector("[data-crumb]").textContent = `Lesson ${n}`;
  document.querySelector("[data-title]").textContent = `Lesson ${n} · ${lesson.title}`;
  document.querySelector("[data-greek-title]").textContent = lesson.greek_title || "";
  document.querySelector("[data-meta]").textContent = [
    lesson.est_minutes && `about ${lesson.est_minutes} min`,
    lesson.odyssey_ref,
    `accents ${mode === "strict" ? "required" : "optional"} in typed Greek`,
  ].filter(Boolean).join(" · ");

  // ---------- sidebar: lesson list ----------
  const listEl = document.querySelector("[data-lesson-list]");
  function renderLessonList() {
    listEl.innerHTML = "";
    mod.lesson_summaries.forEach((s) => {
      const full = earlier.find((l) => l.n === s.n);
      const m = full ? masteryFor(full) : { mastered: false, started: Progress.lesson(s.id).visited };
      const cls = s.n === n ? "current" : m.mastered ? "done" : "";
      listEl.append(
        el("li", { class: cls },
          el("a", { href: `lesson.html?n=${s.n}`, "aria-current": s.n === n ? "page" : null },
            el("span", { class: "n" }, m.mastered ? "✓" : s.n),
            el("span", {}, s.title)))
      );
    });
  }
  renderLessonList();

  // ---------- sections ----------
  main.innerHTML = "";
  const toc = document.querySelector("[data-toc]");
  function section(id, title, eyebrow, ...children) {
    const sec = el("section", { class: "card lesson-section", id, "aria-labelledby": `${id}-h` },
      eyebrow ? el("span", { class: "eyebrow" }, eyebrow) : null,
      el("h2", { id: `${id}-h` }, title),
      ...children);
    main.append(sec);
    toc.append(el("li", {}, el("a", { href: `#${id}` }, title)));
    return sec;
  }

  // 1. Where are we?
  section("where", "Where are we?", lesson.odyssey_ref,
    el("p", {}, lesson.story_context),
    n > 0 ? el("p", { class: "muted" }, el("strong", {}, "The Odyssey so far: "), mod.story_recap_en.split(". ").slice(0, 2).join(". ") + ".") : null
  );

  // 2. Picture + caption
  if (lesson.caption) {
    const reveal = el("p", { class: "caption-en", hidden: true }, `“${lesson.caption.en}”`);
    const guess = el("input", { class: "text-input", placeholder: "Your guess…", "aria-label": "Your guess at the caption's meaning" });
    section("picture", "Picture and caption", "Guess first",
      el("figure", { class: "picture" },
        el("div", { class: "image-slot", role: "img", "aria-label": "Image placeholder" },
          el("span", {}, "Image slot"),
          el("small", {}, lesson.caption.note || "Public-domain vase painting or original art goes here (see assets.yaml).")),
        el("figcaption", {}, el("p", { class: "caption-gr", lang: "grc" }, lesson.caption.gr))),
      el("div", { class: "guess-row" }, guess,
        el("button", { type: "button", class: "btn btn-ghost-dark btn-sm", onclick: (e) => { reveal.hidden = false; e.target.hidden = true; } }, "Reveal meaning")),
      reveal
    );
  }

  // Lesson 0: alphabet chart
  if (lesson.alphabet) {
    section("alphabet", "The alphabet", "24 letters",
      el("div", { class: "table-wrap" },
        el("table", { class: "md-table alphabet" },
          el("thead", {}, el("tr", {}, ["Upper", "Lower", "Name", "Sound (approx.)", "IPA"].map((h) => el("th", {}, h)))),
          el("tbody", {}, lesson.alphabet.map((a) => el("tr", {},
            el("td", { class: "big greek", lang: "grc" }, a.upper),
            el("td", { class: "big greek", lang: "grc" }, a.lower),
            el("td", { html: greekify(a.name) }),
            el("td", { html: a.sound.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>") }),
            el("td", { class: "muted" }, a.ipa)))))),
      el("div", { class: "prose", html: lesson.alphabet_html || "" })
    );
  }

  // 3. Vocabulary + flashcards
  if (lesson.vocab?.length) {
    const hasTranslit = lesson.vocab.some((v) => v.translit);
    const table = el("div", { class: "table-wrap" },
      el("table", { class: "vocab-table" },
        el("thead", {}, el("tr", {}, el("th", {}, "Greek"), el("th", {}, "Meaning"), hasTranslit ? el("th", {}, "Say it") : null, el("th", {}, "Notes"))),
        el("tbody", {}, lesson.vocab.map((v) => el("tr", {},
          el("td", { lang: "grc" }, v.gr),
          el("td", {}, v.en),
          hasTranslit ? el("td", { class: "muted" }, v.translit || "") : null,
          el("td", { class: "muted", html: greekify([v.lemma && v.lemma !== v.gr ? `from ${v.lemma}` : "", v.note, v.freq_tier === "extra" && n > 0 ? "recognition only" : ""].filter(Boolean).join(" · ")) }))))));
    section("vocabulary", "Vocabulary", `${lesson.vocab.length} words`, table, flashcards(lesson));
  }

  // 4. Reading
  if (lesson.reading?.lines?.length) {
    section("reading", `Reading · ${lesson.reading.title || ""}`, "Read aloud first", readingViewer(lesson, earlier));
  }

  // 5. Word study
  if (lesson.word_study?.items?.length) {
    section("word-study", "Word study", "Greek inside English",
      el("ul", { class: "word-study" }, lesson.word_study.items.map((w) => el("li", {},
        el("strong", {}, w.word), " ",
        el("span", { class: "muted", html: "— " + greekify(w.parts) }), " ",
        el("details", {}, el("summary", {}, "meaning"), el("span", {}, w.a))))));
  }

  // 6. Grammar
  if (lesson.grammar_html) {
    section("grammar", "Grammar", (lesson.grammar_focus || []).slice(0, 3).join(" · "), el("div", { class: "prose", html: lesson.grammar_html }));
  }

  // 7. Exercises
  if (lesson.exercises?.length) {
    const wrap = section("exercises", "Exercises", `${lesson.exercises.length} sets`);
    wrap.classList.add("exercises-wrap");
    const ctx = {
      lesson,
      paradigms: mod.paradigms,
      mode,
      onResult(exId, right, total) {
        Progress.update(lesson.id, (r) => {
          const prev = r.ex[exId]?.best ?? 0;
          r.ex[exId] = { last: total ? right / total : 0, best: Math.max(prev, total ? right / total : 0) };
        });
      },
      onSelf(exId, idx, ok) {
        Progress.update(lesson.id, (r) => {
          r.self[exId] = { ...(r.self[exId] || {}), [idx]: ok };
        });
      },
    };
    lesson.exercises.forEach((ex) => wrap.append(Exercises.render(ex, ctx).node));
  }

  // 8. Homer Window
  if (lesson.homer) {
    const h = lesson.homer;
    section("homer", "Homer Window", h.ref,
      el("p", { class: "muted" }, "Real lines of Homer's hexameter. Read them aloud; tap through the glosses. No need to master the forms yet."),
      el("ol", { class: "homer-lines" }, h.lines.map((l) => el("li", { value: l.n, lang: "grc" }, l.gr))),
      glossList(h.gloss),
      el("details", {}, el("summary", {}, "Translation"), el("p", {}, h.en)),
      h.task ? el("p", { class: "task", html: "<strong>Task:</strong> " + greekify(h.task) }) : null,
      el("p", { class: "source" }, `Source: ${h.source}`));
  }

  // 9. Biblical Greek corner
  if (lesson.nt) {
    const t = lesson.nt;
    section("nt", "Biblical Greek corner", t.ref,
      el("p", { class: "verse", lang: "grc" }, t.text),
      t.translit ? el("p", { class: "muted" }, t.translit) : null,
      glossList(t.gloss),
      el("details", {}, el("summary", {}, "Translation"), el("p", {}, t.en)),
      t.note ? el("p", { html: greekify(t.note) }) : null,
      t.task ? el("p", { class: "task", html: "<strong>Task:</strong> " + greekify(t.task) }) : null,
      el("p", { class: "source" }, `Further reading: Mounce, ${t.mounce_chapters}. Text: ${t.source_text}.`));
  }

  // 10. Greek Wisdom
  if (lesson.wisdom) {
    const w = lesson.wisdom;
    section("wisdom", "Greek wisdom", w.attribution,
      el("p", { class: "verse", lang: "grc" }, w.text),
      glossList(w.gloss),
      el("p", {}, el("em", {}, `“${w.en}”`)));
  }

  // 11. Culture note
  if (lesson.culture) {
    section("culture", lesson.culture.title || "Culture note", "Culture note", el("p", { class: "culture" }, lesson.culture.text));
  }

  // 12. Mastery
  const checklist = el("ul", { class: "checklist" });
  const nextLink = el("div", { class: "lesson-pager" });
  section("mastery", "Mastery check", "Progress, not a score", el("div", { class: "prose", html: lesson.mastery_html || "" }), checklist, nextLink);
  function renderMastery() {
    const m = masteryFor(lesson);
    checklist.innerHTML = "";
    m.items.forEach((i) => checklist.append(el("li", { class: i.done ? "done" : "" }, el("span", { class: "tick", "aria-hidden": "true" }, i.done ? "✓" : "○"), i.label)));
    nextLink.innerHTML = "";
    const prev = mod.lesson_summaries.find((l) => l.n === n - 1);
    const next = mod.lesson_summaries.find((l) => l.n === n + 1);
    nextLink.append(
      prev ? el("a", { class: "btn btn-ghost-dark", href: `lesson.html?n=${prev.n}` }, `← Lesson ${prev.n}`) : el("a", { class: "btn btn-ghost-dark", href: "module.html" }, "← Module overview"),
      next
        ? el("a", { class: "btn btn-primary", href: `lesson.html?n=${next.n}` }, `${m.mastered ? "" : "Suggested next: "}Lesson ${next.n} · ${next.title} →`)
        : el("a", { class: "btn btn-primary", href: "test.html" }, "Take the Module 1 test →")
    );
  }
  renderMastery();
  document.addEventListener("progress:change", () => {
    renderMastery();
    renderLessonList();
  });

  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
});

// ---------- components ----------

function glossList(gloss) {
  if (!gloss || !Object.keys(gloss).length) return null;
  return el("dl", { class: "gloss-list" }, Object.entries(gloss).flatMap(([gr, en]) => [el("dt", { lang: "grc" }, gr), el("dd", { html: greekify(en) })]));
}

function flashcards(lesson) {
  const deck0 = lesson.vocab;
  let deck = [...deck0];
  let i = 0;
  let flipped = false;
  let dir = "gr";
  const front = el("div", { class: "fc-face" });
  const counter = el("p", { class: "fc-count" });
  const card = el("button", { type: "button", class: "fc-card", "aria-live": "polite", onclick: flip }, front);
  const rateRow = el("div", { class: "fc-rate", hidden: true },
    el("button", { type: "button", class: "btn btn-sm btn-ghost-dark", onclick: () => next(false) }, "Again"),
    el("button", { type: "button", class: "btn btn-sm btn-olive", onclick: () => next(true) }, "Got it"));
  const dirBtn = el("button", { type: "button", class: "btn btn-sm btn-ghost-dark", onclick: () => { dir = dir === "gr" ? "en" : "gr"; dirBtn.textContent = dir === "gr" ? "Greek → English" : "English → Greek"; show(); } }, "Greek → English");
  const shuffleBtn = el("button", { type: "button", class: "btn btn-sm btn-ghost-dark", onclick: () => { deck = shuffle(deck0); i = 0; show(); } }, "Shuffle");

  function face(v, side) {
    return side === "gr"
      ? `<span class="fc-gr" lang="grc">${escapeHTML(v.gr)}</span>${v.translit ? `<small>${escapeHTML(v.translit)}</small>` : ""}`
      : `<span class="fc-en">${escapeHTML(v.en)}</span>`;
  }
  function show() {
    flipped = false;
    const v = deck[i];
    front.innerHTML = face(v, dir) + `<small class="fc-hint">tap to flip</small>`;
    rateRow.hidden = true;
    const seen = Progress.lesson(lesson.id).flashSeen.filter((id) => deck0.some((x) => x.id === id)).length;
    counter.textContent = `Card ${i + 1} of ${deck.length} · ${seen} of ${deck0.length} seen`;
  }
  function flip() {
    const v = deck[i];
    flipped = !flipped;
    front.innerHTML = face(v, flipped ? (dir === "gr" ? "en" : "gr") : dir);
    if (flipped) {
      rateRow.hidden = false;
      Progress.update(lesson.id, (r) => { if (!r.flashSeen.includes(v.id)) r.flashSeen.push(v.id); });
    }
  }
  function next(ok) {
    const v = deck[i];
    if (!ok) deck.push(v); // see it again later in this round
    i = (i + 1) % deck.length;
    show();
  }
  show();
  return el("div", { class: "flashcards" },
    el("div", { class: "fc-head" }, el("h3", {}, "Flashcards"), el("div", { class: "fc-tools" }, dirBtn, shuffleBtn)),
    card, rateRow, counter);
}

function readingViewer(lesson, earlier) {
  const lines = lesson.reading.lines;
  const state = { english: false, glosses: false, accents: true, cover: false, aloud: -1 };

  // Cumulative vocabulary index for tap-a-word lookups.
  const index = new Map();
  const addKey = (k, entry) => { if (k && !index.has(k)) index.set(k, entry); };
  earlier.slice().reverse().forEach((l) =>
    (l.vocab || []).forEach((v) => {
      const entry = { ...v, from: l.n };
      v.gr.split(/[,\s]+/).forEach((w) => { const k = Greek.key(w); if (k.length > 1 && !/^(ο|η|το|οι|αι|τα)$/.test(k)) addKey(k, entry); });
      if (v.lemma) addKey(Greek.key(v.lemma), entry);
    })
  );
  function lookup(word, line) {
    const k = Greek.key(word);
    for (const [gw, en] of Object.entries(line.gloss || {})) if (Greek.key(gw) === k) return { gloss: en };
    if (index.has(k)) return { entry: index.get(k), exact: true };
    let best = null;
    let bestLen = 0;
    for (const [vk, entry] of index) {
      let p = 0;
      while (p < k.length && p < vk.length && k[p] === vk[p]) p++;
      if (p >= 3 && p >= Math.min(k.length, vk.length) - 2 && p > bestLen) { best = entry; bestLen = p; }
    }
    return best ? { entry: best, exact: false } : null;
  }

  const glossBox = el("div", { class: "gloss", "aria-live": "polite" }, el("p", { class: "gloss-empty" }, "Tap any Greek word to see its meaning."));
  function showGloss(btn, word, line) {
    list.querySelectorAll(".w.active").forEach((w) => w.classList.remove("active"));
    btn.classList.add("active");
    const r = lookup(word, line);
    glossBox.innerHTML = "";
    glossBox.append(el("div", { class: "gloss-word", lang: "grc" }, word));
    if (!r) glossBox.append(el("p", { class: "gloss-empty" }, "Not in the word lists yet — it may be a form of a word you know. Check the grammar section."));
    else if (r.gloss) glossBox.append(el("div", { html: `<strong>${greekify(r.gloss)}</strong>` }), el("div", { class: "gloss-meta" }, "glossed for this line (no need to learn it yet)"));
    else {
      const v = r.entry;
      glossBox.append(
        el("div", { html: `<strong>${escapeHTML(v.en)}</strong> — <span lang="grc">${escapeHTML(v.gr)}</span>` }),
        el("div", { class: "gloss-meta", html: greekify([r.exact ? null : "probably a form of this word", v.note, `vocabulary of Lesson ${v.from}`].filter(Boolean).join(" · ")) })
      );
    }
  }

  const list = el("ol", { class: "verse-lines" });
  const rows = lines.map((line) => {
    const greek = el("div", { class: "verse-greek", lang: "grc" });
    const parts = line.gr.match(/[\p{L}\p{M}᾽’']+|[^\p{L}\p{M}᾽’']+/gu) || [];
    const words = [];
    parts.forEach((p) => {
      if (/\p{L}/u.test(p)) {
        const b = el("button", { type: "button", class: "w", onclick: () => showGloss(b, p, line) });
        b.dataset.word = p;
        words.push(b);
        greek.append(b);
      } else greek.append(p);
    });
    const en = el("div", { class: "verse-trans" }, line.en);
    const gl = line.gloss && Object.keys(line.gloss).length
      ? el("div", { class: "verse-gloss", html: Object.entries(line.gloss).map(([a, b]) => `<span lang="grc">${escapeHTML(a)}</span> = ${greekify(b)}`).join(" · ") })
      : null;
    const li = el("li", { value: line.n }, line.speaker ? el("span", { class: "speaker" }, line.speaker + ":") : null, greek, gl, en);
    li.addEventListener("click", (e) => { if (state.cover && !e.target.closest(".w")) li.classList.toggle("uncovered"); });
    list.append(li);
    return { li, words };
  });

  function apply() {
    list.classList.toggle("show-trans", state.english);
    list.classList.toggle("show-gloss", state.glosses);
    list.classList.toggle("cover-greek", state.cover);
    rows.forEach(({ li, words }, idx) => {
      words.forEach((b) => (b.textContent = state.accents ? b.dataset.word : Greek.stripAccents(b.dataset.word)));
      li.classList.toggle("aloud", idx === state.aloud);
      li.classList.remove("uncovered");
    });
  }

  const toggle = (key, label) => {
    const input = el("input", { type: "checkbox" });
    input.checked = state[key];
    input.addEventListener("change", () => { state[key] = input.checked; apply(); });
    return el("label", { class: "toggle" }, input, label);
  };

  const aloudStatus = el("span", { class: "muted" });
  const prevBtn = el("button", { type: "button", class: "btn btn-sm btn-ghost-dark", onclick: () => step(-1), disabled: true }, "← Prev line");
  const nextBtn = el("button", { type: "button", class: "btn btn-sm btn-primary", onclick: () => step(1) }, "Start reading aloud");
  function step(d) {
    state.aloud = Math.min(lines.length, Math.max(0, state.aloud + d));
    if (state.aloud >= lines.length) {
      // finished
      const hidden = !state.english;
      state.aloud = -1;
      nextBtn.textContent = "Read again";
      prevBtn.disabled = true;
      aloudStatus.textContent = hidden ? "Finished with the English hidden ✓" : "Finished. Try once more with the English hidden to tick it off.";
      if (hidden) Progress.update(lesson.id, (r) => (r.readingDone = true));
      apply();
      return;
    }
    prevBtn.disabled = state.aloud === 0;
    nextBtn.textContent = state.aloud === lines.length - 1 ? "Finish ✓" : "Next line →";
    aloudStatus.textContent = `Line ${state.aloud + 1} of ${lines.length} — say it out loud.`;
    apply();
    rows[state.aloud].li.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  apply();
  return el("div", { class: "reader" },
    el("div", { class: "reader-tools" }, toggle("english", "English"), toggle("glosses", "Glosses"), toggle("accents", "Accents"), toggle("cover", "Cover the Greek")),
    list,
    el("div", { class: "aloud-bar" }, prevBtn, nextBtn, aloudStatus),
    glossBox);
}
