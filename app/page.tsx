import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import TripPlannerForm from "@/components/TripPlannerForm";
import { getSharedItinerary } from "@/lib/db/sharedTrip";
import { SITE_NAME } from "@/lib/site";
import styles from "./page.module.css";

const exampleSlug = "example-istanbul-3-days";

async function ExampleItineraryPreview() {
  "use cache";
  cacheLife("max");

  let shared: Awaited<ReturnType<typeof getSharedItinerary>>;
  try {
    shared = await getSharedItinerary(exampleSlug);
  } catch {
    return null;
  }

  if (!shared) {
    return null;
  }

  const activities = shared.days
    .flatMap((day) => day.items)
    .slice(0, 3);
  const cities = shared.trip.brief.cities;

  return (
    <section
      className={styles.heroVisual}
      aria-label={`${shared.trip.title} example itinerary preview`}
    >
      <div className={styles.sun} aria-hidden="true" />
      <article className={styles.postcard}>
        <div className={styles.postcardBody}>
          <div className={styles.postcardTopline}>
            <span>EXAMPLE ITINERARY</span>
            <span>{shared.days.length} DAYS</span>
          </div>
          <h2>{shared.trip.title}</h2>
          <p>{cities.join(" · ")}</p>
          <div className={styles.previewDivider} />
          {activities.map((item, index) => (
            <div
              className={styles.previewDay}
              key={`${item.name}-${index}`}
            >
              <span className={styles.previewTime}>
                {item.time || <span aria-hidden="true">•</span>}
              </span>
              <strong>{item.name}</strong>
            </div>
          ))}
          <Link className={styles.previewLink} href={`/share/${exampleSlug}`}>
            See the full itinerary <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </article>
    </section>
  );
}

function ExamplePreviewSkeleton() {
  return (
    <div className={styles.heroVisual} aria-hidden="true">
      <div className={styles.sun} />
      <div className={styles.previewSkeleton}>
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}><span className={styles.sparkle} aria-hidden="true">✳</span>A little more wonder, a lot less planning</div>
          <h1>Your next trip<br />starts <span>with a feeling.</span></h1>
          <p>Tell us what you love. We&apos;ll turn it into a thoughtful, day-by-day trip that feels like yours.</p>
          <div className={styles.heroActions}>
            <a className={styles.primaryLink} href="#plan">Plan my trip <span aria-hidden="true">↓</span></a>
            <Link className={styles.secondaryLink} href={`/share/${exampleSlug}`}>
              See a finished itinerary
            </Link>
          </div>
        </div>
        <Suspense fallback={<ExamplePreviewSkeleton />}>
          <ExampleItineraryPreview />
        </Suspense>
      </section>

      <section className={styles.promise} id="how-it-works">
        <div className={styles.promiseItem}><span className={styles.promiseIcon}>01</span><div><strong>You bring the feeling</strong><span>Tell us where, when, and what you love.</span></div></div>
        <span className={styles.promiseDivider} aria-hidden="true" />
        <div className={styles.promiseItem}><span className={styles.promiseIcon}>02</span><div><strong>We find your rhythm</strong><span>Get a day-by-day plan shaped around you.</span></div></div>
        <span className={styles.promiseDivider} aria-hidden="true" />
        <div className={styles.promiseItem}><span className={styles.promiseIcon}>03</span><div><strong>Make it your own</strong><span>Good trips leave room for a happy detour.</span></div></div>
      </section>

      <section className={styles.underHood} aria-labelledby="under-the-hood-title">
        <div className={styles.underHoodIntro}>
          <span className={styles.sectionKicker}>A LITTLE OF THE MAGIC</span>
          <h2 id="under-the-hood-title">Under the hood</h2>
          <p>
            {SITE_NAME} finds relevant destination-guide passages with Atlas
            Vector Search, then uses the configured model (Gemini by default)
            through the Vercel AI SDK to draft a structured day-by-day
            itinerary. Each activity must cite a retrieved passage, and those
            citations are checked against the passages retrieved for the trip.
            When a city has no guide in the database yet, {SITE_NAME} creates and
            stores one on demand.
          </p>
        </div>
        <ul className={styles.stackChips} aria-label="Technology stack">
          {[
            "Next.js",
            "TypeScript",
            "MongoDB Atlas Vector Search",
            "Gemini via the Vercel AI SDK",
            "Auth.js",
            "Vercel",
          ].map((technology) => (
            <li key={technology}>{technology}</li>
          ))}
        </ul>
        <a
          className={styles.sourceLink}
          href="https://github.com/imran2522/tripcraft"
          target="_blank"
          rel="noreferrer"
        >
          View source <span aria-hidden="true">↗</span>
        </a>
      </section>

      <section className={styles.plannerSection} id="plan">
        <div className={styles.sectionIntro}>
          <span className={styles.sectionKicker}>THE FUN PART STARTS HERE</span>
          <h2>Let&apos;s make a trip of it.</h2>
          <p>A few little details are all we need to get going.</p>
        </div>
        <TripPlannerForm />
      </section>

    </main>
  );
}
