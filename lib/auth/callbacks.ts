import type { NextAuthConfig, Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { getOwnerId } from "@/lib/auth/ownerId";

export const authCallbacks = {
  signIn({ profile }) {
    if (!profile) {
      return true;
    }

    return (
      profile.email_verified === true &&
      typeof profile.email === "string" &&
      profile.email.trim().length > 0
    );
  },
  jwt({ token, profile }) {
    if (
      profile?.email_verified === true &&
      typeof profile.email === "string" &&
      profile.email.trim().length > 0
    ) {
      token.ownerId = getOwnerId(profile.email);
    }

    return token;
  },
  session({ session, token }: { session: Session; token: JWT }) {
    if (typeof token.ownerId === "string") {
      session.user.id = token.ownerId;
    } else {
      Reflect.deleteProperty(session.user, "id");
    }

    return session;
  },
} satisfies NonNullable<NextAuthConfig["callbacks"]>;
