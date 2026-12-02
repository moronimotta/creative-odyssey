import { describe, expect, it } from "vitest";
import { search, type DictEntry } from "./Dictionary";
import data from "../../../backend/content/dictionary.json";

const entries = data as DictEntry[];
const top = (q: string) => search(entries, q)[0]?.headword;

describe("dictionary search", () => {
  it("finds Greek with or without accents", () => {
    expect(top("θεός")).toBe("θεός");
    expect(top("θεος")).toBe("θεός");
  });
  it("finds Beta Code and plain transliteration", () => {
    expect(top("qeo/s")).toBe("θεός");
    expect(top("pater")).toBe("πατήρ");
    expect(top("anthropos")).toBe("ἄνθρωπος");
  });
  it("finds by English meaning and by English derivative", () => {
    expect(top("fire")).toBe("πῦρ");
    expect(top("cathedral")).toBe("καθίζω");
    expect(search(entries, "telephone").map((e) => e.headword)).toEqual(expect.arrayContaining(["Τηλέμαχος", "φωνή"]));
  });
  it("lists everything for an empty query, and nothing for nonsense", () => {
    expect(search(entries, "")).toHaveLength(entries.length);
    expect(search(entries, "zzzzqqq")).toHaveLength(0);
  });
});
