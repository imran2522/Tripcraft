import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/mongodb", () => ({
  getDestinations: vi.fn(),
}));

import { resolveGuideSourceDetails } from "@/lib/db/guideSources";

const source = {
  id: "shared-chunk",
  topic: "food",
  text: "A guide passage.",
  destinationName: "Lisbon",
};

describe("resolveGuideSourceDetails", () => {
  it("skips source chunk ids that are not in the lookup", () => {
    const result = resolveGuideSourceDetails(
      { "destination-a:shared-chunk": source },
      "destination-a",
      ["shared-chunk", "unknown-chunk"],
    );

    expect(result).toEqual([
      {
        topic: "food",
        text: "A guide passage.",
        destinationName: "Lisbon",
      },
    ]);
  });

  it("keeps identical chunk ids scoped to their destination", () => {
    const result = resolveGuideSourceDetails(
      {
        "destination-a:shared-chunk": source,
        "destination-b:shared-chunk": {
          ...source,
          destinationName: "Kyoto",
        },
      },
      "destination-b",
      ["shared-chunk"],
    );

    expect(result).toEqual([
      {
        topic: "food",
        text: "A guide passage.",
        destinationName: "Kyoto",
      },
    ]);
  });

  it("preserves a specific passage title", () => {
    const result = resolveGuideSourceDetails(
      {
        "destination-a:shared-chunk": {
          ...source,
          title: "Breakfast and tea",
        },
      },
      "destination-a",
      ["shared-chunk"],
    );

    expect(result[0]?.title).toBe("Breakfast and tea");
  });
});
