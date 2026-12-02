import { describe, expect, it } from "vitest";
import { initial } from "./forum";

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
