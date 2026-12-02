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
- `games`: public read only, no write policy; rows are inserted by migrations. Spec 19 catalog, same policy: `categories` (roots ARCADE / PUZLE / DISPAROS / LABERINTO and subcategories with `parent_id`), `game_categories` (one `is_primary` row per game = the card category), `modes` (`2d`, `3d-general`, `3d-tercera`, `3d-primera` with `default_difficulty` 1–4) and `game_modes` (the modalities of each game with their difficulty). `lib/games-data.ts` reads the category from the catalog; `games.category_old` is history only and never read (after part 2 of the spec 19 migration `games.category` no longer exists).
- `scores.mode_id`: required, composite foreign key `(game_id, mode_id)` to `game_modes`, so the database rejects a modality the game does not have; all score queries take a `modeId` (`null` = all modalities, only for the global ranking and the library best score). `scores`: public read and insert (`with check (user_id is null)`), no update or delete. The CHECKs validate format, not that the game was played (known; anti-cheat is a future spec).
- Queries in `*-data.ts` are server only and throw on failure. Order: score desc, then `created_at` asc.
- `proxy.ts`: game ids come from a REST call with the public key (`AbortSignal.timeout` 1.5 s, cached 60 s in a module variable as an optimization only). If the call fails the request is let through.
- Not done yet: Supabase Auth replacing `useSession` / `lib/api.ts` (`login` / `register` are network-free stubs), session refresh in `proxy.ts`, saving contact messages. `scores.user_id` exists but is always null.
