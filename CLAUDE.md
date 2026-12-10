# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault is a platform for playing games online and competing for the highest score. Every feature was built from a spec in `specs/NN-slug.md` (01–14, 16–25 and 27 implemented, 15 is a draft; read the spec of the area you touch for its decisions). Games and scores live in Supabase; five games are playable (`asteroides`, `bloques`, `ladrillos`, `culebra`, and `cruce` from spec 23, a game-jam proposal: square 480 × 480 field without `resize`, data and help in `lib/arcade/cruce-datos.ts`), on phones and tablets too through a touch gamepad (spec 20, `TOUCH_PADS`); auth is still simulated. Talk to the user in Spanish.

Detail that only matters for some files lives in `.claude/rules/` and loads when you work with them: `juegos.md` (engine, cabin, fullscreen, magnet, game testing), `supabase.md`, `contacto.md`, `fuentes-citadas.md` (Historia and magnet texts).

The visual source of truth is `references/Arcade Vault.dc.html` (plus `games.js` for the covers and the game logic to port; `support.js` is the prototype's generated runtime, never edit or port it). For the landing, the header/footer and "Acerca de" it is `references/home-about/`. If code and reference disagree on **layout** (positions, sizes, typography, texts, breakpoints), the reference wins. **Color and effects** follow `specs/04-paleta-tv-antigua.md` (old-TV palette, black text, scanlines and refresh band), which wins over the neon references.

## Commands

`npx tsc --noEmit` type-checks (no script). Playwright (`e2e/`, `playwright.config.ts`) runs a read-only smoke test (`e2e/humo.spec.ts`, project `humo`: pages, the five games, 404s) and the performance measurement (`e2e/rendimiento.spec.ts`, project `rendimiento`, spec 26) against `BASE_URL` (default `http://localhost:3000`); there are no unit tests, and the e2e for the contact email service is a future spec.

**Docker test environment** (spec 25, `docs/entorno-docker.md`): `Dockerfile` (multistage `deps` → `build` → `runner` standalone, plus `e2e`) and `docker-compose.yml`. `docker compose up -d --build web` serves the production build at `http://localhost:3000` against the current Supabase; `docker compose --profile e2e run --rm e2e` runs the smoke test (`VIDEO=on|retain-on-failure|off`, default `on`: one `.webm` per scenario, passed or failed, shown in the report; spec 27) and `docker compose --profile e2e up -d informe` serves its report at `http://localhost:3001`. `web` and `next dev` share port 3000 and are mutually exclusive: check the port is free first and never stop the user's `next dev`. Only the two `NEXT_PUBLIC_SUPABASE_*` reach the image as build args; never `env_file: .env` (it holds `DB_PASS`, `SONAR_TOKEN`, `RESEND_API_KEY`). Ports are published with an explicit `127.0.0.1` (Docker Desktop ignores the daemon's `ip`), and every `FROM` is pinned by tag and digest; the Playwright image tag must match `@playwright/test`. There is no local Supabase (removed in spec 25: its CLI publishes on all interfaces).

**Performance** (spec 26, `docs/pruebas-performance.md`): `/perf [versiones|medir]` runs the `@perf-tester` agent: always a clean start (removes containers, own images, build cache, volumes, `e2e/resultados/`, `.next/`; stops and warns if a `next dev` holds port 3000), starts everything in order, checks stable versions and Trivy CRITICAL/HIGH, runs the smoke test, the Playwright `rendimiento` project (FPS with CPU ×4 for the five games plus Culebra 3D, LCP/CLS, never video) and k6 HTTP one after another, writes a self-contained `specs/perf/informes/<date>.html` and proposals in `specs/perf/<slug>/propuesta.md`, and removes everything at the end. It never scales containers, never writes to Supabase, never implements proposals, and image-bump PRs go to `qa`. Measurement stack in `perf/docker-compose.yml` (k6, InfluxDB 1.x on `127.0.0.1:8086`, Grafana on `127.0.0.1:3002`) joined to the `arcade-vault-red` network of the spec 25 compose; exactly three services per compose, no replicas. Playwright projects: `humo` (default of the `e2e` image and CI) and `rendimiento`; run the smoke test locally with `npx playwright test --project=humo`. `?fps=1` on `/juegos/<id>/jugar` shows the FPS counter outside production or in a `web` image built with `NEXT_PUBLIC_FPS_OVERLAY=1`.

Node is pinned to **26.15.0** (LTS "Lithium", spec 26) in `.nvmrc`, `engines` and the `Dockerfile`, installed with nvm. Claude's shell does not load `~/.bashrc`, so without nvm it falls back to the apt Node 22: prefix commands with `source ~/.nvm/nvm.sh && nvm use >/dev/null &&`.

If `next dev` keeps serving an old `app/globals.css` after you edit it, stop it, delete `.next/dev` and start it again. Do not run `next build` while `next dev` is running. Restart `next dev` after editing `.env` (`NEXT_PUBLIC_*` are inlined at build time).

Hooks (`.claude/settings.json`) run Prettier and `eslint --fix` on every file Claude edits (`PostToolUse`) and on every changed file at the end of each reply (`Stop`, blocks only once). Edit and create files with Edit / Write, not `sed -i`, `cat >` or scripts; use `sed` only for mass mechanical replacements. `.prettierrc.json` is deliberately an empty `{}` (prettier.io's option philosophy): do not add options unless the project really needs one. `.prettierignore` lists only tracked files that must not be formatted (`references/`, `.agents/`, lockfiles, `public/`, `specs/`).

## Spec Driven Design workflow

1. `/spec <feature>` writes `specs/NN-slug.md` with status `Draft` / `Borrador`. It never writes code.
2. A human changes the status to `Approved` / `Aprobado`. **The agent never does this.**
3. `/spec-impl NN-slug` refuses anything not Approved, works on branch `spec-NN-slug` and commits each step as `spec-NN-step-MM` (`AutoCommitSteps: true` in `specs/.spec-config.yml`). Nothing is pushed. Each spec ends with a `docs: spec NN implementado` commit (status → `Implementado`). **Branch flow (spec 27):** `spec-NN-*` (and `fix-sonar-*`) branch from `qa`, their PR goes to `qa` (`gh pr create --base qa`, since `main` stays the default branch), and `main` only receives the PR `qa → main`. Both branches are protected (admins too, no direct push, merge commit only, never squash or rebase). Required checks: on `qa`, `SonarCloud` and `e2e` (strict); on `main`, `SonarCloud`, `e2e` and `Origen qa` (not strict; `.github/workflows/origen-qa.yml` fails if the PR's source is not `qa`). `.github/workflows/e2e.yml` runs the spec 25 smoke test in Docker only on PRs to `qa` and `main`, never on push, and uploads `e2e-resultados` (HTML report with one video per scenario). `.github/workflows/sonarcloud.yml` (spec 24, config in `sonar-project.properties`) analyzes PRs to `qa` and `main` and every push to `main` (Sonar's baseline); the job fails when the quality gate fails. If the gate fails on a false positive, mark it in Sonar with `/scan-sonarqube` and re-run the job; never bypass the protection.

Implement what the approved spec says. Changes go into the spec first; out-of-scope requests go into a future spec.

`/spec`, `/spec-impl` and `/frontend-design` come from external repos (pinned in `skills-lock.json`): edit the files under `.agents/skills/`, not the `.claude/skills/` symlinks, and review the diff before re-running `npx skills` to update them. `/add-game`, `/game-jam`, `/skin-3d`, `/mobile-port`, `/spec-impl-game` and `/scan-sonarqube` live only in `.claude/skills/`.

**SonarCloud:** `/scan-sonarqube [clave|archivo]` runs the `@scan-sonarqube` agent (Scan-SonarQube) on project `p8751771-hue_arcade-vault` through the REST API with `curl`; the token is `SONAR_TOKEN` in `.env` (gitignored, listed empty in `.env.example`; Claude's shell does not load `.env`, so the agent reads it per command and never prints it). It validates each finding against the code and project rules before fixing (Sonar can be wrong: PR #40 was a false positive), keeps one GitHub issue per finding (label `sonarqube`, no duplicates, already-fixed ones closed with a link to their PR), and only with the user's approval prepares fixes on `fix-sonar-<clave>` branches, opens PRs and changes the status in Sonar. It never merges.

`/spec-impl-game NN` is `/spec-impl` (it reads and follows `.agents/skills/spec-impl/SKILL.md`) plus, once the spec is `Implementado`, the `/skin-3d <id>` cycle and then the `/mobile-port <id>` cycle, one after the other, never in parallel, scoped to the spec's game (everything if no game id can be deduced).

**New games:** start with `/add-game` (combined spec in `Borrador`; technical contract in `.claude/skills/add-game/guia-integracion.md`). A game needs a `games` row via migration (plus its `game_categories` rows and at least its `game_modes` row for `2d`, spec 19, or no score can be saved) **and** an entry in `ARCADE_GAMES` (without it the cabin shows the placeholder and nothing is saved) **and** a cover branch in `components/game-cover.tsx` **and** its `TOUCH_PADS` entry (without it the game cannot be played on mobile). Only the logic is ported, never the commercial name or look. Agents `@game-planner` and `/game-jam <tema>` propose games and write specs only (details in their files in `.claude/agents/`); the shared TO DO is `references/game-suggestions-todo.md`.

**3D skin:** one command, `/skin-3d [id]`, runs the `@skin-designer-3d` agent through its whole cycle: audit that every game in `ARCADE_GAMES` has a switchable immersive 3D view (WebGL / three.js) that keeps the spec 04 brand (palette only, no neon, same rules and scores as 2D), promote what the human approved, implement it, and create the missing proposals. Like `/game-jam`, each proposal lives in `specs/skin-3d/<base|id>/` (`propuesta.md`, `spec.md` or `spec-a.md` / `spec-b.md`, `diseno.md`, `assets/`), and the audit in `specs/skin-3d/auditoria.md`. A proposal only becomes `specs/NN-skin-3d-<base|id>.md` after the human sets one variant to `Aprobado` inside its folder. The base mechanism (spec 16: three.js loaded with `import()`, V key, `ARCADE_SKINS_3D`, kit in `lib/arcade/3d/kit/`, test scene with `?skin3d=prueba` outside production) and the radial tools menu with free flight (spec 17: Q key, magnet off in 3D) are implemented; CULEBRA has the first game scene (spec 18: walled enclosure, key rose for its absolute keys, events deduced from the snapshot). Details in `.claude/rules/juegos.md`.

**Mobile review:** one command, `/mobile-port [ruta|id]`, runs the `@mobile-porter` agent through the same cycle as `/skin-3d`: audit every page and game on phone and tablet sizes (Playwright with `pointer: coarse`, plus the Android emulator's Chrome: the one `adb devices` lists, or else one it starts; at the end it clears the emulator's caches and kills the emulator and `next dev` it started, deletes `.next/dev` and leaves the environment clean, never touching ones that were already running. Before launching the agent, the skill asks first whether to test 2D, 3D or both, then which options of the doc to use (GPU, AVD, `adb reverse`, fluidity tweaks) with recommendations for that modality; in the emulator every agent action is visible to the user: window open, `show_touches`, paced taps; the evidence of every e2e test is a video, Playwright `.webm` and emulator `screenrecord` `.mp4`, never images) against spec 20 and `docs/pruebas-mobile-android.md`, promote approved fixes, implement them and propose new ones. Audit in `specs/mobile/auditoria.md`, proposals in `specs/mobile/<slug>/`, promoted as `specs/NN-mobile-<slug>.md`. The skill always ends by asking whether to review in emulators.

## Next.js version warning

This is Next.js 16.4 / React 19.3, newer than most training data. `AGENTS.md` requires reading the version-matched docs in `node_modules/next/dist/docs/` (App Router under `01-app/`) before writing Next.js code, and heeding deprecation notices.

Non-default `next.config.ts` settings:

- **`cacheComponents: true`**: data fetching is dynamic by default; opt into caching with `use cache` (+ `cacheLife` / `cacheTag`). Uncached dynamic access (`cookies()`, `fetch`, `searchParams`) outside `<Suspense>` can fail the build. Do **not** export the `runtime` segment config.
- **`partialPrefetching: true`**: `<Link>` prefetches only the App Shell; use `prefetch={true}` for URL-specific cached content.
- **`experimental.agentFeedback: false`** on purpose: with `true`, `next dev` adds a feedback block to `AGENTS.md` that keeps it always modified.
- Tailwind v4 through `turbopack.rules` (`@tailwindcss/turbopack`); there is no `postcss.config`. Theme in `app/globals.css` `@theme inline`.

## Skills

Usa siempre `/frontend-design` para diseñar la interfaz de usuario en este proyecto.

## MCP servers

`.mcp.json` registers the Supabase MCP server. Use it to inspect tables, apply migrations and regenerate `lib/supabase/database.types.ts`; every schema change must also be saved as a file in `supabase/migrations/`.

## Data rules

- Pages read Supabase inside `<Suspense>` with `components/data-states.tsx`. Every `catch` around a read starts with `unstable_rethrow(error)`, otherwise it swallows Next's prerender rejection of `cookies()` and logs a false error at build.
- There is never fallback data: if the database fails the screen says "NO SE PUDO CARGAR"; rankings are not cached (a new score must show on reload).
- Test rows written to `scores` use the player name `USUARIO-TEST` and only that name. The one exception, asked for by the user (spec 19), is Claude's full games per modality, saved as `CLAUDE`: they are real games and stay in the ranking.
- Every score has a modality (`scores.mode_id`: `2d`, `3d-general`, `3d-tercera`, `3d-primera`) and each modality has its own ranking; the difficulty is only a label (spec 19).
- The landing's `ACTIVITY`, `TOP_PLAYERS` and `STATS` in `lib/home.ts` are invented example data; no `Date.now()` or database reads there.
- `proxy.ts` returns the real HTTP 404 for unknown game ids on `/juegos/:id` and `/juegos/:id/jugar` by rewriting to `/_not-found`, because with `cacheComponents` the shell is sent first and `notFound()` only yields a 200 with the 404 UI. Add new game routes to its `matcher`. `/juegos/[id]/jugar` lives outside `app/(site)/` on purpose (no header, no footer).

## Conventions

- **Colors:** only the `crt-*` tokens (spec 04 has the palette and contrast table). `crt-ink` / `crt-ink-2` are the only text colors; `crt-ok` / `crt-warn` / `crt-err` only for icons and borders (no hued color reaches 4.5:1 as text). Hover, focus and active are inverted (black background, `crt-invert` text); keyboard focus is a 2 px black outline. `.card-crt` inverts as a whole, so its children use `text-current` or `group-hover:`. No per-game colors and no medal colors (the top 3 are marked in black). Darkening layers are capped so black text keeps ≥ 4.5:1.
- **Forbidden** in `app/`, `components/` and `lib/` (except comments and the `color` data of `lib/games.ts`): `#00f5ff`, `#ff006e`, `#f5ff00`, `#00ff88`, `#39ff88`, `#e6e9ff`, `#8a8fb5`, `#0a0a0f`, `#ffcf3a`, `#ffd24a`, `#ff5f56`, their `rgb(…)` and colored `text-shadow` / `box-shadow`.
- Landing buttons are `.btn-cut*`, not `.btn-crt`. The landing `<main>` sets `leading-[1.5]`; the rest of the app is `line-height: normal`. Body font stays Courier Prime (the reference's JetBrains Mono is not loaded).
- **Breakpoints** use Tailwind arbitrary variants, never `window.innerWidth`. Spec 01 screens use 760 px (`min-[760px]:`), the header 840 px, the landing and "Acerca de" keep their reference's breakpoints. Tailwind v4's `max-[Npx]:` is `width < N` while the reference's `max-width: N` includes N, so write N+1 (`max-[981px]:` ≡ `max-width: 980px`).
- Grids use plain `1fr` tracks (`grid-cols-[repeat(4,1fr)]`), not `grid-cols-4` (`minmax(0,1fr)`), because the reference lets wide content widen a column.
- The header follows its reference's CSS literally, so the logo and button wrap at 1280 (as in the prototype); the one agreed deviation is a 12 px gap on mobile so it fits at 390. `SiteHeader` is wrapped in `<Suspense>` because `usePathname()` suspends.
- `Reveal` only sets `data-reveal="armed"` from the client when the section is below the fold and motion is allowed, so with no JavaScript or `prefers-reduced-motion` nothing is hidden. `prefers-reduced-motion` is handled globally.
- Press Start 2P has no uppercase Ó/É: titles like "SIN CONEXIÓN" show a lowercase-looking accent (accepted, same as the reference).
- The Playwright MCP browser hides scrollbars: check them with a real Chrome screenshot.
- **Mobile changes (mandatory, see README):** after any change or new work that affects mobile (responsive layout, breakpoints, touch controls, the play screen on phones), always ask the user whether they want to emulate the device to review it manually, before calling it done. If yes, follow `docs/pruebas-mobile-android.md` (several emulator sizes, `adb reverse tcp:3000 tcp:3000`, `http://localhost:3000`, its "Qué revisar en cada tamaño" checklist).
- `app/layout.tsx` types its props with the global `LayoutProps<"/">` helper (no import needed).
