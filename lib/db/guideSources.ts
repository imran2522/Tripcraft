import "server-only";

import { ObjectId } from "mongodb";
import type {
  DestinationOrigin,
  GuideChunk,
  GuideSource,
  GuideSourceDetails,
  ItineraryDay,
} from "@/lib/db/types";
import { getDestinations } from "@/lib/mongodb";

type GuideSourceDay = Pick<ItineraryDay, "destinationId" | "items">;
type DestinationGuideProjection = {
  _id: ObjectId;
  name: string;
  origin?: DestinationOrigin;
  guideChunks: Array<Pick<GuideChunk, "id" | "topic" | "text" | "title">>;
};

function destinationIdString(destinationId: ObjectId | string): string {
  if (typeof destinationId !== "string") {
    return destinationId.toHexString();
  }

  return ObjectId.isValid(destinationId)
    ? new ObjectId(destinationId).toHexString()
    : destinationId;
}

export async function getGuideSources(
  days: readonly GuideSourceDay[],
): Promise<Record<string, GuideSource>> {
  const destinationIds = [
    ...new Map(
      days.map((day) => {
        const id = destinationIdString(day.destinationId);
        return [id, ObjectId.isValid(id) ? new ObjectId(id) : null] as const;
      }),
    ).values(),
  ].filter((id): id is ObjectId => id !== null);

  if (destinationIds.length === 0) {
    return {};
  }

  const destinations = await (
    await getDestinations()
  )
    .find({ _id: { $in: destinationIds } })
    .project<DestinationGuideProjection>({
      _id: 1,
      name: 1,
      origin: 1,
      "guideChunks.id": 1,
      "guideChunks.topic": 1,
      "guideChunks.text": 1,
      "guideChunks.title": 1,
    })
    .toArray();

  return Object.fromEntries(
    destinations.flatMap((destination) =>
      destination.guideChunks.map((chunk) => [
        `${destination._id.toHexString()}:${chunk.id}`,
        {
          ...chunk,
          destinationName: destination.name,
          ...(destination.origin === undefined
            ? {}
            : { origin: destination.origin }),
        },
      ]),
    ),
  );
}

export function resolveGuideSourceDetails(
  lookup: Record<string, GuideSource>,
  destinationId: ObjectId | string,
  sourceChunkIds: readonly string[],
): GuideSourceDetails[] {
  const destinationKey = destinationIdString(destinationId);
  return sourceChunkIds.flatMap((chunkId) => {
    const source = lookup[`${destinationKey}:${chunkId}`];
    return source
      ? [
          {
            topic: source.topic,
            text: source.text,
            destinationName: source.destinationName,
            ...(source.title === undefined ? {} : { title: source.title }),
            ...(source.origin === undefined ? {} : { origin: source.origin }),
          },
        ]
      : [];
  });
}
