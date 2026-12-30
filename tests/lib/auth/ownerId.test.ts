import { afterEach, describe, expect, it, vi } from "vitest";

import { getOwnerId } from "@/lib/auth/ownerId";
import { authCallbacks } from "@/lib/auth/callbacks";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getOwnerId", () => {
  it("is deterministic, case-insensitive, and does not expose the email", () => {
    vi.stubEnv("OWNER_ID_SECRET", "test-secret");

    const ownerId = getOwnerId("  User@example.com ");

    expect(ownerId).toBe(getOwnerId("user@example.com"));
    expect(ownerId).toMatch(/^u_[a-f0-9]{32}$/);
    expect(ownerId).not.toContain("user@example.com");
  });

  it("changes when the secret changes", () => {
    vi.stubEnv("OWNER_ID_SECRET", "first-secret");
    const firstId = getOwnerId("user@example.com");

    vi.stubEnv("OWNER_ID_SECRET", "second-secret");

    expect(getOwnerId("user@example.com")).not.toBe(firstId);
  });
});

describe("Auth.js owner callbacks", () => {
  it("sets the session user id from token.ownerId", () => {
    const session = {
      user: {
        name: "User",
        email: "user@example.com",
        image: null,
      },
      expires: "2026-12-30T00:00:00.000Z",
    };

    const result = authCallbacks.session({
      session,
      token: { ownerId: "u_123" },
    });

    expect(result.user.id).toBe("u_123");
  });

  it("leaves the session user id unset for an old token", () => {
    const session = {
      user: {
        id: "old-id",
        name: "User",
        email: "user@example.com",
        image: null,
      },
      expires: "2026-12-30T00:00:00.000Z",
    };

    const result = authCallbacks.session({ session, token: {} });

    expect(result.user.id).toBeUndefined();
  });

  it("rejects unverified and missing email profiles", () => {
    expect(
      authCallbacks.signIn({
        user: { id: "google-id" },
        profile: { email_verified: false, email: "user@example.com" },
      }),
    ).toBe(false);
    expect(
      authCallbacks.signIn({
        user: { id: "google-id" },
        profile: { email_verified: true },
      }),
    ).toBe(false);
  });

  it("sets token.ownerId from a verified profile email", () => {
    vi.stubEnv("OWNER_ID_SECRET", "test-secret");

    const token = authCallbacks.jwt({
      token: {},
      user: { id: "google-id" },
      profile: { email_verified: true, email: "User@example.com" },
    });

    expect(token.ownerId).toBe(getOwnerId("user@example.com"));
  });
});
