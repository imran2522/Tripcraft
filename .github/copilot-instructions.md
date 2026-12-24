# TripCraft instructions

- Next.js 16 (App Router) + TypeScript. Read AGENTS.md and node_modules/next/dist/docs/ before using Next-specific APIs.
- next.config.ts enables cacheComponents: uncached data reads must sit inside <Suspense> (or use "use cache"). Follow the pattern in app/share/[slug]/page.tsx.
- Header and footer are shared components (components/SiteHeader.tsx, components/SiteFooter.tsx) rendered in app/layout.tsx. Pages must not add their own header or footer.
- Brand name in UI text is "Tripcraft". Repo and domain are spelled "tripcraft".
- Guide chunk ids look like `${slug}-${topic}` and are unique only within a destination. Always key lookups by destination id plus chunk id.
- Do not change lib/rag generation logic, auth behaviour, or the database schema unless a task says so. No new dependencies unless a task says so.
- Keep the existing style (CSS modules, current palette). Pages must work at 360px wide and stay accessible (labels, focus states, not colour alone).
- Never print or commit secrets (.env.local, API keys, MongoDB URI).
- After changes run `npx tsc --noEmit`, `npm run lint` and `npm run build`, fix errors, and list changed files plus anything I must do by hand.
- For signed-in users, trips, itinerary days, chat history and usage counters are read from MongoDB on the server. Never persist them in localStorage, sessionStorage, IndexedDB or cookies, and never cache them in the browser ("use cache: private" is not allowed for user data). The only browser-side state is the Auth.js session cookie.
- The user id always comes from the server session (auth()), never from request bodies, query strings or client state.
- Client components may hold in-flight or optimistic UI state only. After a mutation, re-sync from the server (router.refresh()) instead of keeping a long-lived copy of server data in useState.
