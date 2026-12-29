import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/mongodb", () => ({
  getTrips: vi.fn(),
}));

import { getUtcDayBounds } from "@/lib/db/usage";

describe("getUtcDayBounds", () => {
  it("returns the current UTC day when the time is just before midnight", () => {
    const bounds = getUtcDayBounds(new Date("2026-03-19T23:59:59.999Z"));

    expect(bounds).toEqual({
      start: new Date("2026-03-19T00:00:00.000Z"),
      end: new Date("2026-03-20T00:00:00.000Z"),
    });
  });

  it("starts a new UTC day just after midnight", () => {
    const bounds = getUtcDayBounds(new Date("2026-03-20T00:00:00.001Z"));

    expect(bounds).toEqual({
      start: new Date("2026-03-20T00:00:00.000Z"),
      end: new Date("2026-03-21T00:00:00.000Z"),
    });
  });
});
