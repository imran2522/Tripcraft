# TripCraft

An AI trip planner where every activity cites the guide passage it came from; plans that cite something never retrieved are rejected in code.

[![CI](https://github.com/imran2522/tripcraft/actions/workflows/ci.yml/badge.svg)](https://github.com/imran2522/tripcraft/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Live demo](https://img.shields.io/badge/Live-Demo-2f6f62)](https://tripcraft-new.vercel.app)

[Live demo](https://tripcraft-new.vercel.app) · [Example itinerary](https://tripcraft-new.vercel.app/share/example-istanbul-3-days) · [Source](https://github.com/imran2522/tripcraft)

![TripCraft showing a generated itinerary with source chips](docs/screenshots/tripcraft.png)

## Try it in 60 seconds

1. [Open the example itinerary](https://tripcraft-new.vercel.app/share/example-istanbul-3-days) and expand the source chips to read their guide passages.
2. On the [home page](https://tripcraft-new.vercel.app), try the guest demo: one itinerary per hashed IP per UTC day, up to four calendar days and two cities with a stored guide. A global cap allows 30 guest itineraries per day.
3. Sign in with Google to save trips, then use chat to edit individual days.

## What makes it different

- **Grounded:** each activity's citation IDs are checked by a Zod refinement against the guide chunks supplied to generation or editing; this checks passage membership, not factual entailment.
- **Measured:** the [grounding evaluation](docs/eval-results.md) completed 9/10 briefs (90.0%) with 0 schema/citation failures; retrieval top-5 topic hit rate was 10/10 (100.0%), from 10 attempted briefs.
- **Safe by design:** user IDs come from the server session; private trip and day operations are owner-scoped; user data is not kept in browser storage; guest identity is HMAC-hashed and daily limits are counted in MongoDB.
- **Honest about sources:** guide passages are labelled curated or AI-drafted in the source chips.

## How it works

### Trip generation

```mermaid
flowchart LR
    Brief["Trip brief"] --> Route["Generate route"]
    Route --> Validate["Validate brief"]
    Validate --> Limits["Session and guest limits"]
    Limits --> Guides["Resolve guides; draft missing signed-in guides"]
    Guides --> Embed["Embed query"]
    Embed --> Search["Atlas Vector Search"]
    Search --> Model["Structured output with configured model"]
    Model --> Check["Zod schema and retrieved-ID refinement"]
    Check --> Save["MongoDB transaction: trip and days"]
    Save --> Response["Return trip or share link"]
```

### Day chat edit

```mermaid
flowchart LR
    Browser --> Route["Chat route"]
    Route --> CheckOwner["Session, trip ownership, and daily chat limit"]
    CheckOwner --> Embed["Embed edit query"]
    Embed --> Search["Atlas Vector Search"]
    Search --> Model["Structured day revision"]
    Model --> CheckIds["Zod schema and freshly retrieved-ID refinement"]
    CheckIds --> Save["MongoDB transaction: update day and chat history"]
    Save --> Stream["Stream reply and updated day"]
```

The generation pipeline is:

1. Validate the trip brief and identify the signed-in user or limited guest.
2. Embed the brief for retrieval; a missing city guide is drafted for a signed-in request and embedded.
3. Retrieve matching guide chunks with Atlas Vector Search and rank candidate chunks by cosine similarity.
4. Ask the configured text model for schema-constrained itinerary output.
5. Reject output whose citations do not refer to supplied retrieved guide chunk IDs.
6. Save the trip and its day documents in a MongoDB transaction.

### Design decisions

| Decision | Why | Trade-off |
| --- | --- | --- |
| Validate citation IDs in Zod | Invalid or absent source IDs fail output validation instead of relying on the prompt alone. | Membership does not prove that a passage factually supports its activity. |
| Vector index nested over `guideChunks` | Embeddings are stored with guide chunks; the index uses `nestedRoot: "guideChunks"` and cosine similarity. | Embedding model or dimension changes require matching stored vectors and index configuration. |
| MongoDB is the source of truth | Trips, days, chat history, and usage are read and written on the server; user data is not persisted in browser storage. | User-specific pages need server-side database reads. |
| Cache the home example preview, not trip pages | The home preview uses `use cache` with `cacheLife("max")`; trip and shared-itinerary routes use request-time data. | Shared itinerary reads are not served from a page cache. |
| Default to configurable Google Gemini | The environment example recommends choosing a currently free Google AI Studio model; an optional Groq provider can handle text generation and edits. | Free model quotas and availability vary; embeddings still use Google's embedding API. |

## Tech stack

| Group | Tools and package versions |
| --- | --- |
| Frontend | Next.js `^16.4.6`, React and React DOM `19.3.0`, TypeScript `^5`, Tailwind CSS `^4`, CSS modules |
| Backend and data | MongoDB Node.js driver `^7.7.0`; MongoDB Atlas Vector Search |
| AI | AI SDK `^7.0.140`, Google adapter `^4.0.95`, Groq adapter `4.0.60`, Zod `^4.6.7` |
| Auth | Auth.js / `next-auth` `^5.0.0-beta.32`, Google OAuth |
| Quality | Vitest `^3.2.7`, ESLint `^9` with `eslint-config-next` `16.4.3`, GitHub Actions |

## Evaluation

Results from [docs/eval-results.md](docs/eval-results.md), dated 2026-12-29:

| Date | Chat model | Embedding model | Briefs | Completion | Citation failures | Retrieval top-5 topic hit rate | p50 latency | p95 latency |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026-12-29 | google: gemini-3.5-flash-lite | gemini-embedding-2 | 10 attempted of 10 selected | 9/10 (90.0%) | 0 | 10/10 (100.0%) | 10444 ms | 19069 ms |

This is a small, fixed sample of seeded-city briefs, not a broad quality benchmark. The failed Istanbul street food brief reports: `other: Failed after 3 attempts. Last error: AI_APICallError: This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.`

Reproduce the evaluation with `npm run eval`.

## Run it locally

### Prerequisites

- Node.js 20.9 or newer and npm.
- MongoDB Atlas with transaction support and a Vector Search index named `destination-guide-chunks` on the `destinations` collection; see [`docs/atlas-vector-index.json`](docs/atlas-vector-index.json).
- Google AI credentials for text generation and embeddings.
- A Google OAuth client to sign in.

Copy `.env.example` to `.env.local`, then set the local site URL to `http://localhost:3000`. Add this local Google OAuth redirect URI to the OAuth client:

```text
http://localhost:3000/api/auth/callback/google
```

Set these variables in `.env.local`; names only are listed here.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string. |
| `MONGODB_DB` | Database name; optional, defaults to `tripcraft`. |
| `NEXT_PUBLIC_SITE_URL` | Local site URL for metadata and links; set to `http://localhost:3000`. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Google key for text generation, guide embeddings, and query embeddings. |
| `GEMINI_CHAT_MODEL` | Google text model when using the default Google provider. |
| `AI_CHAT_PROVIDER` | Text provider selection; optional, defaults to Google. |
| `GROQ_API_KEY` | Groq key when using the Groq text provider. |
| `GROQ_CHAT_MODEL` | Groq text model when using the Groq provider. |
| `EMBEDDING_MODEL` | Google embedding model name. |
| `EMBEDDING_DIMENSIONS` | Vector size used for embeddings and the Atlas index. |
| `AUTH_SECRET` | Auth.js secret and key for guest identity hashes. |
| `OWNER_ID_SECRET` | Key used to derive stable owner IDs from verified Google email addresses. |
| `AUTH_GOOGLE_ID` | Google OAuth client ID. |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret. |

Install dependencies and run the seed script, development server, or tests:

```bash
npm install
npm run seed
npm run dev
npm test
```

## Quality and engineering

- The repository has 36 tests across nine test files.
- GitHub Actions runs dependency installation, ESLint, Next.js type generation, TypeScript checking, tests, and a build on pushes to `main` and pull requests.
- ESLint rules block `localStorage`, `sessionStorage`, and `indexedDB` usage for app and component code, including access through `window`; they also block browser cookie access through `document.cookie`.
- Private trip and day reads and mutations include the session owner's ID in their database filters.
- The seed script uses upserts; the origin backfill only updates destinations that are not already labelled, so both can be rerun safely.

## Limitations and next steps

- The guide corpus has five seeded cities; missing-city guides are AI-drafted rather than curated.
- Free-tier model availability and quotas can interrupt generation.
- Evaluation covers only ten seeded-city briefs.
- Citation validation checks retrieved-ID membership, not factual entailment; generated guide and itinerary details can still be wrong or stale.
- Shared itinerary pages are read from MongoDB at request time rather than cached.

Possible next steps:

- Expand the curated guide corpus and test coverage across more destinations.
- Increase evaluation sample size and include repeated runs under different model availability.
- Add a factual-support evaluation for each cited activity, beyond ID membership.
- Investigate a sourced freshness layer for venue details, opening times, and prices.

## About the author

Built by Imran Ahmed Khan, a Principal Software Engineer, to learn grounded RAG end to end. Connect on [LinkedIn](https://www.linkedin.com/in/imran-ahmed-khan-11b26730) and see [GitHub](https://github.com/imran2522).

## License

TripCraft is licensed under the [MIT License](LICENSE).
