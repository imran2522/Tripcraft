import { describe, expect, it } from "vitest";

import { createItineraryOutputSchema } from "@/lib/rag/schemas";

const schema = createItineraryOutputSchema({
  cities: ["Lisbon"],
  dayCount: 1,
  retrievedChunkIds: new Set(["lisbon-food"]),
});

const validDay = {
  dayNumber: 1,
  city: "Lisbon",
  title: "Explore Lisbon",
  items: [
    {
      name: "Try a local pastry",
      description: "Stop for a traditional pastry.",
      category: "food",
      sourceChunkIds: ["lisbon-food"],
    },
  ],
};

describe("createItineraryOutputSchema", () => {
  it("rejects citations for guide chunks that were not retrieved", () => {
    const result = schema.safeParse([
      {
        ...validDay,
        items: [{ ...validDay.items[0], sourceChunkIds: ["unknown-chunk"] }],
      },
    ]);

    expect(result.success).toBe(false);
  });

  it("rejects empty sourceChunkIds", () => {
    const result = schema.safeParse([
      {
        ...validDay,
        items: [{ ...validDay.items[0], sourceChunkIds: [] }],
      },
    ]);

    expect(result.success).toBe(false);
  });

  it("rejects a city that is not in the brief", () => {
    const result = schema.safeParse([{ ...validDay, city: "Kyoto" }]);

    expect(result.success).toBe(false);
  });

  it("accepts a valid day", () => {
    expect(schema.safeParse([validDay]).success).toBe(true);
  });
});
