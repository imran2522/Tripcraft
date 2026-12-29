import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { formatDate } from "@/lib/format";
import { resolveGuideSourceDetails } from "@/lib/db/guideSources";
import { getSharedItinerary } from "@/lib/db/sharedTrip";
import { SITE_NAME } from "@/lib/site";
import SourceChips, {
  CategoryLabel,
  SourceNote,
} from "@/components/SourceChips";
import styles from "./share.module.css";

export const instant = false;

type SharedPageProps = {
  params: Promise<{ slug: string }>;
};

function getDescription(cities: string[], dayCount: number): string {
  const destinations = cities.join(", ");
  return `${dayCount}-day itinerary for ${destinations}, with thoughtful ideas for sights, food, and local experiences.`;
}

export async function generateMetadata({
  params,
}: SharedPageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const robots =
    slug === "example-istanbul-3-days"
      ? undefined
      : { index: false, follow: false };
  const shared = await getSharedItinerary(slug);

  if (!shared) {
    return {
      title: "Itinerary not found",
      description: `This shared ${SITE_NAME} itinerary is unavailable.`,
      ...(robots ? { robots } : {}),
    };
  }

  const description = getDescription(
    shared.trip.brief.cities,
    shared.days.length,
  );

  return {
    title: shared.trip.title,
    description,
    ...(robots ? { robots } : {}),
    openGraph: {
      title: shared.trip.title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: shared.trip.title,
      description,
    },
  };
}

export default async function SharedTripPage({
  params,
}: SharedPageProps) {
  await connection();
  const { slug } = await params;
  const shared = await getSharedItinerary(slug);

  if (!shared) {
    notFound();
  }

  const { trip, days, destinationNames, guideSources } = shared;
  const hasResolvedSources = days.some((day) =>
    day.items.some(
      (item) =>
        resolveGuideSourceDetails(
          guideSources,
          day.destinationId,
          item.sourceChunkIds,
        ).length > 0,
    ),
  );

  return (
    <main className={styles.page}>
      <section className={styles.intro}>
        <span className={styles.kicker}>A TRIPCRAFT ITINERARY</span>
        <h1>{trip.title}</h1>
        <p className={styles.summary}>
          {trip.brief.cities.join(", ")}
          {" · "}
          {formatDate(trip.brief.startDate)} – {formatDate(trip.brief.endDate)}
        </p>
        <p className={styles.description}>
          A thoughtful itinerary to help you find your own rhythm along the way.
        </p>
      </section>

      {trip.expiresAt && (
        <aside className={styles.temporaryBanner}>
          This demo trip is temporary. Sign in to save trips and edit them with chat.
        </aside>
      )}

      <section className={styles.itinerary} aria-label="Trip itinerary">
        {hasResolvedSources && <SourceNote />}
        {days.length === 0 ? (
          <p className={styles.empty}>This itinerary doesn&apos;t have any days yet.</p>
        ) : (
          days.map((day) => (
            <article className={styles.day} key={day.dayNumber}>
              <div className={styles.dayAside}>
                <span className={styles.dayNumber}>
                  DAY {String(day.dayNumber).padStart(2, "0")}
                </span>
                <time dateTime={day.date.toISOString()}>
                  {formatDate(day.date)}
                </time>
              </div>
              <div className={styles.dayContent}>
                <span className={styles.city}>
                  {destinationNames.get(day.destinationId.toHexString()) ??
                    trip.brief.cities[0] ??
                    "Destination"}
                </span>
                <h2>{day.title}</h2>
                <ul className={styles.activities}>
                  {day.items.map((item, index) => (
                    <li
                      className={styles.activity}
                      key={`${day.dayNumber}-${item.name}-${index}`}
                    >
                      {item.time && (
                        <time className={styles.activityTime}>
                          {item.time}
                        </time>
                      )}
                      <div>
                        <h3>
                          <CategoryLabel category={item.category} />
                          {item.name}
                        </h3>
                        <p>{item.description}</p>
                        <SourceChips
                          sources={resolveGuideSourceDetails(
                            guideSources,
                            day.destinationId,
                            item.sourceChunkIds,
                          )}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))
        )}
      </section>

    </main>
  );
}
