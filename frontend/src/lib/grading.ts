// Pure grading logic for every exercise type (spec §6.4). The React views in
// components/exercises render these "units" and call gradeUnit().

import { key, matches } from "./greek";
import { shuffle } from "./mastery";
import type { Exercise, GradingMode, Item, Lesson, Paradigm } from "./types";

export interface Ctx {
  lesson: Lesson;
  paradigms: Record<string, Paradigm>;
  mode: GradingMode;
}

export interface Result {
  right: number;
  total: number;
  ok: boolean;
  msg?: string;
  /** per-part correctness (label rows, parse fields, table cells, match rows) */
  marks?: Record<string, boolean>;
  /** correct answers to show under wrong parts */
  corrections?: Record<string, string>;
}

export type Unit =
  | { kind: "choice"; key: string; item: Item; options: string[]; blank: boolean }
  | { kind: "label"; key: string; item: Item }
  | { kind: "parse"; key: string; item: Item }
  | { kind: "en_gr"; key: string; item: Item }
  | { kind: "exact"; key: string; item: Item }
  | { kind: "stem"; key: string; item: Item }
  | { kind: "paradigm"; key: string; paradigm: Paradigm }
  | { kind: "match"; key: string; pairs: [string, string][] }
  | { kind: "self"; key: string; prompt: string; model: string; mustInclude?: string[]; word?: string; short?: boolean }
  | { kind: "info"; key: string; text: string };

export type MatchAnswer = { deal: [string, string][]; picks: Record<string, string>; reversed: boolean };

export const TAGS: [string, string][] = [
  ["S", "subject"], ["V", "verb"], ["DO", "direct object"], ["IO", "indirect object"],
  ["PN", "predicate noun"], ["PA", "predicate adjective"], ["GEN", "genitive"],
];

export const FIELD_OPTIONS: Record<string, [string, string][]> = {
  gender: [["m", "masculine"], ["f", "feminine"], ["n", "neuter"]],
  case: [["nom", "nominative"], ["gen", "genitive"], ["dat", "dative"], ["acc", "accusative"], ["voc", "vocative"], ["nom/acc", "nominative or accusative"]],
  number: [["sg", "singular"], ["pl", "plural"]],
  person: [["1", "1st"], ["2", "2nd"], ["3", "3rd"]],
  voice: [["active", "active"], ["middle/deponent", "middle / deponent"], ["passive", "passive"]],
  mood: [["indicative", "indicative"], ["imperative", "imperative"], ["infinitive", "infinitive"]],
  tense: [["present", "present"]],
};

/** Options for a parse field, always including the expected answer. */
export function fieldOptions(field: string, answer: string): [string, string][] {
  const base = FIELD_OPTIONS[field] ?? [];
  return base.some(([v]) => v === answer) ? base : [...base, [answer, answer]];
}

const ARTICLES = new Set(
  ["ὁ", "ἡ", "τό", "τοῦ", "τῆς", "τῷ", "τῇ", "τόν", "τήν", "οἱ", "αἱ", "τά", "τῶν", "τοῖς", "ταῖς", "τούς", "τάς", "ὦ"].map(key)
);

export function matchPairs(ex: Exercise, lesson: Lesson): [string, string][] {
  if (ex.pairs) return ex.pairs;
  if (ex.generate_from === "alphabet_table") return (lesson.alphabet ?? []).map((a) => [`${a.upper} ${a.lower}`, a.name]);
  return (lesson.vocab ?? []).map((v) => [v.gr, v.en]);
}

export function unitsFor(ex: Exercise, ctx: Ctx): Unit[] {
  const items = ex.items ?? [];
  switch (ex.type) {
    case "mcq":
    case "fill_blank":
      return items.map((item, i) => ({ kind: "choice", key: `${i}`, item, options: item.options ?? ex.options_shared ?? [], blank: ex.type === "fill_blank" }));
    case "label":
      return items.map((item, i) => ({ kind: "label", key: `${i}`, item }));
    case "parse":
      return items.map((item, i) => ({ kind: "parse", key: `${i}`, item }));
    case "translate_en_gr":
      return items.map((item, i) => ({ kind: "en_gr", key: `${i}`, item }));
    case "stem_id":
      return items.map((item, i) => ({ kind: "stem", key: `${i}`, item }));
    case "translate_gr_en":
      return items.map((item, i) =>
        ex.mode === "autograde_exact_set"
          ? { kind: "exact", key: `${i}`, item }
          : { kind: "self", key: `${i}`, prompt: item.gr ?? "", model: item.model ?? "", mustInclude: item.must_include }
      );
    case "comprehension":
      return items.map((item, i) => ({ kind: "self", key: `${i}`, prompt: item.q ?? "", model: String(item.a ?? ""), mustInclude: item.must_include }));
    case "word_study": {
      const list = ex.items ?? ctx.lesson.word_study?.items ?? [];
      return list.map((it, i) => ({ kind: "self", key: `${i}`, word: it.word, prompt: it.parts ?? (it as Item).hint ?? "", model: String(it.a ?? ""), short: true }));
    }
    case "conjugate":
    case "decline":
      return ([] as string[]).concat(ex.paradigm ?? []).map((id): Unit => {
        const paradigm = ctx.paradigms[id];
        return paradigm ? { kind: "paradigm", key: id, paradigm } : { kind: "info", key: id, text: `Paradigm ${id} not found.` };
      });
    case "match":
      return [{ kind: "match", key: "match", pairs: matchPairs(ex, ctx.lesson) }];
    default:
      return [];
  }
}

export function dealMatch(pairs: [string, string][], reversed = false): MatchAnswer {
  return { deal: shuffle(pairs).slice(0, 8), picks: {}, reversed };
}

export function initialAnswer(u: Unit): unknown {
  switch (u.kind) {
    case "choice":
      return null;
    case "en_gr":
    case "exact":
      return "";
    case "stem":
      return { stem: "", ending: "" };
    case "match":
      return dealMatch(u.pairs);
    default:
      return {};
  }
}

export const isGraded = (u: Unit) => u.kind !== "self" && u.kind !== "info";

function cellOk(given: string, answer: string, mode: GradingMode): boolean {
  if (matches(given, answer, { mode })) return true;
  // Accept a form with or without its article (or ὦ).
  const strip = (s: string) => {
    const parts = s.trim().split(/\s+/);
    return parts.length > 1 && ARTICLES.has(key(parts[0])) ? parts.slice(1).join(" ") : s;
  };
  return matches(strip(given), strip(answer), { mode });
}

const clean = (s: string) => s.replace(/[-–\s]/g, "");

export function gradeUnit(u: Unit, answer: unknown, ex: Pick<Exercise, "grading" | "strict_nu">, ctx: Pick<Ctx, "mode">): Result | null {
  switch (u.kind) {
    case "choice": {
      const picked = answer as number | null;
      const ok = picked != null && picked === u.item.a;
      const why = u.item.why;
      return { right: ok ? 1 : 0, total: 1, ok, msg: picked == null ? "Pick an answer." : ok ? (why ? `✓ ${why}` : undefined) : why };
    }
    case "label": {
      const given = answer as Record<string, string>;
      const marks: Record<string, boolean> = {};
      let right = 0;
      for (const [chunk, tag] of Object.entries(u.item.tags ?? {})) {
        marks[chunk] = given[chunk] === tag;
        if (marks[chunk]) right++;
      }
      const total = Object.keys(marks).length;
      return { right, total, ok: right === total, marks, msg: right === total ? undefined : `${right} of ${total} right. Answers: ${Object.values(u.item.tags ?? {}).join(", ")}` };
    }
    case "parse": {
      const given = answer as Record<string, string>;
      const alts = (u.item.accept_alt ?? []).map(String);
      const marks: Record<string, boolean> = {};
      let right = 0;
      const fields = Object.entries(u.item.answer ?? {});
      for (const [field, value] of fields) {
        const val = String(value);
        const g = (given[field] ?? "").trim();
        const ok =
          field === "lemma"
            ? matches(g, val, { mode: "accents_optional" })
            : g === val || (alts.includes(g) && (FIELD_OPTIONS[field] ?? []).some(([v]) => v === g));
        marks[field] = ok;
        if (ok) right++;
      }
      const ok = right === fields.length;
      return {
        right, total: fields.length, ok, marks,
        msg: ok ? undefined : `Answer: ${fields.map(([f, v]) => `${f} ${v}`).join(" · ")}${alts.length ? ` (also accepted: ${alts.join(", ")})` : ""}`,
      };
    }
    case "en_gr": {
      const given = answer as string;
      const mode = ex.grading ?? ctx.mode;
      const accepted = u.item.accepted ?? [];
      const ok = accepted.some((a) => matches(given, a, { mode, order: u.item.order ?? "fixed", strictNu: !!ex.strict_nu }));
      let msg: string | undefined;
      if (!ok) {
        const hint = (u.item.hints ?? []).find((h) => typeof h === "string" || new RegExp(h.pattern, "u").test(given));
        const hintText = hint ? (typeof hint === "string" ? hint : hint.message) + " — " : "";
        msg = `${hintText}One right answer: ${accepted[0]}`;
      }
      return { right: ok ? 1 : 0, total: 1, ok, msg };
    }
    case "exact": {
      const v = (answer as string).trim().toLowerCase();
      const accepted = u.item.accepted ?? [];
      const ok = accepted.some((a) => a.toLowerCase() === v);
      return { right: ok ? 1 : 0, total: 1, ok, msg: ok ? undefined : `Accepted: ${accepted.join(" / ")}` };
    }
    case "stem": {
      const a = answer as { stem: string; ending: string };
      const okS = matches(clean(a.stem), clean(u.item.stem ?? ""), { mode: "accents_optional" });
      const okE = matches(clean(a.ending), clean(u.item.ending ?? ""), { mode: "accents_optional" });
      return { right: +okS + +okE, total: 2, ok: okS && okE, marks: { stem: okS, ending: okE }, msg: okS && okE ? undefined : `Answer: ${u.item.stem} + ${u.item.ending}` };
    }
    case "paradigm": {
      const given = answer as Record<string, string>;
      const p = u.paradigm;
      const marks: Record<string, boolean> = {};
      const corrections: Record<string, string> = {};
      let right = 0;
      const cells: [string, string][] =
        p.kind === "list" ? (p.items ?? []) : Object.entries(p.cells ?? {}).slice(1); // first cell is given
      for (const [k, ans] of cells) {
        const g = given[k] ?? "";
        const ok = p.kind === "list" ? g.trim() === String(ans) : cellOk(g, ans, ctx.mode);
        marks[k] = ok;
        if (ok) right++;
        else corrections[k] = ans;
      }
      const ok = right === cells.length;
      return { right, total: cells.length, ok, marks, corrections, msg: ok ? undefined : `${right} of ${cells.length} cells right — corrections are shown under each wrong cell.` };
    }
    case "match": {
      const a = answer as MatchAnswer;
      const marks: Record<string, boolean> = {};
      let right = 0;
      for (const [gr, en] of a.deal) {
        const left = a.reversed ? en : gr;
        const want = a.reversed ? gr : en;
        marks[left] = a.picks[left] === want;
        if (marks[left]) right++;
      }
      return { right, total: a.deal.length, ok: right === a.deal.length, marks, msg: `${right} of ${a.deal.length} matched.` };
    }
    default:
      return null;
  }
}
