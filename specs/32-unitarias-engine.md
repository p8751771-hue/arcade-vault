# SPEC 32 — Pruebas unitarias del motor de juegos con Vitest

> **Estado:** Implementado
> **Depende de:** SPEC 07, SPEC 09, SPEC 12, SPEC 13, SPEC 14, SPEC 16, SPEC 20
> **Fecha:** 2026-12-18
> **Objetivo:** Cubrir `lib/arcade/engine.ts` con pruebas unitarias de Vitest que fijen su comportamiento actual, sin cambiar una sola línea del motor.

---

## Por qué existe este spec

El proyecto no tiene pruebas unitarias: solo el humo, el píxel y el rendimiento de Playwright (specs 25, 26 y 28). `engine.ts` es el único punto por el que pasan los cinco juegos, y sus reglas (alias W A S D, `dt` acotado, campo ancho, avisos solo al cambiar, vista 3D, gamepad táctil) solo se comprueban hoy jugando. Una prueba unitaria las fija y avisa si una edición futura las rompe.

Las pruebas **documentan lo que hace el motor hoy**, no lo que debería hacer. Si una prueba descubre un comportamiento raro, se deja escrito tal cual (con un comentario) y el arreglo va a un spec futuro.

---

## Alcance

**Dentro:**

- Vitest como dependencia de desarrollo, con cobertura V8 y entorno `jsdom`.
- `vitest.config.mts` en la raíz, limitado a `lib/**/*.test.ts`.
- Scripts `test` y `test:cobertura` en `package.json`.
- Un archivo de utilidades compartidas para las pruebas del motor (canvas falso y bucle paso a paso).
- Dos archivos de pruebas del motor: entrada (teclado, `input`, ratón) y ciclo (bucle, pausa, avisos, campo, vista, destrucción).
- Umbral de cobertura sobre `lib/arcade/engine.ts`.

**Fuera (para specs futuros):**

- Cambiar `lib/arcade/engine.ts`. Ni siquiera para arreglar lo que las pruebas descubran.
- Pruebas unitarias de los juegos (`asteroides.ts`, `culebra.ts`…), de la cabina o de componentes React.
- Correr Vitest en CI (`.github/workflows/`) y en la imagen Docker `e2e`.
- Enviar la cobertura a SonarCloud y quitar `sonar.coverage.exclusions=**/*` de `sonar-project.properties`. Con un solo archivo cubierto, la condición «cobertura del código nuevo ≥ 80 %» bloquearía casi cualquier PR.
- Añadir los datos de Vitest al panel del README (spec 29).

---

## Modelo de datos

Este spec no añade estructuras de datos a la aplicación. Solo añade archivos de prueba y configuración.

**Archivos nuevos o tocados:**

| Archivo                                | Qué contiene                                                                                    |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `package.json`, `package-lock.json`    | `vitest`, `@vitest/coverage-v8` y `jsdom` en `devDependencies`, con versión exacta; dos scripts |
| `vitest.config.mts`                    | entorno `jsdom`, `include: ["lib/**/*.test.ts"]`, cobertura V8 de `lib/arcade/engine.ts`        |
| `lib/arcade/engine.test-utils.ts`      | `crearCanvasFalso()`, `crearBucle()` y `crearManejadores()`                                     |
| `lib/arcade/engine.entrada.test.ts`    | pruebas de teclado, alias, `hit` / `pressed`, `blur`, `input()` y ratón                         |
| `lib/arcade/engine.ciclo.test.ts`      | pruebas del bucle, `dt`, pausa, `end`, avisos, campo ancho, vista 3D, `snapshot` y `destroy`    |

**Utilidades (`engine.test-utils.ts`):**

```ts
// Bucle paso a paso: sustituye requestAnimationFrame, cancelAnimationFrame y
// performance.now, y deja avanzar un cuadro con el instante que diga la prueba.
interface Bucle {
  cuadro(t: number): void; // ejecuta el callback pendiente con ese instante
  pendientes(): number; // callbacks en espera (0 tras destroy)
  cancelados: number[]; // ids recibidos por cancelAnimationFrame
}

// Canvas de jsdom con getContext("2d") devolviendo un objeto falso (jsdom no
// implementa canvas) y getBoundingClientRect configurable.
function crearCanvasFalso(opts?: { width?: number; rect?: Partial<DOMRect>; sinContexto?: boolean }): HTMLCanvasElement;

// GameHandlers con vi.fn() en cada método.
function crearManejadores(): GameHandlers & Record<keyof GameHandlers, Mock>;
```

Convenciones:

- Los nombres de prueba van en español, como el resto del proyecto.
- Las pruebas importan `describe` / `it` / `expect` / `vi` de `vitest` (sin `globals`).
- Cada prueba crea su propio motor y llama a `destroy()` en `afterEach`; `vi.unstubAllGlobals()` y `vi.restoreAllMocks()` también.
- Los eventos se lanzan con `new KeyboardEvent("keydown", { code, cancelable: true })` sobre `window` y `new PointerEvent(...)` sobre el canvas.

---

## Plan de implementación

1. **Infraestructura** (lo hace el orquestador, en la rama `spec-32-unitarias-engine` desde `qa`). Instala las tres dependencias con versión exacta, crea `vitest.config.mts`, los scripts y `engine.test-utils.ts`, más una prueba mínima de arranque en cada archivo de pruebas para que `npm test` pase. Commit `spec-32-step-01`.
2. **Pruebas de entrada** (subagente A, en su worktree). Solo escribe `lib/arcade/engine.entrada.test.ts`. Cubre los criterios E1–E14. Commit en su rama.
3. **Pruebas de ciclo** (subagente B, en su worktree, en paralelo con el paso 2). Solo escribe `lib/arcade/engine.ciclo.test.ts`. Cubre los criterios C1–C20. Commit en su rama.
4. **Integración** (orquestador). Trae los dos commits a `spec-32-unitarias-engine` como `spec-32-step-02` y `spec-32-step-03`, activa el umbral de cobertura en `vitest.config.mts` y corre lint, `tsc`, pruebas y cobertura. Commit `spec-32-step-04`.

Los pasos 2 y 3 no tocan ningún archivo en común. Si un subagente necesita una utilidad nueva, la escribe dentro de su propio archivo de pruebas, nunca en `engine.test-utils.ts`.

---

## Criterios de aceptación

**Generales:**

- [x] `git diff qa -- lib/arcade/engine.ts` está vacío.
- [x] `npm test` termina con código 0 y ejecuta las pruebas de los dos archivos.
- [x] `npm run test:cobertura` termina con código 0 y deja el informe en `coverage/` (ya ignorado por git).
- [x] La cobertura de `lib/arcade/engine.ts` es 100 % de líneas y funciones, ≥ 99 % de sentencias y ≥ 95 % de ramas; el umbral está en `vitest.config.mts` y hace fallar el script si baja.
- [x] `npm run lint` y `npx tsc --noEmit` pasan sin errores.
- [x] `npx playwright test --project=humo` no recoge los archivos `*.test.ts` de Vitest (su `testDir` es `e2e/`).
- [x] Las tres dependencias nuevas tienen versión exacta (sin `^`).

**Entrada (`engine.entrada.test.ts`):**

- [x] E1. Por defecto `KeyW`, `KeyA`, `KeyS`, `KeyD` llegan como `ArrowUp`, `ArrowLeft`, `ArrowDown`, `ArrowRight`.
- [x] E2. Con `wasdAsArrows: false`, `KeyA` y `KeyD` llegan como `"KeyA"` / `"KeyD"`, y `KeyW` / `KeyS` no marcan ninguna tecla.
- [x] E3. Una tecla ajena (`KeyZ`, `Enter`) no marca nada ni llama a `preventDefault`.
- [x] E4. Con Ctrl, Meta o Alt pulsados, el `keydown` se ignora.
- [x] E5. `preventDefault` se llama con la partida en marcha y no se llama en pausa ni tras `end()`.
- [x] E6. Un `keydown` repetido sin `keyup` deja la tecla una sola vez en `pressed`.
- [x] E7. `pressed` conserva el orden de llegada y `hit(code)` es true solo en el cuadro siguiente a la pulsación.
- [x] E8. Tras cada cuadro `pressed` está vacío y es el mismo array (misma referencia que `GameContext.pressed`).
- [x] E9. Una tecla pulsada en pausa entra en `pressed` y se pierde en el cuadro siguiente sin llegar a `update`.
- [x] E10. `keyup` suelta la tecla (también con un modificador pulsado) y `blur` suelta todas.
- [x] E11. `input(code, true / false)` pulsa y suelta igual que el teclado, sin alias (`input("KeyA", true)` marca `KeyA` aunque `wasdAsArrows` sea true), y tras `destroy()` no hace nada.
- [x] E12. Sin `usesPointer`, un `pointermove` sobre el canvas no cambia `pointer`.
- [x] E13. Con `usesPointer`, el ratón se pasa a coordenadas lógicas con `getBoundingClientRect` y `W` / `H`; el dedo y el lápiz se ignoran; el botón derecho no marca `pressed`; `moved` y `pressed` vuelven a false tras cada cuadro, también en pausa.
- [x] E14. Límites del ratón: con `rect.width` o `rect.height` a 0 la posición no cambia; con una vista cuyo `unproject` devuelve true se usan sus coordenadas, y con false la posición no cambia. En ambos casos un `pointerdown` deja `pressed` en true (comportamiento actual, documentado en la prueba).

**Ciclo (`engine.ciclo.test.ts`):**

- [x] C1. Si `getContext("2d")` devuelve null, `startGame` lanza `"No se pudo crear el contexto 2D del canvas."`.
- [x] C2. `GameContext.font` es el valor recortado de `--font-press-start`, y `"monospace"` si está vacío.
- [x] C3. `W` arranca con `canvas.width` y `H` es siempre `FIELD_HEIGHT` (480).
- [x] C4. Al arrancar se avisa `field(480, 480)` una vez.
- [x] C5. `update` recibe `dt` en segundos: 16 ms → 0,016.
- [x] C6. Límite del `dt`: 50 ms → 0,05; 51 ms y 5000 ms → 0,05.
- [x] C7. `draw` se llama en cada cuadro; `update` no se llama en pausa ni tras `end()`.
- [x] C8. `setPaused(false)` reanuda `update`.
- [x] C9. `end()` dos veces avisa `over` una sola vez con la primera puntuación.
- [x] C10. `score`, `lives` y `level` repetidos con el mismo valor avisan una vez; un valor distinto vuelve a avisar.
- [x] C11. `handlers.over` del contexto no se deduplica (cada llamada avisa).
- [x] C12. `setScreenAspect(16 / 9)` en un juego con `resize` deja `canvas.width`, `W` y `resize` en 853 en el cuadro siguiente, no antes, y avisa `field(853, 480)`.
- [x] C13. Límites del ancho: proporción 2 → 853; 1,5 → 720; 0,5 → 480; 1 sobre un campo de 480 no llama a `resize`.
- [x] C14. Proporciones inválidas (0, −1, `NaN`, `Infinity`) se ignoran.
- [x] C15. Dos `setScreenAspect` antes de un cuadro: solo cuenta el último.
- [x] C16. Un juego sin `resize` no cambia nunca `canvas.width` ni `W`.
- [x] C17. `snapshot` se llama una sola vez y su valor es `RunningGame.state`; sin `snapshot`, `state` es null.
- [x] C18. `pauseOnScreenChange` y `usesPointer` valen false si el juego no los define y copian el valor si los define.
- [x] C19. `setView(v)` llama a `v.fieldResize(W, H)` al momento; con la vista puesta `render(dt)` sustituye a `draw`, con `dt` 0 en pausa o tras `end()`; un cambio de campo llama a `fieldResize`; `setView(null)` vuelve a `draw`.
- [x] C20. `destroy()` llama a `cancelAnimationFrame` con el último id, quita los listeners de `window` y del canvas, y un cuadro pendiente que llegue después no llama a `update`, `draw` ni `render`.

---

## Decisiones

- **Sí:** Vitest. Es lo que pidió la persona y lo que recomienda la guía de Next (`node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md`).
- **Sí:** `jsdom` como entorno. El motor usa `window`, `getComputedStyle`, `KeyboardEvent` y `PointerEvent`. Es el entorno de la guía de Next.
- **No:** `happy-dom`. Más rápido, pero no aporta nada con tan pocas pruebas y se aleja de la guía.
- **No:** `@vitejs/plugin-react`, `vite-tsconfig-paths` ni Testing Library. `engine.ts` no importa nada ni tiene JSX; entran en el spec que pruebe componentes.
- **Sí:** canvas falso propio. jsdom no implementa `getContext("2d")` (devuelve null y escribe un error), así que la prueba lo sustituye. Esto permite además probar el caso de error C1.
- **Sí:** bucle paso a paso propio en lugar de los temporizadores falsos de Vitest. Así cada prueba elige el instante exacto de cada cuadro y los límites del `dt` son exactos.
- **Sí:** cobertura V8 (`@vitest/coverage-v8`). Viene con Vitest y no necesita instrumentar el código.
- **Sí:** pruebas junto al código (`lib/arcade/*.test.ts`). Así no se confunden con `e2e/` de Playwright.
- **Sí:** dos archivos de pruebas, uno por subagente. Así los dos trabajan en paralelo sin tocar el mismo archivo.
- **Sí:** las pruebas fijan el comportamiento actual, incluso el raro (E14). Cambiarlo es otro spec.
- **Sí (corrección al integrar, 2026-12-18):** `coverage/**` en los `globalIgnores` de `eslint.config.mjs`, porque ESLint revisaba el informe HTML generado. Umbral de sentencias ≥ 99 % en lugar de 100 %. El `return` de `onChangeOnly.field` cuando el tamaño no cambia es inalcanzable desde la API pública: el motor solo avisa `field` al arrancar y cuando el ancho cambia de verdad. Cubrirlo exigiría tocar `engine.ts` o marcarlo con `v8 ignore`, y las dos cosas están fuera del alcance.
- **No:** quitar `sonar.coverage.exclusions`. Con un solo archivo cubierto bloquearía los PR; va con el spec que lleve Vitest a CI.
- **No:** Vitest en CI en este spec. Primero se fija la base; llevarlo a `e2e.yml` o a un workflow nuevo es otro spec.

---

## Riesgos

| Riesgo                                                                     | Mitigación                                                                                                 |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| SonarCloud analiza los `*.test.ts` como código de la app y saca hallazgos  | Se revisan con `/scan-sonarqube`; marcar `sonar.tests` va con el spec de CI.                               |
| Las dependencias nuevas entran en la etapa `deps` del `Dockerfile`         | `npm ci` ya instala las de desarrollo; Trivy (`/perf`) avisará si alguna trae CRITICAL / HIGH.            |
| Un subagente cambia `engine.ts` para que pase una prueba                   | El criterio general lo prohíbe y el orquestador comprueba `git diff qa -- lib/arcade/engine.ts` al integrar. |
| `PointerEvent` no existe en la versión de jsdom instalada                  | La utilidad crea el evento con `MouseEvent` y añade `pointerType`; se decide en el paso 1.                 |
| Las dos ramas de los subagentes chocan al integrar                         | Cada una solo crea su archivo; el paso 1 ya deja creados los dos con una prueba mínima, que cada una sustituye. |

---

## Lo que **no** entra en este spec

- Cambios en `lib/arcade/engine.ts`.
- Pruebas de los juegos, de la cabina o de componentes.
- Vitest en CI, en Docker o en SonarCloud.
- Cobertura en el panel del README.

Cada uno, si llega, va en su propio spec.
