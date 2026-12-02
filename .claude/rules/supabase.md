---
paths:
  - "lib/supabase/**"
  - "lib/games-data.ts"
  - "lib/scores-data.ts"
  - "lib/api.ts"
  - "supabase/**"
  - "proxy.ts"
---

# Supabase (specs 06 and 11)

- `lib/supabase/client.ts` only for `"use client"` components; `server.ts` (`createServerClient` with `await cookies()` and `getAll` / `setAll`, not the old `get` / `set` / `remove`) only for Server Components and Route Handlers, inside `<Suspense>` when called from a page. `setAll` swallows the error because Server Components cannot write cookies.
- Both create one client per call (never a module-level variable) and throw naming the missing variable when called, not on import, so the build does not need them. Variables are read literally (`process.env.NEXT_PUBLIC_…`) and inlined at build time. The key is the `anon` / publishable one, never `service_role`.
- `games`: public read only, no write policy; rows are inserted by migrations. `scores`: public read and insert (`with check (user_id is null)`), no update or delete. The CHECKs validate format, not that the game was played (known; anti-cheat is a future spec).
- Queries in `*-data.ts` are server only and throw on failure. Order: score desc, then `created_at` asc.
- `proxy.ts`: game ids come from a REST call with the public key (`AbortSignal.timeout` 1.5 s, cached 60 s in a module variable as an optimization only). If the call fails the request is let through.
- Not done yet: Supabase Auth replacing `useSession` / `lib/api.ts` (`login` / `register` are network-free stubs), session refresh in `proxy.ts`, saving contact messages. `scores.user_id` exists but is always null.
