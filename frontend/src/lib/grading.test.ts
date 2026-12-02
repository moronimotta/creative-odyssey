import { describe, expect, it } from "vitest";
import { gradeUnit, type Unit } from "./grading";

const ctx = { mode: "accents_optional" as const };

describe("gradeUnit", () => {
  it("grades English → Greek with free word order and accents optional", () => {
    const u: Unit = { kind: "en_gr", key: "0", item: { en: "The companion carries the stone.", accepted: ["ὁ ἑταῖρος φέρει τὸν λίθον."], order: "free" } };
    expect(gradeUnit(u, "τον λιθον ὁ ἑταιρος φερει", {}, ctx)?.ok).toBe(true);
    expect(gradeUnit(u, "ὁ ἑταῖρος φέρει", {}, ctx)?.ok).toBe(false);
    // Spec §6.5: accents_optional still requires breathings.
    expect(gradeUnit(u, "τον λιθον ο εταιρος φερει", {}, ctx)?.ok).toBe(false);
  });

  it("requires accents in strict mode", () => {
    const u: Unit = { kind: "en_gr", key: "0", item: { en: "x", accepted: ["τί ποιεῖτε;"], order: "fixed" } };
    expect(gradeUnit(u, "τι ποιειτε", {}, { mode: "strict" })?.ok).toBe(false);
    expect(gradeUnit(u, "τί ποιεῖτε", {}, { mode: "strict" })?.ok).toBe(true);
  });

  it("accepts alternatives in parse fields", () => {
    const u: Unit = { kind: "parse", key: "0", item: { gr: "τὸ ἄντρον", answer: { gender: "n", case: "nom/acc", number: "sg" }, accept_alt: ["nom", "acc"] } };
    expect(gradeUnit(u, { gender: "n", case: "acc", number: "sg" }, {}, ctx)).toMatchObject({ right: 3, total: 3, ok: true });
    expect(gradeUnit(u, { gender: "m", case: "nom/acc", number: "sg" }, {}, ctx)).toMatchObject({ right: 2, ok: false });
  });

  it("grades paradigm cells with or without the article, skipping the given first cell", () => {
    const u: Unit = {
      kind: "paradigm",
      key: "p",
      paradigm: { id: "p", kind: "noun", cells: { nom_sg: "ὁ ἑταῖρος", gen_sg: "τοῦ ἑταίρου", dat_sg: "τῷ ἑταίρῳ" } },
    };
    const r = gradeUnit(u, { gen_sg: "ἑταιρου", dat_sg: "τῷ ἑταῖρος" }, {}, ctx)!;
    expect(r).toMatchObject({ right: 1, total: 2 });
    expect(r.corrections).toEqual({ dat_sg: "τῷ ἑταίρῳ" });
  });

  it("grades stems ignoring hyphens", () => {
    const u: Unit = { kind: "stem", key: "0", item: { form: "φέρει", stem: "φερ-", ending: "-ει" } };
    expect(gradeUnit(u, { stem: "φερ", ending: "ει" }, {}, ctx)?.ok).toBe(true);
  });

  it("returns null for self-check items", () => {
    expect(gradeUnit({ kind: "self", key: "0", prompt: "", model: "" }, "", {}, ctx)).toBeNull();
  });
});

describe("answers typed in Portuguese", () => {
  it("accepts a name with or without accents, in either language's spelling", () => {
    const u: Unit = { kind: "exact", key: "0", item: { gr: "Ποσειδῶν", accepted: ["Posêidon", "Poseidon"] } };
    expect(gradeUnit(u, "poseidon", {}, ctx)?.ok).toBe(true);
    expect(gradeUnit(u, "Posêidon", {}, ctx)?.ok).toBe(true);
    expect(gradeUnit(u, "Netuno", {}, ctx)?.ok).toBe(false);
  });
});
