import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { safeRedirect } from "@/lib/auth/safeRedirect";
import styles from "./signin.module.css";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

type SignInPageProps = {
  searchParams: Promise<{
    callbackUrl?: string | string[];
    error?: string | string[];
  }>;
};

async function SignInContent({ searchParams }: SignInPageProps) {
  await connection();
  const params = await searchParams;
  const callbackUrl = safeRedirect(
    typeof params.callbackUrl === "string" ? params.callbackUrl : undefined,
  );

  if ((await auth())?.user) {
    redirect(callbackUrl);
  }

  async function continueWithGoogle() {
    "use server";
    await signIn("google", { redirectTo: callbackUrl });
  }

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="signin-title">
        <Image
          className={styles.logo}
          src="/tripcraft-logo.svg"
          alt="TripCraft"
          width={72}
          height={75}
          priority
        />
        <h1 id="signin-title">TripCraft</h1>
        <p className={styles.tagline}>Plan trips that cite their sources.</p>
        {params.error !== undefined && (
          <p className={styles.error} role="alert">
            Sign-in failed. Please try again.
          </p>
        )}
        <form action={continueWithGoogle} className={styles.form}>
          <button className={styles.googleButton} type="submit">
            Continue with Google
          </button>
        </form>
        <p className={styles.legal}>
          By continuing you agree to the <Link href="/terms">Terms</Link> and{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>
    </main>
  );
}

function SignInFallback() {
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-busy="true">
        <p className={styles.loading}>Preparing sign in…</p>
      </section>
    </main>
  );
}

export default function SignInPage(props: SignInPageProps) {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignInContent {...props} />
    </Suspense>
  );
}
