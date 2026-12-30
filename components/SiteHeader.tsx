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
        <Link className={styles.signIn} href="/signin">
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
        <span className={styles.brandMark}>
          <Image
            src="/tripcraft-logo.svg"
            alt=""
            width={40}
            height={42}
            priority
          />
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
