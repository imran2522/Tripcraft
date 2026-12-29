import { cache } from "react";
import "server-only";
import { ObjectId } from "mongodb";
import type { ItineraryDay } from "@/lib/db/types";
import { getGuideSources } from "@/lib/db/guideSources";
import { getDestinations, getItineraryDays, getTrips } from "@/lib/mongodb";

export const getSharedItinerary = cache(async (slug: string) => {
  const trip = await (await getTrips()).findOne(
    {
      "share.enabled": true,
      "share.slug": slug,
      status: "generated",
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: { $gt: new Date() } },
      ],
    },
    {
      projection: {
        _id: 1,
        title: 1,
        "brief.cities": 1,
        "brief.startDate": 1,
        "brief.endDate": 1,
        expiresAt: 1,
      },
    },
  );

  if (!trip) {
    return null;
  }

  const days = await (
    await getItineraryDays()
  )
    .find({ tripId: trip._id })
    .project<
      Pick<ItineraryDay, "dayNumber" | "date" | "destinationId" | "title" | "items">
    >({
      _id: 0,
      dayNumber: 1,
      date: 1,
      destinationId: 1,
      title: 1,
      items: 1,
    })
    .sort({ dayNumber: 1 })
    .toArray();
  const guideSources = await getGuideSources(days);

  const destinationIds = [
    ...new Set(days.map((day) => day.destinationId.toHexString())),
  ].map((id) => id);
  const destinations =
    destinationIds.length === 0
      ? []
      : await (
          await getDestinations()
        )
          .find({
            _id: {
              $in: destinationIds.map((id) => new ObjectId(id)),
            },
          })
          .project({ _id: 1, name: 1 })
          .toArray();

  return {
    trip,
    days,
    guideSources,
    destinationNames: new Map(
      destinations.map((destination) => [
        destination._id.toHexString(),
        destination.name,
      ]),
    ),
  };
});
