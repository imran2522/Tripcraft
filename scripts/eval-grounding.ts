import { loadEnvConfig } from "@next/env";
import { NoObjectGeneratedError, TypeValidationError } from "ai";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { isRateLimitError } from "@/lib/ai/errors";
import type { Trip } from "@/lib/db/types";

const README_SUMMARY_START = "<!-- evaluation-summary:start -->";
const README_SUMMARY_END = "<!-- evaluation-summary:end -->";
const MAX_BRIEFS = 10;

interface EvaluationCase {
  label: string;
  city: string;
  startDate: string;
  days: number;
  interests: string[];
  budget: Trip["brief"]["budget"];
  expectedTopic?: string;
}

interface EvaluationResult {
  brief: EvaluationCase;
  latencyMs: number;
  status: "success" | "failure";
  failureKind?: "schema/citation" | "quota" | "other";
  failureMessage?: string;
  retrievalHit?: boolean;
  citedItems: number;
  itemCount: number;
  distinctSourcesPerDay: number[];
}

interface EvaluationOptions {
  n: number;
  delayMs: number;
  help: boolean;
}

const evaluationCases: EvaluationCase[] = [
  {
    label: "Istanbul street food",
    city: "Istanbul",
    startDate: "2027-04-12",
    days: 2,
    interests: ["street food", "historic neighborhoods"],
    budget: "low",
    expectedTopic: "food",
  },
  {
    label: "Istanbul ferries",
    city: "Istanbul",
    startDate: "2027-05-04",
    days: 4,
    interests: ["ferries", "city views", "local neighborhoods"],
    budget: "mid",
    expectedTopic: "transport",
  },
  {
    label: "Cappadocia landscapes",
    city: "Cappadocia",
    startDate: "2027-06-08",
    days: 1,
    interests: ["valley hikes", "rock formations", "photography"],
    budget: "high",
    expectedTopic: "sights",
  },
  {
    label: "Cappadocia village food",
    city: "Cappadocia",
    startDate: "2027-09-15",
    days: 3,
    interests: ["regional food", "village life", "easy walks"],
    budget: "low",
    expectedTopic: "food",
  },
  {
    label: "Lisbon bakeries",
    city: "Lisbon",
    startDate: "2027-04-20",
    days: 2,
    interests: ["pastries", "seafood", "architecture"],
    budget: "mid",
    expectedTopic: "food",
  },
  {
    label: "Lisbon transit",
    city: "Lisbon",
    startDate: "2027-05-18",
    days: 4,
    interests: ["historic trams", "riverfront", "markets"],
    budget: "high",
    expectedTopic: "transport",
  },
  {
    label: "Kyoto temples",
    city: "Kyoto",
    startDate: "2027-10-06",
    days: 1,
    interests: ["temples", "gardens", "quiet walks"],
    budget: "high",
    expectedTopic: "sights",
  },
  {
    label: "Kyoto noodle shops",
    city: "Kyoto",
    startDate: "2027-11-09",
    days: 3,
    interests: ["noodle shops", "seasonal food", "local markets"],
    budget: "low",
    expectedTopic: "food",
  },
  {
    label: "Cairo street food",
    city: "Cairo",
    startDate: "2027-10-14",
    days: 2,
    interests: ["street food", "markets", "ancient history"],
    budget: "low",
    expectedTopic: "food",
  },
  {
    label: "Cairo neighborhoods",
    city: "Cairo",
    startDate: "2027-11-16",
    days: 4,
    interests: ["neighborhoods", "Nile views", "local culture"],
    budget: "high",
    expectedTopic: "neighborhoods",
  },
];

function parseOptions(args: string[]): EvaluationOptions {
  const options: EvaluationOptions = { n: MAX_BRIEFS, delayMs: 6000, help: false };

  for (let index = 0; index < args.length; index += 1) {
    const [flag, inlineValue] = args[index].split("=", 2);
    if (flag === "--help" || flag === "-h") {
      options.help = true;
      continue;
    }

    if (flag !== "--n" && flag !== "--delay-ms") {
      throw new Error(`Unknown option "${flag}". Use --help for usage.`);
    }

    const value = inlineValue ?? args[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Option "${flag}" requires a value.`);
    }
    if (inlineValue === undefined) {
      index += 1;
    }

    const parsedValue = Number(value);
    if (!Number.isInteger(parsedValue)) {
      throw new Error(`Option "${flag}" must be an integer.`);
    }

    if (flag === "--n") {
      if (parsedValue < 1 || parsedValue > MAX_BRIEFS) {
        throw new Error(`--n must be between 1 and ${MAX_BRIEFS}.`);
      }
      options.n = parsedValue;
    } else {
      if (parsedValue < 0) {
        throw new Error("--delay-ms must be zero or greater.");
      }
      options.delayMs = parsedValue;
    }
  }

  return options;
}

function addDays(startDate: string, days: number): Date {
  const date = new Date(`${startDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days - 1);
  return date;
}

function createBrief(testCase: EvaluationCase): Trip["brief"] {
  const startDate = new Date(`${testCase.startDate}T00:00:00.000Z`);
  return {
    cities: [testCase.city],
    startDate,
    endDate: addDays(testCase.startDate, testCase.days),
    interests: testCase.interests,
    budget: testCase.budget,
  };
}

function classifyFailure(error: unknown): EvaluationResult["failureKind"] {
  if (isRateLimitError(error)) {
    return "quota";
  }
  if (
    NoObjectGeneratedError.isInstance(error) ||
    TypeValidationError.isInstance(error)
  ) {
    return "schema/citation";
  }
  return "other";
}

function redactMessage(error: unknown): string {
  const message =
    error instanceof Error ? error.message : "Unknown error.";
  return [
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "GROQ_API_KEY",
    "MONGODB_URI",
    "AUTH_SECRET",
    "AUTH_GOOGLE_SECRET",
  ].reduce((redacted, key) => {
    const secret = process.env[key];
    return secret ? redacted.replaceAll(secret, "[redacted]") : redacted;
  }, message);
}

function percentile(values: number[], percent: number): string {
  if (values.length === 0) {
    return "n/a";
  }
  const sorted = [...values].sort((left, right) => left - right);
  const nearestRank = Math.ceil((percent / 100) * sorted.length);
  return `${Math.round(sorted[nearestRank - 1])} ms`;
}

function rate(numerator: number, denominator: number): string {
  if (denominator === 0) {
    return "n/a";
  }
  return `${numerator}/${denominator} (${((numerator / denominator) * 100).toFixed(1)}%)`;
}

function average(values: number[]): string {
  if (values.length === 0) {
    return "n/a";
  }
  return (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2);
}

function formatHit(value: boolean | undefined): string {
  return value === undefined ? "n/a" : value ? "hit" : "miss";
}

function markdownCell(value: string): string {
  return value.replaceAll("|", "\\|").replaceAll(/\s+/g, " ").trim();
}

function modelNames(): { chat: string; embedding: string } {
  const provider = process.env.AI_CHAT_PROVIDER ?? "google";
  const chat =
    provider === "groq"
      ? process.env.GROQ_CHAT_MODEL
      : process.env.GEMINI_CHAT_MODEL;
  return {
    chat: `${provider}: ${chat ?? "(not set)"}`,
    embedding: process.env.EMBEDDING_MODEL ?? "(not set)",
  };
}

function summarize(results: EvaluationResult[]) {
  const successful = results.filter(({ status }) => status === "success");
  const schemaFailures = results.filter(
    ({ failureKind }) => failureKind === "schema/citation",
  ).length;
  const quotaFailures = results.filter(
    ({ failureKind }) => failureKind === "quota",
  ).length;
  const otherFailures = results.filter(
    ({ failureKind }) => failureKind === "other",
  ).length;
  const citationItems = results.reduce(
    (sum, result) => sum + result.citedItems,
    0,
  );
  const allItems = results.reduce((sum, result) => sum + result.itemCount, 0);
  const retrievalResults = results.filter(
    ({ brief, retrievalHit }) =>
      brief.expectedTopic !== undefined && retrievalHit !== undefined,
  );
  const daySourceCounts = results.flatMap(
    ({ distinctSourcesPerDay }) => distinctSourcesPerDay,
  );
  const latencies = results.map(({ latencyMs }) => latencyMs);

  return {
    attempted: results.length,
    successful: successful.length,
    schemaFailures,
    quotaFailures,
    otherFailures,
    p50: percentile(latencies, 50),
    p95: percentile(latencies, 95),
    citedItems: citationItems,
    allItems,
    averageSourcesPerDay: average(daySourceCounts),
    retrievalHits: retrievalResults.filter(({ retrievalHit }) => retrievalHit).length,
    retrievalCount: retrievalResults.length,
  };
}

function summaryLine(
  summary: ReturnType<typeof summarize>,
  selected: number,
): string {
  return [
    `Sample: ${summary.attempted}/${selected} briefs attempted`,
    `success ${rate(summary.successful, summary.attempted)}`,
    `failures schema/citation ${summary.schemaFailures}, quota ${summary.quotaFailures}, other ${summary.otherFailures}`,
    `latency p50 ${summary.p50}, p95 ${summary.p95}`,
    `items with citations ${rate(summary.citedItems, summary.allItems)}`,
    `average distinct sources/day ${summary.averageSourcesPerDay}`,
    `retrieval topic hit rate ${rate(summary.retrievalHits, summary.retrievalCount)}`,
  ].join("; ");
}

function renderReport(
  results: EvaluationResult[],
  selected: number,
  stoppedForQuota: boolean,
): string {
  const summary = summarize(results);
  const models = modelNames();
  const rows = evaluationCases.slice(0, selected).map((testCase, index) => {
    const result = results[index];
    if (!result) {
      return `| ${testCase.label} | ${testCase.days} | ${testCase.interests.join(", ")} | ${testCase.budget} | n/a | n/a | n/a | n/a | — | n/a | n/a | n/a | ${testCase.expectedTopic ?? "—"}: n/a |`;
    }

    const successRate = rate(result.status === "success" ? 1 : 0, 1);
    const schemaFailures = result.failureKind === "schema/citation" ? 1 : 0;
    const quotaFailures = result.failureKind === "quota" ? 1 : 0;
    const otherFailures = result.failureKind === "other" ? 1 : 0;
    const cited = rate(result.citedItems, result.itemCount);
    const sourceAverage = average(result.distinctSourcesPerDay);
    const retrieval = `${testCase.expectedTopic ?? "—"}: ${formatHit(result.retrievalHit)}`;
    const details =
      result.failureKind === undefined
        ? ""
        : `${result.failureKind}: ${markdownCell(result.failureMessage ?? "No details")}`;
    return `| ${testCase.label} | ${testCase.days} | ${testCase.interests.join(", ")} | ${testCase.budget} | ${successRate} | ${schemaFailures} | ${quotaFailures} | ${otherFailures} | ${details || "—"} | ${result.latencyMs} ms | ${cited} | ${sourceAverage} | ${retrieval} |`;
  });
  const total = `| **Total** | — | — | — | **${rate(summary.successful, summary.attempted)}** | **${summary.schemaFailures}** | **${summary.quotaFailures}** | **${summary.otherFailures}** | — | **p50 ${summary.p50}; p95 ${summary.p95}** | **${rate(summary.citedItems, summary.allItems)}** | **${summary.averageSourcesPerDay}** | **${rate(summary.retrievalHits, summary.retrievalCount)}** |`;
  const quotaNote = stoppedForQuota
    ? "\n\nEvaluation stopped after a quota error. The table and totals below contain partial results; briefs marked not run were not evaluated."
    : "";

  return [
    "# Grounding evaluation results",
    "",
    `- Date: ${new Date().toISOString()}`,
    `- Chat model: ${models.chat}`,
    `- Embedding model: ${models.embedding}`,
    `- Sample size: ${summary.attempted} attempted of ${selected} selected`,
    "- This is a small, fixed sample of seeded-city briefs, not a broad quality benchmark.",
    quotaNote,
    "",
    "| Brief | Days | Interests | Budget | Success rate | Schema/citation failures | Quota failures | Other failures | Failure details | Latency | Items with citations | Distinct sources/day | Retrieval top-5 expected-topic hit |",
    "| --- | ---: | --- | --- | --- | ---: | ---: | ---: | --- | ---: | --- | ---: | --- |",
    ...rows,
    total,
    "",
    "Failure counts include schema/citation failures (`NoObjectGeneratedError` or `TypeValidationError`), quota failures (`isRateLimitError`), and all other failures. Failure details show the sanitized error message. Latency uses nearest-rank p50/p95 across attempted briefs. Source passages are distinct cited chunk IDs within each day, averaged across generated days. Retrieval hit rate uses only expected-topic briefs whose retrieval completed.",
    "",
  ].join("\n");
}

async function updateReadmeSummary(summaryText: string): Promise<void> {
  const readmePath = path.join(process.cwd(), "README.md");
  const readme = await readFile(readmePath, "utf8");
  const start = readme.indexOf(README_SUMMARY_START);
  const end = readme.indexOf(README_SUMMARY_END);
  if (start < 0 || end <= start) {
    throw new Error("README evaluation summary markers are missing or invalid.");
  }

  const before = readme.slice(0, start + README_SUMMARY_START.length);
  const after = readme.slice(end);
  await writeFile(readmePath, `${before}\n${summaryText}\n${after}`);
}

function printHelp(): void {
  console.info(
    "Usage: npm run eval -- [--n 1-10] [--delay-ms milliseconds]\n" +
      "Runs direct retrieval and itinerary-generation checks against the five seeded cities.\n" +
      "--n defaults to 10; --delay-ms defaults to 6000 between briefs.",
  );
}

async function pause(delayMs: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, delayMs));
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  loadEnvConfig(process.cwd());
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required to retrieve seeded guide chunks.");
  }
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is required for retrieval embeddings.");
  }

  const cases = evaluationCases.slice(0, options.n);
  const results: EvaluationResult[] = [];
  let stoppedForQuota = false;
  const [{ retrieveGuideChunks }, { generateItinerary }, { clientPromise }] =
    await Promise.all([
      import("@/lib/rag/retrieve"),
      import("@/lib/rag/generateItinerary"),
      import("@/lib/mongodb"),
    ]);

  try {
    for (const [index, testCase] of cases.entries()) {
      const startedAt = Date.now();
      const result: EvaluationResult = {
        brief: testCase,
        latencyMs: 0,
        status: "failure",
        citedItems: 0,
        itemCount: 0,
        distinctSourcesPerDay: [],
      };

      try {
        const brief = createBrief(testCase);
        const retrieved = await retrieveGuideChunks(brief, 5);
        if (testCase.expectedTopic !== undefined) {
          result.retrievalHit = retrieved.some(
            ({ topic }) => topic === testCase.expectedTopic,
          );
        }

        const days = await generateItinerary(brief);
        const items = days.flatMap(({ items: dayItems }) => dayItems);
        result.status = "success";
        result.itemCount = items.length;
        result.citedItems = items.filter(
          ({ sourceChunkIds }) => sourceChunkIds.length > 0,
        ).length;
        result.distinctSourcesPerDay = days.map(
          ({ items: dayItems }) =>
            new Set(dayItems.flatMap(({ sourceChunkIds }) => sourceChunkIds))
              .size,
        );
      } catch (error) {
        result.failureKind = classifyFailure(error);
        result.failureMessage = redactMessage(error);
        if (result.failureKind === "quota") {
          stoppedForQuota = true;
        }
      }

      result.latencyMs = Date.now() - startedAt;
      results.push(result);
      console.info(
        `${index + 1}/${cases.length} ${testCase.label}: ${result.status}` +
          (result.failureKind ? ` (${result.failureKind})` : ""),
      );

      if (stoppedForQuota) {
        break;
      }
      if (index < cases.length - 1 && options.delayMs > 0) {
        await pause(options.delayMs);
      }
    }

    const report = renderReport(results, options.n, stoppedForQuota);
    const summary = summarize(results);
    const docsDirectory = path.join(process.cwd(), "docs");
    await mkdir(docsDirectory, { recursive: true });
    await writeFile(path.join(docsDirectory, "eval-results.md"), report);
    await updateReadmeSummary(summaryLine(summary, options.n));
    console.info(
      `Evaluation results written to docs/eval-results.md (${summary.attempted}/${options.n} briefs attempted).`,
    );
  } finally {
    await (await clientPromise).close();
  }
}

main().catch((error: unknown) => {
  console.error(
    "Evaluation failed:",
    error instanceof Error ? error.message : "Unknown error.",
  );
  process.exitCode = 1;
});
