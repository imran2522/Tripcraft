import { redirect } from "next/navigation";
import Link from "next/link";
import { connection } from "next/server";
import { auth } from "@/auth";
import RefreshOnVisit from "@/components/RefreshOnVisit";
import { formatDate, getTripDayCount } from "@/lib/format";
import { getTrips } from "@/lib/mongodb";
import styles from "./trips.module.css";

export const instant = false;

export default async function TripsPage() {
  await connection();
  const sessionUser = (await auth())?.user;
  if (!sessionUser?.id) {
    redirect(`/signin?callbackUrl=${encodeURIComponent("/trips")}`);
  }

  const trips = await getTrips();
  const ownerFilter = { ownerId: sessionUser.id };
  const [userTrips, tripCount] = await Promise.all([
    trips.find(ownerFilter).sort({ updatedAt: -1 }).limit(30).toArray(),
    trips.countDocuments(ownerFilter),
  ]);

  return (
    <main className={styles.page}>
      <RefreshOnVisit />
      <div className={styles.heading}>
        <span>YOUR TRIP COLLECTION</span>
        <h1>My trips</h1>
        <p className={styles.accountInfo}>
          Signed in as {sessionUser.email ?? "email unavailable"} · account …
          {sessionUser.id.slice(-6)} · {tripCount} trips
        </p>
      </div>
      {userTrips.length === 0 ? (
        <div className={styles.empty}>
          <p>No trips yet. Your first itinerary is one short brief away.</p>
          <br></br>
          <Link className={styles.newTrip} href="/#plan">Plan my trip</Link>
        </div>
      ) : (
        <div className={styles.grid}>
          {userTrips.map((trip) => (
            <Link className={styles.tripCard} href={`/trips/${trip._id.toHexString()}`} key={trip._id.toHexString()}>
              <span className={styles.tripMeta}>
                {formatDate(trip.brief.startDate)} ·{" "}
                {getTripDayCount(trip.brief.startDate, trip.brief.endDate)} days
              </span>
              <h2>{trip.title}</h2>
              <p>{trip.brief.cities.join(", ")}</p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
