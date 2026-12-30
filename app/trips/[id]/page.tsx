import { ObjectId } from "mongodb";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import ShareControl from "@/components/ShareControl";
import TripChatPanel, { type TripChatDay } from "@/components/TripChatPanel";
import { getGuideSources, resolveGuideSourceDetails } from "@/lib/db/guideSources";
import { formatDate, getTripDayCount } from "@/lib/format";
import { getDestinations, getItineraryDays, getTrips } from "@/lib/mongodb";
import styles from "../trips.module.css";

export const instant = false;

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const sessionUser = (await auth())?.user;
  if (!sessionUser?.id) {
    redirect(`/signin?callbackUrl=${encodeURIComponent(`/trips/${id}`)}`);
  }

  if (!ObjectId.isValid(id)) notFound();

  const tripId = new ObjectId(id);
  const trip = await (await getTrips()).findOne({
    _id: tripId,
    ownerId: sessionUser.id,
  });
  if (!trip) notFound();

  const savedDays = await (
    await getItineraryDays()
  )
    .find({ tripId, ownerId: sessionUser.id })
    .sort({ dayNumber: 1 })
    .toArray();
  const guideSources = await getGuideSources(savedDays);

  const destinations = await (
    await getDestinations()
  )
    .find({ _id: { $in: [...new Set(savedDays.map((day) => day.destinationId.toHexString()))].map((value) => new ObjectId(value)) } })
    .project({ _id: 1, name: 1 })
    .toArray();
  const destinationNames = new Map(destinations.map((destination) => [destination._id.toHexString(), destination.name]));

  const days: TripChatDay[] = savedDays.map((day) => ({
    _id: day._id.toHexString(),
    dayNumber: day.dayNumber,
    date: day.date.toISOString(),
    city: destinationNames.get(day.destinationId.toHexString()) ?? trip.brief.cities[0] ?? "Destination",
    title: day.title,
    items: day.items.map((item) => ({
      ...item,
      sources: resolveGuideSourceDetails(
        guideSources,
        day.destinationId,
        item.sourceChunkIds,
      ),
    })),
    notes: day.notes,
    updatedAt: day.updatedAt.toISOString(),
  }));

  return (
    <main className={styles.page}>
      <div className={styles.detailGrid}>
        <div className={styles.detailHeading}>
          <span className={styles.tripMeta}>
            {getTripDayCount(trip.brief.startDate, trip.brief.endDate)} days ·{" "}
            {trip.brief.cities.join(", ")}
          </span>
          <h1>{trip.title}</h1>
          <p>
            {formatDate(trip.brief.startDate)} – {formatDate(trip.brief.endDate)}
          </p>
        </div>
        {trip.status === "generated" && (
          <ShareControl
            tripId={tripId.toHexString()}
            share={trip.share}
            siteUrl={
              process.env.NEXT_PUBLIC_SITE_URL ??
              (process.env.NODE_ENV === "development"
                ? "http://localhost:3000"
                : "https://tripcraft-new.vercel.app")
            }
          />
        )}
        <TripChatPanel
          tripId={tripId.toHexString()}
          initialDays={days}
          initialChatHistory={trip.chatHistory.map(({ role, content }) => ({ role, content }))}
        />
      </div>
    </main>
  );
}
