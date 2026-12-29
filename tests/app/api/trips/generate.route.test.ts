import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObjectId } from "mongodb";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  countGuestTripsCreatedToday: vi.fn(),
  countTripsCreatedToday: vi.fn(),
  generateItinerary: vi.fn(),
  getDestinations: vi.fn(),
  getOrCreateDestinationGuide: vi.fn(),
  getTrips: vi.fn(),
  revalidatePath: vi.fn(),
  saveItineraryDays: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/ai/errors", () => ({
  AI_QUOTA_BUSY_MESSAGE: "AI quota busy.",
  isRateLimitError: () => false,
}));
vi.mock("@/lib/db/itineraryDays", () => ({
  saveItineraryDays: mocks.saveItineraryDays,
}));
vi.mock("@/lib/db/usage", () => ({
  countGuestTripsCreatedToday: mocks.countGuestTripsCreatedToday,
  countTripsCreatedToday: mocks.countTripsCreatedToday,
  DAILY_TRIP_LIMIT: 3,
  GUEST_DAILY_TRIP_LIMIT: 1,
  GUEST_GLOBAL_DAILY_LIMIT: 30,
}));
vi.mock("@/lib/mongodb", () => ({
  clientPromise: Promise.resolve({
    startSession: () => ({
      withTransaction: async (callback: () => Promise<void>) => callback(),
      endSession: vi.fn(),
    }),
  }),
  getDestinations: mocks.getDestinations,
  getItineraryDays: vi.fn(),
  getTrips: mocks.getTrips,
}));
vi.mock("@/lib/rag/destinationGuides", () => ({
  citySlug: (city: string) => city.toLowerCase(),
  getOrCreateDestinationGuide: mocks.getOrCreateDestinationGuide,
}));
vi.mock("@/lib/rag/generateItinerary", () => ({
  generateItinerary: mocks.generateItinerary,
}));

import { POST } from "@/app/api/trips/generate/route";

const savedTrips: Array<Record<string, unknown>> = [];
const lisbon = { _id: new ObjectId(), slug: "lisbon", name: "Lisbon" };
const destinations = [lisbon];
const tripsCollection = {
  findOne: vi.fn(async () => null),
  insertOne: vi.fn(async (trip: Record<string, unknown>) => {
    savedTrips.push(trip);
  }),
};

function request(cities = ["Lisbon"]): Request {
  return new Request("http://localhost/api/trips/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "203.0.113.8, 10.0.0.1",
    },
    body: JSON.stringify({
      brief: {
        cities,
        startDate: "2027-01-01",
        endDate: "2027-01-02",
        interests: ["Culture"],
        budget: "mid",
      },
    }),
  });
}

describe("POST /api/trips/generate guest demo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_SECRET", "test-auth-secret");
    savedTrips.length = 0;
    mocks.auth.mockResolvedValue(null);
    mocks.getTrips.mockResolvedValue(tripsCollection);
    mocks.countTripsCreatedToday.mockImplementation(
      async (ownerId: string) =>
        savedTrips.filter((trip) => trip.ownerId === ownerId).length,
    );
    mocks.countGuestTripsCreatedToday.mockImplementation(async () =>
      savedTrips.filter(
        (trip) =>
          typeof trip.ownerId === "string" &&
          trip.ownerId.startsWith("guest:"),
      ).length,
    );
    mocks.getDestinations.mockReturnValue({
      find: (filter: { slug?: { $in: string[] } }) => {
        const found = filter.slug
          ? destinations.filter((destination) =>
              filter.slug?.$in.includes(destination.slug),
            )
          : destinations;
        const cursor = {
          project: () => cursor,
          sort: () => cursor,
          toArray: async () => found,
        };
        return cursor;
      },
    });
    mocks.generateItinerary.mockResolvedValue([
      { dayNumber: 1, city: "Lisbon", title: "Day one", items: [] },
      { dayNumber: 2, city: "Lisbon", title: "Day two", items: [] },
    ]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("limits a guest's second request that UTC day and returns example/sign-in links", async () => {
    const firstResponse = await POST(request());
    const firstPayload = await firstResponse.json();
    const secondResponse = await POST(request());
    const secondPayload = await secondResponse.json();

    expect(firstResponse.status).toBe(201);
    expect(firstPayload.shareSlug).toEqual(expect.any(String));
    expect(savedTrips[0]).toMatchObject({
      status: "generated",
      share: { enabled: true, slug: firstPayload.shareSlug },
    });
    expect(savedTrips[0].ownerId).toMatch(/^guest:[a-f0-9]{64}$/);
    expect(savedTrips[0].expiresAt).toBeInstanceOf(Date);
    expect(secondResponse.status).toBe(429);
    expect(secondPayload.exampleUrl).toBe("/share/example-istanbul-3-days");
    expect(secondPayload.signInUrl).toBe("/api/auth/signin");
    expect(mocks.generateItinerary).toHaveBeenCalledTimes(1);
  });

  it("does not apply the global guest cap to signed-in users", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" } });
    mocks.countGuestTripsCreatedToday.mockResolvedValue(30);

    const response = await POST(request());
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload.tripId).toEqual(expect.any(String));
    expect(payload).not.toHaveProperty("shareSlug");
    expect(mocks.countGuestTripsCreatedToday).not.toHaveBeenCalled();
  });

  it("rejects unknown guest cities before itinerary generation or guide creation", async () => {
    const response = await POST(request(["Tokyo"]));
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.error).toContain("Lisbon");
    expect(payload.error).toContain("Sign in to unlock any city");
    expect(payload.signInUrl).toBe("/api/auth/signin");
    expect(mocks.generateItinerary).not.toHaveBeenCalled();
    expect(mocks.getOrCreateDestinationGuide).not.toHaveBeenCalled();
  });
});
