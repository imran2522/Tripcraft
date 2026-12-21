import Link from "next/link";
import styles from "./site-footer.module.css";

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <Link className={styles.brand} href="/" aria-label="TripCraft home">
        tripcraft
      </Link>
      <span>Made for the way you want to wander.</span>
      <Link className={styles.tripsLink} href="/trips">
        Your trips <span aria-hidden="true">↗</span>
      </Link>
    </footer>
  );
}
