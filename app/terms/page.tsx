import type { Metadata } from "next";
import { LEGAL_LAST_UPDATED, contactEmail, contactHref } from "@/lib/site";
import styles from "@/app/legal-page.module.css";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
  return (
    <main className={styles.page}>
      <h1>Terms of Service</h1>
      <p className={styles.updated}>Last updated: {LEGAL_LAST_UPDATED}</p>

      <section className={styles.section}>
        <h2>Portfolio service</h2>
        <p>
          TripCraft is a portfolio and demonstration service for planning and
          editing travel itineraries. You must use it lawfully and avoid
          submitting sensitive personal information in trip notes or chat.
        </p>
      </section>

      <section className={styles.section}>
        <h2>AI content and availability</h2>
        <p>
          AI-generated itineraries and guide information may be inaccurate,
          incomplete, or out of date. Verify important travel details
          independently; TripCraft does not provide booking or travel advice.
          The service is provided as is, without a guarantee of accuracy,
          availability, or uninterrupted operation.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Limits and contact</h2>
        <p>
          Free-tier and application limits apply and may change as provider
          quotas or service availability change. For questions about these
          terms, contact <a href={contactHref}>{contactEmail}</a>.
        </p>
      </section>
    </main>
  );
}
