import { describe, expect, it } from "vitest";
import PT from "./pt.json";
import { translate } from "./index";

// Every t("…") / plural(…) string in the source must have a Portuguese translation.
const files = import.meta.glob(["../**/*.tsx", "../**/*.ts", "!../**/*.test.ts", "!./index.tsx"], { query: "?raw", import: "default", eager: true }) as Record<string, string>;

function extract(src: string): string[] {
  const out: string[] = [];
  // t("…") and t(`…`) with a plain literal (no ${…}); also useDocumentTitle("…")
  for (const m of src.matchAll(/\b(?:t|tr|msg|useDocumentTitle)\(\s*(["'`])((?:\\.|(?!\1).)*?)\1/g)) {
    if (m[1] === "`" && m[2].includes("${")) continue;
    if (m[2]) out.push(m[2].replace(/\\(["'`\\])/g, "$1"));
  }
  // plural(n, "one", "many") → "{n} one" / "{n} many"
  for (const m of src.matchAll(/\bplural\([^,]+,\s*"([^"]+)",\s*"([^"]+)"\)/g)) out.push(`{n} ${m[1]}`, `{n} ${m[2]}`);
  return out;
}

describe("Portuguese translations", () => {
  it("cover every string the site shows", () => {
    const missing = new Set<string>();
    for (const [file, src] of Object.entries(files)) {
      for (const s of extract(src)) if (!(s in PT)) missing.add(`${s}   (${file})`);
    }
    expect([...missing]).toEqual([]);
  });

  it("keep every {placeholder}", () => {
    const bad = Object.entries(PT as Record<string, string>).filter(([en, pt]) => {
      const vars = (x: string) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
      return vars(en) !== vars(pt);
    });
    expect(bad).toEqual([]);
  });

  it("fills in values and falls back to English", () => {
    expect(translate("pt", "Signed in as {email}", { email: "a@b.c" })).toBe("Conectado como a@b.c");
    expect(translate("pt", "Not translated yet")).toBe("Not translated yet");
    expect(translate("en", "Log in")).toBe("Log in");
  });
});
