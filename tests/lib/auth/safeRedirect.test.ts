import { describe, expect, it } from "vitest";
import { safeRedirect } from "@/lib/auth/safeRedirect";

describe("safeRedirect", () => {
  it("keeps a same-origin relative path", () => {
    expect(safeRedirect("/trips")).toBe("/trips");
  });

  it.each([
    { description: "protocol-relative URL", callbackUrl: "//evil.com" },
    { description: "absolute URL", callbackUrl: "https://evil.com" },
    { description: "backslash authority", callbackUrl: "/\\evil.com" },
    { description: "empty value", callbackUrl: "" },
    { description: "missing value", callbackUrl: undefined },
  ])("falls back for $description", ({ callbackUrl }) => {
    expect(safeRedirect(callbackUrl)).toBe("/trips");
  });
});
