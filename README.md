# TripCraft

TripCraft turns a travel brief into a source-grounded, editable itinerary using MongoDB Atlas Vector Search and structured AI output.

Live site: https://tripcraft-new.vercel.app

Try it in 60 seconds: [Open the example Istanbul itinerary](https://tripcraft-new.vercel.app/share/example-istanbul-3-days)

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/cloud/atlas)
[![CI](https://github.com/imran2522/tripcraft/actions/workflows/ci.yml/badge.svg)](https://github.com/imran2522/tripcraft/actions/workflows/ci.yml)

## Screenshots

Screenshot placeholders (not checked in yet):

- Home: `docs/screenshots/home.png`
- Shared itinerary: `docs/screenshots/share.png`
- Trip chat: `docs/screenshots/trip-chat.png`

## What it does

- Builds day-by-day itineraries from a trip brief and destination guide passages.
- Supports Google sign-in, saved trips, daily-level conversational edits, and read-only public share links.
- Offers a limited guest demo, plus an example Istanbul itinerary that can be viewed without signing in.
- Includes five seeded destinations and can draft a guide for an unseeded destination when a signed-in user requests it.

## How it works

### Trip generation

```mermaid
flowchart LR
    Browser -->|POST /api/trips/generate| Route
    Route --> Auth["Session authentication"]
    Auth --> Limits["Daily and guest limits"]
    Limits --> Embed["Embed trip query"]
    Embed --> Search["Atlas Vector Search"]
    Search --> Model["Gemini structured output (default; Groq optional)"]
    Model --> Validate["Zod validation, including retrieved citation-ID check"]
    Validate --> Save["MongoDB transaction: trip and day documents"]
    Save --> Response
```

The route also validates the trip brief before generation. Citations are checked to ensure each source chunk ID belongs to the chunks retrieved for that request; this does not independently prove that a cited passage factually supports its itinerary item.

### Day-level chat edit

```mermaid
flowchart LR
    Browser -->|"POST /api/trips/[id]/chat"| Route
    Route --> Check["Session, trip ownership, and daily chat limit"]
    Check --> Embed["Embed edit query"]
    Embed --> Search["Atlas Vector Search"]
    Search --> Model["Structured day revision (Gemini by default; Groq optional)"]
    Model --> Validate["Zod validation and retrieved citation-ID check"]
    Validate --> Save["MongoDB transaction: update day and append chat history"]
    Save --> Stream["Stream assistant reply and updated day to browser"]
```

## Design decisions and trade-offs

- **Citations are checked in code.** Each generated itinerary item must include source chunk IDs, and Zod checks that each ID is among the retrieved chunks. The check validates ID membership, not factual accuracy or whether the passage truly supports the claim.
- **Guide passages use Atlas Vector Search.** Query text is embedded with Google's embedding API and searched against the `guideChunks.embedding` vector field using the `destination-guide-chunks` index, configured with `nestedRoot: "guideChunks"`. Results are then ranked by cosine similarity in the application.
- **User-specific state stays server-side.** Daily usage limits are calculated from MongoDB trip and chat-history records; chat history is persisted with the trip rather than browser storage. Private trip and day operations are scoped to the session user's `ownerId`.
- **Days are separate documents.** A trip stores its brief and chat history; each itinerary day is its own document. This supports targeted day edits instead of rewriting one growing trip document, with the related day and chat update saved transactionally.
- **Guide provenance is explicit.** The `origin` field labels guides as `curated` or `ai-drafted`, so a reader can distinguish seeded editorial content from generated guides.
- **Usage limits trade convenience for bounded usage.** Search returns at most ten guide chunks by default. Signed-in users can generate three trips and make twenty chat edits per UTC day. Guests can generate one trip per hashed IP per UTC day, subject to a global limit of thirty, with a maximum of four days and two seeded cities. Guest records expire after seven days. These application-level limits bound request volume and guest-record retention, but the repository does not specify service plans or guarantee a dollar cost; users may hit limits, and provider or database quotas can still affect availability.

## Security and privacy

- Signed-in user IDs come from the server-side Auth.js session, not from request bodies or query parameters. Private trip and day reads or writes are scoped by `ownerId`; public share lookups intentionally use the share slug.
- Guest demo identity is an HMAC-SHA256 of the first forwarded IP and UTC date, keyed with `AUTH_SECRET`. The raw IP is not saved as the guest owner ID. Guest trip and day records have a seven-day expiry.
- A shared page exposes the trip title, cities, dates, itinerary days, and the guide passages cited by itinerary items. Its database projection does not include the owner's ID, trip notes, or chat history.
- Signed-in owners can enable, disable, or regenerate a share link. Slugs are generated from cryptographically random bytes and have a unique sparse database index. Guest demo trips are shared by default so they can be viewed through their returned link.

## What I would do next

- Add representative screenshots to `docs/screenshots/`.
- Expand the curated destination guide set and the coverage of grounding evaluations.
- Explore live travel data integrations while keeping current availability and pricing clearly distinguished from guide-based suggestions.

## Tech stack

| Layer | Implementation |
| --- | --- |
| Framework | Next.js 16 App Router |
| UI | React 19 |
| Language | TypeScript |
| Styling | CSS modules and global CSS |
| Database | MongoDB Atlas |
| Search | Atlas Vector Search |
| Text generation | Gemini by default; optional Groq for itinerary generation and day edits |
| Embeddings | Google Gemini embeddings |
| Auth | Auth.js with Google OAuth |

## Getting started

### Prerequisites

- Node.js 20+
- npm
- MongoDB Atlas with transaction support
- Google AI Studio credentials
- A Google OAuth 2.0 web application

### Install

```bash
git clone https://github.com/imran2522/tripcraft.git
cd tripcraft
npm install
cp .env.example .env.local
```

Set the values in `.env.local` as described below. For local development, set `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public site URL used for metadata and link previews; use `http://localhost:3000` locally |
| `MONGODB_URI` | MongoDB Atlas connection string; required by the app and seed script |
| `MONGODB_DB` | Database name; defaults to `tripcraft` |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Google AI API key for Gemini text generation and embeddings |
| `AI_CHAT_PROVIDER` | Text provider: `google` or `groq`; defaults to `google` |
| `GEMINI_CHAT_MODEL` | Google chat model |
| `GROQ_API_KEY` | Groq API key when `AI_CHAT_PROVIDER=groq` |
| `GROQ_CHAT_MODEL` | Groq chat model |
| `EMBEDDING_MODEL` | Google embedding model; the example uses `gemini-embedding-2` |
| `EMBEDDING_DIMENSIONS` | Output dimensions for the embedding model; the example uses `768` |
| `AUTH_SECRET` | Random Auth.js secret; also used to HMAC guest demo identities |
| `OWNER_ID_SECRET` | Secret HMAC key for stable owner IDs; use the same value in every environment sharing trips |
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public email for privacy and deletion requests |

Generate `AUTH_SECRET` with:

```bash
openssl rand -base64 32
```

Generate `OWNER_ID_SECRET` once with `openssl rand -hex 32`, then set that same value in `.env.local` and the Vercel Production and Preview environments that share trips. Do not rotate it unless you are prepared to migrate every existing owner ID.

In Google Cloud Console, open **APIs & Services → Credentials**, edit the OAuth 2.0 Client ID used by TripCraft, and add these under **Authorized redirect URIs**:

```text
http://localhost:3000/api/auth/callback/google
https://tripcraft-new.vercel.app/api/auth/callback/google
```

If you use a different production domain, add its matching `https://<your-domain>/api/auth/callback/google` URI too. The OAuth credentials are separate from `GOOGLE_GENERATIVE_AI_API_KEY`.

### Sign-in branding

In Google Cloud Console, open **Google Auth Platform → Branding** and set:

- App name: **TripCraft**
- App logo: the TripCraft logo used on the site
- Home page: `https://tripcraft-new.vercel.app`
- Privacy policy: `https://tripcraft-new.vercel.app/privacy`
- Terms of service: `https://tripcraft-new.vercel.app/terms`
- Authorized domain: `tripcraft-new.vercel.app`

Replace the domain in these URLs with your production domain if it differs. Set `NEXT_PUBLIC_CONTACT_EMAIL` to a monitored email address for data deletion requests; otherwise, the legal pages link to the project’s GitHub issues page.

### Auth and stable owner IDs

TripCraft uses a keyed HMAC-SHA256 of the verified Google email (trimmed and lowercased), rather than Google's environment-dependent OAuth subject, as the MongoDB `ownerId`. The key is `OWNER_ID_SECRET`; keeping it identical across environments makes the same verified account resolve to the same owner ID without storing the email as that ID. Google sign-in is rejected when the profile does not provide a verified email.

To migrate data from previous owner IDs:

1. Set the same `OWNER_ID_SECRET` in each environment that should share trips and use the same MongoDB database.
2. Locally, compute the new ID with `npm run whoami-owner -- <email>`. This command is intended for local use and prints only the new ID.
3. Run a dry run with every old `token.sub` owner ID and the new ID: `npm run migrate-owner -- --from <oldId> --from <oldId2> --to <newOwnerId>`. Review the per-collection counts; IDs in migration output are masked.
4. Back up the database, then repeat with `--apply`: `npm run migrate-owner -- --from <oldId> --from <oldId2> --to <newOwnerId> --apply`.

Guest IDs cannot be migrated. Chat history embedded in trips follows the trip owner ID. Optional owner-scoped chat and usage collections are included when present; usage records with a unique `(ownerId, date)` index are merged by summing their numeric `*Count` fields.

### Auth troubleshooting

Set `AUTH_SECRET`, `OWNER_ID_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `MONGODB_URI`. `MONGODB_DB` is optional and defaults to `tripcraft`.

The Google OAuth client must include this production **Authorized redirect URI**:

```text
https://tripcraft-new.vercel.app/api/auth/callback/google
```

`auth.ts` does not need a hard-coded `AUTH_URL` override for the production Vercel domain; Auth.js uses the active request/deployment host. If you sign in from a Preview deployment or local development, register that environment's callback URI with Google as well.

Trips are stored in MongoDB under the signed-in account's owner ID. Production, Preview, and local environments must use the same MongoDB database (`MONGODB_URI` and `MONGODB_DB`) and the same `OWNER_ID_SECRET` if trips should appear across all of them.

Gemini is the default for itinerary text generation, guide drafting, and embeddings. Groq can be selected for itinerary generation and day edits; guide drafting and embeddings still use Google:

```bash
AI_CHAT_PROVIDER=groq
GROQ_API_KEY=...
GROQ_CHAT_MODEL=...
```

## Seed data

Run the seed script:

```bash
npm run seed
```

The script upserts five destinations—Istanbul, Cappadocia, Lisbon, Kyoto, and Cairo—with curated guide passages, and seeds an example Istanbul trip. It is safe to rerun.

Without `GOOGLE_GENERATIVE_AI_API_KEY`, guide text is stored without embeddings. Set the Google key and rerun the seed script to generate embeddings.

```bash
npm run seed -- --reset
```

`--reset` drops the `destinations`, `trips`, and `itineraryDays` collections before recreating the seed data. It is destructive.

For a destination not in MongoDB, a guide can be generated on demand with Gemini and saved for reuse. This requires `GEMINI_CHAT_MODEL`, `GOOGLE_GENERATIVE_AI_API_KEY`, `EMBEDDING_MODEL`, and `EMBEDDING_DIMENSIONS`. Generated guides are AI-created and should be checked for current venue details, prices, and schedules.

## Create the Atlas Vector Search index

TripCraft indexes the `guideChunks` array with `nestedRoot: "guideChunks"`. The checked-in definition is in [`docs/atlas-vector-index.json`](docs/atlas-vector-index.json):

```json
{
  "name": "destination-guide-chunks",
  "type": "vectorSearch",
  "fields": [
    {
      "type": "vector",
      "path": "guideChunks.embedding",
      "numDimensions": "${EMBEDDING_DIMENSIONS}",
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "country"
    },
    {
      "type": "filter",
      "path": "tags"
    }
  ],
  "nestedRoot": "guideChunks"
}
```

The JSON is a template because Atlas requires a numeric `numDimensions`. Render it with the configured environment:

```bash
node --env-file=.env.local -e 'const fs = require("node:fs"); const dimensions = process.env.EMBEDDING_DIMENSIONS; if (!/^[1-9]\d*$/.test(dimensions ?? "")) throw new Error("Set EMBEDDING_DIMENSIONS to a positive integer in .env.local"); const template = fs.readFileSync("docs/atlas-vector-index.json", "utf8"); process.stdout.write(template.replace("\"${EMBEDDING_DIMENSIONS}\"", dimensions));'
```

In Atlas:

1. Select the `destinations` collection in the `tripcraft` database.
2. Open the Search tab and choose **Create Search Index**.
3. Select the JSON editor and Vector Search index type.
4. Paste the rendered definition and name it `destination-guide-chunks`.
5. Wait until the index status is Active.

Changing the embedding model or dimension requires re-seeding and recreating the index to match.

## Evaluation

The fixed, small-sample grounding evaluation reports measured results in [docs/eval-results.md](docs/eval-results.md). Run `npm run eval` to populate the report and this summary:

<!-- evaluation-summary:start -->
Sample: 10/10 briefs attempted; success 9/10 (90.0%); failures schema/citation 0, quota 0, other 1; latency p50 10444 ms, p95 19069 ms; items with citations 68/68 (100.0%); average distinct sources/day 2.96; retrieval topic hit rate 10/10 (100.0%)
<!-- evaluation-summary:end -->

## API endpoints

Trip generation accepts signed-in users and limited guest requests. Sign in at `/signin` to use the protected chat and share-management routes.

Generate a trip:

```bash
curl -X POST http://localhost:3000/api/trips/generate \
  -H "Content-Type: application/json" \
  -d '{"brief":{"cities":["Istanbul"],"startDate":"2027-05-10","endDate":"2027-05-12","interests":["food","history"],"budget":"mid","notes":"Keep the pace relaxed."}}'
```

For a new trip, the route returns `tripId` and, for guest requests, `shareSlug`; the saved day documents are fetched separately. An unchanged signed-in brief reuses the saved trip and returns its `tripId` without calling the AI provider.

Edit one day:

```bash
curl -X POST http://localhost:3000/api/trips/{tripId}/chat \
  -H "Content-Type: application/json" \
  -d '{"dayNumber":2,"instruction":"Swap the afternoon activity for a slower neighborhood walk."}'
```

The chat route verifies trip ownership and returns an AI SDK UI message stream. After saving succeeds, it streams the assistant reply and a `data-day-update` payload containing the updated day. Authentication, validation, ownership, and daily-limit failures retain JSON responses. Provider failures after streaming starts use UI-message error parts.

Both generation and chat routes allow up to 60 seconds for retrieval and model generation.

## Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

## Deployment

Deploy with the standard Next.js setup on Vercel. Add the environment variables from this README to Vercel, including `NEXT_PUBLIC_SITE_URL=https://tripcraft-new.vercel.app`, and ensure the production callback for your deployment domain is listed under **Authorized redirect URIs** in the Google OAuth client.

For MongoDB Atlas, allow local and deployment network access and use a dedicated database user.

## Limitations

- Destination data is seeded or AI-generated rather than sourced from live travel APIs.
- There is no booking flow, live pricing, or real-time availability.
- Provider rate limits and database availability can affect generation and retrieval.
- AI-generated guide and itinerary content should be checked before travel.

## License

TripCraft is licensed under the [MIT License](LICENSE).
