// Shapes of the generated lesson data (backend/content/module-1/*.json, see tools/build_content.rb).

export type GradingMode = "strict" | "accents_optional" | "marks_optional";

export interface Vocab {
  id: string;
  gr: string;
  en: string;
  lemma?: string;
  pos?: string;
  gender?: string | null;
  note?: string;
  translit?: string;
  freq_tier: "core" | "extra";
}

export interface ReadingLine {
  n: number;
  gr: string;
  en: string;
  gloss?: Record<string, string>;
  speaker?: string | null;
}

export interface Paradigm {
  id: string;
  kind: "verb" | "noun" | "adjective" | "list";
  lemma?: string;
  stem?: string;
  gender?: string;
  cells?: Record<string, string>;
  items?: [string, string][];
  lesson?: string;
}

/** One exercise item. Which fields are present depends on the exercise type (spec §6.4). */
export interface Item {
  type?: ExerciseType; // only on test items
  q?: string;
  options?: string[];
  a?: number | string;
  why?: string;
  gr?: string;
  tags?: Record<string, string>;
  answer?: Record<string, string | number>;
  accept_alt?: string[];
  en?: string;
  prompt?: string;
  accepted?: string[];
  order?: "free" | "fixed";
  hints?: (string | { pattern: string; message: string })[];
  model?: string;
  must_include?: string[];
  form?: string;
  stem?: string;
  ending?: string;
  word?: string;
  parts?: string;
  hint?: string;
}

export type ExerciseType =
  | "match" | "flashcard" | "mcq" | "label" | "parse" | "translate_gr_en" | "translate_en_gr"
  | "conjugate" | "decline" | "stem_id" | "fill_blank" | "reorder" | "word_study" | "comprehension" | "capstone";

export interface Exercise {
  id: string;
  type: ExerciseType;
  title?: string;
  instructions?: string;
  items?: Item[];
  pairs?: [string, string][];
  generate_from?: "vocab" | "alphabet_table";
  paradigm?: string | string[];
  mode?: "autograde_exact_set";
  grading?: GradingMode;
  options_shared?: string[];
  items_from?: string;
  compile_from?: string[];
  outline_questions?: string[];
  strict_nu?: boolean;
}

export interface GlossedText {
  ref?: string;
  text?: string;
  lines?: { gr: string; n: number }[];
  translit?: string;
  gloss?: Record<string, string>;
  en: string;
  note?: string;
  task?: string;
  source?: string;
  source_text?: string;
  mounce_chapters?: string;
  attribution?: string;
}

export interface AlphabetRow {
  upper: string;
  lower: string;
  name: string;
  sound: string;
  ipa: string;
}

export interface LessonSummary {
  id: string;
  n: number;
  title: string;
  greek_title?: string;
  est_minutes?: number;
  odyssey_ref?: string;
  story_context?: string;
  grammar_focus?: string[];
}

export interface Lesson extends LessonSummary {
  caption?: { gr: string; en: string; note?: string };
  alphabet?: AlphabetRow[];
  alphabet_html?: string;
  vocab?: Vocab[];
  reading?: { title?: string; lines: ReadingLine[] };
  word_study?: { items: { word: string; parts: string; a: string }[] };
  grammar_html?: string;
  paradigms?: Paradigm[];
  exercises?: Exercise[];
  homer?: GlossedText;
  nt?: GlossedText;
  wisdom?: GlossedText;
  culture?: { title?: string; text: string };
  mastery_html?: string;
}

export interface Module {
  id: string;
  title: string;
  subtitle: string;
  story_recap_en: string;
  lesson_summaries: LessonSummary[];
  paradigms: Record<string, Paradigm>;
}

export interface ModuleTest {
  id: string;
  title: string;
  pass_mark: number;
  instructions: string;
  items: (Item & { type: ExerciseType })[];
}

export interface User {
  id: number;
  name: string;
  email: string;
  is_admin?: boolean;
  email_verified?: boolean;
}

export interface LessonProgress {
  flashSeen: string[];
  ex: Record<string, { best: number; last: number }>;
  self: Record<string, Record<string, boolean>>;
  readingDone: boolean;
  visited: boolean;
}

export type ProgressData = Record<string, LessonProgress>;
