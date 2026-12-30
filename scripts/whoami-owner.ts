import { loadEnvConfig } from "@next/env";
import { getOwnerId } from "../lib/auth/ownerId";

function main(): void {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production"
  ) {
    console.error("whoami-owner can only be run in a local environment.");
    process.exitCode = 1;
    return;
  }

  loadEnvConfig(process.cwd());
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: npm run whoami-owner -- <email>");
    process.exitCode = 1;
    return;
  }

  try {
    console.info(getOwnerId(email));
  } catch {
    console.error("Unable to generate owner ID; set OWNER_ID_SECRET locally.");
    process.exitCode = 1;
  }
}

main();
