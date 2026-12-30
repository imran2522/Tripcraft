import Link from "next/link";
import {
  GITHUB_PROFILE_URL,
  LINKEDIN_PROFILE_URL,
  SITE_NAME,
} from "@/lib/site";
import styles from "./site-footer.module.css";

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <Link className={styles.brand} href="/" aria-label={`${SITE_NAME} home`}>
        {SITE_NAME}
      </Link>
      <span>Made for the way you want to wander.</span>
      <div className={styles.credit}>
        <span>Built by Imran Ahmed Khan</span>
        <a href={GITHUB_PROFILE_URL} target="_blank" rel="noreferrer">GitHub</a>
        <a
          href={LINKEDIN_PROFILE_URL}
          target="_blank"
          rel="noreferrer"
        >
          LinkedIn
        </a>
      </div>
      <Link className={styles.tripsLink} href="/trips">
        Your trips <span aria-hidden="true">↗</span>
      </Link>
      <nav className={styles.legalLinks} aria-label="Legal">
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
      </nav>
    </footer>
  );
}
