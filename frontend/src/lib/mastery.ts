import { getLang, translate } from "../i18n";
import type { Exercise, Lesson, LessonProgress } from "./types";

const tr = (text: string, vars?: Record<string, string | number>) => translate(getLang(), text, vars);

const AUTO_TYPES = new Set(["match", "mcq", "fill_blank", "label", "parse", "translate_en_gr", "conjugate", "decline", "stem_id"]);

/** Auto-graded exercises count toward the 80% mastery rule; self-check ones don't. */
export function isAutoGraded(ex: Exercise): boolean {
  return AUTO_TYPES.has(ex.type) || (ex.type === "translate_gr_en" && ex.mode === "autograde_exact_set");
}

export function emptyProgress(): LessonProgress {
  return { flashSeen: [], ex: {}, self: {}, readingDone: false, visited: false };
}

export interface Mastery {
  items: { label: string; done: boolean }[];
  mastered: boolean;
  started: boolean;
}

/** Mastery checklist for a lesson (spec §6.7). */
export function masteryFor(lesson: Lesson, rec: LessonProgress = emptyProgress()): Mastery {
  const items: Mastery["items"] = [];
  const vocab = lesson.vocab ?? [];
  const core = vocab.filter((v) => v.freq_tier === "core");
  const deck = core.length ? core : vocab;
  if (deck.length) {
    const seen = deck.filter((v) => rec.flashSeen.includes(v.id)).length;
    items.push({
      label: core.length
        ? tr("See every core word in flashcards ({seen}/{total})", { seen, total: deck.length })
        : tr("Go through the names in flashcards ({seen}/{total})", { seen, total: deck.length }),
      done: seen === deck.length,
    });
  }
  if (lesson.reading?.lines?.length) {
    items.push({ label: tr("Read the passage once with the English hidden"), done: rec.readingDone });
  }
  for (const ex of (lesson.exercises ?? []).filter(isAutoGraded)) {
    const best = rec.ex[ex.id]?.best;
    items.push({
      label:
        tr("{title}: 80% or better", { title: ex.title ?? tr("Exercise") }) +
        (best != null ? ` ${tr("(best {score}%)", { score: Math.round(best * 100) })}` : ""),
      done: best != null && best >= 0.8,
    });
  }
  const started = rec.visited || rec.flashSeen.length > 0 || Object.keys(rec.ex).length > 0;
  return { items, mastered: items.length > 0 && items.every((i) => i.done), started };
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
