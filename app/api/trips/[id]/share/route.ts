import { randomBytes } from "node:crypto";
import { MongoServerError, ObjectId } from "mongodb";
import { z } from "zod";

import { auth } from "@/auth";
import { getTrips } from "@/lib/mongodb";

const requestSchema = z.strictObject({
  enabled: z.boolean(),
  regenerate: z.boolean().optional(),
});

function isShareSlugDuplicate(error: unknown): boolean {
  return (
    error instanceof MongoServerError &&
    error.code === 11000 &&
    error.keyPattern?.["share.slug"] === 1
  );
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const sessionUser = (await auth())?.user;
  if (!sessionUser?.id) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return Response.json({ error: "Trip not found." }, { status: 404 });
  }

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
      { error: "Invalid share settings.", issues: parsedRequest.error.issues },
      { status: 400 },
    );
  }

  const tripId = new ObjectId(id);
  const trips = await getTrips();
  const trip = await trips.findOne({ _id: tripId, ownerId: sessionUser.id });
  if (!trip) {
    return Response.json({ error: "Trip not found." }, { status: 404 });
  }
  if (trip.status !== "generated") {
    return Response.json(
      { error: "Only generated trips can be shared." },
      { status: 409 },
    );
  }

  const { enabled, regenerate } = parsedRequest.data;
  const now = new Date();
  const filter = {
    _id: tripId,
    ownerId: sessionUser.id,
    status: "generated" as const,
  };
  let matched = false;

  if (!enabled) {
    const result = await trips.updateOne(filter, {
      $set: { "share.enabled": false, updatedAt: now },
    });
    matched = result.matchedCount === 1;
  } else if (!trip.share.enabled || !trip.share.slug || regenerate) {
    let updated = false;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const slug = randomBytes(9).toString("base64url");
      try {
        const result = await trips.updateOne(filter, {
          $set: {
            "share.enabled": true,
            "share.slug": slug,
            updatedAt: now,
          },
        });
        if (result.matchedCount !== 1) {
          return Response.json(
            { error: "Trip is no longer available for sharing." },
            { status: 409 },
          );
        }
        updated = true;
        break;
      } catch (error) {
        if (!isShareSlugDuplicate(error)) {
          throw error;
        }
        if (attempt === 1) {
          return Response.json(
            { error: "Unable to create a unique share link. Try again." },
            { status: 409 },
          );
        }
      }
    }

    if (!updated) {
      throw new Error("Unable to update trip sharing state.");
    }
    matched = true;
  } else {
    const result = await trips.updateOne(filter, {
      $set: { "share.enabled": true, updatedAt: now },
    });
    matched = result.matchedCount === 1;
  }

  if (!matched) {
    return Response.json(
      { error: "Trip is no longer available for sharing." },
      { status: 409 },
    );
  }

  const updatedTrip = await trips.findOne(
    { _id: tripId, ownerId: sessionUser.id },
    { projection: { _id: 1, share: 1 } },
  );
  if (!updatedTrip) {
    return Response.json({ error: "Trip not found." }, { status: 404 });
  }

  return Response.json({ share: updatedTrip.share });
}
