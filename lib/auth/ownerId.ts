import { createHmac } from "node:crypto";

export function getOwnerId(email: string): string {
  const secret = process.env.OWNER_ID_SECRET;
  if (!secret) {
    throw new Error("OWNER_ID_SECRET is required to generate an owner ID.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error("A non-empty email is required to generate an owner ID.");
  }

  const digest = createHmac("sha256", secret)
    .update(normalizedEmail)
    .digest("hex");

  return `u_${digest.slice(0, 32)}`;
}
