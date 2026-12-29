import { describe, expect, it } from "vitest";

import { citySlug } from "@/lib/rag/citySlug";

describe("citySlug", () => {
  it("normalizes spaces to hyphens", () => {
    expect(citySlug("New York City")).toBe("new-york-city");
  });

  it("preserves and normalizes accented letters", () => {
    expect(citySlug("São Paulo")).toBe("são-paulo");
  });

  it("replaces punctuation with hyphens", () => {
    expect(citySlug("St. John's!")).toBe("st-john-s");
  });

  it("returns an empty slug when there are no letters or numbers", () => {
    expect(citySlug(" -!? ")).toBe("");
  });
});
