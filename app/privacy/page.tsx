import type { Metadata } from "next";
import { LEGAL_LAST_UPDATED, contactEmail, contactHref } from "@/lib/site";
import styles from "@/app/legal-page.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <main className={styles.page}>
      <h1>Privacy Policy</h1>
      <p className={styles.updated}>Last updated: {LEGAL_LAST_UPDATED}</p>

      <section className={styles.section}>
        <h2>Information used and stored</h2>
        <p>
          Google sign-in provides your account name and verified email to the
          sign-in session. TripCraft uses a keyed hash of the verified email as
          the ownership ID for your account; the raw email is not used as that
          database ID. Saved trips, itinerary days, and chat history are stored
          in MongoDB Atlas. For the guest demo limit, TripCraft stores a keyed
          hash derived from your IP address and the UTC date, not the raw IP.
        </p>
      </section>

      <section className={styles.section}>
        <h2>AI and service providers</h2>
        <p>
          Trip briefs and relevant guide content may be sent to Google Gemini
          API to generate trip suggestions. Groq may be used instead if the
          service is configured to use it. The service also relies on Google
          for sign-in, MongoDB Atlas for data storage, and Vercel for hosting.
          These providers process information as needed to operate their
          services and are subject to their own privacy terms.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Use and deletion</h2>
        <p>
          We do not sell personal data or share it for advertising. To request
          deletion of your account data, contact us at{" "}
          <a href={contactHref}>{contactEmail}</a>. Guest demo records are
          temporary and expire after seven days.
        </p>
      </section>
    </main>
  );
}
