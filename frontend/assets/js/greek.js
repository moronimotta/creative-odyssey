// Greek text input and answer matching (spec §6.5).
//  - Beta-Code-style typing:  *)odusseu/s → Ὀδυσσεύς
//  - On-screen keyboard
//  - Normalisation + comparison in strict / accents_optional / marks_optional modes

const Greek = (() => {
  const LETTERS = {
    a: "α", b: "β", g: "γ", d: "δ", e: "ε", z: "ζ", h: "η", q: "θ", i: "ι", k: "κ", l: "λ", m: "μ",
    n: "ν", c: "ξ", o: "ο", p: "π", r: "ρ", s: "σ", j: "ς", t: "τ", u: "υ", f: "φ", x: "χ", y: "ψ", w: "ω",
  };
  const MARKS = { ")": "̓", "(": "̔", "/": "́", "\\": "̀", "=": "͂", "|": "ͅ", "+": "̈" };
  const MARK_ORDER = { "̓": 0, "̔": 0, "̈": 0, "́": 1, "̀": 1, "͂": 1, "ͅ": 2 };
  const ACCENTS = /[̀́͂]/g;
  const COMBINING = /\p{M}/gu;

  // Convert Beta-Code-style keystrokes to Greek. Real Greek characters pass through untouched,
  // so this can run on every keystroke.
  function fromBeta(input) {
    const units = [];
    let capital = false;
    let pre = [];
    let pendingRaw = "";
    const flushPending = () => {
      if (pendingRaw) units.push({ base: pendingRaw, marks: [], greek: false });
      capital = false;
      pre = [];
      pendingRaw = "";
    };
    for (const ch of input.normalize("NFD")) {
      const lower = ch.toLowerCase();
      if (ch === "*") {
        flushPending();
        capital = true;
        pendingRaw = "*";
        continue;
      }
      if (MARKS[ch]) {
        if (capital) {
          pre.push(MARKS[ch]);
          pendingRaw += ch;
          continue;
        }
        const last = units[units.length - 1];
        if (last && last.greek) last.marks.push(MARKS[ch]);
        else units.push({ base: ch, marks: [], greek: false });
        continue;
      }
      if (/\p{M}/u.test(ch)) {
        const last = units[units.length - 1];
        if (last) last.marks.push(ch);
        continue;
      }
      if (/[a-z]/i.test(ch) && LETTERS[lower]) {
        let g = LETTERS[lower];
        if (capital || ch !== lower) g = g === "ς" ? "Σ" : g.toUpperCase();
        units.push({ base: g, marks: pre, greek: true });
        capital = false;
        pre = [];
        pendingRaw = "";
        continue;
      }
      flushPending();
      units.push({ base: ch, marks: [], greek: /\p{Script=Greek}/u.test(ch) });
    }
    if (pendingRaw) units.push({ base: pendingRaw, marks: [], greek: false });
    return units
      .map((u) => u.base + [...u.marks].sort((a, b) => (MARK_ORDER[a] ?? 1) - (MARK_ORDER[b] ?? 1)).join(""))
      .join("")
      .normalize("NFC")
      .replace(/ς(?=[\p{L}])/gu, "σ");
  }

  function finalSigma(s) {
    return s.replace(/σ(?=$|[^\p{L}\p{M}])/gu, "ς");
  }

  // Turn a string into comparable tokens.
  function tokens(s, mode = "accents_optional", { strictNu = false } = {}) {
    let t = String(s)
      .replace(/\(ν\)/g, "")
      .replace(/[᾽᾿ʼ'’᾽]/g, "'")
      .normalize("NFD")
      .toLowerCase();
    if (mode === "accents_optional") t = t.replace(ACCENTS, "");
    if (mode === "marks_optional") t = t.replace(COMBINING, "");
    t = t
      .replace(/ς/g, "σ")
      .replace(/[·;,.!"?:·;]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    let list = t ? t.split(" ") : [];
    if (!strictNu) list = list.map((w) => w.replace(/([στ]ι\p{M}*)ν$/u, "$1"));
    return list.map((w) => w.normalize("NFC"));
  }

  function matches(input, answer, { mode = "accents_optional", order = "fixed", strictNu = false } = {}) {
    const a = tokens(input, mode, { strictNu });
    const b = tokens(answer, mode, { strictNu });
    if (order === "free") {
      a.sort();
      b.sort();
    }
    return a.length > 0 && a.join(" ") === b.join(" ");
  }

  function stripAccents(s) {
    return s.normalize("NFD").replace(ACCENTS, "").normalize("NFC");
  }

  // Comparable key for looking words up (marks removed, final sigma folded, lower case).
  function key(s) {
    return String(s).normalize("NFD").replace(COMBINING, "").toLowerCase().replace(/ς/g, "σ").replace(/[^\p{L}]/gu, "");
  }

  // ---------- input wiring + on-screen keyboard ----------

  let panel = null;
  let target = null;

  function convertField(input) {
    const caret = input.selectionStart ?? input.value.length;
    const before = input.value.slice(0, caret);
    const newBefore = fromBeta(before);
    const newValue = newBefore + fromBeta(input.value.slice(caret));
    if (newValue !== input.value) {
      input.value = newValue;
      input.setSelectionRange(newBefore.length, newBefore.length);
    }
  }

  function insert(text) {
    if (!target) return;
    const s = target.selectionStart ?? target.value.length;
    const e = target.selectionEnd ?? s;
    target.value = target.value.slice(0, s) + text + target.value.slice(e);
    target.setSelectionRange(s + text.length, s + text.length);
    convertField(target);
    target.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function buildPanel() {
    panel = document.createElement("div");
    panel.className = "gk-panel";
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", "Greek keyboard");
    const rows = ["ς ε ρ τ υ θ ι ο π", "α σ δ φ γ η ξ κ λ", "ζ χ ψ ω β ν μ"];
    rows.forEach((r) => {
      const row = document.createElement("div");
      row.className = "gk-row";
      r.split(" ").forEach((ch) => row.append(key_(ch, ch, ch)));
      panel.append(row);
    });
    const marks = document.createElement("div");
    marks.className = "gk-row gk-marks";
    [
      [")", "᾿", "smooth breathing"],
      ["(", "῾", "rough breathing"],
      ["/", "´", "acute"],
      ["\\", "`", "grave"],
      ["=", "῀", "circumflex"],
      ["|", "ͺ", "iota subscript"],
      ["’", "’", "apostrophe"],
      [" ", "space", "space"],
      ["⌫", "⌫", "delete"],
    ].forEach(([ins, label, name]) => marks.append(key_(ins, label, name)));
    panel.append(marks);
    const help = document.createElement("p");
    help.className = "gk-help";
    help.textContent = "Type a letter, then tap a mark to add it. Or type Latin letters: a→α, h→η, w→ω, q→θ, c→ξ, y→ψ, f→φ, x→χ; marks ) ( / \\ = | after the vowel.";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "gk-close";
    close.textContent = "Close keyboard";
    close.addEventListener("mousedown", (e) => e.preventDefault());
    close.addEventListener("click", hidePanel);
    panel.append(help, close);
    panel.hidden = true;
    document.body.append(panel);
  }

  function key_(insertText, label, name) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "gk-key";
    b.textContent = label;
    b.setAttribute("aria-label", name);
    b.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus in the field
    b.addEventListener("click", () => {
      if (!target) return;
      if (insertText === "⌫") {
        const s = target.selectionStart;
        const e = target.selectionEnd;
        if (s !== e) target.value = target.value.slice(0, s) + target.value.slice(e);
        else if (s > 0) {
          const chars = [...target.value.slice(0, s)];
          chars.pop();
          const before = chars.join("");
          target.value = before + target.value.slice(s);
          target.setSelectionRange(before.length, before.length);
        }
        target.focus();
        return;
      }
      insert(insertText);
      target.focus();
    });
    return b;
  }

  // The keyboard docks to the bottom of the screen (like a phone keyboard) and types
  // into whichever Greek field has focus.
  function showPanelFor(input) {
    if (!panel) buildPanel();
    target = input;
    panel.hidden = false;
    document.body.classList.add("gk-open");
    input.scrollIntoView({ block: "nearest" });
  }

  function hidePanel() {
    if (panel) panel.hidden = true;
    document.body.classList.remove("gk-open");
  }

  function attach(input) {
    input.setAttribute("lang", "grc");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("spellcheck", "false");
    input.classList.add("greek-input");
    input.addEventListener("input", (e) => {
      if (e.isComposing) return;
      convertField(input);
    });
    input.addEventListener("blur", () => {
      input.value = finalSigma(input.value);
    });
    input.addEventListener("focus", () => {
      target = input;
      if (panel && !panel.hidden) showPanelFor(input);
    });

    const wrap = document.createElement("span");
    wrap.className = "gk-field";
    input.replaceWith(wrap);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gk-toggle";
    btn.title = "Greek keyboard";
    btn.setAttribute("aria-label", "Show Greek keyboard");
    btn.textContent = "αβγ";
    btn.addEventListener("click", () => {
      if (panel && !panel.hidden && target === input) {
        hidePanel();
      } else {
        showPanelFor(input);
        input.focus();
      }
    });
    wrap.append(input, btn);
    return wrap;
  }

  return { fromBeta, finalSigma, tokens, matches, stripAccents, key, attach };
})();
