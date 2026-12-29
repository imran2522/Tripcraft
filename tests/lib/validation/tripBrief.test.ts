import { describe, expect, it } from "vitest";

import { tripBriefSchema } from "@/lib/validation/tripBrief";

const validBrief = {
  cities: ["Lisbon"],
  startDate: "2025-05-10",
  endDate: "2025-05-12",
  interests: ["food"],
  budget: "mid",
};

describe("tripBriefSchema", () => {
  it("requires the end date to be after the start date", () => {
    expect(
      tripBriefSchema.safeParse({
        ...validBrief,
        endDate: validBrief.startDate,
      }).success,
    ).toBe(false);
  });

  it("rejects trips longer than 31 calendar days", () => {
    expect(
      tripBriefSchema.safeParse({
        ...validBrief,
        endDate: "2025-06-10",
      }).success,
    ).toBe(false);
  });

  it("rejects an empty cities list", () => {
    expect(
      tripBriefSchema.safeParse({ ...validBrief, cities: [] }).success,
    ).toBe(false);
  });

  it("rejects an invalid budget", () => {
    expect(
      tripBriefSchema.safeParse({ ...validBrief, budget: "luxury" }).success,
    ).toBe(false);
  });
});
