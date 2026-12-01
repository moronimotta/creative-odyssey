# Greek Through Homer — Module 1 Build Spec: "The Cyclops" (Odyssey 9)

**Audience:** an AI agent (or developer) building a free, static website for learning Ancient Greek.
**Scope of this file:** the complete spec for **Module 1** (Lessons 0–7), plus the site-wide rules, data schemas and QA checklist that Modules 2 and 3 will reuse.
**Status:** draft v1. Greek text was written for this spec and must be proofread by a person who reads Greek before public release (see §9).

---

## Table of contents

1. What the two source books actually do (analysis)
2. Corrections to the working assumptions
3. Product and pedagogy requirements
4. Legal and content rules (read before writing any content)
5. Site architecture and lesson page template
6. Data schemas (content files, exercise types, grading rules)
7. Curriculum map (Modules 1–3, and Module 1 lessons)
8. **Module 1 lesson content** (Lessons 0–7, Module 1 test)
9. QA checklist and open items
10. Appendix: Modules 2 and 3 outlines

---

## 1. What the two source books actually do

### 1.1 Athenaze, Book I (Balme & Lawall, 2nd ed.)

The PDF is a 386-page scan with no text layer. Everything below comes from the contents pages, the preface, the introduction, and full reads of Chapter 1 and parts of Chapter 7.

**Course shape.** Book I has Chapters 1–17 (the preface places Book II at Chapter 18). It is a reading-first course: a continuous story in simple, made-up Attic Greek about an Athenian farmer, Dicaeopolis, and his family in 432 BC. The Greek moves toward real authors (Homer, Herodotus, Thucydides) as the book goes on.

**Chapter anatomy** (what to copy as a *structure*, not as text):

| # | Element | Notes from the book |
|---|---|---|
| 1 | Picture with a Greek caption | The caption is written to contain the chapter's key grammar. Students are told to deduce its meaning and even memorise it. |
| 2 | Vocabulary list *before* the reading | Grouped by part of speech; learned both Greek→English and English→Greek. |
| 3 | Reading, in short paragraphs | Glosses printed under each paragraph (for recognition only, not memorisation). Students read it aloud and translate before studying the grammar. |
| 4 | Word Study / Word Building | English derivatives; relationships between related Greek words. |
| 5 | Grammar, numbered sections | Introduced in small doses, usually with examples taken from the reading. |
| 6 | Exercises | Label functions (S, DO, etc.); translate Greek→English; translate English→Greek keeping the model sentence's word order; comprehension questions on a short passage; "Practice" tasks (write out paradigms). |
| 7 | English cultural essay | Illustrated; ties the language to Greek history and daily life. |
| 8 | Extras | "Classical Greek" (a real quotation), "New Testament Greek" (Luke, in Book I), "Greek Wisdom" (sayings of the Seven Sages). |
| 9 | Chapters split into (a) and (b) halves | Each half has its own reading, grammar and exercises. |

**Sequence of grammar in Book I** (from the contents pages):

| Ch. | Main new grammar |
|---|---|
| 1 | Verb stems/endings; present 3rd singular; 2nd-declension nom./acc. singular; the article; accents (basic) |
| 2 | 1st/2nd/3rd singular; imperatives; singular of article/adjective/noun, all cases; uses of cases |
| 3 | 3rd plural; infinitives; plural, all cases; accent shifting |
| 4 | All persons; 1st-declension feminines and masculines; 1st/2nd-declension adjectives; adverbs |
| 5 | Contract verbs in -αω/-εω; elision; personal pronouns; attributive/predicate position; αὐτός |
| 6 | Voice; middle; deponents; dative uses; prepositions |
| 7 | Substantive adjectives; 3rd declension (stops, nasals, liquids); reflexives; τίς / τις |
| 8+ | Participles, 3rd-declension stem types, numbers, then the aorist, relative clauses, comparison, passive … |

### 1.2 Basics of Biblical Greek Grammar (Mounce, 3rd ed.)

The PDF has a text layer (770 pp.).

| Feature | What the book does |
|---|---|
| Order | **Nouns first** (Ch. 5–14), then verbs (from Ch. 15). Alphabet and pronunciation are Ch. 3–4. |
| Chapter template | Exegetical Insight → Overview → numbered rules (§) → Summary → Vocabulary → Advanced Information → Exercises. |
| English grammar first | Each chapter begins with the English grammar needed (what a case is, etc.). |
| Vocabulary | Ranked by New Testament frequency (counts printed after each gloss) and shown with the stem and the noun's article. |
| Language | Koine Greek of the New Testament, not Attic. |

**Mounce chapters relevant to Module 1:** 3–4 alphabet/punctuation; 6 nom./acc./article; 7 gen./dat.; 8 prepositions and εἰμί; 9 adjectives; 10 third declension; 11 personal pronouns; 12 αὐτός; 15–18 verbs, present active, contract, middle/passive.

### 1.3 What this spec takes from each

* **Structure and pacing:** Athenaze (reading first, grammar second, small doses, verbs from lesson 1).
* **Biblical Greek corner:** one short New Testament verse per lesson whose grammar the student has just learned, with a pointer to the matching Mounce chapter *as further reading* (the book's own text is not reused).
* **English-grammar warm-ups and "Exegetical Insight"-style notes:** short, original notes in Mounce's spirit. Optional.

---

## 2. Corrections to the working assumptions

These came out of reading the books. Please keep them in mind; they change what is possible.

1. **Athenaze does not put "a portion of the Odyssey" in every chapter.** Its main story is about a farming family. A mythological subplot starts in Chapter 6 (Theseus). The Cyclops episode is Chapter 7, and short Odyssey retellings continue to the ends of Chapters 8–10. The Greek there is **simplified, made-up Attic prose** (mostly in the historic present), not Homer's text.
2. **Homer's real Greek is a different dialect** (Epic/Ionic, in hexameter, with different endings, a mostly missing article and extra particles). A beginner cannot read it in lesson 1. The design below therefore uses **graded Attic retellings** of each Odyssey episode for the main reading, plus a short **"Homer Window"** (1–3 real hexameter lines from the same scene, heavily glossed, read-aloud only) from Lesson 3 on.
3. **Story order.** The Odyssey's own order is Book 5 (Calypso), Book 6 (Nausicaa), then Book 9 (Cyclops, told as a flashback by Odysseus). The requested learning order is 9 → 5 → 6. Each module therefore opens with a short English "Where are we in the story?" card (see §5).
4. **Copyright.** Athenaze (Oxford University Press) and Mounce (Zondervan/HarperCollins) are in copyright. A free public site must not reproduce their text, exercises, vocabulary notes or illustrations. This spec uses them for structure and sequence only; all readings, explanations and exercises below are new. See §4.

---

## 3. Product and pedagogy requirements

### 3.1 Goals
* Teach a motivated beginner to read simple Attic Greek by the end of Module 1, using the Cyclops story as the spine.
* Free, no accounts, works on a phone, loads fast, keeps working offline after first visit if possible.

### 3.2 Pedagogy rules (apply to every lesson)
1. **Read first, analyse second.** The student sees the vocabulary, then the reading with glosses, then the grammar explanation that uses sentences from the reading.
2. **Small doses.** About 20–30 new words and 1–3 grammar points per lesson. Each reading must contain **only** forms and words introduced so far (plus glossed items).
3. **Verbs from lesson 1.** Never present a long noun-only phase.
4. **Everything is read aloud.** Reading view has a "read aloud" mode (line-by-line highlight). If recorded audio is unavailable at launch, show transliteration instead (see §6.6).
5. **Spiral review.** Vocabulary from earlier lessons reappears in the spaced-repetition deck; the final lesson of each module re-reads the whole story at sight.
6. **Forgiving feedback.** Typed Greek can be graded with accents optional (default for lessons 0–3), then required from Lesson 4 on (teacher can toggle).
7. **Culture and story motivate.** Every lesson has a short English culture note and an "Odyssey so far" recap line.

### 3.3 Non-goals for v1
* No user accounts, forums, or server-side database.
* No automatic morphological parser for arbitrary Greek.
* No audio generation by text-to-speech for Greek (quality is poor). Human recordings are a later asset.

---

## 4. Legal and content rules

| Material | Rule |
|---|---|
| Athenaze and Mounce | Do **not** copy or paraphrase sentence by sentence. Use only structure/sequence. If you quote a phrase from either book for attribution, keep it short. Cite them in a "Further reading" page, not as the content source. |
| Illustrations | Do not scan or trace images from either book. Use public-domain ancient art (e.g. vase paintings of Odysseus and Polyphemus on Wikimedia Commons) or original SVG art. **Check the licence of the specific photograph** on each Commons file page and record it in the asset manifest. |
| Homer's Greek | The ancient text is public domain, but modern editions can carry their own licence. Pull lines from a source with a clear open licence (e.g. Perseus Digital Library, check the licence on the page and give attribution). Store line numbers with every quotation. |
| New Testament Greek | Use a public-domain or openly licensed text (Westcott–Hort 1881, or SBLGNT with its required attribution). State which on each page. |
| Greek fonts | Use an open-licensed font with full polytonic coverage (e.g. Gentium Plus, Noto Serif, GFS Didot). Ship the font files yourself. |
| Original content | This spec's text is original. State a licence for the site's content (CC BY-SA 4.0 is a sensible default) and put it in the footer. |

---

## 5. Site architecture and lesson page template

### 5.1 Suggested stack (agent may substitute)
* Static site generator with Markdown/YAML content collections (e.g. Astro, Eleventy, or Next.js static export).
* Exercises are client-side components; progress in `localStorage` (wrap every access in try/catch); an **Export/Import progress (JSON)** button.
* Greek on-screen keyboard component plus **Beta-Code-style typing** (see §6.5), because many users cannot type polytonic Greek.
* Accessible by default: `lang="grc"` on Greek spans, visible focus, 4.5:1 contrast, keyboard operable, text-size control, light/dark.

### 5.2 Routes
```
/                         landing + curriculum overview
/module-1/                module overview (story recap, lesson list, progress)
/module-1/lesson-0/ …     lesson pages (one page per lesson, sections as tabs or anchors)
/review/                  spaced-repetition vocabulary across all lessons
/reference/               paradigm charts, alphabet, glossary (built from lesson data)
/about/  /sources/        licence, credits, further reading
```

### 5.3 Lesson page: section order (this is the Athenaze-derived spine)

| # | Section | Content file field | Notes |
|---|---|---|---|
| 1 | **Where are we?** | `story_context` | 2–4 English sentences + Odyssey line range. |
| 2 | **Picture + Greek caption** | `caption` | Image slot + one Greek sentence; student guesses meaning, then reveals. |
| 3 | **Vocabulary** | `vocab` | Table + flashcard mode. Greek→English and English→Greek. |
| 4 | **Reading** | `reading` | Numbered lines; tap-a-word glosses; toggles: English, glosses, accents; read-aloud. |
| 5 | **Word Study** | `word_study` | English derivatives, word-building pairs. |
| 6 | **Grammar** | `grammar` (Markdown) | Short numbered sections; "Notice…" discovery prompts first; paradigm tables. |
| 7 | **Exercises** | `exercises` | Several exercise types (§6.4). Auto-generated drills use `paradigms`. |
| 8 | **Homer Window** (Lesson 3+) | `homer` | Real hexameter lines, glossed, with line numbers and source. |
| 9 | **Biblical Greek corner** | `nt` | One verse, glossed; link to the relevant Mounce chapter as further reading. |
| 10 | **Greek Wisdom** (optional) | `wisdom` | One real Greek saying with gloss. |
| 11 | **Culture note** | `culture` | 80–130 words, English. |
| 12 | **Mastery check** | `mastery` | Pass thresholds (§6.7). Unlocks the next lesson as a suggestion, not a hard lock. |

### 5.4 Module page
Story recap card (English), lesson list with completion state, a "Read the whole story" capstone link (compiled automatically from every lesson's `reading`, in order), and the Module test.

---

## 6. Data schemas

### 6.1 File layout
```
content/module-1/
  module.yaml                 # module metadata
  lesson-00.md … lesson-07.md # one file per lesson: YAML front matter + Markdown sections
  test.yaml                   # module test
  assets.yaml                 # manifest: every image, its licence and credit
shared/
  paradigms.yaml              # optional: reusable tables
```
In this document each lesson is shown as one Markdown section with fenced `yaml` blocks labelled by a first comment line (`# block: vocab`). Split them into files as above.

### 6.2 Vocabulary item
```yaml
# block: vocab
- gr: "ἄγει"            # form shown in the list
  lemma: "ἄγω"
  en: "leads, brings"
  pos: v                # v n adj adv prep conj part pron num
  gender: ~             # m f n (nouns)
  forms: "ὁ ἑταῖρος, -ου"   # optional printed pattern
  note: ""              # short usage note
  freq_tier: core       # core | extra (extra = recognition only)
```
Rules: nouns are always shown **with the article**; verbs are shown in the form taught that lesson, with the lemma in `lemma`; `core` items go to the spaced-repetition deck, `extra` do not.

### 6.3 Reading
```yaml
# block: reading
title: "…"
lines:
  - n: 1
    gr: "ὁ Ὀδυσσεύς ἐστιν ἄνθρωπος ἰσχυρός."
    en: "Odysseus is a strong man."
    gloss: { "ἰσχυρός": "strong" }     # only words NOT in active vocab
    speaker: ~                           # optional
```
The reading viewer must support: line numbers, per-word tap for the gloss/vocab entry, English toggle, accent toggle, and a "cover the Greek" self-test.

### 6.4 Exercise types
Each exercise has `id`, `type`, `title`, `instructions`, and `items`. All items have an `a` (answer) or `accepted` list. Types:

| `type` | Student does | Item fields |
|---|---|---|
| `match` | Match Greek ↔ English (drag or select) | `pairs: [[gr, en], …]` |
| `flashcard` | Reveal-and-rate | generated from `vocab` |
| `mcq` | Choose one | `q`, `options`, `a` (index), `why` |
| `label` | Tag each word with its function (S, V, DO, IO, PN, PA, GEN) | `gr`, `tags: {word: tag}` |
| `parse` | Fill case/number/gender or person/number/tense/voice | `gr`, `answer: {…}`, `accept_alt: […]` |
| `translate_gr_en` | Type English; **self-check** (reveal model answer, then Got it / Not yet) | `gr`, `model`, `must_include: […]` |
| `translate_en_gr` | Type Greek; auto-graded | `en`, `accepted: […]`, `order: free\|fixed`, `hints: […]` |
| `conjugate` / `decline` | Fill a table | `paradigm: <id>` (cells generated and graded) |
| `stem_id` | Split a form into stem + ending | `form`, `stem`, `ending` |
| `fill_blank` | Choose or type the missing word | `q` with `___`, `options`, `a` |
| `reorder` | Put words in a sentence in order | `tokens`, `a` |
| `word_study` | Define derivatives | `word`, `hint`, `a` |
| `comprehension` | Answer questions on a reading | `q`, `a`, `must_include` |

Notes on the table: `translate_en_gr` items may use `prompt` (instead of `en`) when the prompt is itself Greek, e.g. "change to the plural". `translate_gr_en` may set `mode: autograde_exact_set` with an `accepted` list per item for one-word answers (used in Lesson 0). Ignore a trailing movable ν (ἐστι/ἐστιν, -σι/-σιν) when comparing, unless the exercise says `strict_nu: true`.

**Generated drills.** Any table in `paradigms` automatically supports `conjugate`, `decline`, `stem_id`, `parse` and `flashcard` drills. Authors only write sentence-level exercises by hand; this keeps Greek errors out of auto-generated material.

### 6.5 Typed-Greek normalisation and grading
1. Normalise all input and answers to Unicode **NFC**.
2. **Matching modes** (user setting, per-exercise default):
   * `strict`: accents, breathings, iota subscripts must match.
   * `accents_optional` (default for Lessons 0–3): compare after NFD, removing acute, grave, circumflex; **keep** breathings and iota subscripts.
   * `marks_optional`: remove all combining marks.
3. Lower-case; treat final ς and medial σ as equal; collapse whitespace; ignore punctuation (`· ; , . ! "`); treat the apostrophe forms `᾿` `'` `’` as equal.
4. `order: free` means compare as an unordered bag of tokens but still require articles/particles to be present. Postpositives (δέ, γάρ, οὖν) are accepted in any position after the first word.
5. Accept **every** string in `accepted`. If none matches, look for the first matching entry in `hints` (pattern → message, e.g. "Check the case of the object") and show it.
6. **Input methods:** (a) on-screen keyboard; (b) physical polytonic keyboard; (c) Beta-Code-style shortcuts: Latin letters map to Greek (a→α … w→ω, h→η, c→ξ, y→ψ, q→θ, f→φ, x→χ, j→ς), `)` smooth, `(` rough, `/` acute, `\` grave, `=` circumflex, `|` iota subscript, `*` capital marker. Example: `*)odusseu/s` → Ὀδυσσεύς.
7. English translation items are **never** auto-graded for exact text. Show the model answer and let the student self-rate; use `must_include` only to give a gentle nudge.

### 6.6 Pronunciation
Use the **restored classical (Attic)** pronunciation described in Lesson 0, with a simple stress-based reading aid. Each Greek word with `audio:` gets a play button; if no audio, show a respelling in `translit:` (e.g. `Ὀδυσσεύς` → "o-dus-SEUS" style). Do not pretend a recording exists.

### 6.7 Mastery and progress
* A lesson is **mastered** when: all `core` vocabulary has been seen in flashcards at least once; ≥ 80% on each auto-graded exercise group; the reading has been completed with the English hidden once.
* Show progress as a checklist, not a score. Never block access; only recommend the next step.
* Spaced repetition: simple Leitner boxes (1, 2, 4, 8, 16 days), per-word; store in `localStorage`; export/import as JSON.

---

## 7. Curriculum map

### 7.1 The three modules (requested order)

| Module | Odyssey episode | Teaching idea | Main grammar |
|---|---|---|---|
| **1. The Cyclops** | Book 9 (cave, wine, "Nobody", escape) | Action story told in the *historic present*; concrete vocabulary | Present active and middle, three declensions, adjectives, contract verbs, pronouns |
| **2. Calypso and the Raft** | Book 5 | Descriptive scenes, commands and decisions | Imperfect, aorist, participles |
| **3. Nausicaa** | Book 6 | Polite dialogue; questions and requests | Infinitives and commands in depth, subordinate clauses, comparatives |

Module 1 is written in full below. Modules 2–3 are outlined in §10.

### 7.2 Module 1 lessons and the source chapters they correspond to

| Lesson | Title | Story beat (Odyssey 9, approximate lines) | Athenaze Ch. | Mounce Ch. |
|---|---|---|---|---|
| 0 | Letters and Sounds | Names from the Odyssey | Introduction | 3–4 |
| 1 | Odysseus and the Cave | Arrival at the cave (9.181–215) | 1 | 6, 15–16 |
| 2 | The Companions | Entering; the cheeses (9.216–232) | 2–3 | 7, 8 |
| 3 | The Cyclops Returns | Stone door; "Who are you?" (9.233–280) | 4 | 6, 9, 11, 16 |
| 4 | The Cyclops Eats | Two men eaten; the plan; the wine (9.287–316) | 5 | 12, 17 |
| 5 | The Wine | Wine, sleep, the stake (9.345–359) | 6 | 18 |
| 6 | "Nobody" | The name; the blinding; the other Cyclopes (9.360–414) | 7 | 10, 11, 13 |
| 7 | Under the Sheep | Escape; the taunt; Poseidon (9.425–542) | 8 (numbers) | 8 |

*Line ranges are approximate; verify each against the edition you choose before printing them.*

### 7.3 Cumulative vocabulary targets
About 25–30 new items in Lessons 1–3, 18–22 in each later lesson; roughly **170 core words** and the complete present system by the end of Module 1.

---
## 8. Module 1 content

```yaml
# block: module
id: m1
title: "Module 1 — The Cyclops"
subtitle: "Odyssey 9: Odysseus, the cave, the wine, and 'Nobody'"
lessons: [m1-l0, m1-l1, m1-l2, m1-l3, m1-l4, m1-l5, m1-l6, m1-l7]
story_recap_en: >
  Odysseus is telling his own story to the king of the Phaeacians. After ten years of war at Troy,
  he and his men are trying to sail home to Ithaca. They have landed on a strange island where giant
  one-eyed shepherds, the Cyclopes, live. Odysseus and twelve companions walk into a cave full of
  cheese and sheep. The cave belongs to Polyphemus, a Cyclops who has no respect for guests or gods.
  (In the poem this story is told as a flashback in Books 9–12, after the events of Books 5–8.)
```

**Authoring notes that apply to every lesson below**

* Greek is given with full polytonic accents. Movable ν (ἐστι/ἐστιν, -σι/-σιν) is written the way it would stand in print; graders must treat both as equal.
* The story is told in the **historic present** (as is Athenaze's), so the student never needs a past tense in Module 1.
* "Odyssey lines" are approximate pointers, to be verified against the edition used.
* Every reading uses only: this lesson's vocabulary + earlier vocabulary + words glossed under the line.

---

## Lesson 0 — Letters and Sounds (Γράμματα)

```yaml
# block: meta
id: m1-l0
title: "Letters and Sounds"
greek_title: "Γράμματα"
est_minutes: 60
story_context: >
  Before we meet Odysseus, we meet his name, and the names of the people and places in his story.
  You will learn to read and write them in Greek letters.
odyssey_ref: "Names throughout the poem"
caption:
  gr: "Ὀδυσσεύς"
  en: "Odysseus"
  note: "Image slot: a portrait-style vase painting of Odysseus (public domain). Student sounds out the single word."
```

### Alphabet (data for the alphabet chart and letter drills)

Pronunciation here is the **restored classical Attic** scheme (an approximation, intended to be easy and consistent). The IPA is for reference; the English hints are approximate.

| Upper | Lower | Name | Sound (approx.) | IPA |
|---|---|---|---|---|
| Α | α | ἄλφα | a in "father" (long) or "about" (short) | a / aː |
| Β | β | βῆτα | b | b |
| Γ | γ | γάμμα | g in "go"; **n** in "sing" before γ κ ξ χ | g / ŋ |
| Δ | δ | δέλτα | d | d |
| Ε | ε | ἒ ψιλόν | e in "pet" (short) | e |
| Ζ | ζ | ζῆτα | zd as in "wisdom" | zd |
| Η | η | ἦτα | long e as in "fair" | ɛː |
| Θ | θ | θῆτα | t with a puff of breath | tʰ |
| Ι | ι | ἰῶτα | i in "pit" (short) or "machine" (long) | i / iː |
| Κ | κ | κάππα | k | k |
| Λ | λ | λάμβδα | l | l |
| Μ | μ | μῦ | m | m |
| Ν | ν | νῦ | n | n |
| Ξ | ξ | ξῖ | x in "box" | ks |
| Ο | ο | ὂ μικρόν | o in "off" (short) | o |
| Π | π | πῖ | p | p |
| Ρ | ρ | ῥῶ | r (rolled) | r |
| Σ | σ ς | σίγμα | s in "sun" (ς at the end of a word) | s |
| Τ | τ | ταῦ | t | t |
| Υ | υ | ὒ ψιλόν | like French *u* / German *ü* | y / yː |
| Φ | φ | φῖ | p with a puff of breath | pʰ |
| Χ | χ | χῖ | k with a puff of breath | kʰ |
| Ψ | ψ | ψῖ | ps in "lips" | ps |
| Ω | ω | ὦ μέγα | long o as in "saw" | ɔː |

**Long and short vowels.** ε and ο are always short; η and ω are always long; α, ι, υ can be either.

**Diphthongs** (two vowels, one syllable): αι (as in "high"), ει (as in "they"), οι (as in "oil"), υι, αυ (as in "how"), ευ (e + u run together), ου (as in "moon"). Note that ει and ου stand for single long vowels.

**Iota subscript.** ᾳ ῃ ῳ are long vowels with a small ι underneath. It is not pronounced in this course.

**Breathings.** Every word that begins with a vowel (or ρ) carries a mark: **rough** ῾ = an *h* sound (ἑταῖρος *hetairos*); **smooth** ᾿ = no *h* (ἄνθρωπος). On a diphthong the mark goes on the second vowel (οὐ, εὐ). Initial ρ always has a rough breathing: ῥ.

**Accents.** Acute ´, grave `, circumflex ῀. In this course read a word with a stress on the accented syllable. Learn each word's accent as part of its spelling; the rules arrive gradually.

**Punctuation.** The Greek question mark is **;** and the raised dot **·** works like an English colon or semicolon.

**Syllables.** One vowel or diphthong per syllable. A single consonant between vowels goes with the following vowel (Ὀ-δυσ-σεύς: double consonants split).

### Vocabulary (names; recognition only)

```yaml
# block: vocab
- {gr: "Ὀδυσσεύς", en: "Odysseus", pos: name, translit: "o-dus-SEUS", freq_tier: extra}
- {gr: "Κύκλωψ", en: "Cyclops", pos: name, translit: "KÜ-klōps", freq_tier: extra}
- {gr: "Πολύφημος", en: "Polyphemus", pos: name, translit: "po-LÜ-phē-mos", freq_tier: extra}
- {gr: "Ζεύς", en: "Zeus", pos: name, translit: "ZDEUS", freq_tier: extra}
- {gr: "Ἀθηνᾶ", en: "Athena", pos: name, translit: "a-thē-NAA", freq_tier: extra}
- {gr: "Ποσειδῶν", en: "Poseidon", pos: name, translit: "po-sei-DŌN", freq_tier: extra}
- {gr: "Τροία", en: "Troy", pos: name, translit: "TROI-a", freq_tier: extra}
- {gr: "Ἰθάκη", en: "Ithaca", pos: name, translit: "i-THA-kē", freq_tier: extra}
- {gr: "Πηνελόπη", en: "Penelope", pos: name, translit: "pē-ne-LO-pē", freq_tier: extra}
- {gr: "Τηλέμαχος", en: "Telemachus", pos: name, translit: "tē-LE-ma-khos", freq_tier: extra}
- {gr: "Κίρκη", en: "Circe", pos: name, translit: "KIR-kē", freq_tier: extra}
- {gr: "Καλυψώ", en: "Calypso", pos: name, translit: "ka-lüp-SŌ", freq_tier: extra}
- {gr: "Ναυσικάα", en: "Nausicaa", pos: name, translit: "nau-si-KA-a", freq_tier: extra}
- {gr: "Αἴολος", en: "Aeolus", pos: name, translit: "AI-o-los", freq_tier: extra}
- {gr: "Σειρῆνες", en: "the Sirens", pos: name, translit: "sei-RĒ-nes", freq_tier: extra}
- {gr: "Σκύλλα", en: "Scylla", pos: name, translit: "SKÜL-la", freq_tier: extra}
- {gr: "Χάρυβδις", en: "Charybdis", pos: name, translit: "KHA-rüb-dis", freq_tier: extra}
- {gr: "Ὅμηρος", en: "Homer", pos: name, translit: "HO-mē-ros", freq_tier: extra}
```

### Exercises

```yaml
# block: exercises
- id: m1l0-ex1
  type: match
  title: "Letter names"
  instructions: "Match each letter to its name. (Generated from the alphabet table: 24 pairs, shown 8 at a time.)"
  generate_from: alphabet_table
- id: m1l0-ex2
  type: translate_gr_en
  title: "Greek letters → English spelling"
  instructions: "Sound out each name and type the usual English spelling."
  mode: autograde_exact_set
  items:
    - {gr: "Ζεύς", accepted: ["Zeus"]}
    - {gr: "Κίρκη", accepted: ["Circe", "Kirke"]}
    - {gr: "Ἰθάκη", accepted: ["Ithaca", "Ithake"]}
    - {gr: "Τροία", accepted: ["Troy", "Troia"]}
    - {gr: "Σκύλλα", accepted: ["Scylla", "Skylla"]}
    - {gr: "Πηνελόπη", accepted: ["Penelope"]}
    - {gr: "Ἀθηνᾶ", accepted: ["Athena", "Athene"]}
    - {gr: "Σειρῆνες", accepted: ["Sirens", "Seirenes"]}
- id: m1l0-ex3
  type: translate_en_gr
  title: "English → Greek letters"
  instructions: "Write each name in Greek letters. Accents and breathings are optional in this exercise."
  grading: marks_optional
  items:
    - {en: "Zeus", accepted: ["Ζεύς"]}
    - {en: "Circe", accepted: ["Κίρκη"]}
    - {en: "Troy", accepted: ["Τροία"]}
    - {en: "Homer", accepted: ["Ὅμηρος"]}
    - {en: "Cyclops", accepted: ["Κύκλωψ"]}
    - {en: "Poseidon", accepted: ["Ποσειδῶν"]}
    - {en: "Calypso", accepted: ["Καλυψώ"]}
- id: m1l0-ex4
  type: mcq
  title: "Diphthongs and long vowels"
  instructions: "Which vowel pair is in the underlined part?"
  items:
    - {q: "οἶνος: which diphthong?", options: ["αι", "οι", "ου", "ει"], a: 1}
    - {q: "ναῦς: which diphthong?", options: ["αυ", "ευ", "ου", "αι"], a: 0}
    - {q: "Ζεύς: which diphthong?", options: ["αυ", "ευ", "ου", "ει"], a: 1}
    - {q: "Ποσειδῶν: which pair makes one long 'e' sound like 'they'?", options: ["ει", "οι", "αι", "ευ"], a: 0}
    - {q: "Αἴολος: which diphthong?", options: ["αι", "οι", "ει", "αυ"], a: 0}
    - {q: "Σειρῆνες: which pair is at the start (after Σ)?", options: ["ει", "αι", "ου", "οι"], a: 0}
- id: m1l0-ex5
  type: mcq
  title: "Count the syllables"
  instructions: "How many syllables? (One per vowel or diphthong.)"
  items:
    - {q: "Ὀδυσσεύς", options: ["2", "3", "4"], a: 1}
    - {q: "Κύκλωψ", options: ["2", "3", "4"], a: 0}
    - {q: "ἑταῖρος", options: ["2", "3", "4"], a: 1}
    - {q: "ἄνθρωπος", options: ["2", "3", "4"], a: 1}
    - {q: "Ναυσικάα", options: ["3", "4", "5"], a: 1}
    - {q: "Ποσειδῶν", options: ["2", "3", "4"], a: 1}
- id: m1l0-ex6
  type: mcq
  title: "Breathings"
  instructions: "Does the word begin with an h sound?"
  items:
    - {q: "ἑταῖρος", options: ["yes (rough)", "no (smooth)"], a: 0}
    - {q: "ἄνθρωπος", options: ["yes (rough)", "no (smooth)"], a: 1}
    - {q: "Ὅμηρος", options: ["yes (rough)", "no (smooth)"], a: 0}
    - {q: "Ἰθάκη", options: ["yes (rough)", "no (smooth)"], a: 1}
```

### Biblical Greek corner

```yaml
# block: nt
ref: "John 1:1a"
text: "Ἐν ἀρχῇ ἦν ὁ λόγος."
translit: "en ar-KHĒ ēn ho LO-gos"
gloss: {"ἐν": "in", "ἀρχῇ": "beginning", "ἦν": "was", "ὁ": "the", "λόγος": "word"}
en: "In the beginning was the Word."
task: "Sound it out. Count the syllables in ἀρχῇ. What is the mark under the η?"
mounce_chapters: "Ch. 3–4 (alphabet, punctuation) — further reading"
source_text: "Westcott–Hort / SBLGNT (identical here)"
```

### Culture note

```yaml
# block: culture
title: "Where the letters came from"
text: >
  The Greeks borrowed their alphabet from the Phoenicians around 800 BC and made a brilliant change:
  they used some Phoenician consonant signs for vowels. The names alpha and beta come from the first
  two Phoenician letters, aleph and beth. Homer's poems were first made for the ear and recited
  from memory; they were written down, perhaps around 700 BC, once the new alphabet existed.
  When you learn these 24 letters you can read the same signs that the first scribes wrote.
```

### Mastery
Complete ex1–ex6 at 80%; read the 18 names aloud (or with the transliteration hidden).

---

## Lesson 1 — Odysseus and the Cave (Ὁ Ὀδυσσεὺς καὶ τὸ ἄντρον)

```yaml
# block: meta
id: m1-l1
title: "Odysseus and the Cave"
greek_title: "Ὁ Ὀδυσσεὺς καὶ τὸ ἄντρον"
est_minutes: 75
story_context: >
  Odysseus has landed on the island of the Cyclopes. He has chosen twelve men and a skin of strong wine
  and gone to look at a cave near the shore. The cave is full of cheese and sheep, but nobody is home.
odyssey_ref: "Od. 9.181–215 (approx.)"
caption:
  gr: "ὁ Ὀδυσσεὺς τὸ ἄντρον βλέπει."
  en: "Odysseus sees the cave."
grammar_focus: ["present 3rd singular", "nominative and accusative (2nd declension)", "article ὁ τό", "predicate adjective", "negation"]
athenaze_ref: "Ch. 1"
mounce_ref: "Ch. 6, 15–16"
```

### Vocabulary

```yaml
# block: vocab
# verbs: 3rd person singular, present active
- {gr: "ἄγει", lemma: "ἄγω", en: "leads, brings, steers", pos: v}
- {gr: "βλέπει", lemma: "βλέπω", en: "looks at, sees", pos: v}
- {gr: "ἔχει", lemma: "ἔχω", en: "has, holds", pos: v}
- {gr: "εὑρίσκει", lemma: "εὑρίσκω", en: "finds", pos: v}
- {gr: "ἐσθίει", lemma: "ἐσθίω", en: "eats", pos: v}
- {gr: "πίνει", lemma: "πίνω", en: "drinks", pos: v}
- {gr: "φέρει", lemma: "φέρω", en: "carries, brings", pos: v}
- {gr: "χαίρει", lemma: "χαίρω", en: "rejoices, is glad", pos: v}
- {gr: "ἐστί(ν)", lemma: "εἰμί", en: "is", pos: v, note: "enclitic; the ν is 'movable' (see Grammar 6)"}
# nouns: 2nd declension masculine
- {gr: "ὁ ἄνθρωπος, -ου", en: "person, man", pos: n, gender: m}
- {gr: "ὁ ἑταῖρος, -ου", en: "companion", pos: n, gender: m}
- {gr: "ὁ λίθος, -ου", en: "stone", pos: n, gender: m}
- {gr: "ὁ οἶνος, -ου", en: "wine", pos: n, gender: m}
- {gr: "ὁ τυρός, -οῦ", en: "cheese", pos: n, gender: m}
- {gr: "ὁ Ὀδυσσεύς", en: "Odysseus", pos: n, gender: m, note: "nominative only for now; other forms in Lesson 6"}
- {gr: "ὁ Κύκλωψ", en: "the Cyclops", pos: n, gender: m, note: "nominative only for now; other forms in Lesson 6"}
# nouns: 2nd declension neuter
- {gr: "τὸ ἄντρον, -ου", en: "cave", pos: n, gender: n}
- {gr: "τὸ δῶρον, -ου", en: "gift", pos: n, gender: n}
- {gr: "τὸ πλοῖον, -ου", en: "ship, boat", pos: n, gender: n}
- {gr: "τὸ πρόβατον, -ου", en: "sheep", pos: n, gender: n}
# adjectives (nominative singular shown; full forms in Lesson 3)
- {gr: "μέγας, μεγάλη, μέγα", en: "big, great", pos: adj, note: "irregular; the neuter is μέγα"}
- {gr: "ἰσχυρός, -ά, -όν", en: "strong", pos: adj}
- {gr: "κακός, -ή, -όν", en: "bad, evil", pos: adj}
- {gr: "καλός, -ή, -όν", en: "beautiful, fine, good", pos: adj}
# little words
- {gr: "καί", en: "and", pos: conj}
- {gr: "δέ", en: "but, and", pos: part, note: "postpositive: never first in its clause"}
- {gr: "οὐ, οὐκ, οὐχ", en: "not", pos: adv, note: "οὐ before consonants, οὐκ before smooth vowels, οὐχ before rough"}
- {gr: "ἀλλά", en: "but", pos: conj}
- {gr: "γάρ", en: "for, because", pos: part, note: "postpositive"}
- {gr: "οὖν", en: "so, then", pos: part, note: "postpositive"}
```

### Reading — "Ὁ Ὀδυσσεύς"

```yaml
# block: reading
title: "Ὁ Ὀδυσσεύς"
lines:
  - {n: 1,  gr: "ὁ Ὀδυσσεύς ἐστιν ἄνθρωπος ἰσχυρός.", en: "Odysseus is a strong man."}
  - {n: 2,  gr: "ὁ Ὀδυσσεὺς ἄγει τὸ πλοῖον.", en: "Odysseus steers the ship."}
  - {n: 3,  gr: "ὁ ἑταῖρος βλέπει τὸ ἄντρον.", en: "The companion sees the cave."}
  - {n: 4,  gr: "τὸ ἄντρον μέγα ἐστίν.", en: "The cave is big."}
  - {n: 5,  gr: "ὁ ἑταῖρος εὑρίσκει τὸν τυρὸν καὶ τὸ πρόβατον.", en: "The companion finds the cheese and the sheep."}
  - {n: 6,  gr: "ὁ Ὀδυσσεὺς ἔχει τὸν οἶνον.", en: "Odysseus has the wine."}
  - {n: 7,  gr: "ὁ Κύκλωψ φέρει τὸν λίθον.", en: "The Cyclops carries the stone."}
  - {n: 8,  gr: "ὁ Κύκλωψ κακός ἐστιν.", en: "The Cyclops is evil."}
  - {n: 9,  gr: "ὁ Κύκλωψ ἐσθίει τὸν ἑταῖρον.", en: "The Cyclops eats the companion."}
  - {n: 10, gr: "ὁ δὲ Ὀδυσσεὺς οὐ χαίρει.", en: "But Odysseus is not glad."}
```

### Word Study

```yaml
# block: word_study
items:
  - {word: "anthropology", parts: "ἄνθρωπος + λόγος ('word, study')", a: "the study of human beings"}
  - {word: "monolith", parts: "μόνος ('single') + λίθος", a: "a single great stone"}
  - {word: "oenophile", parts: "οἶνος + φίλος ('friend, lover')", a: "a lover of wine"}
  - {word: "Cyclops", parts: "κύκλος ('circle') + ὤψ ('eye')", a: "'round-eye'"}
```

### Grammar

**1. Verb stems and endings.** A Greek verb has a **stem** (the meaning) and an **ending** (who does it). In this lesson only the 3rd-person singular of the present tense is used: stem + **-ει**.

| Stem | 3rd sg. | Meaning |
|---|---|---|
| φερ- | φέρει | he/she/it carries, is carrying, does carry |
| ἀγ- | ἄγει | he/she/it leads |

The Greek present covers all three English forms ("carries / is carrying / does carry"). There is no separate word for "he/she/it": the ending says it.

**2. Nouns have gender, and they change their endings.** Greek nouns are masculine, feminine or neuter. In this lesson all nouns belong to the **2nd declension**: masculine in **-ος**, neuter in **-ον**.

| | Masculine | Neuter |
|---|---|---|
| Nominative (subject) | ὁ ἄνθρωπος | τὸ δῶρον |
| Accusative (direct object) | τὸν ἄνθρωπον | τὸ δῶρον |

**Rule for neuters:** nominative and accusative are always the same. Look at the verb and the sense to tell subject from object.

**3. Case, not word order, shows the job.** English says *the dog bites the man* by word order. Greek uses endings:

* ὁ ἑταῖρος εὑρίσκει τὸν λίθον. *The companion finds the stone.*
* τὸν λίθον εὑρίσκει ὁ ἑταῖρος. Same meaning: **ὁ** marks the subject, **τόν** the object.

**Notice:** In reading line 9, who is the subject? Who is the object? How can you tell?

**4. The article.** Greek has *the* but no *a*. It agrees with its noun.

| | Masc. | Fem. (Lesson 3) | Neut. |
|---|---|---|---|
| Nominative | ὁ | ἡ | τό |
| Accusative | τόν | τήν | τό |

**5. "Is" and the predicate.** ἐστί(ν) joins a subject to a **predicate noun** or **predicate adjective** (both in the nominative). The adjective agrees in gender:

* ὁ Ὀδυσσεύς ἐστιν ἰσχυρός. (masculine ἰσχυρός)
* τὸ ἄντρον μέγα ἐστίν. (neuter μέγα)

A predicate noun usually has no article: ὁ Ὀδυσσεύς ἐστιν ἄνθρωπος.

**6. Little words.** *οὐ* is the negative: οὐ χαίρει. Postpositives (δέ, γάρ, οὖν) stand second: ὁ **δὲ** Ὀδυσσεύς, ὁ **οὖν** ἑταῖρος.

**7. Accents (survival kit).**
* Copy accents exactly. Learn each word with its accent.
* An acute accent on the last syllable becomes **grave** when another word follows with no punctuation: τὸν τυρὸν καί.
* ἐστί(ν) is **enclitic**: it leans on the word before it and often loses its accent (κακός ἐστιν). Add a movable **ν** to ἐστί when a vowel or a pause follows: ἐστίν.

```yaml
# block: paradigms
- {id: m1l1-verb-phero, kind: verb, lemma: "φέρω", stem: "φερ-", cells: {"3sg": "φέρει"}}
- {id: m1l1-noun-anthropos, kind: noun, lemma: "ἄνθρωπος", gender: m, stem: "ἀνθρωπ-", cells: {nom_sg: "ὁ ἄνθρωπος", acc_sg: "τὸν ἄνθρωπον"}}
- {id: m1l1-noun-doron, kind: noun, lemma: "δῶρον", gender: n, stem: "δωρ-", cells: {nom_sg: "τὸ δῶρον", acc_sg: "τὸ δῶρον"}}
```

### Exercises

```yaml
# block: exercises
- id: m1l1-ex1
  type: match
  title: "Vocabulary"
  generate_from: vocab
  instructions: "Match Greek and English. Then do it again English → Greek."
- id: m1l1-ex2
  type: label
  title: "Who does what?"
  instructions: "Tag each word: S (subject), V (verb), DO (direct object), PA (predicate adjective)."
  items:
    - {gr: "ὁ ἑταῖρος ἔχει τὸν οἶνον.", tags: {"ὁ ἑταῖρος": S, "ἔχει": V, "τὸν οἶνον": DO}}
    - {gr: "τὸ πλοῖον μέγα ἐστίν.", tags: {"τὸ πλοῖον": S, "μέγα": PA, "ἐστίν": V}}
    - {gr: "ὁ Κύκλωψ ἐσθίει τὸ πρόβατον.", tags: {"ὁ Κύκλωψ": S, "ἐσθίει": V, "τὸ πρόβατον": DO}}
    - {gr: "τὸν λίθον ὁ Κύκλωψ φέρει.", tags: {"τὸν λίθον": DO, "ὁ Κύκλωψ": S, "φέρει": V}}
    - {gr: "ὁ οἶνος καλός ἐστιν.", tags: {"ὁ οἶνος": S, "καλός": PA, "ἐστιν": V}}
- id: m1l1-ex3
  type: translate_gr_en
  title: "Translate into English"
  items:
    - {gr: "ὁ ἄνθρωπος πίνει τὸν οἶνον.", model: "The man drinks the wine."}
    - {gr: "ὁ ἑταῖρος οὐκ ἐσθίει τὸν τυρόν.", model: "The companion does not eat the cheese."}
    - {gr: "τὸν ἑταῖρον βλέπει ὁ Κύκλωψ.", model: "The Cyclops sees the companion."}
    - {gr: "ὁ ἑταῖρος εὑρίσκει τὸ ἄντρον καὶ χαίρει.", model: "The companion finds the cave and is glad."}
    - {gr: "τὸ δῶρον καλόν ἐστιν.", model: "The gift is fine (beautiful)."}
    - {gr: "ὁ Κύκλωψ ἔχει τὸν λίθον, ὁ δὲ Ὀδυσσεὺς ἔχει τὸν οἶνον.", model: "The Cyclops has the stone, but Odysseus has the wine."}
- id: m1l1-ex4
  type: translate_en_gr
  title: "Translate into Greek"
  instructions: "Keep the word order of the model sentence unless told otherwise."
  grading: accents_optional
  items:
    - {en: "The companion carries the stone.", accepted: ["ὁ ἑταῖρος φέρει τὸν λίθον."], order: free}
    - {en: "The Cyclops does not drink the wine.", accepted: ["ὁ Κύκλωψ οὐ πίνει τὸν οἶνον."], order: free}
    - {en: "The sheep is big.", accepted: ["τὸ πρόβατον μέγα ἐστίν."], order: free}
    - {en: "The man finds the ship and the cave.", accepted: ["ὁ ἄνθρωπος εὑρίσκει τὸ πλοῖον καὶ τὸ ἄντρον."], order: free}
    - {en: "Odysseus is not evil.", accepted: ["ὁ Ὀδυσσεὺς οὐ κακός ἐστιν."], order: free}
- id: m1l1-ex5
  type: parse
  title: "Gender, case, number"
  instructions: "Give gender (m/f/n), case (nominative/accusative; write both if the form is ambiguous), and number."
  items:
    - {gr: "τὸν οἶνον", answer: {gender: m, case: acc, number: sg}}
    - {gr: "ὁ λίθος", answer: {gender: m, case: nom, number: sg}}
    - {gr: "τὸ ἄντρον", answer: {gender: n, case: "nom/acc", number: sg}, accept_alt: ["nom", "acc"]}
    - {gr: "τὸν ἄνθρωπον", answer: {gender: m, case: acc, number: sg}}
    - {gr: "τὸ πλοῖον", answer: {gender: n, case: "nom/acc", number: sg}}
- id: m1l1-ex6
  type: stem_id
  title: "Stem and ending"
  instructions: "Split each verb into stem and ending."
  items:
    - {form: "φέρει", stem: "φερ-", ending: "-ει"}
    - {form: "ἄγει", stem: "ἀγ-", ending: "-ει"}
    - {form: "βλέπει", stem: "βλεπ-", ending: "-ει"}
    - {form: "πίνει", stem: "πιν-", ending: "-ει"}
    - {form: "ἐσθίει", stem: "ἐσθι-", ending: "-ει"}
- id: m1l1-ex7
  type: fill_blank
  title: "Choose the article"
  items:
    - {q: "___ ἑταῖρος φέρει τὸν λίθον.", options: ["ὁ", "τόν", "τό"], a: 0}
    - {q: "ὁ Κύκλωψ ἔχει ___ τυρόν.", options: ["ὁ", "τόν", "τό"], a: 1}
    - {q: "___ πρόβατον μέγα ἐστίν.", options: ["ὁ", "τόν", "τό"], a: 2}
    - {q: "ὁ ἄνθρωπος πίνει ___ οἶνον.", options: ["ὁ", "τόν", "τό"], a: 1}
- id: m1l1-ex8
  type: word_study
  title: "From Greek to English"
  items_from: word_study
- id: m1l1-ex9
  type: comprehension
  title: "About the reading"
  items:
    - {q: "What does Odysseus steer?", a: "the ship", must_include: ["ship"]}
    - {q: "What does the companion find in the cave?", a: "the cheese and the sheep", must_include: ["cheese"]}
    - {q: "What does the Cyclops do to the companion?", a: "He eats him.", must_include: ["eat"]}
    - {q: "How does Odysseus feel at the end?", a: "He is not glad.", must_include: ["not"]}
```

### Biblical Greek corner

```yaml
# block: nt
ref: "1 John 4:8b"
text: "ὁ θεὸς ἀγάπη ἐστίν."
gloss: {"θεός": "God", "ἀγάπη": "love (a feminine noun; the form is the same in the nominative)", "ἐστίν": "is"}
en: "God is love."
note: >
  Two nouns are in the nominative: θεός and ἀγάπη. Which is the subject? The one with the article, ὁ θεός.
  A predicate noun usually has no article (see Grammar 5).
mounce_chapters: "Ch. 6 (nominative, the article and the predicate nominative) — further reading"
source_text: "SBLGNT / Westcott–Hort"
```

### Culture note

```yaml
# block: culture
title: "The Odyssey"
text: >
  The Odyssey is a Greek poem of about 12,000 lines, probably composed around 700 BC. It follows
  Odysseus on his journey home after the Trojan War. Odysseus is famous for his cleverness rather
  than his strength, and in this module he will need every bit of it. The poet, called Homer, did
  not write for readers but for audiences: the poem was sung or recited aloud, line after line, in
  rhythmic verse. Reading the Greek aloud is the best way to feel how it was meant to be heard.
```

### Mastery
80% on ex2, ex4, ex5, ex6; read the 10 lines aloud with English hidden.

---

## Lesson 2 — The Companions (Οἱ ἑταῖροι)

```yaml
# block: meta
id: m1-l2
title: "The Companions"
greek_title: "Οἱ ἑταῖροι"
est_minutes: 90
story_context: >
  The empty cave is full of food. The men want to steal the cheeses and run for the ship. Odysseus
  refuses: he wants to meet the owner and, by the custom of hospitality, receive a gift. They go in
  and wait.
odyssey_ref: "Od. 9.216–232 (approx.)"
caption:
  gr: "ὁ Ὀδυσσεὺς τοῖς ἑταίροις λέγει."
  en: "Odysseus speaks to the companions."
grammar_focus: ["present 3rd plural", "imperative and infinitive", "2nd declension: all cases, singular and plural", "genitive and dative", "prepositions", "neuter plural + singular verb"]
athenaze_ref: "Ch. 2–3"
mounce_ref: "Ch. 7–8, 16"
```

### Vocabulary

```yaml
# block: vocab
# verbs: lemma, 3rd singular, 3rd plural shown as -ουσι(ν)
- {gr: "ἀκούει / ἀκούουσι(ν)", lemma: "ἀκούω", en: "hears, listens to", pos: v}
- {gr: "λέγει / λέγουσι(ν)", lemma: "λέγω", en: "says, tells, speaks", pos: v}
- {gr: "μένει / μένουσι(ν)", lemma: "μένω", en: "stays, waits, remains", pos: v}
- {gr: "σπεύδει / σπεύδουσι(ν)", lemma: "σπεύδω", en: "hurries", pos: v}
- {gr: "κελεύει / κελεύουσι(ν)", lemma: "κελεύω", en: "orders (+ acc. + infinitive)", pos: v}
- {gr: "εἰσβαίνει / εἰσβαίνουσι(ν)", lemma: "εἰσβαίνω", en: "goes in, enters", pos: v}
- {gr: "ἐκβαίνει / ἐκβαίνουσι(ν)", lemma: "ἐκβαίνω", en: "goes out", pos: v}
# nouns
- {gr: "ὁ θεός, -οῦ", en: "god", pos: n, gender: m}
- {gr: "ὁ ξένος, -ου", en: "stranger, guest, host", pos: n, gender: m}
- {gr: "ὁ φίλος, -ου", en: "friend", pos: n, gender: m}
- {gr: "ὁ ἀγρός, -οῦ", en: "field, countryside", pos: n, gender: m}
- {gr: "ὁ οἶκος, -ου", en: "house, home", pos: n, gender: m}
# prepositions
- {gr: "εἰς + acc.", en: "into, to", pos: prep}
- {gr: "ἐκ, ἐξ + gen.", en: "out of, from", pos: prep, note: "ἐξ before a vowel"}
- {gr: "ἐν + dat.", en: "in, on", pos: prep}
- {gr: "πρός + acc.", en: "to, toward", pos: prep}
- {gr: "ἀπό + gen.", en: "from, away from", pos: prep}
- {gr: "σύν + dat.", en: "with, together with", pos: prep}
# adverbs and particles
- {gr: "ἐνθάδε", en: "here, to this place", pos: adv}
- {gr: "ἐκεῖ", en: "there", pos: adv}
- {gr: "ἔνδον", en: "inside, within", pos: adv}
- {gr: "ἔξω (+ gen.)", en: "outside, out of", pos: adv}
- {gr: "ὦ", en: "O (used before a name or title when addressing someone)", pos: part}
- {gr: "μή", en: "not (with an imperative: 'don't …')", pos: adv}
```

### Reading — "Ἐν τῷ ἄντρῳ"

```yaml
# block: reading
title: "Ἐν τῷ ἄντρῳ"
lines:
  - {n: 1, gr: "ὁ Ὀδυσσεὺς καὶ οἱ ἑταῖροι εἰς τὸ ἄντρον εἰσβαίνουσιν.", en: "Odysseus and the companions go into the cave."}
  - {n: 2, gr: "ἐν τῷ ἄντρῳ τοὺς τυροὺς καὶ τὰ πρόβατα εὑρίσκουσιν.", en: "In the cave they find the cheeses and the sheep."}
  - {n: 3, gr: "οἱ ἑταῖροι λέγουσιν· «σπεῦδε, ὦ Ὀδυσσεῦ· φέρε τοὺς τυροὺς εἰς τὸ πλοῖον.»", en: "The companions say: “Hurry, Odysseus! Carry the cheeses to the ship.”"}
  - {n: 4, gr: "ὁ δὲ Ὀδυσσεὺς οὐ σπεύδει, ἀλλὰ κελεύει τοὺς ἑταίρους μένειν ἐνθάδε.", en: "But Odysseus does not hurry; instead he orders the companions to stay here."}
  - {n: 5, gr: "οἱ οὖν ἑταῖροι ἐν τῷ ἄντρῳ μένουσι καὶ τοὺς τυροὺς ἐσθίουσιν.", en: "So the companions stay in the cave and eat the cheeses."}
  - {n: 6, gr: "ἔξω τοῦ ἄντρου ἀκούουσι τὰ πρόβατα.", en: "Outside the cave they hear the sheep."}
  - {n: 7, gr: "οἱ ἑταῖροι λέγουσιν· «ὁ Κύκλωψ ἐκεῖ ἐστιν!»", en: "The companions say: “The Cyclops is there!”"}
```

### Word Study

```yaml
# block: word_study
items:
  - {word: "theology", parts: "θεός + λόγος", a: "the study of God (or the gods)"}
  - {word: "philosophy", parts: "φίλος + σοφία ('wisdom')", a: "love of wisdom"}
  - {word: "xenophobia", parts: "ξένος + φόβος ('fear')", a: "fear of strangers"}
  - {word: "agronomy", parts: "ἀγρός + νόμος ('management')", a: "the science of managing fields (crops, soil)"}
  - {word: "exodus", parts: "ἐξ + ὁδός ('way')", a: "a way out; a going out"}
```

### Grammar

**1. Third person plural.** stem + **-ουσι(ν)**. The final **ν** is "movable": write it before a vowel or at the end of a sentence (εἰσβαίνουσιν.), and usually leave it out before a consonant (μένουσι καί …). Both spellings are correct; the grader accepts either.

| | Singular | Plural |
|---|---|---|
| 3rd | φέρει | φέρουσι(ν) |

**2. Imperative (command) and infinitive.**

| Stem | 2nd sg. command | 2nd pl. command | Infinitive |
|---|---|---|---|
| φερ- | φέρε | φέρετε | φέρειν |
| μεν- | μένε | μένετε | μένειν |
| σπευδ- | σπεῦδε | σπεύδετε | σπεύδειν |

* A negative command uses **μή**: μὴ σπεῦδε, ὦ Ὀδυσσεῦ.
* Address a person with **ὦ** + vocative. For -ος nouns the vocative ends in **-ε** (ὦ φίλε); in the plural it is the same as the nominative (ὦ φίλοι). Ὀδυσσεύς has the vocative Ὀδυσσεῦ.
* The infinitive often follows verbs like κελεύει: κελεύει τοὺς ἑταίρους **μένειν** *he orders the companions to stay* (the person ordered goes in the accusative).

**3. Second declension: all cases.** (Stem + case ending. The stem of ἑταῖρος is ἑταιρ-.)

| | Singular | Plural |
|---|---|---|
| Nominative | ὁ ἑταῖρος | οἱ ἑταῖροι |
| Genitive | τοῦ ἑταίρου | τῶν ἑταίρων |
| Dative | τῷ ἑταίρῳ | τοῖς ἑταίροις |
| Accusative | τὸν ἑταῖρον | τοὺς ἑταίρους |
| Vocative | ὦ ἑταῖρε | ὦ ἑταῖροι |

Neuter (πρόβατον): sg. πρόβατον, προβάτου, προβάτῳ, πρόβατον; pl. πρόβατα, προβάτων, προβάτοις, πρόβατα. Article neuter: τό, τοῦ, τῷ, τό; pl. τά, τῶν, τοῖς, τά.

**Notice (accent):** the accent stays on the *same syllable* as in the nominative when it can (ἑταῖρος → ἑταίρου), but a circumflex becomes an acute when the last syllable is long.

**4. What the cases do.**

| Case | Main uses | Example from the reading |
|---|---|---|
| Nominative | subject; predicate | οἱ ἑταῖροι μένουσιν |
| Genitive | **of**; possession; "away from" after ἐκ/ἀπό | ἔξω τοῦ ἄντρου |
| Dative | **to / for** (indirect object); **in** (with ἐν); **with** (σύν) | τοῖς ἑταίροις λέγει |
| Accusative | direct object; "toward / into" after εἰς/πρός | εἰς τὸ πλοῖον |
| Vocative | addressing someone | ὦ Ὀδυσσεῦ |

**5. Prepositions.** Each preposition takes a particular case: **εἰς, πρός** + accusative; **ἐκ, ἀπό** + genitive; **ἐν, σύν** + dative. ἐν τῷ ἄντρῳ *in the cave*; ἐκ τοῦ ἄντρου *out of the cave*; εἰς τὸ ἄντρον *into the cave*.

**6. Neuter plural subject, singular verb.** A neuter plural subject normally takes a **singular** verb: τὰ δῶρα καλά ἐστιν *the gifts are fine.*

```yaml
# block: paradigms
- {id: m1l2-verb-phero-imp, kind: verb, lemma: "φέρω", stem: "φερ-", cells: {"3sg": "φέρει", "3pl": "φέρουσι(ν)", "imp2sg": "φέρε", "imp2pl": "φέρετε", "inf": "φέρειν"}}
- id: m1l2-noun-hetairos
  kind: noun
  lemma: "ἑταῖρος"
  gender: m
  stem: "ἑταιρ-"
  cells: {nom_sg: "ὁ ἑταῖρος", gen_sg: "τοῦ ἑταίρου", dat_sg: "τῷ ἑταίρῳ", acc_sg: "τὸν ἑταῖρον", voc_sg: "ἑταῖρε",
          nom_pl: "οἱ ἑταῖροι", gen_pl: "τῶν ἑταίρων", dat_pl: "τοῖς ἑταίροις", acc_pl: "τοὺς ἑταίρους", voc_pl: "ἑταῖροι"}
- id: m1l2-noun-probaton
  kind: noun
  lemma: "πρόβατον"
  gender: n
  stem: "προβατ-"
  cells: {nom_sg: "τὸ πρόβατον", gen_sg: "τοῦ προβάτου", dat_sg: "τῷ προβάτῳ", acc_sg: "τὸ πρόβατον",
          nom_pl: "τὰ πρόβατα", gen_pl: "τῶν προβάτων", dat_pl: "τοῖς προβάτοις", acc_pl: "τὰ πρόβατα"}
```

### Exercises

```yaml
# block: exercises
- id: m1l2-ex1
  type: match
  title: "Vocabulary"
  generate_from: vocab
- id: m1l2-ex2
  type: decline
  title: "Decline"
  paradigm: [m1l2-noun-hetairos, m1l2-noun-probaton]
- id: m1l2-ex3
  type: parse
  title: "Case and number"
  instructions: "Give case and number (and gender). Where two cases are possible, give both."
  items:
    - {gr: "τοῖς ἑταίροις", answer: {case: dat, number: pl}}
    - {gr: "τοῦ ἄντρου", answer: {case: gen, number: sg}}
    - {gr: "τοὺς τυρούς", answer: {case: acc, number: pl}}
    - {gr: "τῷ λίθῳ", answer: {case: dat, number: sg}}
    - {gr: "τῶν θεῶν", answer: {case: gen, number: pl}}
    - {gr: "τὰ πρόβατα", answer: {case: "nom/acc", number: pl}}
- id: m1l2-ex4
  type: translate_gr_en
  title: "Translate into English"
  items:
    - {gr: "ὁ οἶνος τοῦ ἑταίρου καλός ἐστιν.", model: "The companion's wine is fine."}
    - {gr: "ὁ Ὀδυσσεὺς τοῖς ἑταίροις τὸν οἶνον φέρει.", model: "Odysseus brings the wine to the companions."}
    - {gr: "οἱ ἑταῖροι ἐκ τοῦ πλοίου εἰς τὸ ἄντρον σπεύδουσιν.", model: "The companions hurry out of the ship into the cave."}
    - {gr: "ὁ Κύκλωψ σὺν τοῖς προβάτοις ἐν τῷ ἀγρῷ μένει.", model: "The Cyclops stays in the field with the sheep."}
    - {gr: "οἱ ἄνθρωποι τοὺς λίθους φέρουσιν.", model: "The men carry the stones."}
    - {gr: "τὰ δῶρα τῶν θεῶν καλά ἐστιν.", model: "The gifts of the gods are fine."}
- id: m1l2-ex5
  type: translate_en_gr
  title: "Translate into Greek"
  grading: accents_optional
  items:
    - {en: "The companions carry the cheeses into the cave.", accepted: ["οἱ ἑταῖροι τοὺς τυροὺς εἰς τὸ ἄντρον φέρουσιν."], order: free}
    - {en: "Odysseus speaks to the companions.", accepted: ["ὁ Ὀδυσσεὺς λέγει τοῖς ἑταίροις."], order: free}
    - {en: "Don't hurry, Odysseus!", accepted: ["μὴ σπεῦδε, ὦ Ὀδυσσεῦ."], order: fixed}
    - {en: "The companions stay outside the cave.", accepted: ["οἱ ἑταῖροι ἔξω τοῦ ἄντρου μένουσιν."], order: free}
- id: m1l2-ex6
  type: translate_en_gr
  title: "Change the number"
  instructions: "Rewrite each sentence with the subject in the other number."
  grading: accents_optional
  items:
    - {prompt: "ὁ ἑταῖρος ἐσθίει τὸν τυρόν. → plural", accepted: ["οἱ ἑταῖροι ἐσθίουσι τοὺς τυρούς.", "οἱ ἑταῖροι ἐσθίουσιν τοὺς τυρούς."], order: free}
    - {prompt: "οἱ ἄνθρωποι τὸν λίθον φέρουσιν. → singular", accepted: ["ὁ ἄνθρωπος τὸν λίθον φέρει."], order: free}
    - {prompt: "ὁ ἑταῖρος τὸ πρόβατον ἄγει. → plural", accepted: ["οἱ ἑταῖροι τὰ πρόβατα ἄγουσι.", "οἱ ἑταῖροι τὰ πρόβατα ἄγουσιν."], order: free}
- id: m1l2-ex7
  type: fill_blank
  title: "Right case after the preposition"
  items:
    - {q: "εἰς ___ ἄντρον", options: ["τὸ", "τοῦ", "τῷ"], a: 0}
    - {q: "ἐκ ___ πλοίου", options: ["τὸ", "τοῦ", "τῷ"], a: 1}
    - {q: "ἐν ___ ἀγρῷ", options: ["τὸν", "τοῦ", "τῷ"], a: 2}
    - {q: "σὺν ___ ἑταίροις", options: ["τοὺς", "τῶν", "τοῖς"], a: 2}
    - {q: "πρὸς ___ οἶκον", options: ["τὸν", "τοῦ", "τῷ"], a: 0}
- id: m1l2-ex8
  type: conjugate
  title: "Present, imperative, infinitive"
  paradigm: [m1l2-verb-phero-imp]
  instructions: "Give 3sg, 3pl, the two commands, and the infinitive of μένω and ἄγω as well (generated from stems)."
- id: m1l2-ex9
  type: stem_id
  title: "Stem and ending"
  items:
    - {form: "μένουσι", stem: "μεν-", ending: "-ουσι"}
    - {form: "λέγουσιν", stem: "λεγ-", ending: "-ουσιν"}
    - {form: "μένετε", stem: "μεν-", ending: "-ετε"}
    - {form: "ἀκούειν", stem: "ἀκου-", ending: "-ειν"}
- id: m1l2-ex10
  type: word_study
  items_from: word_study
- id: m1l2-ex11
  type: comprehension
  items:
    - {q: "What do the companions want Odysseus to do?", a: "Hurry and carry the cheeses to the ship.", must_include: ["cheese"]}
    - {q: "What does Odysseus order?", a: "That they stay here (in the cave).", must_include: ["stay"]}
    - {q: "What do the men hear outside the cave?", a: "the sheep", must_include: ["sheep"]}
```

### Greek Wisdom

```yaml
# block: wisdom
text: "πάντα χωρεῖ καὶ οὐδὲν μένει."
gloss: {"πάντα": "all things", "χωρεῖ": "move on, make room", "οὐδέν": "nothing", "μένει": "stays"}
en: "Everything moves on and nothing stays."
attribution: "Plato, Cratylus 402a, reporting the saying of Heraclitus"
```

### Biblical Greek corner

```yaml
# block: nt
ref: "John 1:1b"
text: "καὶ ὁ λόγος ἦν πρὸς τὸν θεόν."
gloss: {"ἦν": "was (a form of 'to be' you will learn later)", "λόγος": "word", "πρός": "toward, with (+ acc.)", "θεός": "God"}
en: "And the Word was with God."
note: "Find the preposition and say which case it takes. Find the accusative article."
mounce_chapters: "Ch. 8 (prepositions) — further reading"
source_text: "SBLGNT / Westcott–Hort"
```

### Culture note

```yaml
# block: culture
title: "Xenia: the rule of hospitality"
text: >
  The Greeks believed that strangers and guests were under the protection of Zeus. A host was expected
  to give food, a bath and a gift, and a guest was expected to behave politely and not to steal. This
  custom is called xenia, from the word ξένος, which means both "guest" and "host". Odysseus walks
  into the Cyclops' cave expecting xenia. As you will see, the Cyclops follows none of the rules.
```

### Mastery
80% on ex3, ex5, ex7; decline both nouns without help.

---

## Lesson 3 — The Cyclops Returns (Ὁ Κύκλωψ)

```yaml
# block: meta
id: m1-l3
title: "The Cyclops Returns"
greek_title: "Ὁ Κύκλωψ"
est_minutes: 90
story_context: >
  Evening comes. The Cyclops drives his sheep into the cave and seals the door with a huge stone.
  He sees the strangers and asks who they are. Odysseus answers politely and offers wine. The Cyclops
  replies with a boast.
odyssey_ref: "Od. 9.233–280 (approx.)"
caption:
  gr: "ὁ Κύκλωψ τὰ πρόβατα εἰς τὸ ἄντρον ἄγει."
  en: "The Cyclops drives the sheep into the cave."
grammar_focus: ["present: all persons", "εἰμί", "1st declension feminines and masculines", "adjective agreement", "irregular μέγας, πολύς", "personal pronouns (nominative)"]
athenaze_ref: "Ch. 4"
mounce_ref: "Ch. 6 (1st decl.), 9, 11, 16"
```

### Vocabulary

```yaml
# block: vocab
- {gr: "φράττει", lemma: "φράττω", en: "blocks, bars, closes off", pos: v}
# nouns: 1st declension feminine
- {gr: "ἡ ἡμέρα, -ας", en: "day", pos: n, gender: f}
- {gr: "ἡ ἑσπέρα, -ας", en: "evening", pos: n, gender: f}
- {gr: "ἡ θύρα, -ας", en: "door", pos: n, gender: f}
- {gr: "ἡ χώρα, -ας", en: "land, country", pos: n, gender: f}
- {gr: "ἡ Τροία, -ας", en: "Troy", pos: n, gender: f}
- {gr: "ἡ γῆ, γῆς", en: "earth, land", pos: n, gender: f}
- {gr: "ἡ φωνή, -ῆς", en: "voice, sound", pos: n, gender: f}
# feminine 2nd declension (feminine noun with -ος)
- {gr: "ἡ νῆσος, -ου", en: "island", pos: n, gender: f, note: "a feminine noun in -ος: the article tells you the gender"}
# masculine 1st declension
- {gr: "ὁ ναύτης, -ου", en: "sailor", pos: n, gender: m}
- {gr: "οἱ Ἀχαιοί, -ῶν", en: "the Achaeans (Greeks)", pos: n, gender: m, note: "plural noun"}
# adjectives
- {gr: "ἀγαθός, -ή, -όν", en: "good, brave", pos: adj}
- {gr: "σοφός, -ή, -όν", en: "wise, clever", pos: adj}
- {gr: "μικρός, -ά, -όν", en: "small, short", pos: adj}
- {gr: "πολύς, πολλή, πολύ", en: "much (sg.), many (pl.)", pos: adj, note: "irregular"}
# pronouns
- {gr: "ἐγώ", en: "I", pos: pron}
- {gr: "σύ", en: "you (singular)", pos: pron}
- {gr: "ἡμεῖς", en: "we", pos: pron}
- {gr: "ὑμεῖς", en: "you (plural)", pos: pron}
- {gr: "τίς; τί;", en: "who? what? (nominative: τίς; plural τίνες)", pos: pron, note: "other forms in Lesson 6"}
# adverbs
- {gr: "καλῶς", en: "well, finely", pos: adv}
```

### Reading — "Ὁ Κύκλωψ"

```yaml
# block: reading
title: "Ὁ Κύκλωψ"
lines:
  - {n: 1, gr: "ἑσπέρα ἐστίν· ὁ Ὀδυσσεὺς καὶ οἱ ἑταῖροι ἔνδον μένουσιν.", en: "It is evening. Odysseus and the companions wait inside."}
  - {n: 2, gr: "ὁ Κύκλωψ ἄγει τὰ πρόβατα εἰς τὸ ἄντρον.", en: "The Cyclops drives the sheep into the cave."}
  - {n: 3, gr: "φέρει λίθον μέγαν καὶ φράττει τὴν θύραν.", en: "He carries a huge stone and blocks the door."}
  - {n: 4, gr: "οἱ ἑταῖροι οὐ χαίρουσιν· ὁ γὰρ Κύκλωψ ἰσχυρός ἐστιν.", en: "The companions are not glad, for the Cyclops is strong."}
  - {n: 5, gr: "ὁ Κύκλωψ τοὺς ξένους βλέπει καὶ λέγει· «τίνες ἐστέ, ὦ ξένοι;»", en: "The Cyclops sees the strangers and says: “Who are you, strangers?”"}
  - {n: 6, gr: "ὁ δὲ Ὀδυσσεύς· «ἡμεῖς Ἀχαιοί ἐσμεν, ὦ Κύκλωψ, καὶ ξένοι· φέρομεν οἶνον καλόν.»", en: "And Odysseus says: “We are Achaeans, Cyclops, and strangers. We bring fine wine.”"}
  - {n: 7, gr: "ὁ Κύκλωψ· «ἐγὼ μέγας εἰμὶ καὶ ἰσχυρός, ὑμεῖς δὲ μικροί ἐστε.»", en: "The Cyclops says: “I am big and strong, but you are small.”"}
  - {n: 8, gr: "οἱ ἑταῖροι οὐ χαίρουσιν, ὁ δὲ Ὀδυσσεὺς οὐ σπεύδει· σοφὸς γάρ ἐστιν.", en: "The companions are not glad, but Odysseus does not hurry, for he is clever."}
```

### Word Study

```yaml
# block: word_study
items:
  - {word: "geography", parts: "γῆ + γράφω ('write')", a: "'earth-writing'; description of the earth"}
  - {word: "phonetics / telephone", parts: "φωνή", a: "words about voice or sound; tele = far, so 'far-voice'"}
  - {word: "ephemeral", parts: "ἐπί + ἡμέρα", a: "lasting only a day"}
  - {word: "nautical / astronaut", parts: "ναύτης (from ναῦς 'ship')", a: "to do with ships; 'star-sailor'"}
```

### Grammar

**1. Present tense: all persons.**

| | Singular | Plural |
|---|---|---|
| 1st | φέρω *I carry* | φέρομεν *we carry* |
| 2nd | φέρεις *you carry* | φέρετε *you carry* |
| 3rd | φέρει *he/she/it carries* | φέρουσι(ν) *they carry* |

Greek can drop the pronoun. Use **ἐγώ, σύ, ἡμεῖς, ὑμεῖς** for emphasis or contrast: ἐγὼ μέγας εἰμί, ὑμεῖς δὲ μικροί ἐστε.

**2. εἰμί (to be).**

| | Singular | Plural |
|---|---|---|
| 1st | εἰμί | ἐσμέν |
| 2nd | εἶ | ἐστέ |
| 3rd | ἐστί(ν) | εἰσί(ν) |

All forms except **εἶ** are enclitics: they lean on the preceding word and often lose their accent: μέγας εἰμί, κακός ἐστιν, ξένοι ἐσμέν. Three cases to remember:

| The word before the enclitic | What happens | Example |
|---|---|---|
| accent on the **last** syllable (acute or circumflex) | the enclitic loses its accent | κακός ἐστιν, ἐκεῖ ἐστιν |
| acute on the **second-to-last** syllable | a one-syllable enclitic loses its accent; a two-syllable enclitic keeps it | ἄντρον ἐστίν, μέγας εἰμί |
| circumflex on the second-to-last syllable, or accent on the third-to-last | the word before gets an **extra acute** on its last syllable and the enclitic loses its accent | ἑταῖροί ἐσμεν, οἶνός ἐστιν |

**3. First declension.** Feminine nouns in -α or -η, masculine nouns in -ης.

| | ἡ ἡμέρα (day) | ἡ φωνή (voice) | ὁ ναύτης (sailor) |
|---|---|---|---|
| Nom. sg. | ἡ ἡμέρα | ἡ φωνή | ὁ ναύτης |
| Gen. sg. | τῆς ἡμέρας | τῆς φωνῆς | τοῦ ναύτου |
| Dat. sg. | τῇ ἡμέρᾳ | τῇ φωνῇ | τῷ ναύτῃ |
| Acc. sg. | τὴν ἡμέραν | τὴν φωνήν | τὸν ναύτην |
| Voc. sg. | ὦ ἡμέρα | ὦ φωνή | ὦ ναῦτα |
| Nom. pl. | αἱ ἡμέραι | αἱ φωναί | οἱ ναῦται |
| Gen. pl. | τῶν ἡμερῶν | τῶν φωνῶν | τῶν ναυτῶν |
| Dat. pl. | ταῖς ἡμέραις | ταῖς φωναῖς | τοῖς ναύταις |
| Acc. pl. | τὰς ἡμέρας | τὰς φωνάς | τοὺς ναύτας |

* After ε, ι or ρ the singular keeps **α** (ἡμέρα, θύρα, χώρα, Τροία). Elsewhere it has **η** (φωνή, γῆ).
* Beware: **ἡ νῆσος** and ἡ ὁδός are feminine but follow the 2nd-declension endings (τὴν νῆσον). The article shows the gender.

**4. Adjectives agree** with their noun in **gender, number and case**. Most have three endings:

| | Masc. | Fem. | Neut. |
|---|---|---|---|
| Nom. sg. | καλός | καλή | καλόν |
| Acc. sg. | καλόν | καλήν | καλόν |
| Nom. pl. | καλοί | καλαί | καλά |
| Acc. pl. | καλούς | καλάς | καλά |

After ε, ι or ρ the feminine ends in -α: ἰσχυρά, μικρά. Two common adjectives are irregular, so learn them:

| | Masc. | Fem. | Neut. |
|---|---|---|---|
| Nom. sg. | μέγας | μεγάλη | μέγα |
| Acc. sg. | μέγαν | μεγάλην | μέγα |
| Nom. pl. | μεγάλοι | μεγάλαι | μεγάλα |
| | | | |
| Nom. sg. | πολύς | πολλή | πολύ |
| Acc. sg. | πολύν | πολλήν | πολύ |
| Nom. pl. | πολλοί | πολλαί | πολλά |

In the other cases an adjective takes the same endings as a noun of its gender: masculine and neuter like ἑταῖρος and πρόβατον (Lesson 2), feminine like ἡμέρα and φωνή (above). So "to the big ram" is τῷ μεγάλῳ κριῷ and "of the small day" is τῆς μικρᾶς ἡμέρας.

An adjective can follow its noun without the article (λίθον μέγαν = *a huge stone*). Using it with the article waits until Lesson 4.

**5. Adverbs** from adjectives: change -ός to **-ῶς**: καλός → καλῶς; σοφός → σοφῶς.

**6. The article as a signpost.** Use the article to tell gender and case when the noun's ending is ambiguous: τὴν θύραν (fem. acc.), τοὺς ξένους (masc. acc. pl.).

```yaml
# block: paradigms
- {id: m1l3-verb-phero, kind: verb, lemma: "φέρω", stem: "φερ-", cells: {"1sg": "φέρω", "2sg": "φέρεις", "3sg": "φέρει", "1pl": "φέρομεν", "2pl": "φέρετε", "3pl": "φέρουσι(ν)"}}
- {id: m1l3-verb-eimi, kind: verb, lemma: "εἰμί", stem: "", cells: {"1sg": "εἰμί", "2sg": "εἶ", "3sg": "ἐστί(ν)", "1pl": "ἐσμέν", "2pl": "ἐστέ", "3pl": "εἰσί(ν)"}}
- id: m1l3-noun-hemera
  kind: noun
  lemma: "ἡμέρα"
  gender: f
  stem: "ἡμερ-"
  cells: {nom_sg: "ἡ ἡμέρα", gen_sg: "τῆς ἡμέρας", dat_sg: "τῇ ἡμέρᾳ", acc_sg: "τὴν ἡμέραν",
          nom_pl: "αἱ ἡμέραι", gen_pl: "τῶν ἡμερῶν", dat_pl: "ταῖς ἡμέραις", acc_pl: "τὰς ἡμέρας"}
- id: m1l3-noun-phone
  kind: noun
  lemma: "φωνή"
  gender: f
  stem: "φων-"
  cells: {nom_sg: "ἡ φωνή", gen_sg: "τῆς φωνῆς", dat_sg: "τῇ φωνῇ", acc_sg: "τὴν φωνήν",
          nom_pl: "αἱ φωναί", gen_pl: "τῶν φωνῶν", dat_pl: "ταῖς φωναῖς", acc_pl: "τὰς φωνάς"}
- id: m1l3-noun-nautes
  kind: noun
  lemma: "ναύτης"
  gender: m
  stem: "ναυτ-"
  cells: {nom_sg: "ὁ ναύτης", gen_sg: "τοῦ ναύτου", dat_sg: "τῷ ναύτῃ", acc_sg: "τὸν ναύτην",
          nom_pl: "οἱ ναῦται", gen_pl: "τῶν ναυτῶν", dat_pl: "τοῖς ναύταις", acc_pl: "τοὺς ναύτας"}
- id: m1l3-adj-kalos
  kind: adjective
  lemma: "καλός"
  cells: {nom_sg_m: "καλός", nom_sg_f: "καλή", nom_sg_n: "καλόν", acc_sg_m: "καλόν", acc_sg_f: "καλήν", acc_sg_n: "καλόν",
          nom_pl_m: "καλοί", nom_pl_f: "καλαί", nom_pl_n: "καλά", acc_pl_m: "καλούς", acc_pl_f: "καλάς", acc_pl_n: "καλά"}
```

### Exercises

```yaml
# block: exercises
- id: m1l3-ex1
  type: match
  generate_from: vocab
- id: m1l3-ex2
  type: conjugate
  title: "Present of φέρω and εἰμί"
  paradigm: [m1l3-verb-phero, m1l3-verb-eimi]
- id: m1l3-ex3
  type: decline
  title: "Decline the 1st-declension nouns"
  paradigm: [m1l3-noun-hemera, m1l3-noun-phone, m1l3-noun-nautes]
- id: m1l3-ex4
  type: parse
  title: "Person and number"
  items:
    - {gr: "φέρετε", answer: {person: 2, number: pl}}
    - {gr: "φέρομεν", answer: {person: 1, number: pl}}
    - {gr: "φέρεις", answer: {person: 2, number: sg}}
    - {gr: "φέρουσιν", answer: {person: 3, number: pl}}
    - {gr: "φέρω", answer: {person: 1, number: sg}}
    - {gr: "εἶ", answer: {person: 2, number: sg}}
    - {gr: "ἐστέ", answer: {person: 2, number: pl}}
    - {gr: "ἐσμέν", answer: {person: 1, number: pl}}
- id: m1l3-ex5
  type: fill_blank
  title: "Make the adjective agree"
  items:
    - {q: "ἡ νῆσος ___ ἐστίν. (beautiful)", options: ["καλός", "καλή", "καλόν"], a: 1}
    - {q: "τὸ ἄντρον ___ ἐστίν. (big)", options: ["μέγας", "μεγάλη", "μέγα"], a: 2}
    - {q: "ὁ ξένος ___ ἐστίν. (wise)", options: ["σοφός", "σοφή", "σοφόν"], a: 0}
    - {q: "αἱ θύραι ___ εἰσίν. (big)", options: ["μεγάλοι", "μεγάλαι", "μεγάλα"], a: 1}
    - {q: "οἱ ἑταῖροι ___ εἰσίν. (small)", options: ["μικροί", "μικραί", "μικρά"], a: 0}
- id: m1l3-ex6
  type: translate_gr_en
  items:
    - {gr: "ὑμεῖς ξένοι ἐστέ, ἡμεῖς δὲ ἑταῖροί ἐσμεν.", model: "You are strangers, but we are companions."}
    - {gr: "ἐγὼ τὴν θύραν φράττω.", model: "I block the door."}
    - {gr: "σὺ τὴν νῆσον βλέπεις.", model: "You (sg.) see the island."}
    - {gr: "ἡ ἡμέρα μικρά ἐστιν, ἡ δὲ θύρα μεγάλη.", model: "The day is short, but the door is big."}
    - {gr: "οἱ Ἀχαιοὶ ἰσχυροί εἰσιν.", model: "The Achaeans are strong."}
    - {gr: "ἡ φωνὴ τοῦ ἀνθρώπου μικρά ἐστιν.", model: "The man's voice is small (weak)."}
- id: m1l3-ex7
  type: translate_en_gr
  grading: accents_optional
  items:
    - {en: "We have good wine.", accepted: ["ἡμεῖς οἶνον ἀγαθὸν ἔχομεν.", "οἶνον ἀγαθὸν ἔχομεν."], order: free}
    - {en: "You (sg.) are wise, Odysseus.", accepted: ["σοφὸς εἶ, ὦ Ὀδυσσεῦ.", "σὺ σοφὸς εἶ, ὦ Ὀδυσσεῦ."], order: free}
    - {en: "The companions are on the island.", accepted: ["οἱ ἑταῖροι ἐν τῇ νήσῳ εἰσίν."], order: free}
    - {en: "I see a big door.", accepted: ["ἐγὼ θύραν μεγάλην βλέπω.", "θύραν μεγάλην βλέπω."], order: free}
- id: m1l3-ex8
  type: word_study
  items_from: word_study
- id: m1l3-ex9
  type: comprehension
  items:
    - {q: "Why do the companions not rejoice when the Cyclops arrives?", a: "Because the Cyclops is strong.", must_include: ["strong"]}
    - {q: "What does Odysseus say the men bring?", a: "fine wine", must_include: ["wine"]}
    - {q: "How does the Cyclops describe himself and the men?", a: "He is big and strong; they are small.", must_include: ["big", "small"]}
```

### Homer Window

```yaml
# block: homer
ref: "Od. 9.19–20"
source: "Perseus Digital Library (verify licence and attribution before publishing)"
lines:
  - {gr: "εἴμ᾽ Ὀδυσεὺς Λαερτιάδης, ὃς πᾶσι δόλοισιν", n: 19}
  - {gr: "ἀνθρώποισι μέλω, καί μευ κλέος οὐρανὸν ἵκει.", n: 20}
gloss: {"εἴμ᾽": "= εἰμί, I am", "Λαερτιάδης": "son of Laertes", "ὅς": "who", "πᾶσι": "for all", "δόλοισιν": "tricks (dat. pl.)", "ἀνθρώποισι": "people (Homeric dat. pl.)", "μέλω": "I am a concern to", "μευ": "= μου, my", "κλέος": "fame", "οὐρανόν": "sky, heaven", "ἵκει": "reaches"}
en: "I am Odysseus, son of Laertes, who am a concern to all people for my tricks, and my fame reaches the sky."
task: "Find the form of εἰμί. Why is the last syllable of εἴμ᾽ missing? (Elision.) Note the Homeric endings -οισι(ν) in δόλοισιν and ἀνθρώποισι."
```

### Greek Wisdom

```yaml
# block: wisdom
text: "γνῶθι σεαυτόν."
gloss: {"γνῶθι": "know! (command)", "σεαυτόν": "yourself (you will learn this in Lesson 6)"}
en: "Know yourself."
attribution: "Delphic maxim, inscribed at the temple of Apollo at Delphi"
```

### Biblical Greek corner

```yaml
# block: nt
ref: "John 8:12 (part)"
text: "ἐγώ εἰμι τὸ φῶς τοῦ κόσμου."
gloss: {"φῶς": "light (neuter)", "κόσμος": "world", "τοῦ κόσμου": "of the world (genitive)"}
en: "I am the light of the world."
note: "Find the pronoun and the form of εἰμί. What case is τοῦ κόσμου, and what does it mean?"
mounce_chapters: "Ch. 11 (personal pronouns), Ch. 8 (εἰμί) — further reading"
source_text: "SBLGNT / Westcott–Hort"
```

### Culture note

```yaml
# block: culture
title: "The Cyclopes"
text: >
  In Homer the Cyclopes are giant, lawless shepherds. They do not plant or plough, since the land
  gives them everything. They hold no assemblies, have no laws, and, as Odysseus soon discovers,
  they do not fear the gods. For Greek listeners they stood for everything a civilised society was
  not: people without agriculture, without justice and without hospitality.
```

### Mastery
80% on ex2, ex3, ex5, ex7. Read the 8 lines aloud.

---
## Lesson 4 — The Cyclops Eats (Ὁ Κύκλωψ ἐσθίει)

```yaml
# block: meta
id: m1-l4
title: "The Cyclops Eats"
greek_title: "Ὁ Κύκλωψ ἐσθίει"
est_minutes: 90
story_context: >
  The Cyclops sees the strangers and, without a word, eats two of the companions. Odysseus is tempted
  to kill him in his sleep but realises the huge stone would trap them all in the cave. He needs a plan,
  and he has a skin of very strong wine.
odyssey_ref: "Od. 9.287–316 (approx.)"
caption:
  gr: "ὁ Κύκλωψ δύο ἑταίρους ἐσθίει."
  en: "The Cyclops eats two companions."
grammar_focus: ["contract verbs in -αω and -εω", "αὐτός", "oblique forms of ἐγώ, σύ, ἡμεῖς, ὑμεῖς", "attributive and predicate position"]
athenaze_ref: "Ch. 5"
mounce_ref: "Ch. 9, 11, 12, 17"
accents_default: strict   # from this lesson on, graders require accents unless the learner switches to 'accents optional'
```

### Vocabulary

```yaml
# block: vocab
# contract verbs: shown as 3rd singular; the lemma is the uncontracted 1st singular
- {gr: "ὁρᾷ", lemma: "ὁράω", en: "sees", pos: v, note: "contract -αω"}
- {gr: "ποιεῖ", lemma: "ποιέω", en: "makes, does", pos: v, note: "contract -εω"}
- {gr: "φιλεῖ", lemma: "φιλέω", en: "loves, likes", pos: v, note: "contract -εω"}
- {gr: "καλεῖ", lemma: "καλέω", en: "calls", pos: v, note: "contract -εω"}
- {gr: "σκοπεῖ", lemma: "σκοπέω", en: "looks at, considers", pos: v, note: "contract -εω"}
- {gr: "τιμᾷ", lemma: "τιμάω", en: "honours", pos: v, note: "contract -αω"}
- {gr: "νικᾷ", lemma: "νικάω", en: "wins, conquers", pos: v, note: "contract -αω"}
- {gr: "ἐρωτᾷ", lemma: "ἐρωτάω", en: "asks", pos: v, note: "contract -αω"}
- {gr: "βοᾷ", lemma: "βοάω", en: "shouts", pos: v, note: "contract -αω"}
- {gr: "γελᾷ", lemma: "γελάω", en: "laughs", pos: v, note: "contract -αω"}
# other verbs
- {gr: "λαμβάνει", lemma: "λαμβάνω", en: "takes, receives", pos: v}
- {gr: "κλαίει", lemma: "κλαίω", en: "weeps, cries", pos: v}
# pronoun / adjective / number
- {gr: "αὐτός, -ή, -ό", en: "he, she, it (in the oblique cases); self; same", pos: pron}
- {gr: "ἄλλος, -η, -ο", en: "other, another", pos: adj, note: "neuter ἄλλο (with no -ν)"}
- {gr: "δύο", en: "two", pos: num, note: "indeclinable here"}
```

### Reading — "Ὁ Κύκλωψ ἐσθίει"

```yaml
# block: reading
title: "Ὁ Κύκλωψ ἐσθίει"
lines:
  - {n: 1, gr: "ὁ Κύκλωψ τοὺς ξένους ὁρᾷ καὶ οὐ φιλεῖ αὐτούς.", en: "The Cyclops sees the strangers and does not like them."}
  - {n: 2, gr: "δύο ἑταίρους λαμβάνει καὶ ἐσθίει αὐτούς.", en: "He takes two companions and eats them."}
  - {n: 3, gr: "οἱ ἄλλοι ἑταῖροι κλαίουσιν, ὁ δὲ Ὀδυσσεὺς σκοπεῖ·", en: "The other companions weep, but Odysseus considers:"}
  - {n: 4, gr: "«τί ποιῶ; ὁ λίθος μέγας ἐστίν, ἐγὼ δὲ μικρός εἰμι.", en: "“What do I do? The stone is big, but I am small."}
  - {n: 5, gr: "ἀλλὰ σοφός εἰμι· τὸν οἶνον ἔχω.»", en: "But I am clever; I have the wine.”"}
  - {n: 6, gr: "ὁ οὖν Ὀδυσσεὺς τὸν οἶνον τὸν καλὸν φέρει καὶ λέγει αὐτῷ· «πῖνε, ὦ Κύκλωψ.»", en: "So Odysseus brings the fine wine and says to him: “Drink, Cyclops.”", gloss: {"πῖνε": "drink! (imperative of πίνω; the ι is long, hence the circumflex)"}}
  - {n: 7, gr: "ὁ Κύκλωψ πίνει καὶ χαίρει· «ὁ οἶνος καλός ἐστιν,» λέγει.", en: "The Cyclops drinks and is glad: “The wine is fine,” he says."}
```

### Word Study

```yaml
# block: word_study
items:
  - {word: "autograph", parts: "αὐτός + γράφω ('write')", a: "written by oneself"}
  - {word: "automatic", parts: "αὐτός + the root of 'think, move'", a: "moving or acting by itself"}
  - {word: "poem / poet", parts: "ποιέω ('make')", a: "a 'made thing'; a maker"}
  - {word: "philanthropy", parts: "φιλέω + ἄνθρωπος", a: "love of humankind"}
  - {word: "skeptic", parts: "σκοπέω", a: "one who examines or considers"}
```

### Grammar

**1. Contract verbs.** Verbs whose stem ends in **α** or **ε** let that vowel merge ("contract") with the vowel of the ending. The dictionary form is written uncontracted (ποιέω), but you will only see the contracted forms.

| Merging vowels | Result | Merging vowels | Result |
|---|---|---|---|
| ε + ε | ει | α + ε | α |
| ε + ο | ου | α + ει | ᾳ |
| ε + ω | ω | α + ο, α + ω | ω |
| ε + ει | ει | α + ου | ω |

| | ποιέω (make) | ὁράω (see) | φιλέω (love) |
|---|---|---|---|
| 1st sg. | ποιῶ | ὁρῶ | φιλῶ |
| 2nd sg. | ποιεῖς | ὁρᾷς | φιλεῖς |
| 3rd sg. | ποιεῖ | ὁρᾷ | φιλεῖ |
| 1st pl. | ποιοῦμεν | ὁρῶμεν | φιλοῦμεν |
| 2nd pl. | ποιεῖτε | ὁρᾶτε | φιλεῖτε |
| 3rd pl. | ποιοῦσι(ν) | ὁρῶσι(ν) | φιλοῦσι(ν) |
| Command sg./pl. | ποίει, ποιεῖτε | ὅρα, ὁρᾶτε | φίλει, φιλεῖτε |
| Infinitive | ποιεῖν | ὁρᾶν | φιλεῖν |

**Accent:** a contracted syllable that carries the accent usually takes a circumflex (ποιέει → ποιεῖ).

**2. αὐτός has three jobs.**

| Use | Position | Meaning | Example |
|---|---|---|---|
| Pronoun (oblique cases only) | anywhere | him, her, it, them | οὐ φιλεῖ **αὐτούς**. |
| Intensive | outside the article + noun | -self | **αὐτὸς** ὁ Ὀδυσσεύς / ὁ Ὀδυσσεὺς **αὐτός** *Odysseus himself* |
| "the same" | between article and noun | same | ὁ **αὐτὸς** ἄνθρωπος *the same man* |

Never use the nominative αὐτός as "he" meaning a pronoun subject: "he" is in the verb ending.

| | Masc. | Fem. | Neut. |
|---|---|---|---|
| Nom. sg. | αὐτός | αὐτή | αὐτό |
| Gen. sg. | αὐτοῦ | αὐτῆς | αὐτοῦ |
| Dat. sg. | αὐτῷ | αὐτῇ | αὐτῷ |
| Acc. sg. | αὐτόν | αὐτήν | αὐτό |
| Nom. pl. | αὐτοί | αὐταί | αὐτά |
| Gen. pl. | αὐτῶν | αὐτῶν | αὐτῶν |
| Dat. pl. | αὐτοῖς | αὐταῖς | αὐτοῖς |
| Acc. pl. | αὐτούς | αὐτάς | αὐτά |

**3. Pronouns of the 1st and 2nd person: all cases.**

| | I | you (sg.) | we | you (pl.) |
|---|---|---|---|---|
| Nom. | ἐγώ | σύ | ἡμεῖς | ὑμεῖς |
| Gen. | ἐμοῦ, **μου** | σοῦ, **σου** | ἡμῶν | ὑμῶν |
| Dat. | ἐμοί, **μοι** | σοί, **σοι** | ἡμῖν | ὑμῖν |
| Acc. | ἐμέ, **με** | σέ, **σε** | ἡμᾶς | ὑμᾶς |

The short forms in bold are **enclitic** (they lean on the previous word). Use them for ordinary sentences: ὁ οἶνός μου *my wine*; λέγει μοι *he tells me*. Use the long forms for emphasis and after prepositions: πρὸς ἐμέ *to me*. The **genitive** of a pronoun shows possession: ὁ οἶκος αὐτοῦ *his house*.

**4. Attributive and predicate position.**

| Position | Pattern | Meaning |
|---|---|---|
| Attributive | ὁ καλὸς οἶνος / ὁ οἶνος ὁ καλός | **the fine wine** |
| Predicate | καλὸς ὁ οἶνος / ὁ οἶνος καλός | **the wine is fine** |

If the adjective has the article **right before it** (with a noun), it is attributive. If it stands outside the article + noun unit, it is predicate and the verb "is" is understood.

```yaml
# block: paradigms
- {id: m1l4-verb-poieo, kind: verb, lemma: "ποιέω", stem: "ποιε-", cells: {"1sg": "ποιῶ", "2sg": "ποιεῖς", "3sg": "ποιεῖ", "1pl": "ποιοῦμεν", "2pl": "ποιεῖτε", "3pl": "ποιοῦσι(ν)", "imp2sg": "ποίει", "imp2pl": "ποιεῖτε", "inf": "ποιεῖν"}}
- {id: m1l4-verb-horao, kind: verb, lemma: "ὁράω", stem: "ὁρα-", cells: {"1sg": "ὁρῶ", "2sg": "ὁρᾷς", "3sg": "ὁρᾷ", "1pl": "ὁρῶμεν", "2pl": "ὁρᾶτε", "3pl": "ὁρῶσι(ν)", "imp2sg": "ὅρα", "imp2pl": "ὁρᾶτε", "inf": "ὁρᾶν"}}
- {id: m1l4-verb-phileo, kind: verb, lemma: "φιλέω", stem: "φιλε-", cells: {"1sg": "φιλῶ", "2sg": "φιλεῖς", "3sg": "φιλεῖ", "1pl": "φιλοῦμεν", "2pl": "φιλεῖτε", "3pl": "φιλοῦσι(ν)", "imp2sg": "φίλει", "imp2pl": "φιλεῖτε", "inf": "φιλεῖν"}}
- id: m1l4-pron-autos
  kind: pronoun
  lemma: "αὐτός"
  cells: {nom_sg_m: "αὐτός", nom_sg_f: "αὐτή", nom_sg_n: "αὐτό", gen_sg_m: "αὐτοῦ", gen_sg_f: "αὐτῆς", gen_sg_n: "αὐτοῦ",
          dat_sg_m: "αὐτῷ", dat_sg_f: "αὐτῇ", dat_sg_n: "αὐτῷ", acc_sg_m: "αὐτόν", acc_sg_f: "αὐτήν", acc_sg_n: "αὐτό",
          nom_pl_m: "αὐτοί", nom_pl_f: "αὐταί", nom_pl_n: "αὐτά", gen_pl: "αὐτῶν",
          dat_pl_m: "αὐτοῖς", dat_pl_f: "αὐταῖς", dat_pl_n: "αὐτοῖς", acc_pl_m: "αὐτούς", acc_pl_f: "αὐτάς", acc_pl_n: "αὐτά"}
```

### Exercises

```yaml
# block: exercises
- id: m1l4-ex1
  type: match
  generate_from: vocab
- id: m1l4-ex2
  type: conjugate
  title: "Contract verbs"
  paradigm: [m1l4-verb-poieo, m1l4-verb-horao, m1l4-verb-phileo]
- id: m1l4-ex3
  type: parse
  title: "Person, number, verb"
  instructions: "Give person, number, and the dictionary form."
  items:
    - {gr: "ποιοῦσιν", answer: {person: 3, number: pl, lemma: "ποιέω"}}
    - {gr: "ὁρᾶτε", answer: {person: 2, number: pl, lemma: "ὁράω"}}
    - {gr: "φιλεῖς", answer: {person: 2, number: sg, lemma: "φιλέω"}}
    - {gr: "βοῶμεν", answer: {person: 1, number: pl, lemma: "βοάω"}}
    - {gr: "καλοῦσιν", answer: {person: 3, number: pl, lemma: "καλέω"}}
    - {gr: "γελᾷ", answer: {person: 3, number: sg, lemma: "γελάω"}}
- id: m1l4-ex4
  type: translate_gr_en
  items:
    - {gr: "ὁ Κύκλωψ τὸν ἑταῖρον ὁρᾷ καὶ ἐσθίει αὐτόν.", model: "The Cyclops sees the companion and eats him."}
    - {gr: "ὁ Κύκλωψ τοὺς ξένους οὐ φιλεῖ.", model: "The Cyclops does not like the strangers."}
    - {gr: "τί ποιεῖτε, ὦ ἑταῖροι;", model: "What are you doing, companions?"}
    - {gr: "ὁ ἀγαθὸς ἑταῖρος καλεῖ τοὺς ἄλλους.", model: "The good companion calls the others."}
    - {gr: "αὐτὸς ὁ Ὀδυσσεὺς τὸν λίθον οὐ φέρει.", model: "Odysseus himself does not carry the stone."}
    - {gr: "ὁ οἶνός μου καλός ἐστιν.", model: "My wine is fine."}
    - {gr: "ὁ ἑταῖρος γελᾷ, ὁ δὲ Κύκλωψ βοᾷ.", model: "The companion laughs, but the Cyclops shouts."}
- id: m1l4-ex5
  type: translate_en_gr
  items:
    - {en: "The Cyclops calls the companions.", accepted: ["ὁ Κύκλωψ καλεῖ τοὺς ἑταίρους."], order: free}
    - {en: "We see the island.", accepted: ["τὴν νῆσον ὁρῶμεν.", "ἡμεῖς τὴν νῆσον ὁρῶμεν."], order: free}
    - {en: "What are you (pl.) doing?", accepted: ["τί ποιεῖτε;"], order: fixed}
    - {en: "The man himself shouts.", accepted: ["αὐτὸς ὁ ἄνθρωπος βοᾷ."], order: free}
- id: m1l4-ex6
  type: mcq
  title: "Attributive or predicate?"
  items:
    - {q: "ὁ καλὸς οἶνος", options: ["the fine wine", "the wine is fine"], a: 0}
    - {q: "ὁ οἶνος καλός", options: ["the fine wine", "the wine is fine"], a: 1}
    - {q: "ὁ οἶνος ὁ καλός", options: ["the fine wine", "the wine is fine"], a: 0}
    - {q: "καλὸς ὁ οἶνος", options: ["the fine wine", "the wine is fine"], a: 1}
    - {q: "ὁ ἀγαθὸς ἑταῖρος", options: ["the good companion", "the companion is good"], a: 0}
    - {q: "ὁ ἑταῖρος ἀγαθός", options: ["the good companion", "the companion is good"], a: 1}
- id: m1l4-ex7
  type: mcq
  title: "What is αὐτός doing?"
  options_shared: ["pronoun (him/her/it/them)", "intensive (-self)", "'the same'"]
  items:
    - {q: "αὐτὸς ὁ Ὀδυσσεὺς βοᾷ.", a: 1}
    - {q: "ὁ αὐτὸς ἄνθρωπος", a: 2}
    - {q: "ὁ Κύκλωψ ἐσθίει αὐτούς.", a: 0}
    - {q: "ὁ Ὀδυσσεὺς λέγει αὐτῷ.", a: 0}
    - {q: "ὁ οἶκος αὐτῆς", a: 0}
- id: m1l4-ex8
  type: fill_blank
  title: "Choose the pronoun"
  items:
    - {q: "ὁ Κύκλωψ ___ ὁρᾷ. (us)", options: ["ἡμᾶς", "ἡμῖν", "ἡμῶν"], a: 0}
    - {q: "ὁ οἶνός ___ καλός ἐστιν. (my)", options: ["μου", "μοι", "με"], a: 0}
    - {q: "ὁ Ὀδυσσεὺς λέγει ___. (to us)", options: ["ἡμᾶς", "ἡμῖν", "ἡμῶν"], a: 1}
    - {q: "ὁ ἑταῖρος ___ φιλεῖ. (you, sg.)", options: ["σου", "σοι", "σε"], a: 2}
- id: m1l4-ex9
  type: word_study
  items_from: word_study
- id: m1l4-ex10
  type: comprehension
  items:
    - {q: "What does the Cyclops do with two of the companions?", a: "He takes them and eats them.", must_include: ["eat"]}
    - {q: "Why can't Odysseus simply kill the Cyclops?", a: "The stone is too big for the men to move (they would be trapped).", must_include: ["stone"]}
    - {q: "What does Odysseus have that might help?", a: "the wine", must_include: ["wine"]}
    - {q: "What does Odysseus say to the Cyclops?", a: "'Drink'", must_include: ["drink"]}
```

### Greek Wisdom

```yaml
# block: wisdom
text: "μηδὲν ἄγαν."
gloss: {"μηδέν": "nothing", "ἄγαν": "too much"}
en: "Nothing in excess."
attribution: "Delphic maxim, often credited to one of the Seven Sages"
```

### Biblical Greek corner

```yaml
# block: nt
ref: "John 10:27 (part)"
text: "τὰ πρόβατα τὰ ἐμὰ τῆς φωνῆς μου ἀκούουσιν."
gloss: {"ἐμά": "my (neuter plural adjective)", "τῆς φωνῆς": "the voice (genitive; ἀκούω takes a genitive for the thing you hear)", "μου": "my (enclitic)"}
en: "My sheep hear my voice."
note: "Which word is the adjective in attributive position? (τὰ ἐμά)  Which word is a genitive pronoun showing possession? (μου)"
mounce_chapters: "Ch. 9 (adjectives), Ch. 11 (personal pronouns) — further reading"
source_text: "SBLGNT / Westcott–Hort"
```

### Culture note

```yaml
# block: culture
title: "Odysseus thinks before he acts"
text: >
  Odysseus's first impulse is to draw his sword and stab the sleeping Cyclops. But he stops himself:
  the stone that closes the doorway is too large for all of them to move, and if the Cyclops died, they
  would be trapped in the cave. This is the character the Greeks admired in him. He is polytropos, "of
  many turns", and polymetis, "of many plans": a man who thinks first, and then finds a way out.
```

### Mastery
Strict accents; 80% on ex2, ex3, ex5, ex6.

---

## Lesson 5 — The Wine (Ὁ οἶνος)

```yaml
# block: meta
id: m1-l5
title: "The Wine"
greek_title: "Ὁ οἶνος"
est_minutes: 90
story_context: >
  The next evening the Cyclops comes home again, and again he takes two men. This time Odysseus has a
  plan. He offers the Cyclops the strong wine. The giant drinks, enjoys it, drinks more, and falls
  asleep. The companions prepare a sharpened stake of olive wood.
odyssey_ref: "Od. 9.318–359 (approx.)"
caption:
  gr: "ὁ Κύκλωψ ἐν τῷ ἄντρῳ καθεύδει."
  en: "The Cyclops is sleeping in the cave."
grammar_focus: ["middle voice", "deponent verbs", "elision", "uses of the dative"]
athenaze_ref: "Ch. 6"
mounce_ref: "Ch. 18"
```

### Vocabulary

```yaml
# block: vocab
# deponent verbs: middle forms with active meaning; shown as 3rd singular
- {gr: "ἔρχεται", lemma: "ἔρχομαι", en: "comes, goes", pos: v, note: "deponent"}
- {gr: "δέχεται", lemma: "δέχομαι", en: "receives, welcomes", pos: v, note: "deponent"}
- {gr: "μάχεται", lemma: "μάχομαι", en: "fights (+ dat.)", pos: v, note: "deponent"}
- {gr: "πορεύεται", lemma: "πορεύομαι", en: "travels, goes, marches", pos: v, note: "deponent"}
- {gr: "ἥδεται", lemma: "ἥδομαι", en: "is pleased, enjoys", pos: v, note: "deponent"}
- {gr: "φοβεῖται", lemma: "φοβέομαι", en: "fears, is afraid (of)", pos: v, note: "deponent, contracts like ποιέω"}
- {gr: "γίγνεται", lemma: "γίγνομαι", en: "becomes, happens", pos: v, note: "deponent"}
- {gr: "βούλεται", lemma: "βούλομαι", en: "wants, wishes", pos: v, note: "deponent; + infinitive"}
# a true middle
- {gr: "παρασκευάζεται", lemma: "παρασκευάζομαι", en: "prepares (for oneself)", pos: v, note: "middle; the active παρασκευάζει = prepares (for others)"}
# active
- {gr: "καθεύδει", lemma: "καθεύδω", en: "sleeps", pos: v}
# noun, adjective
- {gr: "ὁ μοχλός, -οῦ", en: "stake, bar", pos: n, gender: m}
- {gr: "μακρός, -ά, -όν", en: "long, tall", pos: adj}
# adverbs
- {gr: "πάλιν", en: "again, back", pos: adv}
- {gr: "ἔπειτα", en: "then, next", pos: adv}
- {gr: "ἔτι", en: "still, yet", pos: adv}
```

### Reading — "Ὁ οἶνος"

```yaml
# block: reading
title: "Ὁ οἶνος"
lines:
  - {n: 1, gr: "ἑσπέρα πάλιν ἐστίν· ὁ Κύκλωψ ἐκ τοῦ ἀγροῦ εἰς τὸ ἄντρον ἔρχεται.", en: "It is evening again. The Cyclops comes from the field into the cave."}
  - {n: 2, gr: "ὁ δὲ Ὀδυσσεὺς δέχεται αὐτὸν καὶ λέγει· «δέχου τὸν οἶνον, ὦ Κύκλωψ.»", en: "Odysseus welcomes him and says: “Receive the wine, Cyclops.”"}
  - {n: 3, gr: "ὁ Κύκλωψ πίνει καὶ ἥδεται· πάλιν πίνει καὶ πολὺν οἶνον πίνει.", en: "The Cyclops drinks and is pleased. He drinks again, and drinks a lot of wine."}
  - {n: 4, gr: "ἔπειτα καθεύδει.", en: "Then he sleeps."}
  - {n: 5, gr: "οἱ δὲ ἑταῖροι τὸν μοχλὸν παρασκευάζονται.", en: "The companions prepare the stake (for themselves)."}
  - {n: 6, gr: "ὁ μοχλὸς μακρός ἐστι καὶ ἰσχυρός.", en: "The stake is long and strong."}
  - {n: 7, gr: "οἱ ἑταῖροι φοβοῦνται, ἀλλὰ μάχονται.", en: "The companions are afraid, but they fight."}
  - {n: 8, gr: "ἀλλ᾽ ὁ Κύκλωψ ἔτι καθεύδει.", en: "But the Cyclops is still asleep."}
```

### Word Study

```yaml
# block: word_study
items:
  - {word: "symposium", parts: "σύν + πίνω (from the root 'drink')", a: "a 'drinking together'; a drinking party; a conference"}
  - {word: "hedonism", parts: "ἥδομαι", a: "the pursuit of pleasure"}
  - {word: "metropolis", parts: "μήτηρ + πόλις ('city')", a: "'mother city'"}
```

### Grammar

**1. Voice.** A verb has a **voice**: in the **active**, the subject does the action (λύει, *he looses*). In the **middle**, the subject acts on or for itself or is closely involved (λύεται, *he looses for himself*). The **passive** (subject is acted on) shares its present-tense forms with the middle; you will meet it in Module 2.

**2. Middle endings** (present): **-ομαι, -ῃ (-ει), -εται, -όμεθα, -εσθε, -ονται**; command **-ου, -εσθε**; infinitive **-εσθαι**.

| | ἔρχομαι (come, go) | παρασκευάζομαι (prepare) | φοβέομαι (fear) |
|---|---|---|---|
| 1st sg. | ἔρχομαι | παρασκευάζομαι | φοβοῦμαι |
| 2nd sg. | ἔρχῃ | παρασκευάζῃ | φοβεῖ |
| 3rd sg. | ἔρχεται | παρασκευάζεται | φοβεῖται |
| 1st pl. | ἐρχόμεθα | παρασκευαζόμεθα | φοβούμεθα |
| 2nd pl. | ἔρχεσθε | παρασκευάζεσθε | φοβεῖσθε |
| 3rd pl. | ἔρχονται | παρασκευάζονται | φοβοῦνται |
| Command sg./pl. | ἔρχου, ἔρχεσθε | παρασκευάζου, παρασκευάζεσθε | φοβοῦ, φοβεῖσθε |
| Infinitive | ἔρχεσθαι | παρασκευάζεσθαι | φοβεῖσθαι |

**3. Three kinds of middle.**

| Kind | Idea | Example |
|---|---|---|
| Reflexive | acts on itself | (rare in the present; learn as vocabulary) |
| For oneself | acts for its own benefit | παρασκευάζεται τὸν μοχλόν *he prepares the stake for himself* |
| **Deponent** | only middle forms, active meaning | ἔρχεται, δέχεται, μάχεται, πορεύεται, ἥδεται, φοβεῖται, γίγνεται, βούλεται |

Learn deponents by the **-ομαι form**: ἔρχομαι *I come*, not "ἔρχω".

**4. Uses of the dative** (reviewed and extended).

| Use | Example |
|---|---|
| Indirect object (to, for) | λέγει τοῖς ἑταίροις |
| Place where (with ἐν) | ἐν τῷ ἄντρῳ |
| Accompaniment (with σύν) | σὺν τοῖς ἑταίροις |
| Means or instrument | τῷ μοχλῷ *with the stake* |
| After some verbs | μάχεται τοῖς ἀνθρώποις *he fights the men* |

**5. Elision.** A short vowel at the end of a word (α, ε, ι, ο) may be dropped before a word that starts with a vowel; an apostrophe marks it. ἀλλά + ὁ → **ἀλλ᾽ ὁ**; δέ + ἐκεῖ → **δ᾽ ἐκεῖ**; ἀπό + αὐτῶν → **ἀπ᾽ αὐτῶν**. Before a rough breathing the consonant softens to its aspirated partner: ἀπό + ἡμῶν → **ἀφ᾽ ἡμῶν**. Not every word elides, but ἀλλά, δέ and most prepositions do.

```yaml
# block: paradigms
- {id: m1l5-verb-erchomai, kind: verb, voice: middle, lemma: "ἔρχομαι", stem: "ἐρχ-", cells: {"1sg": "ἔρχομαι", "2sg": "ἔρχῃ", "3sg": "ἔρχεται", "1pl": "ἐρχόμεθα", "2pl": "ἔρχεσθε", "3pl": "ἔρχονται", "imp2sg": "ἔρχου", "imp2pl": "ἔρχεσθε", "inf": "ἔρχεσθαι"}}
- {id: m1l5-verb-paraskeuazomai, kind: verb, voice: middle, lemma: "παρασκευάζομαι", stem: "παρασκευαζ-", cells: {"1sg": "παρασκευάζομαι", "2sg": "παρασκευάζῃ", "3sg": "παρασκευάζεται", "1pl": "παρασκευαζόμεθα", "2pl": "παρασκευάζεσθε", "3pl": "παρασκευάζονται", "imp2sg": "παρασκευάζου", "imp2pl": "παρασκευάζεσθε", "inf": "παρασκευάζεσθαι"}}
- {id: m1l5-verb-phobeomai, kind: verb, voice: middle, lemma: "φοβέομαι", stem: "φοβε-", cells: {"1sg": "φοβοῦμαι", "2sg": "φοβεῖ", "3sg": "φοβεῖται", "1pl": "φοβούμεθα", "2pl": "φοβεῖσθε", "3pl": "φοβοῦνται", "imp2sg": "φοβοῦ", "imp2pl": "φοβεῖσθε", "inf": "φοβεῖσθαι"}}
```

### Exercises

```yaml
# block: exercises
- id: m1l5-ex1
  type: match
  generate_from: vocab
- id: m1l5-ex2
  type: conjugate
  title: "Middle and deponent verbs"
  paradigm: [m1l5-verb-erchomai, m1l5-verb-paraskeuazomai, m1l5-verb-phobeomai]
- id: m1l5-ex3
  type: parse
  title: "Person, number, voice"
  items:
    - {gr: "ἔρχεσθε", answer: {person: 2, number: pl, voice: "middle/deponent", mood: indicative}, accept_alt: ["imperative"]}
    - {gr: "μάχονται", answer: {person: 3, number: pl, voice: "middle/deponent"}}
    - {gr: "δέχου", answer: {person: 2, number: sg, voice: "middle/deponent", mood: imperative}}
    - {gr: "πορεύεται", answer: {person: 3, number: sg, voice: "middle/deponent"}}
    - {gr: "βούλῃ", answer: {person: 2, number: sg, voice: "middle/deponent"}}
    - {gr: "ἐρχόμεθα", answer: {person: 1, number: pl, voice: "middle/deponent"}}
- id: m1l5-ex4
  type: translate_gr_en
  items:
    - {gr: "ὁ Κύκλωψ εἰς τὸ ἄντρον ἔρχεται.", model: "The Cyclops comes into the cave."}
    - {gr: "οἱ ἑταῖροι τὸν οἶνον δέχονται.", model: "The companions receive the wine."}
    - {gr: "μάχονται οἱ ἄνθρωποι.", model: "The men fight."}
    - {gr: "πορεύου πρὸς τὸν οἶκον, ὦ φίλε.", model: "Go to the house, friend."}
    - {gr: "ἡμεῖς τὸν μοχλὸν παρασκευαζόμεθα.", model: "We prepare the stake for ourselves."}
    - {gr: "ὁ Κύκλωψ ἔτι καθεύδει.", model: "The Cyclops is still sleeping."}
- id: m1l5-ex5
  type: translate_en_gr
  items:
    - {en: "The companions come into the cave.", accepted: ["οἱ ἑταῖροι εἰς τὸ ἄντρον ἔρχονται."], order: free}
    - {en: "I receive the gift.", accepted: ["τὸ δῶρον δέχομαι.", "ἐγὼ τὸ δῶρον δέχομαι."], order: free}
    - {en: "You (sg.) fight well.", accepted: ["καλῶς μάχῃ.", "σὺ καλῶς μάχῃ."], order: free}
    - {en: "Go into the cave, friends!", accepted: ["πορεύεσθε εἰς τὸ ἄντρον, ὦ φίλοι.", "ἔρχεσθε εἰς τὸ ἄντρον, ὦ φίλοι."], order: free}
- id: m1l5-ex6
  type: mcq
  title: "Which use of the dative?"
  options_shared: ["indirect object", "place", "accompaniment", "means"]
  items:
    - {q: "λέγει τοῖς ἑταίροις.", a: 0}
    - {q: "ἐν τῷ ἄντρῳ μένουσιν.", a: 1}
    - {q: "σὺν τοῖς ἑταίροις πορεύεται.", a: 2}
    - {q: "τῷ μοχλῷ μάχονται.", a: 3}
- id: m1l5-ex7
  type: translate_en_gr
  title: "Restore the elided word"
  grading: strict
  items:
    - {prompt: "ἀλλ᾽ ὁ Κύκλωψ → write the full word before ὁ", accepted: ["ἀλλά"]}
    - {prompt: "δ᾽ ἐκεῖ → write the full word", accepted: ["δέ"]}
    - {prompt: "ἀπ᾽ αὐτῶν → write the full preposition", accepted: ["ἀπό"]}
    - {prompt: "ἀφ᾽ ἡμῶν → write the full preposition", accepted: ["ἀπό"]}
- id: m1l5-ex8
  type: word_study
  items_from: word_study
- id: m1l5-ex9
  type: comprehension
  items:
    - {q: "How does Odysseus make the Cyclops sleepy?", a: "He gives him a lot of strong wine to drink.", must_include: ["wine"]}
    - {q: "What do the companions prepare?", a: "a long, strong stake", must_include: ["stake"]}
    - {q: "How do the companions feel?", a: "They are afraid but ready to fight.", must_include: ["afraid"]}
```

### Greek Wisdom

```yaml
# block: wisdom
text: "μέτρον ἄριστον."
gloss: {"μέτρον": "measure, moderation", "ἄριστον": "best"}
en: "Moderation is best."
attribution: "Attributed to Cleobulus of Lindos, one of the Seven Sages"
```

### Biblical Greek corner

```yaml
# block: nt
ref: "Luke 7:50 (part)"
text: "πορεύου εἰς εἰρήνην."
gloss: {"εἰρήνη": "peace (1st declension, fem.)"}
en: "Go in peace."
note: "Find the middle (deponent) command. Which preposition? Which case follows it?"
mounce_chapters: "Ch. 18 (middle/passive) — further reading"
source_text: "SBLGNT / Westcott–Hort"
```

### Culture note

```yaml
# block: culture
title: "Wine and water"
text: >
  Greeks almost always drank wine mixed with water, often in a large bowl called a krater, and a
  banquet where everyone drank it undiluted was considered wild. In the poem Odysseus's wine, a gift
  from a priest named Maron, is so strong that it is normally mixed with twenty parts of water. A
  Cyclops who has never learned the customs of civilised drinking has no chance.
```

### Mastery
Strict accents; 80% on ex2, ex3, ex5.

---

## Lesson 6 — "Nobody" (Οὖτις)

```yaml
# block: meta
id: m1-l6
title: "Nobody"
greek_title: "Οὖτις"
est_minutes: 100
story_context: >
  The Cyclops asks the name of the man who gave him such good wine. Odysseus answers "Nobody." The
  giant promises Nobody a "gift": he will be eaten last. Then he sleeps, the stake is heated, and the
  men drive it into the Cyclops's one eye. When the other Cyclopes come to see what is wrong, the
  trick works perfectly.
odyssey_ref: "Od. 9.360–414 (approx.)"
caption:
  gr: "ὁ μοχλὸς ἐν τῷ πυρί ἐστιν."
  en: "The stake is in the fire."
grammar_focus: ["3rd declension (consonant stems)", "reflexive pronouns", "τίς and τις", "οὐδείς", "substantive adjectives"]
athenaze_ref: "Ch. 7"
mounce_ref: "Ch. 10, 11, 13"
```

### Vocabulary

```yaml
# block: vocab
# third declension nouns (nominative, genitive)
- {gr: "ὁ ἀνήρ, ἀνδρός", en: "man (male), husband", pos: n, gender: m}
- {gr: "ὁ πατήρ, πατρός", en: "father", pos: n, gender: m, note: "vocative πάτερ"}
- {gr: "ἡ μήτηρ, μητρός", en: "mother", pos: n, gender: f}
- {gr: "ὁ / ἡ παῖς, παιδός", en: "child, boy, girl; slave", pos: n, gender: "m/f"}
- {gr: "ἡ νύξ, νυκτός", en: "night", pos: n, gender: f}
- {gr: "τὸ ὄνομα, ὀνόματος", en: "name", pos: n, gender: n}
- {gr: "τὸ πῦρ, πυρός", en: "fire", pos: n, gender: n}
- {gr: "ἡ χείρ, χειρός", en: "hand", pos: n, gender: f}
- {gr: "ἡ ναῦς, νεώς", en: "ship", pos: n, gender: f, note: "irregular; compare τὸ πλοῖον"}
- {gr: "ὁ Κύκλωψ, Κύκλωπος", en: "the Cyclops", pos: n, gender: m}
- {gr: "ὁ Ὀδυσσεύς, Ὀδυσσέως", en: "Odysseus", pos: n, gender: m}
- {gr: "ὁ Ποσειδῶν, Ποσειδῶνος", en: "Poseidon", pos: n, gender: m}
- {gr: "ὁ ὀφθαλμός, -οῦ", en: "eye", pos: n, gender: m}
# verbs
- {gr: "βλάπτει", lemma: "βλάπτω", en: "harms, hurts", pos: v}
- {gr: "ἐμβάλλει", lemma: "ἐμβάλλω", en: "throws in, thrusts in", pos: v}
- {gr: "θερμαίνει", lemma: "θερμαίνω", en: "heats, warms", pos: v}
# pronouns
- {gr: "τίς, τί", en: "who? what? (adjective: which? what?). τί also = why?", pos: pron}
- {gr: "τις, τι", en: "someone, something; a certain (enclitic)", pos: pron}
- {gr: "οὐδείς, οὐδεμία, οὐδέν", en: "no one, nothing; no (adjective)", pos: pron}
- {gr: "ἐμαυτόν, σεαυτόν, ἑαυτόν", en: "myself, yourself, himself/herself/itself", pos: pron}
# adverbs
- {gr: "πρῶτον", en: "first", pos: adv}
- {gr: "ὕστατον", en: "last", pos: adv}
- {gr: "εὐθύς", en: "at once, immediately", pos: adv}
- {gr: "οὕτως", en: "thus, in this way, so", pos: adv}
```

### Reading — "Οὖτις"

```yaml
# block: reading
title: "Οὖτις"
lines:
  - {n: 1,  gr: "ὁ Κύκλωψ ἔτι πίνει καὶ ἥδεται.", en: "The Cyclops is still drinking and is pleased."}
  - {n: 2,  gr: "ὁ Κύκλωψ τὸν ξένον ἐρωτᾷ· «τί ὄνομα ἔχεις, ὦ ξένε;»", en: "The Cyclops asks the stranger: “What name do you have, stranger?”"}
  - {n: 3,  gr: "ὁ δὲ Ὀδυσσεὺς λέγει· «Οὖτις ἐγώ εἰμι· ἡ μήτηρ καὶ ὁ πατὴρ Οὖτιν καλοῦσιν ἐμέ.»", en: "Odysseus says: “I am Nobody. My mother and father call me Nobody.”"}
  - {n: 4,  gr: "ὁ Κύκλωψ· «τοὺς ἄλλους ἑταίρους πρῶτον ἐσθίω, τὸν δὲ Οὖτιν ὕστατον.»", en: "The Cyclops: “I will eat the other companions first, but Nobody last.”"}
  - {n: 5,  gr: "εὐθὺς δὲ καθεύδει.", en: "At once he sleeps."}
  - {n: 6,  gr: "ὁ Ὀδυσσεὺς καὶ οἱ ἑταῖροι τὸν μοχλὸν ἐν τῷ πυρὶ θερμαίνουσιν.", en: "Odysseus and the companions heat the stake in the fire."}
  - {n: 7,  gr: "ἔπειτα εἰς τὸν ὀφθαλμὸν τοῦ Κύκλωπος ἐμβάλλουσιν αὐτόν.", en: "Then they thrust it into the Cyclops's eye."}
  - {n: 8,  gr: "ὁ Κύκλωψ μέγα βοᾷ· «ὦ φίλοι, Οὖτίς με βλάπτει!»", en: "The Cyclops shouts loudly: “Friends, Nobody is hurting me!”", gloss: {"μέγα": "loudly (neuter accusative used as an adverb)"}}
  - {n: 9,  gr: "οἱ ἄλλοι Κύκλωπες ἀκούουσι καὶ λέγουσιν· «τί βοᾷς, ὦ φίλε; οὐδείς σε βλάπτει.»", en: "The other Cyclopes hear and say: “Why are you shouting, friend? No one is hurting you.”"}
  - {n: 10, gr: "οὕτως οὐδὲν ποιοῦσιν· ὁ δὲ Ὀδυσσεὺς γελᾷ.", en: "So they do nothing, but Odysseus laughs."}
```

### Word Study

```yaml
# block: word_study
items:
  - {word: "patriarch / paternal", parts: "πατήρ", a: "ruler of the family; fatherly"}
  - {word: "android", parts: "ἀνήρ (stem ἀνδρ-) + -ειδής ('looking like')", a: "a robot with human form"}
  - {word: "pyre / pyrotechnics", parts: "πῦρ", a: "a fire; skill with fire"}
  - {word: "anonymous / synonym", parts: "ὄνομα with ἀν- ('without') / σύν ('together')", a: "without a name; same name (meaning)"}
  - {word: "pedagogue", parts: "παῖς (stem παιδ-) + ἄγω ('lead')", a: "one who leads a child; a teacher"}
  - {word: "nautical", parts: "ναῦς", a: "to do with ships"}
```

### Grammar

**1. Third declension.** Nouns of the 3rd declension have stems ending in a consonant. **Find the stem from the genitive singular** by removing -ος (νυκτ-ός → stem **νυκτ-**), then add the endings:

| | Singular | Plural |
|---|---|---|
| Nom. | (various) | -ες (neut. -α) |
| Gen. | -ος | -ων |
| Dat. | -ι | -σι(ν) |
| Acc. | -α (neut.: = nom.) | -ας (neut. -α) |

| | ὁ ἀνήρ | ἡ νύξ | ὁ παῖς | ὁ Κύκλωψ | τὸ ὄνομα |
|---|---|---|---|---|---|
| stem | ἀνδρ- | νυκτ- | παιδ- | Κυκλωπ- | ὀνοματ- |
| Nom. sg. | ἀνήρ | νύξ | παῖς | Κύκλωψ | ὄνομα |
| Gen. sg. | ἀνδρός | νυκτός | παιδός | Κύκλωπος | ὀνόματος |
| Dat. sg. | ἀνδρί | νυκτί | παιδί | Κύκλωπι | ὀνόματι |
| Acc. sg. | ἄνδρα | νύκτα | παῖδα | Κύκλωπα | ὄνομα |
| Nom. pl. | ἄνδρες | νύκτες | παῖδες | Κύκλωπες | ὀνόματα |
| Gen. pl. | ἀνδρῶν | νυκτῶν | παίδων | Κυκλώπων | ὀνομάτων |
| Dat. pl. | ἀνδράσι(ν) | νυξί(ν) | παισί(ν) | Κύκλωψι(ν) | ὀνόμασι(ν) |
| Acc. pl. | ἄνδρας | νύκτας | παῖδας | Κύκλωπας | ὀνόματα |

* **Sound changes.** A stop + σ makes a new letter: κτ+σ → **ξ** (νυξί), π+σ → **ψ** (Κύκλωψι), τ/δ before σ disappear (παισί, ὀνόμασι).
* **A few nouns to learn as they are:** ὁ πατήρ, πατρός, πατρί, πατέρα (voc. πάτερ); ἡ μήτηρ, μητρός, μητρί, μητέρα; ἡ χείρ, χειρός, χειρί, χεῖρα; τὸ πῦρ, πυρός, πυρί; ἡ ναῦς, νεώς, νηΐ, ναῦν.
* **Names in -εύς and -ών:** Ὀδυσσεύς, Ὀδυσσέως, Ὀδυσσεῖ, Ὀδυσσέα (voc. Ὀδυσσεῦ); Ποσειδῶν, Ποσειδῶνος, Ποσειδῶνι, Ποσειδῶνα (voc. Πόσειδον).
* Learn the **accent** with each word; monosyllables such as παῖς and νύξ put the accent on the ending in the genitive and dative.

**2. Reflexive pronouns** point back to the subject: **ἐμαυτόν** (myself), **σεαυτόν** (yourself), **ἑαυτόν** (himself, herself, itself); plural **ἡμᾶς αὐτούς, ὑμᾶς αὐτούς, ἑαυτούς**. ὁ ἀνὴρ ἑαυτὸν οὐ φιλεῖ. *The man does not love himself.*

**3. τίς and τις.**

| | Interrogative (who? what?) | Indefinite (someone, a certain) |
|---|---|---|
| Nom. m./f. | τίς | τις |
| Nom. n. | τί | τι |
| Gen. | τίνος | τινός |
| Dat. | τίνι | τινί |
| Acc. m./f. | τίνα | τινά |
| Nom. pl. | τίνες | τινές |

The interrogative **always keeps its acute on the first syllable** and begins a question: τίς ἐστιν; *Who is it?* The indefinite is an **enclitic**: ἄνθρωπός τις *a certain man*. τί βοᾷς; *Why do you shout?* (τί also means *why*).

**4. οὐδείς, οὐδεμία, οὐδέν** *no one, nothing, no*: m. οὐδείς, οὐδενός, οὐδενί, οὐδένα; f. οὐδεμία, οὐδεμιᾶς, οὐδεμιᾷ, οὐδεμίαν; n. οὐδέν. οὐδεὶς ἄνθρωπος *no man*. Compare Greek μηδείς for commands and infinitives.

**5. Adjectives as nouns.** An adjective with an article can stand alone: **οἱ ἄλλοι** *the others*, **οἱ ἰσχυροί** *the strong (men)*, **τὰ καλά** *fine things*. Gender and number tell you what to supply.

```yaml
# block: paradigms
- id: m1l6-noun-aner
  kind: noun
  lemma: "ἀνήρ"
  gender: m
  stem: "ἀνδρ-"
  cells: {nom_sg: "ὁ ἀνήρ", gen_sg: "τοῦ ἀνδρός", dat_sg: "τῷ ἀνδρί", acc_sg: "τὸν ἄνδρα",
          nom_pl: "οἱ ἄνδρες", gen_pl: "τῶν ἀνδρῶν", dat_pl: "τοῖς ἀνδράσι(ν)", acc_pl: "τοὺς ἄνδρας"}
- id: m1l6-noun-nyx
  kind: noun
  lemma: "νύξ"
  gender: f
  stem: "νυκτ-"
  cells: {nom_sg: "ἡ νύξ", gen_sg: "τῆς νυκτός", dat_sg: "τῇ νυκτί", acc_sg: "τὴν νύκτα",
          nom_pl: "αἱ νύκτες", gen_pl: "τῶν νυκτῶν", dat_pl: "ταῖς νυξί(ν)", acc_pl: "τὰς νύκτας"}
- id: m1l6-noun-pais
  kind: noun
  lemma: "παῖς"
  gender: m
  stem: "παιδ-"
  cells: {nom_sg: "ὁ παῖς", gen_sg: "τοῦ παιδός", dat_sg: "τῷ παιδί", acc_sg: "τὸν παῖδα",
          nom_pl: "οἱ παῖδες", gen_pl: "τῶν παίδων", dat_pl: "τοῖς παισί(ν)", acc_pl: "τοὺς παῖδας"}
- id: m1l6-noun-kyklops
  kind: noun
  lemma: "Κύκλωψ"
  gender: m
  stem: "Κυκλωπ-"
  cells: {nom_sg: "ὁ Κύκλωψ", gen_sg: "τοῦ Κύκλωπος", dat_sg: "τῷ Κύκλωπι", acc_sg: "τὸν Κύκλωπα",
          nom_pl: "οἱ Κύκλωπες", gen_pl: "τῶν Κυκλώπων", dat_pl: "τοῖς Κύκλωψι(ν)", acc_pl: "τοὺς Κύκλωπας"}
- id: m1l6-noun-onoma
  kind: noun
  lemma: "ὄνομα"
  gender: n
  stem: "ὀνοματ-"
  cells: {nom_sg: "τὸ ὄνομα", gen_sg: "τοῦ ὀνόματος", dat_sg: "τῷ ὀνόματι", acc_sg: "τὸ ὄνομα",
          nom_pl: "τὰ ὀνόματα", gen_pl: "τῶν ὀνομάτων", dat_pl: "τοῖς ὀνόμασι(ν)", acc_pl: "τὰ ὀνόματα"}
```

### Exercises

```yaml
# block: exercises
- id: m1l6-ex1
  type: match
  generate_from: vocab
- id: m1l6-ex2
  type: decline
  title: "Third-declension nouns"
  paradigm: [m1l6-noun-aner, m1l6-noun-nyx, m1l6-noun-pais, m1l6-noun-kyklops, m1l6-noun-onoma]
- id: m1l6-ex3
  type: stem_id
  title: "Find the stem from the genitive"
  items:
    - {form: "ἀνήρ, ἀνδρός", stem: "ἀνδρ-"}
    - {form: "νύξ, νυκτός", stem: "νυκτ-"}
    - {form: "ὄνομα, ὀνόματος", stem: "ὀνοματ-"}
    - {form: "παῖς, παιδός", stem: "παιδ-"}
    - {form: "πῦρ, πυρός", stem: "πυρ-"}
    - {form: "Κύκλωψ, Κύκλωπος", stem: "Κυκλωπ-"}
    - {form: "πατήρ, πατρός", stem: "πατρ-"}
- id: m1l6-ex4
  type: translate_gr_en
  items:
    - {gr: "ὁ Κύκλωψ τὸν ἄνδρα ἐρωτᾷ· «τί ὄνομα ἔχεις;»", model: "The Cyclops asks the man: “What name do you have?”"}
    - {gr: "οὐδεὶς ἄνθρωπος τὸν Κύκλωπα βλάπτει.", model: "No man harms the Cyclops."}
    - {gr: "ὁ παῖς τῷ πατρὶ τὸ πῦρ φέρει.", model: "The boy brings the fire to his father."}
    - {gr: "ὁ ἀνὴρ ἑαυτὸν οὐ φιλεῖ.", model: "The man does not love himself."}
    - {gr: "τίς σε βλάπτει;", model: "Who is hurting you?"}
    - {gr: "ἡ μήτηρ καὶ ὁ πατὴρ Οὖτιν καλοῦσιν ἐμέ.", model: "My mother and father call me Nobody."}
- id: m1l6-ex5
  type: translate_en_gr
  items:
    - {en: "The Cyclops sees the ship.", accepted: ["ὁ Κύκλωψ τὴν ναῦν ὁρᾷ."], order: free}
    - {en: "No one is in the cave.", accepted: ["οὐδεὶς ἐν τῷ ἄντρῳ ἐστίν."], order: free}
    - {en: "The father calls the boy.", accepted: ["ὁ πατὴρ καλεῖ τὸν παῖδα."], order: free}
    - {en: "Who are you? (singular)", accepted: ["τίς εἶ;"], order: fixed}
    - {en: "I harm no one.", accepted: ["οὐδένα βλάπτω."], order: free}
- id: m1l6-ex6
  type: mcq
  title: "τίς or τις?"
  items:
    - {q: "τίς ἐστιν;", options: ["Who is it?", "Someone is."], a: 0}
    - {q: "ἄνθρωπός τις μένει.", options: ["Which man waits?", "A certain man waits."], a: 1}
    - {q: "τί ποιεῖς;", options: ["What are you doing?", "You do something."], a: 0}
    - {q: "ἀκούουσί τινα.", options: ["They hear someone.", "Whom do they hear?"], a: 0}
- id: m1l6-ex7
  type: fill_blank
  title: "Reflexive pronouns"
  items:
    - {q: "ἐγὼ ___ οὐ φιλῶ. (myself)", options: ["ἐμαυτόν", "σεαυτόν", "ἑαυτόν"], a: 0}
    - {q: "σὺ ___ οὐ φιλεῖς. (yourself)", options: ["ἐμαυτόν", "σεαυτόν", "ἑαυτόν"], a: 1}
    - {q: "ὁ Κύκλωψ ___ οὐ βλέπει. (himself)", options: ["ἐμαυτόν", "σεαυτόν", "ἑαυτόν"], a: 2}
- id: m1l6-ex8
  type: comprehension
  title: "The joke"
  items:
    - {q: "Why does Odysseus say his name is Nobody?", a: "So the other Cyclopes will think that no one is hurting Polyphemus.", must_include: ["no one"]}
    - {q: "What does the Cyclops promise Nobody?", a: "He will eat him last.", must_include: ["last"]}
    - {q: "What do the other Cyclopes do after the Cyclops shouts?", a: "They do nothing.", must_include: ["nothing"]}
- id: m1l6-ex9
  type: word_study
  items_from: word_study
- id: m1l6-ex10
  type: comprehension
  title: "Homer in his own words"
  items:
    - {q: "Using the glosses, translate Od. 9.408.", a: "Friends, Nobody is killing me by trickery or by force.", must_include: ["Nobody", "force"]}
```

### Homer Window

```yaml
# block: homer
ref: "Od. 9.366–367 and 9.408"
source: "Perseus Digital Library (verify licence and attribution before publishing)"
lines:
  - {n: 366, gr: "Οὖτις ἐμοί γ᾽ ὄνομα· Οὖτιν δέ με κικλήσκουσι"}
  - {n: 367, gr: "μήτηρ ἠδὲ πατὴρ ἠδ᾽ ἄλλοι πάντες ἑταῖροι."}
  - {n: 408, gr: "ὦ φίλοι, Οὖτίς με κτείνει δόλῳ οὐδὲ βίηφιν."}
gloss: {"ἐμοί γ᾽": "(to) me, at least", "κικλήσκουσι": "= καλοῦσι, call", "ἠδέ": "and", "ἠδ᾽": "and", "πάντες": "all", "κτείνει": "kills", "δόλῳ": "by trickery", "οὐδέ": "nor", "βίηφιν": "by force (a Homeric form)"}
en: "'Nobody is my name; Nobody they call me, mother and father and all my other companions.' … 'Friends, Nobody is killing me by trickery and not by force.'"
task: "Find the words you already know. How is the Homeric line different from our version in the reading?"
```

### Biblical Greek corner

```yaml
# block: nt
ref: "Mark 10:19 (part)"
text: "τίμα τὸν πατέρα σου καὶ τὴν μητέρα."
gloss: {"τίμα": "honour! (command of τιμάω, Lesson 4)", "πατέρα": "father (accusative)", "μητέρα": "mother (accusative)"}
en: "Honour your father and your mother."
note: "Identify the two third-declension accusative singulars, and the pronoun that shows possession."
mounce_chapters: "Ch. 10 (third declension) — further reading"
source_text: "SBLGNT / Westcott–Hort"
```

### Culture note

```yaml
# block: culture
title: "The best joke in the Odyssey"
text: >
  The word Οὖτις looks like a name, but it is almost identical to οὔ τις, "no one". When the other
  Cyclopes shout through the cave door to ask who is hurting Polyphemus, they hear the answer "Nobody",
  which in Greek can mean both "a man called Nobody" and "no one". Odysseus also puns on the Greek word
  μῆτις, "cunning", which sounds like μή τις, "not anyone". The audience must have loved the idea of a hero
  who beats a giant with a trick of language.
```

### Mastery
80% on ex2, ex3, ex5; read the 10 lines aloud.

---

## Lesson 7 — Under the Sheep (Ὑπὸ τοῖς προβάτοις)

```yaml
# block: meta
id: m1-l7
title: "Under the Sheep"
greek_title: "Ὑπὸ τοῖς προβάτοις"
est_minutes: 100
story_context: >
  The blind Cyclops lets his sheep out in the morning, running his hands over their backs to be sure no man
  leaves with them. Odysseus ties his men under the rams and clings under the biggest ram himself.
  Once he is safe on the ship, he cannot resist shouting his real name. The Cyclops calls on his father
  Poseidon. This module ends there; the next begins with Poseidon's anger.
odyssey_ref: "Od. 9.425–542 (approx.)"
caption:
  gr: "ὁ Ὀδυσσεὺς ὑπὸ τῷ κριῷ κρύπτει ἑαυτόν."
  en: "Odysseus hides himself under the ram."
grammar_focus: ["numbers 1–10", "prepositions with ὑπό and ἐπί", "Homeric Greek vs Attic"]
athenaze_ref: "Ch. 8 (numbers); review"
mounce_ref: "Ch. 8; review"
```

### Vocabulary

```yaml
# block: vocab
- {gr: "καθίζει", lemma: "καθίζω", en: "sits (down), seats", pos: v}
- {gr: "ἐξάγει", lemma: "ἐξάγω", en: "leads out", pos: v}
- {gr: "ψηλαφᾷ", lemma: "ψηλαφάω", en: "feels, gropes", pos: v, note: "contract -αω"}
- {gr: "κρύπτει", lemma: "κρύπτω", en: "hides", pos: v}
- {gr: "κολάζει", lemma: "κολάζω", en: "punishes", pos: v}
- {gr: "ὁ κριός, -οῦ", en: "ram", pos: n, gender: m}
- {gr: "τυφλός, -ή, -όν", en: "blind", pos: adj}
- {gr: "ὑπό + dat.", en: "under (where something is)", pos: prep}
- {gr: "ἐπί + dat.", en: "on, at, upon", pos: prep}
# numbers
- {gr: "εἷς, μία, ἕν", en: "one", pos: num}
- {gr: "τρεῖς, τρία", en: "three", pos: num}
- {gr: "τέτταρες, τέτταρα", en: "four", pos: num}
- {gr: "πέντε", en: "five", pos: num}
- {gr: "ἕξ", en: "six", pos: num}
- {gr: "ἑπτά", en: "seven", pos: num}
- {gr: "ὀκτώ", en: "eight", pos: num}
- {gr: "ἐννέα", en: "nine", pos: num}
- {gr: "δέκα", en: "ten", pos: num}
```

### Reading — "Ὑπὸ τοῖς προβάτοις"

```yaml
# block: reading
title: "Ὑπὸ τοῖς προβάτοις"
lines:
  - {n: 1,  gr: "ἡμέρα ἐστίν. ὁ Κύκλωψ τυφλός ἐστι καὶ ἐπὶ τῇ θύρᾳ καθίζει.", en: "It is day. The Cyclops is blind and sits at the door."}
  - {n: 2,  gr: "τὰ πρόβατα ἐκ τοῦ ἄντρου ἐξάγει καὶ τῇ χειρὶ ψηλαφᾷ αὐτά.", en: "He lets the sheep out of the cave and feels them with his hand."}
  - {n: 3,  gr: "ὁ δὲ Ὀδυσσεὺς κριὸν μέγαν ὁρᾷ.", en: "But Odysseus sees a big ram."}
  - {n: 4,  gr: "τοὺς ἑταίρους ὑπὸ τοῖς κριοῖς κρύπτει, ἑαυτὸν δὲ ὑπὸ τῷ μεγάλῳ κριῷ.", en: "He hides the companions under the rams, and himself under the big ram.", gloss: {"μεγάλῳ": "big (dative singular; the adjective agrees with κριῷ)", "κριοῖς": "dative plural of κριός"}}
  - {n: 5,  gr: "ὁ Κύκλωψ τοὺς κριοὺς ψηλαφᾷ, ἀλλ᾽ οὐ ψηλαφᾷ τοὺς ἀνθρώπους ὑπ᾽ αὐτοῖς.", en: "The Cyclops feels the rams but does not feel the men under them."}
  - {n: 6,  gr: "οὕτως οἱ ἑταῖροι ἐκ τοῦ ἄντρου ἐκβαίνουσιν.", en: "In this way the companions go out of the cave."}
  - {n: 7,  gr: "ἔπειτα εἰς τὸ πλοῖον σπεύδουσι καὶ ἀπὸ τῆς νήσου ἄγουσι τὸ πλοῖον.", en: "Then they hurry to the ship and steer it away from the island."}
  - {n: 8,  gr: "ὁ Ὀδυσσεὺς ἀπὸ τοῦ πλοίου βοᾷ· «ὦ Κύκλωψ, οὐκ Οὖτίς εἰμι, ἀλλ᾽ Ὀδυσσεύς.»", en: "Odysseus shouts from the ship: “Cyclops, I am not Nobody, but Odysseus!”"}
  - {n: 9,  gr: "ὁ δὲ Κύκλωψ τὸν πατέρα καλεῖ, τὸν Ποσειδῶνα· «ἄκουε, ὦ πάτερ· κόλαζε τὸν Ὀδυσσέα.»", en: "The Cyclops calls his father, Poseidon: “Listen, father; punish Odysseus.”"}
  - {n: 10, gr: "ὁ δὲ Ποσειδῶν ἀκούει.", en: "And Poseidon hears."}
```

### Grammar

**1. Numbers 1–10.** Learn these as vocabulary. The first four decline.

| | m. | f. | n. |
|---|---|---|---|
| **one**, nom. | εἷς | μία | ἕν |
| gen. | ἑνός | μιᾶς | ἑνός |
| dat. | ἑνί | μιᾷ | ἑνί |
| acc. | ἕνα | μίαν | ἕν |

* **two:** δύο for all genders (gen./dat. δυοῖν).
* **three:** nom. τρεῖς (m./f.), τρία (n.); gen. τριῶν; dat. τρισί(ν); acc. τρεῖς (m./f.), τρία (n.).
* **four:** nom. τέτταρες (m./f.), τέτταρα (n.); gen. τεττάρων; dat. τέτταρσι(ν); acc. τέτταρας (m./f.), τέτταρα (n.).

5 πέντε, 6 ἕξ, 7 ἑπτά, 8 ὀκτώ, 9 ἐννέα, 10 δέκα do not change. The numbers agree with their noun: τρεῖς ἄνδρες, μία ναῦς.

**2. ὑπό and ἐπί with the dative.** ὑπὸ τῷ κριῷ *under the ram*; ἐπὶ τῇ θύρᾳ *at the door*. Both prepositions can take other cases with different meanings (Module 2). **Always learn a preposition together with its case.**

| Preposition | + gen. | + dat. | + acc. |
|---|---|---|---|
| ἐν | | in, on | |
| εἰς | | | into, to |
| ἐκ / ἐξ | out of | | |
| ἀπό | from, away from | | |
| σύν | | with | |
| πρός | | | to, toward |
| ὑπό | (Module 2) | under (at rest) | (Module 2) |
| ἐπί | (Module 2) | on, at | (Module 2) |

**3. Review chart: the three declensions at a glance.** The site's Reference page builds this chart from all `paradigms` of Lessons 2, 3 and 6. Add a link here.

**4. From Attic to Homer.** The poet's Greek is the older Epic dialect. The most important differences you will see in the lines you read:

| Homer | Attic | Note |
|---|---|---|
| μευ | μου | older genitive of ἐγώ |
| ἀνθρώποισι, δόλοισιν | ἀνθρώποις, δόλοις | dative plural in -οισι(ν) |
| ὁ, ἡ, τό used as "he, she, it" | the article | Homer often has no article, or uses it as a pronoun |
| Ὀδυσεύς, Ὀδυσσῆα | Ὀδυσσεύς, Ὀδυσσέα | spelling varies to fit the metre |
| -φιν (βίηφιν) | -ᾳ | an old instrumental/locative ending |
| **hexameter** | prose | six rhythmic units per line; read aloud |

```yaml
# block: paradigms
- {id: m1l7-numbers, kind: list, items: [["εἷς, μία, ἕν", "1"], ["δύο", "2"], ["τρεῖς, τρία", "3"], ["τέτταρες, τέτταρα", "4"], ["πέντε", "5"], ["ἕξ", "6"], ["ἑπτά", "7"], ["ὀκτώ", "8"], ["ἐννέα", "9"], ["δέκα", "10"]]}
```

### Exercises

```yaml
# block: exercises
- id: m1l7-ex1
  type: match
  title: "Numbers"
  pairs: [["εἷς", "1"], ["δύο", "2"], ["τρεῖς", "3"], ["τέτταρες", "4"], ["πέντε", "5"], ["ἕξ", "6"], ["ἑπτά", "7"], ["ὀκτώ", "8"], ["ἐννέα", "9"], ["δέκα", "10"]]
- id: m1l7-ex2
  type: translate_gr_en
  items:
    - {gr: "ὁ τυφλὸς Κύκλωψ ἐπὶ τῇ θύρᾳ καθίζει.", model: "The blind Cyclops sits at the door."}
    - {gr: "οἱ ἄνθρωποι ὑπὸ τοῖς προβάτοις κρύπτουσιν ἑαυτούς.", model: "The men hide themselves under the sheep."}
    - {gr: "τρεῖς ἑταίρους ὁρῶ.", model: "I see three companions."}
    - {gr: "ὁ Ὀδυσσεὺς ἐκ τοῦ ἄντρου ἐκβαίνει καὶ πρὸς τὸ πλοῖον πορεύεται.", model: "Odysseus goes out of the cave and travels to the ship."}
    - {gr: "τί ποιεῖς, ὦ Κύκλωψ; οὐδένα ὁρᾷς.", model: "What are you doing, Cyclops? You see no one."}
    - {gr: "ἀλλ᾽ ὁ Ποσειδῶν τὸν Ὀδυσσέα οὐ φιλεῖ.", model: "But Poseidon does not like Odysseus."}
- id: m1l7-ex3
  type: translate_en_gr
  items:
    - {en: "The Cyclops feels the ram.", accepted: ["ὁ Κύκλωψ τὸν κριὸν ψηλαφᾷ."], order: free}
    - {en: "Poseidon sees the Cyclops.", accepted: ["ὁ Ποσειδῶν τὸν Κύκλωπα βλέπει."], order: free}
    - {en: "The companions hurry out of the cave to the ship.", accepted: ["οἱ ἑταῖροι ἐκ τοῦ ἄντρου πρὸς τὸ πλοῖον σπεύδουσιν.", "οἱ ἑταῖροι ἐκ τοῦ ἄντρου πρὸς τὸ πλοῖον σπεύδουσι."], order: free}
- id: m1l7-ex4
  type: match
  title: "Homer and Attic"
  pairs: [["μευ", "μου"], ["ἀνθρώποισι", "ἀνθρώποις"], ["εἴμ᾽", "εἰμί"], ["ἠδέ", "καί"]]
- id: m1l7-ex5
  type: comprehension
  items:
    - {q: "How does the Cyclops try to stop the men from escaping?", a: "He feels the backs of the sheep as they leave.", must_include: ["sheep"]}
    - {q: "Where does Odysseus hide?", a: "Under the big ram.", must_include: ["ram"]}
    - {q: "What mistake does Odysseus make at the end?", a: "He shouts his real name.", must_include: ["name"]}
    - {q: "Who does the Cyclops ask for help?", a: "His father Poseidon.", must_include: ["Poseidon"]}
- id: m1l7-ex6
  type: capstone
  title: "Read the whole story at sight"
  instructions: "The site compiles the readings of Lessons 1–7 into one continuous text (headings removed, lines unnumbered, glosses hidden). The learner reads it aloud once, then answers 8 comprehension questions generated from the story outline below."
  compile_from: [m1-l1, m1-l2, m1-l3, m1-l4, m1-l5, m1-l6, m1-l7]
  outline_questions:
    - "Where does Odysseus first find the cheeses?"
    - "Why does Odysseus order the companions to stay?"
    - "What does the Cyclops do when he sees the strangers?"
    - "What does Odysseus bring the Cyclops to drink?"
    - "What name does Odysseus give?"
    - "What do the companions do with the stake?"
    - "What do the other Cyclopes say when Polyphemus cries out?"
    - "How do the men escape from the cave?"
```

### Homer Window

```yaml
# block: homer
ref: "Od. 9.1 and 9.39"
source: "Perseus Digital Library (verify licence and attribution before publishing)"
lines:
  - {n: 1,  gr: "Τὸν δ᾽ ἀπαμειβόμενος προσέφη πολύμητις Ὀδυσσεύς·"}
  - {n: 39, gr: "Ἰλιόθεν με φέρων ἄνεμος Κικόνεσσι πέλασσεν,"}
gloss: {"τόν": "him (the article used as a pronoun)", "δ᾽": "and", "ἀπαμειβόμενος": "answering", "προσέφη": "addressed, spoke to", "πολύμητις": "of many plans, resourceful", "Ἰλιόθεν": "from Ilium (Troy)", "με": "me", "φέρων": "carrying", "ἄνεμος": "wind", "Κικόνεσσι": "to the Cicones", "πέλασσεν": "brought near"}
en: "And answering him, resourceful Odysseus said: … The wind carried me from Ilium and brought me to the Cicones."
task: "Which words are close to words you already know? Where does Homer use the article differently from Attic?"
```

### Biblical Greek corner

```yaml
# block: nt
ref: "Galatians 3:20 (part)"
text: "ὁ δὲ θεὸς εἷς ἐστιν."
gloss: {"εἷς": "one"}
en: "But God is one."
note: "Which word is the number? Why is the article on θεός?"
mounce_chapters: "Ch. 8 (εἰμί) — further reading"
source_text: "SBLGNT / Westcott–Hort"
```

### Culture note

```yaml
# block: culture
title: "Poseidon's grudge"
text: >
  Polyphemus is the son of Poseidon, the god of the sea. Odysseus could have escaped quietly, but he
  could not resist shouting his real name to the blind giant. Polyphemus prays that Odysseus will either
  never reach home, or reach it late, alone, on someone else's ship, and find trouble waiting. Poseidon
  hears. The next module starts in the middle of that revenge, as Odysseus tries to leave an island
  where a goddess is holding him.
```

### Mastery
80% on ex2, ex3; capstone read-aloud completed; Module test passed.

---

## Module 1 test

```yaml
# block: test
id: m1-test
title: "Module 1 test"
pass_mark: 0.8
instructions: "Accents required. Use the keyboard or the Beta-Code shortcuts."
items:
  - {type: mcq, q: "ὁ Κύκλωψ τὸν λίθον φέρει. Which word is the subject?", options: ["ὁ Κύκλωψ", "τὸν λίθον", "φέρει"], a: 0}
  - {type: parse, gr: "τοῖς ἑταίροις", answer: {case: dat, number: pl, gender: m}}
  - {type: parse, gr: "τῶν ναυτῶν", answer: {case: gen, number: pl, gender: m}}
  - {type: parse, gr: "ἐστέ", answer: {person: 2, number: pl, lemma: "εἰμί"}}
  - {type: translate_gr_en, gr: "ὁ Κύκλωψ οὐ φιλεῖ τοὺς ξένους.", model: "The Cyclops does not like the strangers."}
  - {type: translate_gr_en, gr: "οἱ ἑταῖροι ἐν τῷ ἄντρῳ μένουσιν.", model: "The companions stay in the cave."}
  - {type: translate_gr_en, gr: "ἐγὼ τὸν οἶνον φέρω, σὺ δὲ τὸν μοχλὸν παρασκευάζῃ.", model: "I bring the wine, but you prepare the stake (for yourself)."}
  - {type: translate_gr_en, gr: "τί βοᾷς, ὦ φίλε; οὐδείς σε βλάπτει.", model: "Why are you shouting, friend? No one is hurting you."}
  - {type: translate_en_gr, en: "The companions see the cave.", accepted: ["οἱ ἑταῖροι τὸ ἄντρον ὁρῶσιν.", "οἱ ἑταῖροι τὸ ἄντρον ὁρῶσι."], order: free}
  - {type: translate_en_gr, en: "The Cyclops comes into the cave.", accepted: ["ὁ Κύκλωψ εἰς τὸ ἄντρον ἔρχεται."], order: free}
  - {type: translate_en_gr, en: "Odysseus himself hides himself.", accepted: ["αὐτὸς ὁ Ὀδυσσεὺς ἑαυτὸν κρύπτει.", "ὁ Ὀδυσσεὺς αὐτὸς ἑαυτὸν κρύπτει."], order: free}
  - {type: stem_id, form: "νυκτός", stem: "νυκτ-", ending: "-ος"}
  - {type: fill_blank, q: "ὁ ἑταῖρος βλέπει ___ θύραν.", options: ["τὸν", "τὴν", "τό"], a: 1}
  - {type: mcq, q: "ἄνθρωπός τις: what does τις mean?", options: ["who?", "a certain / some"], a: 1}
  - {type: mcq, q: "ὁ καλὸς οἶνος means …", options: ["the fine wine", "the wine is fine"], a: 0}
  - {type: mcq, q: "μάχονται is …", options: ["active", "middle (deponent)"], a: 1}
  - {type: translate_gr_en, gr: "τρεῖς ἑταῖροι ὑπὸ τῷ κριῷ εἰσιν.", model: "Three companions are under the ram."}
  - {type: comprehension, q: "Why does the trick with the name 'Nobody' work?", a: "The other Cyclopes hear that 'no one' is hurting Polyphemus, so they do not help.", must_include: ["no one"]}
```

---

## 9. QA checklist and open items

### 9.0 Checks already run on this draft
* All 72 YAML blocks parse.
* Unicode NFC; no Latin look-alike letters inside Greek words.
* Accent lint over every Greek sentence (accent position, circumflex/acute length rules, grave before a following word, enclitic behaviour). Remaining hits are known false positives.
* Vocabulary coverage: every word in each reading is either in that lesson's or an earlier lesson's vocabulary or grammar, glossed under the line, or a regular inflection of a taught word.

**Not checked** (needs a person who reads Greek): idiom and naturalness of the sentences; vowel length of α/ι/υ in the accent rules; every Homer and New Testament line against the chosen open edition; the approximate Odyssey line ranges.

### 9.1 Content QA (before public release)
1. **Human proofreading of all Greek** by someone who reads Attic Greek: spelling, accents, breathings, agreement, idiom. This spec's Greek was composed for it; treat it as a first draft.
2. **Mechanical lint** (the agent should implement this and run it in CI):
   * all Greek strings are NFC; no Latin look-alike letters inside Greek words; only characters from the Greek and Greek Extended blocks, plus punctuation;
   * every word has at most one accent (enclitic sequences excepted), the accent is within the last three syllables, and a circumflex is on one of the last two;
   * final sigma only at word end;
   * every accepted answer in the exercises passes the same lint.
3. **Vocabulary coverage report.** For each reading line, list tokens whose lemma is not in the cumulative vocabulary of the current and earlier lessons, nor in that line's `gloss`. Expected result: zero, except named proper nouns.
4. **Answer-key spot check:** an independent reviewer grades 20 random items per lesson.
5. **Homer and New Testament quotations:** fetch from the chosen open edition, compare character by character, record edition and licence on the page.
6. **Images:** each image has a row in `assets.yaml` (title, source URL, licence, credit, date accessed).

```yaml
# block: assets-template
- id: m1-l1-image
  file: "images/m1-l1.jpg"
  title: ""
  source_url: ""
  licence: ""        # e.g. "Public domain (ancient work); photograph CC0"
  credit: ""
  accessed: ""
```

### 9.2 Accessibility and UX QA
* All interactive controls keyboard-operable; screen-reader labels with `lang="grc"` on Greek.
* The Greek keyboard works on touch devices and does not trap focus.
* The text-size control reaches at least 200% without horizontal scrolling.
* Dark mode keeps accents visible (check the thin marks).

### 9.3 Open items for the owner
1. **Pronunciation and audio.** The spec teaches restored classical Attic. If you prefer an Erasmian or Koine scheme for the Biblical corners, say so and the transliteration fields change.
2. **Audio recordings.** No audio is included. Options: recruit a reader; or ship with transliteration only.
3. **Licence for the site's own content.** Suggested CC BY-SA 4.0; decide before launch.
4. **How strictly to grade accents.** Currently optional in Lessons 0–3 and strict from Lesson 4.
5. **Whether to add a hand-writing page** (Athenaze has one) with stroke diagrams drawn from scratch.

---

## 10. Appendix: Modules 2 and 3 (outline only)

*Line ranges are approximate; verify before use.*

### Module 2 — Calypso and the Raft (Odyssey 5)

| Lesson | Story beat | Odyssey (approx.) | New grammar |
|---|---|---|---|
| 8 | The gods' council; Hermes is sent | 5.1–147 | imperfect (past progressive) |
| 9 | Calypso and Odysseus on the shore | 5.148–227 | aorist active (1st/2nd aorist) |
| 10 | Building the raft | 5.228–261 | aorist middle; augment |
| 11 | Sailing from Ogygia | 5.262–281 | participles (present active) |
| 12 | Poseidon's storm | 5.282–332 | participles (aorist); genitive absolute (preview) |
| 13 | Ino/Leucothea and the veil | 5.333–353 | imperatives and prohibitions (review) |
| 14 | Landing at Scheria | 5.382–493 | passive; review and capstone |

### Module 3 — Nausicaa (Odyssey 6)

| Lesson | Story beat | Odyssey (approx.) | New grammar |
|---|---|---|---|
| 15 | Athena's dream | 6.1–47 | purpose clauses; ἵνα |
| 16 | The laundry trip | 6.48–98 | comparatives and superlatives |
| 17 | The ball game; Odysseus wakes | 6.99–145 | relative clauses |
| 18 | Odysseus's polite speech | 6.146–197 | polite requests; optative of wish (recognition) |
| 19 | Nausicaa's directions | 6.198–331 | indirect statement and questions |
| 20 | Review and capstone | Book 6 | – |

Each of these lessons uses the same page template, schemas, and QA as Module 1, adds a short Homer Window, and keeps the one-verse New Testament corner.
