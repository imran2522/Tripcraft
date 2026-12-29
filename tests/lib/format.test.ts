import { describe, expect, it } from "vitest";

import { formatDate, getTripDayCount } from "@/lib/format";

describe("formatDate", () => {
  it("formats a UTC date independently of the local timezone", () => {
    expect(formatDate(new Date("2025-01-01T00:30:00+02:00"))).toBe(
      "December 31, 2024",
    );
  });
});

describe("getTripDayCount", () => {
  it("counts a same-day trip as one day", () => {
    expect(
      getTripDayCount(
        new Date("2025-05-10T00:00:00Z"),
        new Date("2025-05-10T23:59:59Z"),
      ),
    ).toBe(1);
  });

  it("counts calendar days across a month boundary", () => {
    expect(
      getTripDayCount(
        new Date("2025-01-31T12:00:00Z"),
        new Date("2025-02-01T12:00:00Z"),
      ),
    ).toBe(2);
  });

  it("counts calendar days across a year boundary", () => {
    expect(
      getTripDayCount(
        new Date("2025-12-31T12:00:00Z"),
        new Date("2026-01-01T12:00:00Z"),
      ),
    ).toBe(2);
  });
});
