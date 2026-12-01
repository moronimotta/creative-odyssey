// Exercise engine (spec §6.4). One renderer per exercise type.
//
//   const ctrl = Exercises.render(exercise, ctx)
//   ctx = { lesson, paradigms, mode, testMode, onResult(exId, right, total), onSelf(exId, idx, ok) }
//   ctrl.node     → DOM to insert
//   ctrl.check()  → grades auto items, returns { right, total }
//   ctrl.reveal() → shows model answers on self-check items (used by the test page)

const Exercises = (() => {
  const TYPE_LABEL = {
    match: "Match", mcq: "Choose", fill_blank: "Fill the gap", label: "Label", parse: "Parse",
    translate_gr_en: "Greek → English", translate_en_gr: "English → Greek", conjugate: "Conjugate",
    decline: "Decline", stem_id: "Stem + ending", word_study: "Word study", comprehension: "Comprehension",
    capstone: "Capstone", flashcard: "Flashcards",
  };

  const TAGS = [
    ["S", "subject"], ["V", "verb"], ["DO", "direct object"], ["IO", "indirect object"],
    ["PN", "predicate noun"], ["PA", "predicate adjective"], ["GEN", "genitive"],
  ];

  const FIELD_OPTIONS = {
    gender: [["m", "masculine"], ["f", "feminine"], ["n", "neuter"]],
    case: [["nom", "nominative"], ["gen", "genitive"], ["dat", "dative"], ["acc", "accusative"], ["voc", "vocative"], ["nom/acc", "nominative or accusative"]],
    number: [["sg", "singular"], ["pl", "plural"]],
    person: [["1", "1st"], ["2", "2nd"], ["3", "3rd"]],
    voice: [["active", "active"], ["middle/deponent", "middle / deponent"], ["passive", "passive"]],
    mood: [["indicative", "indicative"], ["imperative", "imperative"], ["infinitive", "infinitive"]],
    tense: [["present", "present"]],
  };

  const ARTICLES = new Set(["ὁ", "ἡ", "τό", "τὸ", "τοῦ", "τῆς", "τῷ", "τῇ", "τόν", "τὸν", "τήν", "τὴν", "οἱ", "αἱ", "τά", "τὰ", "τῶν", "τοῖς", "ταῖς", "τούς", "τοὺς", "τάς", "τὰς", "ὦ"].map(Greek.key));

  // ---------- small UI helpers ----------

  const g = (text) => el("span", { html: greekify(text) });

  function feedback(node, ok, msg) {
    node.classList.remove("is-right", "is-wrong");
    node.classList.add(ok ? "is-right" : "is-wrong");
    let fb = node.querySelector(":scope > .fb");
    if (!fb) {
      fb = el("p", { class: "fb", "aria-live": "polite" });
      node.append(fb);
    }
    fb.innerHTML = msg ? greekify(msg) : ok ? "✓ Correct" : "✗ Not quite";
  }

  function clearFeedback(node) {
    node.classList.remove("is-right", "is-wrong");
    node.querySelector(":scope > .fb")?.remove();
  }

  function selectFor(options, label) {
    return el(
      "select",
      { "aria-label": label },
      el("option", { value: "" }, "—"),
      options.map(([v, l]) => el("option", { value: v }, l))
    );
  }

  function greekInput(placeholder = "") {
    const input = el("input", { type: "text", class: "text-input", placeholder });
    return { input, field: Greek.attach(input) };
  }

  // A self-check block: textarea → reveal model → Got it / Not yet.
  function selfCheck({ prompt, model, mustInclude = [], onRate, testMode, multiline = true, placeholder }) {
    const box = el("div", { class: "item self" });
    box.append(prompt);
    const answer = el(multiline ? "textarea" : "input", { class: "text-input", rows: multiline ? 2 : null, placeholder: placeholder || "Your answer…" });
    const reveal = el("div", { class: "model", hidden: true });
    const nudge = el("p", { class: "nudge", hidden: true });
    const rate = el(
      "div",
      { class: "rate", hidden: true },
      el("span", {}, "How did you do?"),
      el("button", { type: "button", class: "btn btn-sm btn-olive", onclick: () => done(true) }, "Got it"),
      el("button", { type: "button", class: "btn btn-sm btn-ghost-dark", onclick: () => done(false) }, "Not yet")
    );
    const showBtn = el("button", { type: "button", class: "btn btn-sm btn-ghost-dark", onclick: show, hidden: testMode }, "Compare with model");
    box.append(answer, showBtn, nudge, reveal, rate);

    function show() {
      reveal.innerHTML = `<strong>Model:</strong> ${greekify(model)}`;
      reveal.hidden = false;
      const text = answer.value.toLowerCase();
      const missing = mustInclude.filter((w) => !text.includes(String(w).toLowerCase()));
      if (answer.value.trim() && missing.length) {
        nudge.textContent = `Hint: did your answer mention “${missing.join("”, “")}”?`;
        nudge.hidden = false;
      }
      showBtn.hidden = true;
      rate.hidden = false;
    }
    function done(ok) {
      rate.querySelectorAll("button").forEach((b) => (b.disabled = true));
      rate.querySelector("span").textContent = ok ? "Marked as got it ✓" : "Marked to review again";
      box.classList.add(ok ? "is-right" : "is-wrong");
      onRate(ok);
    }
    return { node: box, reveal: show };
  }

  // ---------- item renderers: return { node, grade() → {right,total}, reset? } ----------

  function choiceItem(item, ex, idx, isBlank) {
    const options = item.options || ex.options_shared || [];
    const name = `${ex.id}-q${idx}-${Math.random().toString(36).slice(2, 7)}`;
    const q = isBlank
      ? el("p", { class: "q", html: greekify(item.q).replace(/___/g, '<span class="blank">＿＿</span>') })
      : el("p", { class: "q", html: greekify(item.q) });
    const opts = el(
      "div",
      { class: "options" },
      options.map((o, i) => el("label", { class: "option" }, el("input", { type: "radio", name, value: i }), g(o)))
    );
    const node = el("div", { class: "item" }, q, opts);
    return {
      node,
      grade() {
        const picked = opts.querySelector("input:checked");
        const ok = picked && Number(picked.value) === item.a;
        opts.querySelectorAll(".option").forEach((l, i) => {
          l.classList.toggle("correct", i === item.a && !!picked);
          l.classList.toggle("wrong", picked && i === Number(picked.value) && !ok);
        });
        feedback(node, ok, ok ? (item.why ? `✓ ${item.why}` : null) : picked ? item.why || null : "Pick an answer.");
        return { right: ok ? 1 : 0, total: 1 };
      },
    };
  }

  function labelItem(item) {
    const rows = Object.entries(item.tags).map(([chunk, tag]) => {
      const sel = selectFor(TAGS.map(([t, d]) => [t, `${t} — ${d}`]), `Function of ${chunk}`);
      const row = el("div", { class: "label-row" }, el("span", { class: "chunk greek", lang: "grc" }, chunk), sel);
      return { row, sel, tag };
    });
    const node = el("div", { class: "item" }, el("p", { class: "q", html: greekify(item.gr) }), el("div", { class: "label-rows" }, rows.map((r) => r.row)));
    return {
      node,
      grade() {
        let right = 0;
        rows.forEach((r) => {
          const ok = r.sel.value === r.tag;
          r.row.classList.toggle("correct", ok);
          r.row.classList.toggle("wrong", !ok);
          if (ok) right++;
        });
        feedback(node, right === rows.length, right === rows.length ? null : `${right} of ${rows.length} right. Answers: ${rows.map((r) => r.tag).join(", ")}`);
        return { right, total: rows.length };
      },
    };
  }

  function parseItem(item) {
    const alts = (item.accept_alt || []).map(String);
    const fields = Object.entries(item.answer).map(([field, value]) => {
      const val = String(value);
      let control;
      let wrap;
      if (field === "lemma") {
        const gi = greekInput("dictionary form");
        control = gi.input;
        wrap = gi.field;
      } else {
        const base = FIELD_OPTIONS[field] || [];
        const opts = base.some(([v]) => v === val) ? base : [...base, [val, val]];
        control = selectFor(opts, field);
        wrap = control;
      }
      const row = el("label", { class: "parse-field" }, el("span", {}, field), wrap);
      const correct = () => {
        const given = control.value.trim();
        if (field === "lemma") return Greek.matches(given, val, { mode: "accents_optional" });
        if (given === val) return true;
        return alts.includes(given) && (FIELD_OPTIONS[field] || []).some(([v]) => v === given);
      };
      return { row, correct, val, field };
    });
    const node = el("div", { class: "item" }, el("p", { class: "q", html: greekify(item.gr) }), el("div", { class: "parse-fields" }, fields.map((f) => f.row)));
    return {
      node,
      grade() {
        let right = 0;
        fields.forEach((f) => {
          const ok = f.correct();
          f.row.classList.toggle("correct", ok);
          f.row.classList.toggle("wrong", !ok);
          if (ok) right++;
        });
        const all = right === fields.length;
        feedback(node, all, all ? null : `Answer: ${fields.map((f) => `${f.field} ${f.val}`).join(" · ")}${alts.length ? ` (also accepted: ${alts.join(", ")})` : ""}`);
        return { right, total: fields.length };
      },
    };
  }

  function enGrItem(item, ex, ctx) {
    const prompt = item.en ? el("p", { class: "q" }, item.en) : el("p", { class: "q", html: greekify(item.prompt) });
    const { input, field } = greekInput("Type Greek, or use Beta Code: a)/nqrwpos");
    const mode = ex.grading || ctx.mode;
    const node = el("div", { class: "item" }, prompt, field);
    return {
      node,
      grade() {
        const ok = item.accepted.some((a) =>
          Greek.matches(input.value, a, { mode, order: item.order || "fixed", strictNu: !!ex.strict_nu })
        );
        let msg = null;
        if (!ok) {
          const hint = (item.hints || []).find((h) => typeof h === "string" || new RegExp(h.pattern, "u").test(input.value));
          msg = `${hint ? (hint.message || hint) + " — " : ""}One right answer: ${item.accepted[0]}`;
        }
        feedback(node, ok, msg);
        return { right: ok ? 1 : 0, total: 1 };
      },
    };
  }

  function exactSetItem(item) {
    const input = el("input", { type: "text", class: "text-input", placeholder: "English spelling" });
    const node = el("div", { class: "item" }, el("p", { class: "q", html: greekify(item.gr) }), input);
    return {
      node,
      grade() {
        const v = input.value.trim().toLowerCase();
        const ok = item.accepted.some((a) => a.toLowerCase() === v);
        feedback(node, ok, ok ? null : `Accepted: ${item.accepted.join(" / ")}`);
        return { right: ok ? 1 : 0, total: 1 };
      },
    };
  }

  function stemItem(item, ex, ctx) {
    const s = greekInput("stem");
    const e = greekInput("ending");
    const node = el(
      "div",
      { class: "item" },
      el("p", { class: "q", html: greekify(item.form) }),
      el("div", { class: "stem-row" }, el("label", {}, "Stem ", s.field), el("label", {}, "Ending ", e.field))
    );
    const clean = (x) => x.replace(/[-–\s]/g, "");
    return {
      node,
      grade() {
        const okS = Greek.matches(clean(s.input.value), clean(item.stem), { mode: "accents_optional" });
        const okE = Greek.matches(clean(e.input.value), clean(item.ending), { mode: "accents_optional" });
        feedback(node, okS && okE, okS && okE ? null : `Answer: ${item.stem} + ${item.ending}`);
        return { right: (okS ? 1 : 0) + (okE ? 1 : 0), total: 2 };
      },
    };
  }

  // ---------- paradigm tables (conjugate / decline) ----------

  const PERSONS = ["1sg", "2sg", "3sg", "1pl", "2pl", "3pl"];
  const CASES = ["nom", "gen", "dat", "acc", "voc"];
  const CELL_LABEL = {
    "1sg": "1st sg", "2sg": "2nd sg", "3sg": "3rd sg", "1pl": "1st pl", "2pl": "2nd pl", "3pl": "3rd pl",
    imp2sg: "command, sg", imp2pl: "command, pl", inf: "infinitive",
    nom: "Nominative", gen: "Genitive", dat: "Dative", acc: "Accusative", voc: "Vocative",
  };
  const label = (k) =>
    CELL_LABEL[k] ||
    k
      .replace(/^mid_/, "middle ")
      .replace(/_/g, " ")
      .replace(/\bimp(\d)/, "command $1")
      .replace(/\bsg\b/, "sg")
      .replace(/\bm$/, "masc.")
      .replace(/\bf$/, "fem.")
      .replace(/\bn$/, "neut.");

  function cellOk(given, answer, mode) {
    if (Greek.matches(given, answer, { mode })) return true;
    // Be lenient about the article (and ὦ): accept the form with or without it.
    const strip = (s) => {
      const parts = s.trim().split(/\s+/);
      return parts.length > 1 && ARTICLES.has(Greek.key(parts[0])) ? parts.slice(1).join(" ") : s;
    };
    return Greek.matches(strip(given), strip(answer), { mode });
  }

  function paradigmItem(p, ctx) {
    const cells = p.cells || {};
    const inputs = [];
    const first = Object.keys(cells)[0];
    const cellInput = (k) => {
      if (k === first) {
        return el("td", {}, el("span", { class: "given greek", lang: "grc" }, cells[k]));
      }
      const gi = greekInput();
      inputs.push({ k, input: gi.input, td: null });
      const td = el("td", {}, gi.field);
      inputs[inputs.length - 1].td = td;
      return td;
    };

    let table;
    const keys = Object.keys(cells);
    if (p.kind === "noun") {
      const rows = CASES.filter((c) => keys.some((k) => k.startsWith(c + "_")));
      table = el(
        "table",
        { class: "para-table" },
        el("thead", {}, el("tr", {}, el("th", {}), el("th", {}, "Singular"), el("th", {}, "Plural"))),
        el("tbody", {}, rows.map((c) => el("tr", {}, el("th", { scope: "row" }, label(c)), ["sg", "pl"].map((n) => (cells[`${c}_${n}`] ? cellInput(`${c}_${n}`) : el("td", {}, "—"))))))
      );
    } else if (p.kind === "adjective") {
      const rowKeys = [...new Set(keys.map((k) => k.replace(/_[mfn]$/, "")))];
      table = el(
        "table",
        { class: "para-table" },
        el("thead", {}, el("tr", {}, el("th", {}), ["Masc.", "Fem.", "Neut."].map((h) => el("th", {}, h)))),
        el("tbody", {}, rowKeys.map((r) => el("tr", {}, el("th", { scope: "row" }, r.replace("_", " ")), ["m", "f", "n"].map((gd) => (cells[`${r}_${gd}`] ? cellInput(`${r}_${gd}`) : el("td", {}, "—"))))))
      );
    } else if (p.kind === "list") {
      table = el(
        "table",
        { class: "para-table" },
        el("tbody", {}, (p.items || []).map(([gr, en]) => {
          const input = el("input", { type: "text", class: "text-input" });
          const td = el("td", {}, input);
          inputs.push({ k: gr, input, td, plain: en });
          return el("tr", {}, el("th", { scope: "row", html: greekify(gr) }), td);
        }))
      );
    } else {
      const personKeys = keys.filter((k) => PERSONS.includes(k));
      const other = keys.filter((k) => !PERSONS.includes(k));
      const body = [];
      if (personKeys.length >= 4) {
        ["1", "2", "3"].forEach((n) =>
          body.push(el("tr", {}, el("th", { scope: "row" }, `${n}${n === "1" ? "st" : n === "2" ? "nd" : "rd"}`), ["sg", "pl"].map((num) => (cells[`${n}${num}`] ? cellInput(`${n}${num}`) : el("td", {}, "—")))))
        );
      } else {
        personKeys.forEach((k) => body.push(el("tr", {}, el("th", { scope: "row" }, label(k)), cellInput(k), el("td"))));
      }
      other.forEach((k) => body.push(el("tr", {}, el("th", { scope: "row" }, label(k)), cellInput(k), el("td"))));
      table = el(
        "table",
        { class: "para-table" },
        personKeys.length >= 4 ? el("thead", {}, el("tr", {}, el("th", {}), el("th", {}, "Singular"), el("th", {}, "Plural"))) : null,
        el("tbody", {}, body)
      );
    }

    const title = el("p", { class: "q" }, el("span", { html: greekify(p.lemma || "") }), p.stem ? el("span", { class: "muted" }, ` · stem ${p.stem}`) : null, p.gender ? el("span", { class: "muted" }, ` · ${({ m: "masculine", f: "feminine", n: "neuter" })[p.gender]}`) : null);
    const node = el("div", { class: "item" }, title, el("div", { class: "table-wrap" }, table));
    return {
      node,
      grade() {
        let right = 0;
        inputs.forEach(({ k, input, td, plain }) => {
          const answer = plain ?? cells[k];
          const ok = plain != null ? input.value.trim() === String(plain) : cellOk(input.value, answer, ctx.mode);
          td.classList.toggle("correct", ok);
          td.classList.toggle("wrong", !ok);
          td.title = ok ? "" : `Answer: ${answer}`;
          let shown = td.querySelector(".cell-answer");
          if (!ok) {
            if (!shown) td.append((shown = el("span", { class: "cell-answer greek", lang: "grc" })));
            shown.textContent = answer;
          } else shown?.remove();
          if (ok) right++;
        });
        feedback(node, right === inputs.length, right === inputs.length ? null : `${right} of ${inputs.length} cells right — corrections shown under each wrong cell.`);
        return { right, total: inputs.length };
      },
    };
  }

  // ---------- match ----------

  function matchPairs(ex, lesson) {
    if (ex.pairs) return ex.pairs;
    if (ex.generate_from === "alphabet_table") return (lesson.alphabet || []).map((a) => [`${a.upper} ${a.lower}`, a.name]);
    return (lesson.vocab || []).map((v) => [v.gr, v.en]);
  }

  function matchExercise(ex, ctx, body) {
    const all = matchPairs(ex, ctx.lesson);
    let reversed = false;
    let rows = [];
    const list = el("div", { class: "match-rows" });
    function deal() {
      list.innerHTML = "";
      const set = shuffle(all).slice(0, 8);
      const rights = shuffle(set.map((p) => (reversed ? p[0] : p[1])));
      rows = set.map((p) => {
        const left = reversed ? p[1] : p[0];
        const right = reversed ? p[0] : p[1];
        const sel = el("select", { "aria-label": `Match for ${left}` }, el("option", { value: "" }, "—"), rights.map((r) => el("option", { value: r }, r)));
        const row = el("div", { class: "match-row" }, el("span", { class: "match-left", html: greekify(left) }), el("span", { "aria-hidden": "true" }, "→"), sel);
        return { row, sel, right };
      });
      list.append(...rows.map((r) => r.row));
      clearFeedback(body);
    }
    const controls = el(
      "div",
      { class: "match-controls" },
      el("button", { type: "button", class: "btn btn-sm btn-ghost-dark", onclick: deal }, all.length > 8 ? "New set" : "Shuffle"),
      el("button", { type: "button", class: "btn btn-sm btn-ghost-dark", onclick: () => { reversed = !reversed; deal(); } }, "Swap direction")
    );
    body.append(controls, list);
    deal();
    return {
      grade() {
        let right = 0;
        rows.forEach((r) => {
          const ok = r.sel.value === r.right;
          r.row.classList.toggle("correct", ok);
          r.row.classList.toggle("wrong", !ok);
          if (ok) right++;
        });
        feedback(body, right === rows.length, `${right} of ${rows.length} matched.`);
        return { right, total: rows.length };
      },
    };
  }

  // ---------- main ----------

  function render(ex, ctx) {
    const auto = isAutoGraded(ex);
    const node = el("section", { class: "exercise card", id: ex.id });
    if (!ctx.testMode) {
      node.append(
        el("header", { class: "ex-head" },
          el("span", { class: "tag tag-wine" }, TYPE_LABEL[ex.type] || ex.type),
          el("h3", {}, ex.title || TYPE_LABEL[ex.type] || "Exercise"),
          auto ? null : el("span", { class: "tag" }, "self-check")
        )
      );
      if (ex.instructions && ex.type !== "capstone") node.append(el("p", { class: "ex-instr", html: greekify(ex.instructions) }));
    }
    const body = el("div", { class: "ex-body" });
    node.append(body);

    const graders = [];
    const revealers = [];
    const self = (idx) => (ok) => ctx.onSelf?.(ex.id, idx, ok);

    switch (ex.type) {
      case "match":
        graders.push(matchExercise(ex, ctx, body));
        break;
      case "mcq":
      case "fill_blank":
        (ex.items || []).forEach((it, i) => {
          const r = choiceItem(it, ex, i, ex.type === "fill_blank");
          body.append(r.node);
          graders.push(r);
        });
        break;
      case "label":
        ex.items.forEach((it) => { const r = labelItem(it); body.append(r.node); graders.push(r); });
        break;
      case "parse":
        ex.items.forEach((it) => { const r = parseItem(it); body.append(r.node); graders.push(r); });
        break;
      case "translate_en_gr":
        ex.items.forEach((it) => { const r = enGrItem(it, ex, ctx); body.append(r.node); graders.push(r); });
        break;
      case "stem_id":
        ex.items.forEach((it) => { const r = stemItem(it, ex, ctx); body.append(r.node); graders.push(r); });
        break;
      case "conjugate":
      case "decline":
        [].concat(ex.paradigm || []).forEach((id) => {
          const p = ctx.paradigms[id];
          if (!p) return body.append(el("p", { class: "muted" }, `Paradigm ${id} not found.`));
          const r = paradigmItem(p, ctx);
          body.append(r.node);
          graders.push(r);
        });
        break;
      case "translate_gr_en":
        ex.items.forEach((it, i) => {
          if (ex.mode === "autograde_exact_set") {
            const r = exactSetItem(it);
            body.append(r.node);
            graders.push(r);
          } else {
            const s = selfCheck({ prompt: el("p", { class: "q", html: greekify(it.gr) }), model: it.model, mustInclude: it.must_include, onRate: self(i), testMode: ctx.testMode });
            body.append(s.node);
            revealers.push(s);
          }
        });
        break;
      case "comprehension":
        ex.items.forEach((it, i) => {
          const s = selfCheck({ prompt: el("p", { class: "q", html: greekify(it.q) }), model: it.a, mustInclude: it.must_include, onRate: self(i), testMode: ctx.testMode });
          body.append(s.node);
          revealers.push(s);
        });
        break;
      case "word_study": {
        const items = ex.items || ctx.lesson.word_study?.items || [];
        items.forEach((it, i) => {
          const prompt = el("p", { class: "q" }, el("strong", {}, it.word), it.parts || it.hint ? el("span", { class: "muted", html: " — " + greekify(it.parts || it.hint) }) : null);
          const s = selfCheck({ prompt, model: it.a, onRate: self(i), testMode: ctx.testMode, multiline: false, placeholder: "What does it mean?" });
          body.append(s.node);
          revealers.push(s);
        });
        break;
      }
      case "capstone":
        body.append(
          el("p", {}, "The readings of Lessons 1–7 are joined into one continuous story: no line numbers, no glosses. Read it aloud once, then answer the questions."),
          el("ol", { class: "outline-qs" }, (ex.outline_questions || []).map((q) => el("li", {}, q))),
          el("a", { class: "btn btn-primary", href: "story.html" }, "Read the whole story →")
        );
        break;
      case "flashcard":
        body.append(el("a", { class: "btn btn-ghost-dark", href: "#vocabulary" }, "Open the flashcards"));
        break;
      default:
        body.append(el("p", { class: "muted" }, `Exercise type “${ex.type}” is not supported yet.`));
    }

    function check() {
      let right = 0;
      let total = 0;
      graders.forEach((gr) => {
        const r = gr.grade();
        right += r.right;
        total += r.total;
      });
      return { right, total };
    }

    if (graders.length && !ctx.testMode) {
      const result = el("p", { class: "ex-result", "aria-live": "polite" });
      const btn = el("button", {
        type: "button",
        class: "btn btn-primary",
        onclick: () => {
          const { right, total } = check();
          const pct = total ? Math.round((right / total) * 100) : 0;
          result.textContent = `${right} / ${total} (${pct}%) ${pct >= 80 ? "— Εὖ γε! Well done." : "— keep rowing; 80% counts toward mastery."}`;
          result.className = "ex-result " + (pct >= 80 ? "good" : "meh");
          ctx.onResult?.(ex.id, right, total);
        },
      }, "Check answers");
      node.append(el("footer", { class: "ex-foot" }, btn, result));
    }

    return { node, check, reveal: () => revealers.forEach((r) => r.reveal()), autoCount: graders.length, selfCount: revealers.length };
  }

  return { render };
})();
