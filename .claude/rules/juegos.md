---
paths:
  - "lib/arcade/**"
  - "lib/magnet.ts"
  - "lib/player-name.ts"
  - "components/play-screen.tsx"
  - "components/use-fullscreen.ts"
  - "components/touch-pad.tsx"
  - "components/use-coarse-pointer.ts"
  - "components/game-*.tsx"
  - "components/magnet/**"
  - "app/juegos/**"
---

# Canvas games, the cabin, fullscreen and the magnet

Specs 07–14 hold the full rules of each game; this file keeps the contract and the traps.

## Engine contract (`lib/arcade/`)

Each game lives alone; the route and the engine know none of them. `index.ts` → `ARCADE_GAMES` is the only place that maps a `GameId` to a game (a game becomes playable by being added there; `play-screen.tsx` never names a game). It also holds `GAME_HELP: Partial<Record<GameId, GameHelp>>` (type in `help.ts`).

- `engine.ts` → `startGame(factory, canvas, handlers)`: `requestAnimationFrame` loop with `dt` capped at 0.05 s, keyboard (W A S D alias the arrows; `preventDefault` only while the game runs, so the game-over modal and the buttons keep working with the keyboard), pause and `destroy()`. It hands each game the site font from the `--font-press-start` CSS variable (`GameContext.font`).
- Two directions only: canvas → React through `GameHandlers` (`score` / `lives` / `level` / `over`, called only when the value changes, so React does not render at 60 fps; plus the engine-driven `field`) and React → canvas through `RunningGame` (`setPaused`, `setScreenAspect`, `input`, `destroy`). The game owns its state; React owns pause, the game-over modal and saving. P and the PAUSA button are the app's; a game has no pause control.
- Look: black strokes on `#6e8677` like Asteroides. Games draw their own HUD inside the canvas and the React HUD stays too (same values).
- Optional game options, all off by default so Asteroides is unchanged:
  - `wasdAsArrows?: boolean` (default `true`; with `false` A / D reach the game as `"KeyA"` / `"KeyD"` and W / S are ignored).
  - `pauseOnScreenChange?: boolean` (default `false`; `play-screen.tsx` listens to `fullscreenchange` and moves `running` → `paused`). On in BLOQUES, LADRILLOS, CULEBRA, CRUCE.
  - `usesPointer?: boolean` (default `false`): the engine listens to `pointermove` / `pointerdown` **on the canvas** (mouse only, left button only; removed in `destroy()`) and fills `GameContext.pointer` (`x` / `y` in logical field coordinates, `moved` / `pressed` reset every frame, also while paused). Listening on the canvas, not `window`, keeps a click on the fullscreen "VENTANA" button from reaching the game. Pointer games get no magnet. A finger on the canvas does nothing; touch plays through the gamepad (spec 20).
  - `resize(width, height)` (wide playfield, spec 09): see below.
- `lives` stays `number`: a game without lives is still an open gap (BLOQUES uses `lives(1)` / `lives(0)`).
- **Ordered keys:** `GameContext.pressed: readonly KeyCode[]` is the engine's own per-frame array of presses in arrival order (same data as `hit`). The engine empties it in place (`pressed.length = 0`) every frame, so it must stay the same array; a game must not keep it.
- Timers and animation clocks only advance in `update` (frozen while paused).
- F (fullscreen), P (pause), for games with help H, and for games with a 3D view V (spec 16) and the radial-menu key (Q by default, spec 17) are taken by the cabin; in free-flight mode W A S D, Shift, Space and C belong to the flight. A future game that needs one of them must solve that in its own spec and add it to `RESERVED_KEYS` in `lib/view-preference.ts`.

## Touch gamepad (spec 20)

One gamepad for every game, variant C "portable console". `TOUCH_PADS: Partial<Record<GameId, TouchPad>>` in `index.ts` (types in `touch-pad.ts`): the cross slots the game reads (`dirs`, label or `""`; missing slots are hatched and do nothing) and 1–3 `actions` `{ code, label }` (A, B, X; with one action B is drawn dashed "SIN USO"). No entry → no gamepad.

- **Engine:** `RunningGame.input(code, down)` presses / releases a `KeyCode` through the same `press` / `release` as the keyboard (no W A S D aliases, no synthetic `KeyboardEvent`). The engine registers keys while paused, so the gamepad itself only sends with phase `running` and nothing pausing the run.
- **Component** `components/touch-pad.tsx`: `useTouchKeys(input, enabled)` (one `Set` of pointer ids per key, `setPointerCapture`, so several buttons at once and dragging out does not release; releases everything when disabled, on a new run, `blur` and hidden tab; `navigator.vibrate(10)` per touch, never with reduced motion), `TouchCross` (one-piece cross, size from `--cross`), `TouchActions`, `ConsolePill` (48 px tall hit area).
- **Layout is CSS only:** with `pointer-coarse:` the cabin `<main>` becomes the console grid (portrait: head / screen / cross + actions / pills; landscape: left grip / screen / right grip), any width and also in fullscreen. With a mouse nothing changes. Buttons that live in two places (help, SALIR, PAUSA, PANTALLA, VISTA 3D, MENÚ 3D) are rendered twice and `portrait:` / `landscape:` show one. The screen cell is a size container: the screen width is `min(100cqw − 26px, (100cqh − 26px − --title) × --fa)`. In landscape windowed a "TOCA: PANTALLA COMPLETA" button sits at the bottom of the screen.
- **JS only where needed:** `components/use-coarse-pointer.ts` (`useSyncExternalStore`, false on the server) for MODO LIBRE (disabled, dashed "NO TÁCTIL", `RadialItem.dashed`) and for the fullscreen aspect: with the console it is the screen cell minus bezel (and title in portrait), not the window. `use-fullscreen.ts` calls `screen.orientation.lock("landscape")` on entering with a coarse pointer and `unlock()` on leaving; missing APIs or rejections are ignored.
- **3D:** gamepad presses go through `Scene3D.mapKey` too (the key sent on press is the one released).
- **Testing:** `playwright-core` with `hasTouch` + `isMobile` gives `pointer: coarse`; hold several fingers with CDP `Input.dispatchTouchEvent`.

## 3D view (spec 16)

A view only replaces `draw`; rules, `update`, field and scores are identical in 2D and 3D. Since spec 19 each **modality** (2D or a 3D game camera) has its own ranking: the run takes the modality of the view and camera when it starts; until the first point or 3 s (`MODE_GRACE_MS`) a change just applies, after that V / VISTA 3D / VISTA 2D / camera sectors open `ModeChangeDialog` ("CAMBIAR Y REINICIAR" restarts in the new modality, Esc keeps playing) and the radial sectors that would restart have a dashed label. The cabin shows the MODALIDAD plate (`components/mode-badge.tsx`, difficulty meter of 1–4 squares + text), the game-over modal shows it, `submitScore(gameId, modeId, …)` saves it and the monument shows the top of that modality (`RankingState.subtitle`). A modality the game lacks in `game_modes` (only the `?skin3d=prueba` scene) has no ranking and the modal does not offer to save.

- **Engine:** optional `ArcadeGame.snapshot?()` returns a live read-only object (getters, always the same, called once per run) exposed as `RunningGame.state`; `RunningGame.setView(view | null)` makes the engine call `view.render(dt)` (dt 0 while paused or over) instead of `game.draw()`, `view.fieldResize(W, H)` on aspect changes and, for `usesPointer` games, `view.unproject(nx, ny, out)` to map the mouse through the active camera (false → the move is ignored). `destroy()` drops the view; the cabin disposes it.
- **Registry:** `ARCADE_SKINS_3D: Partial<Record<GameId, Scene3DLoader>>` in `lib/arcade/index.ts`, dynamic `import()` only (three.js never enters the cabin chunk; 2D downloads none of it). Scenes live in `lib/arcade/3d/<id>.ts` (CULEBRA, spec 18: `culebra.ts` plus `culebra-modelos.ts`, `culebra-rosa.ts`, `culebra-eventos.ts`); contract in `lib/arcade/3d/types.ts` (no three.js import). Optional `Scene3D.mapKey(code)` translates a key before the engine (`use-view-3d.ts` applies it in capture phase with a synthetic `KeyboardEvent`, ignores repeats, releases the translated key with the original, skips it while flying, with the radial menu open or in a text field): CULEBRA uses it for keys relative to the head in TERCERA and PRIMERA (← / → turn, ↑ / ↓ nothing), computed on the direction after the queued turns (`snapshot().pending`); the game still receives absolute arrows. `?skin3d=prueba` (non-production) loads `lib/arcade/3d/prueba.ts` for any game.
- **Cabin** (`components/play-screen.tsx` + `components/use-view-3d.ts`): "VISTA 3D" (V, `aria-pressed`) and "MENÚ 3D" (opens the radial menu, spec 17), same guards as P / F / H. A second canvas on top (`pointer-events: none`, new one per run because a disposed context cannot be reused); the 2D canvas stays at `opacity: 0` and keeps receiving the mouse. Fallback (failed `import()`, factory throws without WebGL, `webglcontextlost`): back to 2D without restarting, button disabled "3D NO DISPONIBLE" until leaving the cabin. Preferences `av_view` (default 2d) and `av_camera` (`lib/view-preference.ts`); with reduced motion the first camera is always general. In 3D the magnet starts **off** for every scene and only mounts after the IMÁN sector turns it on (never in flight). The orbit camera `libre` was retired in spec 19 (`av_camera = libre` reads as `general`); MODO LIBRE (flight) is the way to look around. Pause card lets the mouse through in 3D. Game-over modal in 3D: no veil, bottom-left, so the monument shows.
- **Radial menu and free flight (spec 17):** `components/radial-menu.tsx`, 8 sectors (MODO JUEGO, MODO LIBRE, TERCERA, PRIMERA, GENERAL, IMÁN, VISTA 2D, TECLA), only in 3D while `running` / `paused`. Hold the key and release over a sector, or tap and pick with mouse / arrows + Enter; Esc closes. While open it pauses the run (`setPaused(… || radialOpen)`), P does nothing and it owns the keyboard in the capture phase except F. C no longer cycles cameras. MODO LIBRE sets the rig camera `"vuelo"` (not in `CAMERA_KINDS`, never saved): the run is paused, W A S D / Shift / Space / C are caught in the capture phase by `use-view-3d.ts` and never reach the engine (key-ups do, so no game key sticks), left drag looks; the cabin fills `Scene3DContext.fly` and the rig reads it (240 u/s, ×3, accel 0.15 s, z ≥ 4, ≤ 1600 from the field centre). Leaving (MODO JUEGO, a camera sector, P or Esc) travels back in 0.6 s even while paused and the run **stays paused**. Key in `av_radial_key` (`readRadialKey` / `writeRadialKey`, reserved keys answer "TECLA OCUPADA").
- **Kit** (`lib/arcade/3d/kit/`): `PALETTE_3D` (the six tones only), `createRenderer` (`preserveDrawingBuffer` for the magnet halo), `createFacetMaterial` (face normal from derivatives, quantized in the shader to 3 palette tones; no three.js lights, no emissive, no fog), `createEdgeKit` (black 2 px `LineSegments2`, 1 px fallback; `createDynamic(capacity, clip)` gives a buffer rewritten in place, spec 18), `createStage` (field floor, low wall, outer floor with grid, horizon; `clip` planes for playable figures; `sceneY` flips the logical y), `createCameraRig` (general / tercera / primera, `vuelo` with `setFly`; no `OrbitControls` since spec 19, ranking pose, transitions on the real clock), `createHud` (+ `drawPlatedText`, camera label), `createOffscreenMarkers` (`point(…, hollow)` draws a hollow triangle, spec 18), `createRankingBoard` (top 10 from `fetchTopScoresClient` in `lib/scores-client.ts`: no cache, `.retry(false)`, "NO SE PUDO CARGAR" on error; the saved row is inverted, row 11 if outside the top), `createPerfMonitor` (4 downgrade levels under 30 fps), `createPool`, `disposeAll` (ends with `forceContextLoss`). Units: 1 = 1 logical px, z up.
- **Scene traps (spec 18):** the rig freezes its follow while paused (`frozen`), so a state forced while paused shows the old camera pose; events deduced from the snapshot must keep their previous values in preallocated arrays and only animate with the game `dt`.
- **Testing:** headless Chrome needs `--use-angle=swiftshader --enable-unsafe-swiftshader` for WebGL (software: ~25 fps, not a real fps measure); `--disable-webgl --disable-3d-apis` tests the fallback. The 3D canvas can be read with `drawImage` (`preserveDrawingBuffer`).

## Wide playfield (spec 09)

The logical field is always 480 high (`FIELD_HEIGHT`); its width is `clamp(round(480 × screen aspect), 480, 853)` (`FIELD_MIN_WIDTH` / `FIELD_MAX_WIDTH`). The aspect is the window's in fullscreen and 1 windowed. Opt-in per game: the engine only widens the field when the game implements `resize`. `GameContext.W` / `H` are properties of one mutable object, so a game must read `g.W` every time and never copy it. The engine applies the new aspect at the start of the next frame (setting `canvas.width` clears it; the frame redraws) and tells React with `GameHandlers.field`. Asteroides' `resize` remaps `x` proportionally with 1.5 s of invulnerability; before its first `update` it regenerates the wave instead. Windowed and fullscreen scores are therefore not comparable (both are mixed in the rankings, decided in spec 11).

## Cabin (`components/play-screen.tsx`)

- Starts the engine when loading ends (`loaded = phase !== "loading"`), destroys it on restart and unmount, and uses the real final score (`baseScore / 2` and "SIMULAR FIN DE PARTIDA", only when `NODE_ENV !== "production"`, are for games without an entry in `ARCADE_GAMES`).
- **Saving a score:** "TU NOMBRE" field (uppercase, max 14; prefilled with `av_player_name`, else the simulated session's name, else empty; button disabled while empty; Enter submits; focused on open only without a coarse pointer, so the phone keyboard does not pop up, spec 22) and "GUARDAR PUNTUACIÓN" → `submitScore`. States `idle` → `saving` → `typing` → `done`, or `error` (name kept, "REINTENTAR", `av_player_name` not written). Only a game in `ARCADE_GAMES` writes to the database. Guards: `saving` ref (no double submit) and `saveRun` counter (a response after "JUGAR DE NUEVO" is discarded). A retry after a lost response can duplicate a row (accepted). The P / F / H shortcuts ignore key presses whose target is an `<input>`.
- `av_player_name` (`lib/player-name.ts`) is not `av_user`: the remembered name belongs to the device; the simulated session will disappear with real auth. Both helpers tolerate a missing or blocked `localStorage`.
- **Help "?" (spec 14):** with `GAME_HELP[game.id]`, the top bar shows "?" (`aria-label="Ayuda del juego"`) and H toggles `components/game-help-dialog.tsx` (only while `running` / `paused` and with the magnet dialog closed). While open the run is paused (`setPaused(… || helpOpen)`) and P does nothing; opening it cancels an active magnet effect; game over and restart close it. Build the help from the game's own data (like `culebraHelp` from `FOODS`) so it cannot drift from the rules.

## Fullscreen (`components/use-fullscreen.ts`, spec 08)

`useFullscreen<T>()` → `{ ref, supported, active, toggle }`. The whole `<main>` goes fullscreen (so the modal stays visible) but, while `active`, only the canvas is shown (no cabin frame, React HUD, buttons bar, vignette / scanlines or "SIMULAR"); with a coarse pointer the console layout of spec 20 stays, gamepad included. Enter: "PANTALLA COMPLETA" buttons or F (ignored when held or with Ctrl / Meta / Alt). Leave: "VENTANA" over the bottom-right corner (bottom, because the canvas draws "NIVEL n" top-right), F or Esc.

- `active` comes from `fullscreenchange`, never from the click. `supported` uses `useSyncExternalStore` (`false` on the server and while hydrating) to avoid a hydration mismatch.
- With `cacheComponents` Next keeps the previous route hidden instead of unmounting it, and the browser does not leave fullscreen for a hidden element: the hook calls `document.exitFullscreen()` in an effect cleanup.
- Layout: windowed cabin width `min(100%, 860px, calc(100svh - 170px))`; fullscreen container has the field's `aspect-ratio` and width `min(100vw, calc(100svh * W / H))`. `<main>` takes `bg-crt-bg` because the browser only draws that element. The canvas is never stretched. The aspect is sent with `setScreenAspect` on entering / leaving, on `resize` while in fullscreen (the window size changes after `fullscreenchange`) and when an engine starts.
- The pause card says "Pulsa P para reanudar" (REANUDAR is hidden). While the game-over modal is open only F works.
- Wake Lock is requested on entering, released on leaving / unmounting, requested again on `visibilitychange`; a missing or rejected one is ignored.

## Magnet easter egg (spec 10)

Mouse-only; touches neither the engine nor the games. `lib/magnet.ts`, `components/magnet/` (`magnet-layer`, `magnet-halo`, `magnet-dialog`), `public/cursors/iman.svg`. Only over a game in `ARCADE_GAMES` without `usesPointer`, while `running` / `paused`, and only with `(hover: hover) and (pointer: fine)`.

- Flow: `idle` → left mouse click (`button === 0`, `pointerType === "mouse"`) → `active` 10 s → `dialog` → close → `idle`. The state lives in `play-screen.tsx` because the dialog pauses the game (`setPaused(phase === "paused" || magnet === "dialog")`, P ignored while open). A game over cancels the effect and the dialog never opens; restart resets it.
- `magnet-halo` is a separate 300×300 canvas that copies the game canvas under the pointer and redraws it distorted; the game canvas is never modified. Full strength 8 s, fade 2 s; with `prefers-reduced-motion` (read live) no wobble and no fade.
- Cursor on a capture layer (`z-[5]`, below the fullscreen exit button); the halo has `pointer-events: none`. The dialog is a child of `<main>` (shows in fullscreen). Its sources follow `.claude/rules/fuentes-citadas.md`; the flat-panel claim is a physics inference.

## Covers

`components/game-cover.tsx` draws 96×56 covers with only four palette tones (`#0e1511`, `#2f3b34`, `#748c7d`, `#8aa293`), lines pixel by pixel (no antialiasing). An id without a branch draws a neutral background.

## Testing notes

- Overriding `Math.random` with `addInitScript` breaks React in `next dev` (buttons stop reacting): use it only to read the canvas and the HUD, test the modal with normal randomness.
- In the headless MCP browser the PANTALLA COMPLETA button may not enter fullscreen; the F key does.
- The Playwright MCP browser only allows `localhost:3000`, so the browser insert to `supabase.co` is blocked: verify the UI flow with `page.route`, the real insert with `supabase-js` from Node. Alternative (spec 13): `playwright-core` from the npx cache driving `/usr/bin/google-chrome` headless, which is not limited. Game state is read from canvas pixels.
- Magnet: use `page.mouse` for hover and clicks; simulate touch by overriding `matchMedia`.
