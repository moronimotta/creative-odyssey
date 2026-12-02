import { describe, expect, it } from "vitest";
import { finalSigma, fromBeta, key, matches, stripAccents } from "./greek";

describe("fromBeta", () => {
  it.each([
    ["*)odusseu/s", "Ὀδυσσεύς"],
    ["a)/nqrwpos", "ἄνθρωπος"],
    ["tw=| e(tai/rw|", "τῷ ἑταίρῳ"],
    ["ou)k", "οὐκ"],
    ["ἀ/", "ἄ"],
  ])("%s → %s", (input, want) => {
    expect(finalSigma(fromBeta(input))).toBe(want);
  });

  it("keeps an unfinished capital prefix so the next keystroke can complete it", () => {
    expect(fromBeta("*)/")).toBe("*)/");
    expect(fromBeta("*)/a")).toBe("Ἄ");
  });

  it("leaves real Greek alone", () => {
    expect(fromBeta("ὁ Κύκλωψ")).toBe("ὁ Κύκλωψ");
  });
});

describe("matches", () => {
  it("ignores punctuation and accepts free word order", () => {
    expect(matches("τὸν λίθον ὁ ἑταῖρος φέρει", "ὁ ἑταῖρος φέρει τὸν λίθον.", { order: "free" })).toBe(true);
  });
  it("treats movable nu as optional", () => {
    expect(matches("οἱ ἑταῖροι ἐσθίουσιν τοὺς τυρούς", "οἱ ἑταῖροι ἐσθίουσι τοὺς τυρούς.")).toBe(true);
    expect(matches("φερουσιν", "φέρουσι(ν)")).toBe(true);
  });
  it("respects the grading mode", () => {
    expect(matches("ερχεσθε", "ἔρχεσθε", { mode: "strict" })).toBe(false);
    expect(matches("ἔρχεσθε", "ἔρχεσθε", { mode: "strict" })).toBe(true);
    expect(matches("τι ποιειτε;", "τί ποιεῖτε;")).toBe(true);
    expect(matches("ζευσ", "Ζεύς", { mode: "marks_optional" })).toBe(true);
  });
  it("never accepts an empty answer", () => {
    expect(matches("", "")).toBe(false);
  });
});

describe("helpers", () => {
  it("strips accents but keeps breathings", () => {
    expect(stripAccents("ἄνθρωπος")).toBe("ἀνθρωπος");
  });
  it("builds lookup keys", () => {
    expect(key("Ὀδυσσεύς,")).toBe(key("οδυσσευσ"));
  });
});
