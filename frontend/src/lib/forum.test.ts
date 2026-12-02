import { describe, expect, it } from "vitest";
import { initial, plural } from "./forum";

describe("avatar initial", () => {
  it("is always a Greek capital", () => {
    expect(initial("Moroni")).toBe("Μ");
    expect(initial("Theo")).toBe("Θ");
    expect(initial("philip")).toBe("Φ");
    expect(initial("Christina")).toBe("Χ");
    expect(initial("Ágata")).toBe("Α");
    expect(initial("Walter")).toBe("Ω");
    expect(initial("Ὀδυσσεύς")).toBe("Ο");
    expect(initial("  ")).toBe("Ω");
    expect(initial("42")).toBe("Ω");
  });
});

describe("plural", () => {
  it("handles -y words", () => {
    expect(plural(2, "reply")).toBe("2 replies");
    expect(plural(1, "reply")).toBe("1 reply");
    expect(plural(3, "view")).toBe("3 views");
    expect(plural(2, "day")).toBe("2 days");
  });
});
