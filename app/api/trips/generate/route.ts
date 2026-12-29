import { NoObjectGeneratedError, TypeValidationError } from "ai";
import { createHmac, randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/auth";
import { AI_QUOTA_BUSY_MESSAGE, isRateLimitError } from "@/lib/ai/errors";
import { saveItineraryDays } from "@/lib/db/itineraryDays";
import {
  countGuestTripsCreatedToday,
  countTripsCreatedToday,
  DAILY_TRIP_LIMIT,
  GUEST_DAILY_TRIP_LIMIT,
  GUEST_GLOBAL_DAILY_LIMIT,
} from "@/lib/db/usage";
import type { Trip } from "@/lib/db/types";
import {
  clientPromise,
  getDestinations,
  getItineraryDays,
  getTrips,
} from "@/lib/mongodb";
import {
  citySlug,
  getOrCreateDestinationGuide,
} from "@/lib/rag/destinationGuides";
import { generateItinerary } from "@/lib/rag/generateItinerary";
import type { GuideContextChunk } from "@/lib/rag/retrieve";
import { tripBriefSchema } from "@/lib/validation/tripBrief";

// Retrieval and model generation both run inside this request.
export const maxDuration = 60;

const requestSchema = z.strictObject({
  brief: tripBriefSchema,
});
const EXAMPLE_ITINERARY_URL = "/share/example-istanbul-3-days";
const SIGN_IN_URL = "/api/auth/signin";

function isShortDestinationGuideError(error: unknown): boolean {
  const validationError = NoObjectGeneratedError.isInstance(error)
    ? error.cause
    : error;
  if (
    !TypeValidationError.isInstance(validationError) ||
    !(validationError.cause instanceof z.ZodError)
  ) {
    return false;
  }

  return validationError.cause.issues.some(
    (issue) =>
      issue.path[0] === "chunks" &&
      issue.path[2] === "text" &&
      issue.message === "Guide chunks must contain 30 to 120 words.",
  );
}

function getGuestKey(request: Request, date: Date): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is required to identify guest requests.");
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientIp = forwardedFor?.split(",")[0]?.trim() || "local";
  const utcDate = date.toISOString().slice(0, 10);
  return createHmac("sha256", secret)
    .update(`${clientIp}:${utcDate}`)
    .digest("hex");
}

function getCalendarDayCount(startDate: Date, endDate: Date): number {
  return (
    Math.floor(
      (Date.UTC(
        endDate.getUTCFullYear(),
        endDate.getUTCMonth(),
        endDate.getUTCDate(),
      ) -
        Date.UTC(
          startDate.getUTCFullYear(),
          startDate.getUTCMonth(),
          startDate.getUTCDate(),
        )) /
        86_400_000,
    ) + 1
  );
}

export async function POST(request: Request): Promise<Response> {
  const sessionUser = (await auth())?.user;
  const isGuest = !sessionUser?.id;

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    throw error;
  }

  const parsedRequest = requestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return Response.json(
      { error: "Invalid trip brief.", issues: parsedRequest.error.issues },
      { status: 400 },
    );
  }

  try {
    const brief = parsedRequest.data.brief;
    const now = new Date();
    const ownerId = sessionUser?.id ?? `guest:${getGuestKey(request, now)}`;
    let expiresAt: Date | undefined;

    if (isGuest) {
      const dayCount = getCalendarDayCount(brief.startDate, brief.endDate);
      if (dayCount > 4) {
        return Response.json(
          {
            error: "Demo trips can include up to 4 calendar days. Sign in to plan longer trips.",
            signInUrl: SIGN_IN_URL,
          },
          { status: 400 },
        );
      }
      if (brief.cities.length > 2) {
        return Response.json(
          {
            error: "Demo trips can include up to 2 cities. Sign in to plan any city.",
            signInUrl: SIGN_IN_URL,
          },
          { status: 400 },
        );
      }

      const guestTripsToday = await countTripsCreatedToday(ownerId, now);
      const allGuestTripsToday = await countGuestTripsCreatedToday(now);
      if (
        guestTripsToday >= GUEST_DAILY_TRIP_LIMIT ||
        allGuestTripsToday >= GUEST_GLOBAL_DAILY_LIMIT
      ) {
        return Response.json(
          {
            error:
              "Today’s demo itinerary limit has been reached. Try again tomorrow, or sign in to plan and save trips.",
            exampleUrl: EXAMPLE_ITINERARY_URL,
            signInUrl: SIGN_IN_URL,
          },
          { status: 429 },
        );
      }

      expiresAt = new Date(now.getTime() + 7 * 86_400_000);
    } else {
      const trips = await getTrips();
      const existingTrip = await trips.findOne({
        ownerId,
        "brief.cities": brief.cities,
        "brief.startDate": brief.startDate,
        "brief.endDate": brief.endDate,
        "brief.interests": brief.interests,
        "brief.budget": brief.budget,
        "brief.notes":
          brief.notes === undefined ? { $exists: false } : brief.notes,
      });

      if (existingTrip) {
        const savedDays = await (
          await getItineraryDays()
        )
          .find({ tripId: existingTrip._id, ownerId })
          .sort({ dayNumber: 1 })
          .toArray();
        if (savedDays.length === 0) {
          throw new Error(
            "The saved itinerary is incomplete and cannot be reused.",
          );
        }

        revalidatePath("/trips");
        revalidatePath(`/trips/${existingTrip._id.toHexString()}`);
        return Response.json(
          { tripId: existingTrip._id.toHexString() },
          { status: 200 },
        );
      }

      const tripsCreatedToday = await countTripsCreatedToday(ownerId, now);
      if (tripsCreatedToday >= DAILY_TRIP_LIMIT) {
        return Response.json(
          { error: "Daily trip limit reached. Try again tomorrow." },
          { status: 429 },
        );
      }
    }

    const citiesBySlug = new Map(
      brief.cities.map((city) => [citySlug(city), city]),
    );
    const citySlugs = [...citiesBySlug.keys()];
    const destinations = await (
      await getDestinations()
    )
      .find({ slug: { $in: citySlugs } })
      .project({ _id: 1, slug: 1, name: 1 })
      .toArray();
    const destinationIds = new Map(
      destinations.map(({ _id, slug }) => [slug, _id]),
    );
    const unmatchedCities = [...citiesBySlug].filter(
      ([slug]) => !destinationIds.has(slug),
    );
    if (isGuest && unmatchedCities.length > 0) {
      const availableCities = await (
        await getDestinations()
      )
        .find({})
        .project({ _id: 0, name: 1 })
        .sort({ name: 1 })
        .toArray();
      return Response.json(
        {
          error: `Demo trips are available for these cities: ${availableCities.map(({ name }) => name).join(", ")}. Sign in to unlock any city.`,
          signInUrl: SIGN_IN_URL,
        },
        { status: 400 },
      );
    }

    const additionalGuideChunks: GuideContextChunk[] = [];
    if (!isGuest) {
      for (const [slug, city] of unmatchedCities) {
        const guide = await getOrCreateDestinationGuide(city);
        destinationIds.set(slug, guide.destination._id);
        additionalGuideChunks.push(...guide.chunks);
      }
    }

    const days = await generateItinerary(brief, additionalGuideChunks);
    const dayDestinationIds = days.map(({ city }) => {
      const destinationId = destinationIds.get(citySlug(city));
      if (!destinationId) {
        throw new Error(`No destination guide found for ${city}.`);
      }

      return destinationId;
    });
    const tripId = new ObjectId();
    const shareSlug = isGuest ? randomBytes(9).toString("base64url") : undefined;
    const trip: Trip = {
      _id: tripId,
      ownerId,
      title: `${brief.cities.join(", ")} trip`,
      brief,
      destinationIds: [
        ...new Map(
          dayDestinationIds.map((destinationId) => [
            destinationId.toHexString(),
            destinationId,
          ]),
        ).values(),
      ],
      status: "generated",
      share: {
        enabled: isGuest,
        ...(shareSlug === undefined ? {} : { slug: shareSlug }),
      },
      chatHistory: [],
      createdAt: now,
      updatedAt: now,
      ...(expiresAt === undefined ? {} : { expiresAt }),
    };

    const client = await clientPromise;
    const dbSession = client.startSession();
    try {
      await dbSession.withTransaction(async () => {
        await (await getTrips()).insertOne(trip, { session: dbSession });
        await saveItineraryDays(
          tripId,
          ownerId,
          days.map((day, index) => ({
            dayNumber: day.dayNumber,
            date: new Date(
              Date.UTC(
                brief.startDate.getUTCFullYear(),
                brief.startDate.getUTCMonth(),
                brief.startDate.getUTCDate() + day.dayNumber - 1,
              ),
            ),
            destinationId: dayDestinationIds[index],
            title: day.title,
            items: day.items,
            ...(expiresAt === undefined ? {} : { expiresAt }),
          })),
          dbSession,
        );
      });
    } finally {
      await dbSession.endSession();
    }

    revalidatePath("/trips");
    revalidatePath(`/trips/${tripId.toHexString()}`);
    return Response.json(
      {
        tripId: tripId.toHexString(),
        ...(shareSlug === undefined ? {} : { shareSlug }),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Trip itinerary generation and save failed:", error);
    if (isRateLimitError(error)) {
      return Response.json({ error: AI_QUOTA_BUSY_MESSAGE }, { status: 429 });
    }
    if (isShortDestinationGuideError(error)) {
      return Response.json(
        {
          error:
            "The generated destination guide did not meet the content requirements. Each section must contain at least 30 words. Please try again.",
        },
        { status: 502 },
      );
    }

    return Response.json(
      { error: "Unable to generate and save the itinerary." },
      { status: 500 },
    );
  }
}
