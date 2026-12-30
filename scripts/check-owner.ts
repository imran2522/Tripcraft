import { loadEnvConfig } from "@next/env";
import { MongoClient } from "mongodb";

type OwnerTripCount = {
  _id: unknown;
  count: number;
};

async function main(): Promise<void> {
  loadEnvConfig(process.cwd());
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error("Owner check failed: MONGODB_URI is not set.");
    process.exitCode = 1;
    return;
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();
    const database = client.db(process.env.MONGODB_DB ?? "tripcraft");
    const trips = database.collection("trips");
    const [totalTrips, owners] = await Promise.all([
      trips.countDocuments({}),
      trips
        .aggregate<OwnerTripCount>([
          { $group: { _id: "$ownerId", count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ])
        .toArray(),
    ]);

    console.info(`Database: ${database.databaseName}`);
    console.info(`Total trips: ${totalTrips}`);

    for (const owner of owners) {
      const ownerId = typeof owner._id === "string" ? owner._id : "";
      console.info(`…${ownerId.slice(-6) || "unknown"}: ${owner.count}`);
    }

    const guestOwners = owners.filter(
      (owner) => typeof owner._id === "string" && owner._id.startsWith("guest:"),
    );
    const guestTrips = guestOwners.reduce(
      (total, owner) => total + owner.count,
      0,
    );
    console.info(`Guest owners: ${guestOwners.length} (${guestTrips} trips)`);
  } catch {
    console.error(
      "Owner check failed; verify MONGODB_URI and database access.",
    );
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

main().catch(() => {
  console.error("Owner check failed; verify MONGODB_URI and database access.");
  process.exitCode = 1;
});
