import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { authCallbacks } from "@/lib/auth/callbacks";

export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [Google],
  pages: { signIn: "/signin" },
  // JWT sessions keep the authenticated Google identity available without a database adapter.
  session: { strategy: "jwt" },
  callbacks: authCallbacks,
});
