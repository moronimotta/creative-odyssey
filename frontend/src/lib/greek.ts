// Greek text input and answer matching (spec §6.5).
//  - Beta-Code-style typing:  *)odusseu/s → Ὀδυσσεύς
//  - Normalisation + comparison in strict / accents_optional / marks_optional modes

import type { GradingMode } from "./types";

const LETTERS: Record<string, string> = {
  a: "α", b: "β", g: "γ", d: "δ", e: "ε", z: "ζ", h: "η", q: "θ", i: "ι", k: "κ", l: "λ", m: "μ",
  n: "ν", c: "ξ", o: "ο", p: "π", r: "ρ", s: "σ", j: "ς", t: "τ", u: "υ", f: "φ", x: "χ", y: "ψ", w: "ω",
};
const MARKS: Record<string, string> = { ")": "̓", "(": "̔", "/": "́", "\\": "̀", "=": "͂", "|": "ͅ", "+": "̈" };
const MARK_ORDER: Record<string, number> = { "̓": 0, "̔": 0, "̈": 0, "́": 1, "̀": 1, "͂": 1, "ͅ": 2 };
const ACCENTS = /[̀́͂]/g;
const COMBINING = /\p{M}/gu;

interface Unit {
  base: string;
  marks: string[];
  greek: boolean;
}

/** Convert Beta-Code-style keystrokes to Greek. Real Greek passes through, so it can run on every keystroke. */
export function fromBeta(input: string): string {
  const units: Unit[] = [];
  let capital = false;
  let pre: string[] = [];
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
      if (last?.greek) last.marks.push(MARKS[ch]);
      else units.push({ base: ch, marks: [], greek: false });
      continue;
    }
    if (/\p{M}/u.test(ch)) {
      units[units.length - 1]?.marks.push(ch);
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
    .replace(/ς(?=\p{L})/gu, "σ");
}

export function finalSigma(s: string): string {
  return s.replace(/σ(?=$|[^\p{L}\p{M}])/gu, "ς");
}

/** Turn a string into comparable tokens. */
export function tokens(s: string, mode: GradingMode = "accents_optional", strictNu = false): string[] {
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

export function matches(
  input: string,
  answer: string,
  { mode = "accents_optional", order = "fixed", strictNu = false }: { mode?: GradingMode; order?: "free" | "fixed"; strictNu?: boolean } = {}
): boolean {
  const a = tokens(input, mode, strictNu);
  const b = tokens(answer, mode, strictNu);
  if (order === "free") {
    a.sort();
    b.sort();
  }
  return a.length > 0 && a.join(" ") === b.join(" ");
}

export function stripAccents(s: string): string {
  return s.normalize("NFD").replace(ACCENTS, "").normalize("NFC");
}

/** Comparable lookup key: marks removed, final sigma folded, lower case, letters only. */
export function key(s: string): string {
  return String(s).normalize("NFD").replace(COMBINING, "").toLowerCase().replace(/ς/g, "σ").replace(/[^\p{L}]/gu, "");
}

/** Runs of Greek text (with the punctuation that sits between Greek words). */
export const GREEK_RUN = /[\p{Script=Greek}\p{M}᾽’]+(?:[ ,.·;\-]+[\p{Script=Greek}\p{M}᾽’]+|\(\p{Script=Greek}+\))*/gu;
