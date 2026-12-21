import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { auth } from "@/auth";
import styles from "./site-header.module.css";

async function AccountNav() {
  await connection();
  const user = (await auth())?.user;

  return user ? (
    <>
      <span className={styles.accountName}>
        {user.image ? (
          <Image
            className={styles.avatar}
            src={user.image}
            alt=""
            width={32}
            height={32}
          />
        ) : (
          <span className={styles.avatarFallback} aria-hidden="true">
            {(user.name ?? user.email ?? "A").charAt(0).toUpperCase()}
          </span>
        )}
        <span className={styles.accountLabel}>{user.name ?? user.email ?? "Account"}</span>
      </span>
      <Link className={styles.signIn} href="/api/auth/signout">
        Sign out <span aria-hidden="true">↗</span>
      </Link>
    </>
  ) : (
    <Link className={styles.signIn} href="/api/auth/signin">
      Sign in <span aria-hidden="true">↗</span>
    </Link>
  );
}

export default function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link className={styles.brand} href="/" aria-label="TripCraft home">
        <span className={styles.brandMark} aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path d="M7 22.5 22.7 6.8l2.5 2.5L9.5 25H7v-2.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="m15.4 14.1 3.5 3.5M11.5 18l3.5 3.5M19.3 10.2l3.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        <span>Tripcraft</span>
      </Link>
      <nav className={styles.nav} aria-label="Main navigation">
        <Link href="/#how-it-works">How it works</Link>
        <Link href="/#plan">Your trip</Link>
        <Link href="/share/example-istanbul-3-days">Example itinerary</Link>
        <Link href="/trips">My trips</Link>
        <Suspense fallback={<span className={styles.signIn} aria-hidden="true">Account</span>}>
          <AccountNav />
        </Suspense>
      </nav>
    </header>
  );
}
