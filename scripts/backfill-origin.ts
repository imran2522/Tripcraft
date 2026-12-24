import { loadEnvConfig } from "@next/env";

const curatedSlugs = ["istanbul", "cappadocia", "lisbon", "kyoto", "cairo"];

async function main(): Promise<void> {
  loadEnvConfig(process.cwd());
  const dryRun = process.argv.includes("--dry-run");
  const { clientPromise, getDb } = await import("@/lib/mongodb");
  const db = await getDb();

  try {
    const destinations = db.collection("destinations");
    const curatedFilter = {
      slug: { $in: curatedSlugs },
      origin: { $ne: "curated" },
    };
    const aiDraftedFilter = {
      slug: { $nin: curatedSlugs },
      origin: { $ne: "ai-drafted" },
    };
    const [curatedCount, aiDraftedCount] = await Promise.all([
      destinations.countDocuments(curatedFilter),
      destinations.countDocuments(aiDraftedFilter),
    ]);

    console.info(
      `${dryRun ? "Dry run: " : ""}destinations to mark curated: ${curatedCount}; ai-drafted: ${aiDraftedCount}.`,
    );

    if (dryRun) {
      return;
    }

    const [curatedResult, aiDraftedResult] = await Promise.all([
      destinations.updateMany(curatedFilter, { $set: { origin: "curated" } }),
      destinations.updateMany(aiDraftedFilter, {
        $set: { origin: "ai-drafted" },
      }),
    ]);
    console.info(
      `Origin backfill complete. Updated ${curatedResult.modifiedCount} curated and ${aiDraftedResult.modifiedCount} ai-drafted destinations.`,
    );
  } finally {
    await (await clientPromise).close();
  }
}

main().catch((error: unknown) => {
  console.error(
    "Origin backfill failed:",
    error instanceof Error ? error.message : "Unknown error.",
  );
  process.exitCode = 1;
});
