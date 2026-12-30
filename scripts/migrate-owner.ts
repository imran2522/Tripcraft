import { loadEnvConfig } from "@next/env";
import { MongoClient, type Collection, type Document } from "mongodb";

type MigrationOptions = {
  from: string[];
  to: string;
  apply: boolean;
};

function parseArguments(args: string[]): MigrationOptions {
  const from: string[] = [];
  let to = "";
  let apply = false;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--from") {
      const ownerId = args[index + 1];
      if (!ownerId || ownerId.startsWith("--")) {
        throw new Error("Each --from option requires an owner ID.");
      }
      from.push(ownerId);
      index += 1;
    } else if (argument === "--to") {
      const ownerId = args[index + 1];
      if (!ownerId || ownerId.startsWith("--") || to) {
        throw new Error("Provide exactly one --to owner ID.");
      }
      to = ownerId;
      index += 1;
    } else if (argument === "--apply") {
      apply = true;
    } else {
      throw new Error("Unknown migration option.");
    }
  }

  if (!to || from.length === 0) {
    throw new Error(
      "Provide one --to owner ID and at least one --from owner ID.",
    );
  }
  if (
    to.startsWith("guest:") ||
    from.some((ownerId) => ownerId.startsWith("guest:"))
  ) {
    throw new Error("Guest owner IDs cannot be migrated.");
  }

  const uniqueFrom = [...new Set(from)].filter((ownerId) => ownerId !== to);
  if (uniqueFrom.length === 0) {
    throw new Error("At least one --from ID must differ from --to.");
  }

  return { from: uniqueFrom, to, apply };
}

function maskedOwnerId(ownerId: string): string {
  return `…${ownerId.slice(-6)}`;
}

async function hasOwnerIdField(
  collection: Collection<Document>,
): Promise<boolean> {
  return (await collection.countDocuments({ ownerId: { $exists: true } })) > 0;
}

async function countEmbeddedChatMessages(
  trips: Collection<Document>,
  from: string[],
): Promise<number> {
  const [result] = await trips
    .aggregate<{ count: number }>([
      { $match: { ownerId: { $in: from } } },
      {
        $project: {
          messageCount: { $size: { $ifNull: ["$chatHistory", []] } },
        },
      },
      { $group: { _id: null, count: { $sum: "$messageCount" } } },
    ])
    .toArray();
  return result?.count ?? 0;
}

function numericCountFields(document: Document): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const [key, value] of Object.entries(document)) {
    if (/count$/i.test(key) && typeof value === "number" && Number.isFinite(value)) {
      counts[key] = value;
    }
  }
  return counts;
}

async function hasUniqueOwnerDateIndex(
  collection: Collection<Document>,
): Promise<boolean> {
  const indexes = await collection.listIndexes().toArray();
  return indexes.some((index) => {
    const keys = Object.keys(index.key);
    return (
      index.unique === true &&
      keys.length === 2 &&
      keys.includes("ownerId") &&
      keys.includes("date") &&
      index.key.ownerId === 1 &&
      index.key.date === 1
    );
  });
}

async function mergeUsageOwners(
  collection: Collection<Document>,
  from: string[],
  to: string,
): Promise<number> {
  const sourceDocuments = await collection
    .find({ ownerId: { $in: from } })
    .toArray();
  const sourcesByDate = new Map<string, Document[]>();

  for (const document of sourceDocuments) {
    const dateKey =
      document.date instanceof Date
        ? document.date.toISOString()
        : JSON.stringify(document.date) ?? "undefined";
    const group = sourcesByDate.get(dateKey) ?? [];
    group.push(document);
    sourcesByDate.set(dateKey, group);
  }

  for (const [dateKey, documents] of sourcesByDate) {
    const first = documents[0];
    const existingTarget = await collection.findOne({
      ownerId: to,
      date: first.date,
    });
    if (
      (existingTarget || documents.length > 1) &&
      documents.some(
        (document) => Object.keys(numericCountFields(document)).length === 0,
      )
    ) {
      throw new Error(
        `Usage records for date ${dateKey} do not contain numeric count fields.`,
      );
    }
  }

  let modifiedCount = 0;
  for (const source of sourceDocuments) {
    const target = await collection.findOne({
      ownerId: to,
      date: source.date,
    });

    if (!target) {
      const result = await collection.updateOne(
        { _id: source._id },
        { $set: { ownerId: to } },
      );
      modifiedCount += result.modifiedCount;
      continue;
    }

    const increments = numericCountFields(source);
    if (Object.keys(increments).length === 0) {
      throw new Error("A duplicate usage record has no numeric count fields.");
    }
    await collection.updateOne({ _id: target._id }, { $inc: increments });
    await collection.deleteOne({ _id: source._id });
    modifiedCount += 1;
  }

  return modifiedCount;
}

async function main(): Promise<void> {
  let client: MongoClient | undefined;

  try {
    const options = parseArguments(process.argv.slice(2));
    loadEnvConfig(process.cwd());
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI is not set.");
    }

    client = new MongoClient(uri);
    await client.connect();
    const database = client.db(process.env.MONGODB_DB ?? "tripcraft");
    const collectionNames = new Set(
      (await database.listCollections({}, { nameOnly: true }).toArray()).map(
        (collection) => collection.name,
      ),
    );
    const ownerFilter = { ownerId: { $in: options.from } };

    console.info(
      `Source owners: ${options.from.map(maskedOwnerId).join(", ")}; target: ${maskedOwnerId(options.to)}.`,
    );
    console.info(options.apply ? "Apply mode." : "Dry run; no documents changed.");

    const migratedCollections: string[] = [];
    for (const name of ["trips", "itineraryDays"]) {
      if (!collectionNames.has(name)) {
        console.info(`${name}: collection not found (0).`);
        continue;
      }
      const collection = database.collection(name);
      const count = await collection.countDocuments(ownerFilter);
      console.info(`${name}: ${count} documents.`);
      migratedCollections.push(name);
    }

    if (collectionNames.has("trips")) {
      const trips = database.collection("trips");
      const messageCount = await countEmbeddedChatMessages(trips, options.from);
      console.info(`chat messages (embedded in trips): ${messageCount}.`);
    } else {
      console.info("chat messages (embedded in trips): 0.");
    }

    const optionalCollections = [...collectionNames]
      .filter(
        (name) =>
          name === "sharedTrips" ||
          /chat.?messages/i.test(name) ||
          /usage/i.test(name),
      )
      .sort();
    const usageCollections: string[] = [];

    for (const name of optionalCollections) {
      const collection = database.collection(name);
      if (!(await hasOwnerIdField(collection))) {
        console.info(`${name}: skipped (no ownerId field).`);
        continue;
      }
      const count = await collection.countDocuments(ownerFilter);
      console.info(`${name}: ${count} documents.`);
      migratedCollections.push(name);
      if (/usage/i.test(name)) {
        usageCollections.push(name);
      }
    }
    if (usageCollections.length === 0) {
      console.info("usage counters: no owner-scoped usage collections found (0).");
    }

    if (!options.apply) {
      return;
    }

    for (const name of migratedCollections) {
      const collection = database.collection(name);
      if (
        usageCollections.includes(name) &&
        (await hasUniqueOwnerDateIndex(collection))
      ) {
        const merged = await mergeUsageOwners(collection, options.from, options.to);
        console.info(`${name}: merged or reassigned ${merged} documents.`);
      } else {
        const result = await collection.updateMany(ownerFilter, {
          $set: { ownerId: options.to },
        });
        console.info(`${name}: updated ${result.modifiedCount} documents.`);
      }
    }
    console.info("Embedded chat messages follow their trip ownerId.");
  } catch {
    console.error(
      "Owner migration failed. Check the arguments, MONGODB_URI, and database access; no credentials or IDs were printed.",
    );
    process.exitCode = 1;
  } finally {
    await client?.close();
  }
}

void main();
