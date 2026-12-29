import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { auth } from "@/auth";
import { SITE_NAME } from "@/lib/site";
import MobileMenu from "./MobileMenu";
import styles from "./site-header.module.css";

async function AccountNav() {
  await connection();
  const user = (await auth())?.user;

  return (
    <div className={styles.accountNav}>
      {user ? (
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
            <span className={styles.accountLabel}>
              {user.name ?? user.email ?? "Account"}
            </span>
          </span>
          <Link className={styles.signIn} href="/api/auth/signout">
            Sign out <span aria-hidden="true">↗</span>
          </Link>
        </>
      ) : (
        <Link className={styles.signIn} href="/api/auth/signin">
          Sign in <span aria-hidden="true">↗</span>
        </Link>
      )}
    </div>
  );
}

export default function SiteHeader() {
  return (
    <header className={styles.header}>
      <MobileMenu />
      <Link className={styles.brand} href="/" aria-label={`${SITE_NAME} home`}>
        <span className={styles.brandMark} aria-hidden="true">
          <svg viewBox="0 0 184 190" fill="none">
            <defs>
              <clipPath id="tripcraft-pin-clip">
                <path d="M92 12C44 12 12 47 12 91c0 42 41 76 80 93 39-17 80-51 80-93 0-44-32-79-80-79Z" />
              </clipPath>
            </defs>
            <path d="M92 12C44 12 12 47 12 91c0 42 41 76 80 93 39-17 80-51 80-93 0-44-32-79-80-79Z" fill="#064E3B" />
            <g clipPath="url(#tripcraft-pin-clip)">
              <path d="m8 111 55-50 39 30 28-21 52 49v71H8z" fill="#20A765" />
              <path d="M5 133q53-46 102-29 38 6 74-13v99H5z" fill="#087653" />
              <path d="M45 188c12-35 31-46 66-61 28-13 32-24 7-28-17-3-31 2-45 9 20-17 48-21 69-9 22 13 10 31-15 45-26 14-36 26-40 46z" fill="#FFF5D9" />
            </g>
            <path d="m145 12 6 15 15 6-15 6-6 15-6-15-15-6 15-6z" fill="#F5AD24" />
          </svg>
        </span>
        <span>{SITE_NAME}</span>
      </Link>
      <nav className={styles.nav} aria-label="Main navigation">
        <Link href="/#how-it-works">How it works</Link>
        <Link href="/#plan">Your trip</Link>
        <Link href="/share/example-istanbul-3-days">Example itinerary</Link>
        <Link href="/trips">My trips</Link>
      </nav>
      <Suspense
        fallback={
          <div className={styles.accountNav}>
            <span className={styles.signIn} aria-hidden="true">
              Account
            </span>
          </div>
        }
      >
        <AccountNav />
      </Suspense>
    </header>
  );
}
