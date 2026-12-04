# SPEC 16 — Skin 3D: base (motor, cabina y three.js)

> **Estado:** Implementado
> **Depende de:** SPEC 04, SPEC 07, SPEC 08, SPEC 09, SPEC 10, SPEC 11, SPEC 13, SPEC 14
> **Fecha:** 2026-12-01
> **Objetivo:** Dar a la cabina una "VISTA 3D" (tecla V) que convierte el juego en un mundo 3D low-poly que se recorre con cuatro cámaras (tecla C) y que muestra el ranking como un monumento dentro del mundo, cargando three.js bajo demanda y sin tocar las reglas del juego.
> **Nota (spec 19, 2026-12-02):** el ranking ya no es compartido entre 2D y 3D: cada modalidad (2D, 3D GENERAL, 3D TERCERA, 3D PRIMERA) tiene el suyo y la pregunta abierta de equidad queda cerrada. La cámara LIBRE en órbita se retiró; los criterios que la nombran describen la versión de este spec.
> **Referencia visual:** [`diseno.md`](skin-3d/base/diseno.md), `specs/assets/16-skin-3d-base/base-3d-cabina.png`, `specs/assets/16-skin-3d-base/base-3d-camaras.png` y `specs/assets/16-skin-3d-base/base-3d-flujo.png`.

---

## Por qué existe este spec

Promovido desde `specs/skin-3d/base/` (spec único); la propuesta y el diseño siguen allí.

Cada juego jugable va a tener una versión 3D inmersiva (su spec de skin 3D, en `specs/skin-3d/<id>/`). La persona revisó una primera propuesta (una mesa inclinada con la cámara quieta) y la encontró poco inmersiva. Ha decidido otra dirección, que este spec convierte en mecanismo común:

1. **Un espacio 3D real que se recorre**: cada objeto del juego es un modelo con volumen y el campo está dentro de un escenario (suelo, pared baja, horizonte, decorado).
2. **Polígonos low-poly** con caras planas visibles y aristas negras.
3. **Cuatro cámaras** que se alternan: tercera persona, primera persona, libre con ratón y general.
4. **El ranking como objeto del mundo**: un monumento con el top del juego, al que la cámara viaja al terminar la partida.

Este spec deja el contrato, el kit de piezas común (materiales, aristas, cámaras, escenario, monumento, HUD, ayudas de visión), el botón y las teclas de la cabina, la preferencia recordada, la carga diferida y el fallback. **No pasa ningún juego a 3D**: solo trae una escena de prueba.

**La skin 3D es solo una vista.** El motor sigue llamando a `update` igual, con el mismo campo lógico (480 de alto, spec 09), las mismas teclas de juego y la misma puntuación. Solo cambia quién dibuja el cuadro: `game.draw()` en el canvas 2D o la escena 3D en un segundo canvas. Las cámaras pueden no ver todo el campo (eso es la inmersión), pero no cambian ninguna regla; la cámara general siempre está a una tecla. 2D y 3D comparten ranking y **el esquema de la base de datos no cambia** (ver "Preguntas abiertas").

---

## Alcance

**Dentro:**

- Dependencia `three@0.187.0` y `@types/three@0.187.0` (versiones exactas).
- `lib/arcade/engine.ts`: extensión genérica y opcional de vista (`ArcadeGame.snapshot`, `GameView`, `RunningGame.state`, `RunningGame.setView`). Ningún juego cambia.
- `lib/arcade/3d/types.ts`: tipos del contrato 3D (escena, cámaras, ranking), sin importar three.js.
- `lib/arcade/3d/kit/`: piezas comunes que solo importan las escenas, nunca la cabina:
  - `palette.ts` (los seis tonos), `renderer.ts`, `facet-material.ts` (sombreado por caras cuantizado a la paleta), `edges.ts` (aristas negras), `stage.ts` (escenario común), `cameras.ts` (las cuatro cámaras y sus transiciones), `ranking-board.ts` (monumento del ranking), `hud.ts` (capa de HUD y rótulo de cámara), `offscreen-markers.ts` (indicadores en el borde), `pool.ts` (objetos reutilizables), `dispose.ts`, `perf.ts` (medición de fps y rebajas).
- `lib/arcade/3d/prueba.ts`: escena de prueba con `?skin3d=prueba`, solo fuera de producción.
- `lib/arcade/index.ts`: registro `ARCADE_SKINS_3D`, vacío en este spec.
- `lib/view-preference.ts`: preferencias `av_view` y `av_camera` en `localStorage`, con `try/catch` como `lib/player-name.ts`.
- `lib/scores-client.ts`: lectura del top de un juego desde el navegador, sin caché, para el monumento.
- `components/play-screen.tsx`: botones "VISTA 3D" y "CÁMARA", teclas V y C, segundo canvas, carga con `import()`, fallback, ranking en el mundo, pantalla completa, imán y ciclo de vida.
- Actualizar `.claude/rules/juegos.md`, `CLAUDE.md` (resumen) y `.claude/skills/add-game/guia-integracion.md`.

**Fuera de alcance (para specs futuros):**

- La escena 3D de cualquier juego concreto (`specs/skin-3d/<id>/`): sus modelos, su escenario propio, dónde va su monumento, qué es "tercera" y "primera persona" en ese juego y sus ayudas de visión.
- Separar el ranking por vista o guardar la vista con la puntuación (cambia el esquema de `scores`; ver "Preguntas abiertas").
- Anunciar la vista 3D en la ficha del juego o en la biblioteca.
- Control táctil en 3D (el táctil sigue sin conectar en 2D), WebGPU, mapas de sombras, posprocesado (bloom, aberración, desenfoque), niebla y sonido.
- Teclas para mover la cámara libre (solo ratón) y elegir la calidad gráfica a mano.

---

## Modelo de datos

### Dependencia

```json
"dependencies": { "three": "0.187.0" },
"devDependencies": { "@types/three": "0.187.0" }
```

`three@0.187.0` y `@types/three@0.187.0` se publicaron el 2026-10-30 (más de dos semanas antes de este spec). Versión exacta, sin `^`. Del paquete se usan el núcleo y tres módulos de `three/addons/`: `lines/LineSegments2`, `lines/LineMaterial`, `lines/LineSegmentsGeometry` (aristas de grosor fijo en px) y `controls/OrbitControls` (cámara libre). Cada API se comprueba en `node_modules/three` antes de escribir (paso 2).

**Por qué three.js.** Hacen falta cámaras en perspectiva intercambiables, geometrías low-poly, instancias, aristas de grosor fijo en píxeles, controles de órbita, planos de recorte, texturas de canvas para el HUD y el monumento, rayos para el ratón y `dispose()` ordenado. En WebGL a mano costaría más que cualquier spec de juego. *(Decisión mía.)*

**Peso.** three.js solo se descarga al activar la vista 3D (o si está recordada): la cabina lo pide con `import()` y Turbopack lo separa en su chunk. El tamaño real se mide en el paso 2 con `next build` (con `next dev` parado) y se apunta aquí. Tope: **240 kB gzip** para three.js + addons + kit; si se supera, se para y se propone importar solo los módulos usados. *(Decisión mía: 20 kB más que la propuesta anterior por `OrbitControls` y el kit más grande.)*

**Medido (2026-12-01, `next build` en una copia del repositorio, con la escena de prueba):** un solo chunk asíncrono con three.js, los addons, el kit y `prueba.ts`: **627,6 kB sin comprimir, 156,4 kB gzip** (≤ 240 kB). El chunk de la cabina no lo incluye; en 2D (con `next dev`) solo se descarga su cargador de 751 bytes, que lista los chunks pero no los pide.

### Contrato del motor (`lib/arcade/engine.ts`)

Solo firmas; todo es opcional y un juego sin `snapshot` no cambia en nada.

```ts
export interface ArcadeGame {
  // ...lo de siempre
  /**
   * Opcional. Estado de solo lectura para una vista 3D. El motor lo llama UNA
   * vez al crear la partida: devuelve un objeto vivo (getters sobre el estado
   * interno), siempre el mismo, así la vista no copia nada por cuadro.
   */
  snapshot?(): unknown;
}

/** Una vista que sustituye a `game.draw()` mientras está puesta. */
export interface GameView {
  /** Dibuja un cuadro. `dt` en segundos; 0 con la partida en pausa o terminada. */
  render(dt: number): void;
  /** El campo lógico cambió (spec 09). */
  fieldResize(width: number, height: number): void;
  /**
   * Opcional. Pasa un punto del canvas (0..1 por eje, origen arriba a la
   * izquierda) a coordenadas lógicas del campo con la cámara activa. Devuelve
   * false si no cae en el campo. Sin ella el motor usa la regla lineal.
   */
  unproject?(nx: number, ny: number, out: { x: number; y: number }): boolean;
}

export interface RunningGame {
  // ...lo de siempre
  /** Lo que devolvió `snapshot()` al crear la partida, o null. */
  readonly state: unknown;
  /** Pone o quita la vista. No cambia la pausa, la partida ni el campo. */
  setView(view: GameView | null): void;
}
```

Reglas del motor con una vista puesta:

- `update` se llama exactamente igual: la vista no cambia el orden ni el `dt` de la lógica.
- `applyAspect` sigue cambiando `canvas.width` del canvas 2D y además llama a `view.fieldResize(W, H)`.
- El ratón (`usesPointer`) se sigue leyendo sobre el canvas 2D. Si la vista tiene `unproject`, `readPointer` la usa; si devuelve false, el movimiento se ignora.
- `destroy()` quita la vista (no la libera: la libera la cabina).

### Contrato de las escenas (`lib/arcade/3d/types.ts`)

No importa three.js: la cabina lo importa sin pagar su peso.

```ts
import type { GameView } from "../engine";

/** Las cuatro cámaras de la dirección de diseño. */
export type CameraKind = "general" | "tercera" | "primera" | "libre";

export interface CameraInfo {
  /** Qué hace. Un juego puede sustituir "tercera" o "primera" por otra cámara
   *  inmersiva; entonces mantiene el `kind` y su spec justifica la sustitución. */
  readonly kind: CameraKind;
  /** Rótulo en Press Start 2P, ≤ 8 caracteres, sin tildes: "GENERAL", "TERCERA"… */
  readonly label: string;
  /** Nombre accesible: "cámara general", "tercera persona"… */
  readonly name: string;
}

export interface RankingRow {
  readonly pos: number; // 1..10
  readonly name: string; // player_name
  readonly score: number;
  /** La puntuación recién guardada desde esta cabina. */
  readonly highlight: boolean;
}

export type RankingState =
  | { readonly status: "loading" }
  | { readonly status: "error" } // el monumento dice "NO SE PUDO CARGAR"
  | { readonly status: "ok"; readonly rows: readonly RankingRow[] };

export interface Scene3DContext {
  canvas: HTMLCanvasElement; // canvas WebGL (el segundo canvas)
  /** Canvas 2D del motor: recibe el ratón (cámara libre y `usesPointer`). */
  pointerElement: HTMLElement;
  usesPointer: boolean;
  state: unknown; // `RunningGame.state`, solo lectura; cada escena lo tipa
  field: { readonly W: number; readonly H: number }; // se actualiza en `fieldResize`
  font: string; // Press Start 2P (`GameContext.font`)
  gameTitle: string; // título del monumento
  reducedMotion(): boolean; // `prefers-reduced-motion: reduce`, en vivo
}

export interface Scene3D extends GameView {
  /** Cámaras del juego, en el orden en que las recorre C. La primera es "general". */
  readonly cameras: readonly CameraInfo[];
  /** Cambia de cámara (transición de 0,6 s; instantánea con movimiento reducido). */
  setCamera(kind: CameraKind): void;
  /** Datos del monumento; se puede llamar en cualquier momento. */
  setRanking(state: RankingState): void;
  /** true: la cámara viaja al monumento (fin de partida); false: vuelve a la cámara elegida. */
  showRanking(on: boolean): void;
  /** Tamaño CSS del canvas en px; la escena aplica `devicePixelRatio` (≤ 2). */
  resize(cssWidth: number, cssHeight: number): void;
  /** Libera geometrías, materiales, texturas, controles y el `WebGLRenderer`. */
  dispose(): void;
}

export type Scene3DFactory = (ctx: Scene3DContext) => Scene3D;
export type Scene3DLoader = () => Promise<Scene3DFactory>;
```

Si `new WebGLRenderer` falla dentro de la fábrica, la fábrica lanza y la cabina aplica el fallback.

### Registro (`lib/arcade/index.ts`)

```ts
// Vista 3D de cada juego. Solo `import()` dinámicos: three.js no entra en el
// chunk de la cabina. Un id sin entrada no tiene botones ni teclas V / C.
export const ARCADE_SKINS_3D: Partial<Record<GameId, Scene3DLoader>> = {};
// Ejemplo (spec de skin 3D de culebra):
// culebra: () => import("./3d/culebra").then((m) => m.culebra3d),
```

Cada escena vive en `lib/arcade/3d/<id>.ts` y solo se importa desde su entrada del registro.

### Preferencias (`lib/view-preference.ts`)

```ts
export const VIEW_KEY = "av_view";
export const CAMERA_KEY = "av_camera";
export type GameViewMode = "2d" | "3d";
export function readViewMode(): GameViewMode; // "3d" solo si está guardado así
export function saveViewMode(mode: GameViewMode): void;
export function readCamera(): CameraKind | null; // null si no hay o no es válido
export function saveCamera(kind: CameraKind): void;
```

Ambas son del dispositivo y valen para todos los juegos. Todo error de almacenamiento se ignora. Por defecto: vista `"2d"` *(Decisión mía: la vista aprobada sigue siendo la primera impresión; ver "Preguntas abiertas")*. **Cámara inicial** al crear una escena: con movimiento reducido, siempre `"general"` (B6); si no, `av_camera` si el juego la tiene, y si no, `"tercera"` *(Decisión mía: es la más inmersiva que sigue enseñando lo que rodea al personaje)*.

### Mundo y unidades (común)

- 1 unidad = 1 px lógico. Eje `z` hacia arriba. El campo es el rectángulo `x ∈ [0, W]`, `y ∈ [0, H]` del plano `z = 0` (la `y` lógica hacia abajo se invierte al pasar a la escena).
- La geometría de juego (posiciones, tamaños de colisión) sale del estado lógico; la altura (`z`) la decide cada spec de juego y nunca afecta a las reglas.
- **Recorte del campo:** cuatro planos de recorte en los bordes, solo en los materiales de las figuras jugables, para que lo que sale por un borde no se vea fuera (en 2D lo recorta el canvas). El escenario y el monumento no se recortan.

### Kit low-poly (`lib/arcade/3d/kit/`)

Firmas orientativas; cada una se comprueba contra `three@0.187.0` instalado.

**Paleta (`palette.ts`).** `PALETTE_3D = { screen: 0x6e8677, bg: 0x748c7d, surf: 0x8aa293, line: 0x2f3b34, ink2: 0x0e1511, ink: 0x000000 }`. Ninguna escena escribe un color fuera de esta constante.

**Renderizador (`renderer.ts`).** `createRenderer(canvas)`: `WebGLRenderer` con `antialias: true`, `alpha: false`, `preserveDrawingBuffer: true` (el halo del imán copia el canvas), `powerPreference: "default"`, color de borrado `surf` (cielo `#8aa293`), sin tone mapping, `outputColorSpace` sRGB, `localClippingEnabled: true`.

**Material por caras (`facet-material.ts`).** `createFacetMaterial(tone: "claro" | "oscuro", clip?: Plane[])`. Un `MeshBasicMaterial` con `onBeforeCompile`: el vértice pasa la posición en el mundo (con `instanceMatrix` si es una instancia) y el fragmento calcula la normal de la cara con `normalize(cross(dFdx(p), dFdy(p)))` (cara plana siempre, sin normales en la geometría) y la compara con una luz fija `L = normalize(-0.35, 0.45, 0.82)`:

| `dot(n, L)` | Tono "claro" (figuras) | Tono "oscuro" (decorado, huecos) |
| --- | --- | --- |
| ≥ 0,75 | `#8aa293` | `#2f3b34` |
| ≥ 0,35 | `#748c7d` | `#0e1511` |
| < 0,35 | `#2f3b34` | `#000000` |

El color sale ya cuantizado: ninguna cara sale de la paleta, aunque el objeto gire. Sin luces de three.js, sin `emissive`, sin niebla. *(Decisión mía: sombreado por caras visible y exacto, en vez de luz real cuantizada después.)*

**Aristas (`edges.ts`).** `createEdges(geometry, thresholdDeg = 20)`: `EdgesGeometry` → `LineSegments2` con `LineMaterial` negro de **2 px** de pantalla. Cada figura lleva sus aristas como hijo, así se lee la forma desde cualquier ángulo. Para la rebaja de rendimiento existe la variante `LineSegments` de 1 px.

**Reglas low-poly** (cada spec de juego da sus modelos):

- Geometrías de pocas caras: poliedros, prismas y pirámides con 4–12 lados. Nada liso (sin esferas de más de 8×6 segmentos, sin `SubdivisionModifier`), sin texturas salvo las de texto (HUD y monumento).
- Presupuesto: ≤ 300 triángulos por figura, ≤ 40 000 triángulos y ≤ 250 llamadas de dibujo por cuadro en la escena entera.
- Las figuras numerosas son `InstancedMesh` o vienen de un `pool.ts` (`createPool(size, make)`: crea `size` objetos al montar y los muestra u oculta; nada se crea por cuadro).

**Escenario común (`stage.ts`).** `createStage(field)`, que cada juego puede ampliar con su decorado:

| Pieza | Forma | Tamaño (unidades) | Tonos |
| --- | --- | --- | --- |
| Suelo del campo | plano | `W × H` | `#6e8677`, borde negro 2 px |
| Pared baja | 4 prismas alrededor del campo | 16 de alto, 12 de grueso | material por caras "claro" + aristas |
| Suelo exterior | plano | 2 400 × 2 400, centrado | `#748c7d` con rejilla `#2f3b34` cada 48 |
| Horizonte | anillo de 16 bloques facetados ("montañas") a 1 100 del centro | 60–180 de alto | material por caras "oscuro" + aristas |
| Cielo | color de borrado | — | `#8aa293` |

La pared baja no es una pared de juego: es decorado a la altura del borde del campo, también en juegos donde el borde no frena nada (Asteroides la cruza: lo que sale por un lado entra por el otro, como en 2D). *(Decisión mía.)*

**Cámaras (`cameras.ts`).** `createCameraRig(ctx, opts: CameraRigOptions)`: una sola `PerspectiveCamera` que el rig mueve entre poses.

```ts
export interface CameraTarget {
  x: number; y: number; z: number; // posición lógica del personaje (y lógica)
  heading: number; // radianes, 0 = hacia la derecha del campo, en sentido lógico
  alive: boolean; // false: la cámara se queda donde estaba (muerte, reaparición)
}
export interface CameraRigOptions {
  kinds: readonly CameraInfo[]; // las que tiene el juego
  general?: { pitchDeg?: number; fovDeg?: number };
  tercera?: { back?: number; up?: number; ahead?: number; fovDeg?: number };
  primera?: { eye?: number; fovDeg?: number };
  rankingPose: () => { x: number; y: number; z: number; lookX: number; lookY: number; lookZ: number };
}
// rig.update(dt, target) una vez por cuadro; rig.set(kind); rig.showRanking(on)
```

| Cámara | Qué ve | Valores por defecto (un juego puede cambiarlos) |
| --- | --- | --- |
| **General** | Todo el campo, siempre. Recupera la visión completa. | Perspectiva, inclinación 30° desde la vertical, FOV 40°. La distancia es la mínima que deja las cuatro esquinas del campo (elevadas a la altura máxima de las figuras) dentro del canvas con 8 px CSS de margen; se recalcula en `resize` y `fieldResize`, así vale en ventana (cuadrado) y en pantalla completa (ancho del spec 09). Quieta. |
| **Tercera persona** | Detrás y por encima del personaje; lo sigue. | `back` 140, `up` 110, mira a 80 por delante del personaje, FOV 60°. Sigue con un amortiguado de constante 0,15 s (posición y giro); sin balanceo. |
| **Primera persona** | Desde dentro del personaje, hacia donde avanza o apunta. | Ojo a `eye` = 0,8 × la altura de la figura (por defecto 16), FOV 75°, `near` 1. El modelo del personaje se oculta en esta cámara. Giro amortiguado 0,1 s. |
| **Libre** | La persona orbita y acerca con el ratón alrededor del escenario mientras juega. | FOV 50°. `OrbitControls` sobre `pointerElement`, centro en el centro del campo, distancia 150–1 600, ángulo polar 5°–85° (nunca bajo el suelo), arranca en la pose de la general. Arrastrar con el botón izquierdo gira y la rueda acerca; si el juego usa el ratón (`usesPointer`), gira el **botón derecho** (menú contextual anulado sobre el canvas) y el izquierdo sigue siendo del juego. Sin desplazamiento lateral (pan). Amortiguado de `OrbitControls` solo sin movimiento reducido. |
| *(Ranking)* | El monumento, de frente. No está en el ciclo de C. | FOV 45°. Pose que da cada juego con `rankingPose`. Viaje de 1,2 s al fin de partida. |

- **Transiciones:** al cambiar de cámara, la posición se interpola y la orientación hace `slerp` en **0,6 s** con `smoothstep` (1,2 s hacia el monumento). Con movimiento reducido: instantáneas, sin amortiguado ni seguimiento suave (la tercera persona se pega a su pose).
- **Sustituta:** si una cámara no tiene sentido en un juego (p. ej. primera persona en un juego sin personaje que avance), su spec la sustituye por otra cámara inmersiva con el mismo `kind` y otro `label` y lo justifica. "General" y "libre" son obligatorias.
- **En pausa** (`render(0)`): la cámara no se mueve salvo la libre, que se puede seguir girando para mirar el escenario; C cambia de cámara al instante.
- **Unproject:** `rig.unproject(nx, ny, planeZ, out)` lanza un rayo desde la cámara activa y lo corta con el plano `z = planeZ`; false si no cae en el campo. Los juegos con ratón lo usan como `GameView.unproject`.

**Ayudas de visión (`offscreen-markers.ts`).** Las cámaras de tercera y primera persona no ven todo el campo. El kit da `createOffscreenMarkers(hud, max = 8)`: para cada posición que el juego le pase por cuadro, si cae fuera del encuadre dibuja en la capa de HUD un triángulo negro de 14 px lógicos en el borde de la pantalla, apuntando hacia ella, con el contorno más grueso (3 px) si está a menos de 120 unidades del personaje. Cada spec de juego decide qué objetos señala y si añade otras ayudas (sombra de lo que se acerca, sonar visual). No hay ayudas en la cámara general (lo ve todo). Las ayudas no cambian ninguna regla.

**Monumento del ranking (`ranking-board.ts`).** `createRankingBoard(ctx, anchor: { x: number; y: number; facingDeg: number })`, colocado por cada juego **fuera del campo** (nunca tapa una figura jugable en la cámara general):

| Pieza | Forma | Tamaño (unidades) | Tonos |
| --- | --- | --- | --- |
| Peana | prisma octogonal escalonado, 2 escalones | 300 × 80 × 24 | material por caras "oscuro" + aristas |
| Monolito | prisma de 6 caras con la cara frontal plana y el remate en punta facetada | 240 de ancho × 340 de alto × 40 de fondo | material por caras "claro" + aristas |
| Placa frontal | plano sobre la cara frontal, `CanvasTexture` de 480 × 640 px | 216 × 288 | fondo `#8aa293`, texto `#000000` |

Texto de la placa (Press Start 2P): el título del juego, una línea negra, y hasta **10 filas** `pos · nombre · puntuación` (`formatScore`). La fila `highlight` va invertida: barra negra con texto `#8aa293` (7,67:1). Estados: "CARGANDO" mientras llega, **"NO SE PUDO CARGAR"** si falla (nunca datos de reserva, como el resto de la app), "SIN PUNTUACIONES" si la tabla está vacía. La textura solo se redibuja al llamar a `setRanking`. La placa no se recorta ni se ve borrosa: `anisotropy` máxima del renderizador. El monumento está siempre en el mundo: se puede visitar con la cámara libre durante la partida.

**HUD (`hud.ts`).** Capa en pantalla: canvas 2D fuera del DOM como `CanvasTexture` sobre un plano con cámara ortográfica, encima de la escena (`depthTest: false`). Mismas posiciones y valores que el HUD 2D del juego, Press Start 2P en negro y **placa `#6e8677`** detrás de cada texto (5,34:1), 4 px lógicos de margen. Añade el **rótulo de cámara**: al cambiar de cámara, el `label` sale centrado abajo durante 1,5 s (sin fundido; con movimiento reducido igual). La textura solo se redibuja cuando cambia un valor.

**Liberación (`dispose.ts`).** `disposeAll(root)`: recorre la escena y llama a `dispose()` de geometrías, materiales y texturas; después `controls.dispose()`, `renderer.dispose()` y `renderer.forceContextLoss()`.

### Lectura del ranking en el navegador (`lib/scores-client.ts`)

```ts
/** Top de un juego desde el navegador (clave pública; la política `scores_select`
 *  ya permite leer a `anon`). Sin caché. Lanza un Error si Supabase falla. */
export async function fetchTopScoresClient(gameId: GameId, limit = 10): Promise<ScoreEntry[]>;
```

Misma consulta y orden que `getTopScores` de `lib/scores-data.ts` (mayor puntuación primero, en empate quien llegó antes). No hay migración ni cambio de esquema.

### Cabina (`components/play-screen.tsx`)

- **Botón "VISTA 3D":** en la barra superior, entre "?" (si hay) y "PANTALLA COMPLETA", con las mismas clases. Interruptor: texto fijo, `aria-pressed`, relleno negro con texto `crt-invert` mientras está activo, `aria-keyshortcuts="V"`. Solo existe si `ARCADE_SKINS_3D[game.id]` tiene entrada (o con la escena de prueba).
- **Botón "CÁMARA":** solo en vista 3D, justo a la derecha de "VISTA 3D", mismas clases. Dos líneas: "CÁMARA" y el `label` de la cámara activa. `aria-label="Cambiar cámara (ahora: <name>)"`, `aria-keyshortcuts="C"`. Cada pulsación pasa a la siguiente de `scene.cameras` y guarda `av_camera`.
- **Teclas V y C:** con las mismas guardas que P / F / H (se ignoran al mantenerlas, con Ctrl / Meta / Alt y con el foco en un `<input>`, `<textarea>` o elemento editable). V funciona en cualquier fase y en pantalla completa; C solo en vista 3D y con la partida en marcha o en pausa. Ningún juego usa V ni C (el motor solo usa flechas, W A S D y Espacio).
- **Segundo canvas:** `<canvas>` absoluto encima del canvas 2D, mismo tamaño, `pointer-events: none` y `aria-hidden="true"`. En 3D el canvas 2D pasa a `opacity: 0` (no `visibility: hidden`): sigue recibiendo el ratón (del juego y de la cámara libre) y conserva su `aria-label`. El canvas 3D solo existe mientras la vista es 3D.
- **Carga:** al pasar a 3D (o al montar con `av_view = "3d"`), la cabina llama al cargador del registro. Mientras carga se sigue viendo 2D. Con la escena, `running.setView(escena)`, cámara inicial (ver "Preferencias"), cambio de opacidad y petición del ranking. Si la partida se reinicia mientras carga, se descarta el resultado (contador como `saveRun`).
- **Misma partida:** cambiar de vista o de cámara no llama a `restart`, no cambia `phase`, no pausa y no toca el HUD de React.
- **Ranking en el mundo:**
  1. Al crear la escena: `setRanking({ status: "loading" })` y `fetchTopScoresClient(game.id)`; con la respuesta, `"ok"` o `"error"`. Sin caché y sin reintento automático.
  2. Al pasar a `phase === "over"`: `showRanking(true)`. La cámara viaja al monumento (1,2 s; instantáneo con movimiento reducido).
  3. Al guardar con éxito (`done`): se vuelve a pedir el top y la fila con el nombre y la puntuación guardados y el `created_at` más reciente sale `highlight` (no hace falta cambiar `submitScore`). Si esa puntuación no entra en el top 10, la placa añade debajo una fila 11 "TU PUNTUACIÓN · <puntos>" invertida, sin posición. *(Decisión mía.)*
  4. "JUGAR DE NUEVO": la escena se libera con la partida y la nueva vuelve a la cámara elegida.
  5. **Modal de fin de partida en 3D:** mismo contenido y mismo flujo de guardar; sin el velo `bg-black/60` y la tarjeta se alinea abajo a la izquierda (`items-end justify-start`, `max-w-[420px]`), para que el monumento se vea. En 2D, el modal no cambia. *(Decisión mía: es el único cambio de aspecto fuera de la barra.)*
- **Ciclo de vida:** la escena se crea para cada `RunningGame` y se libera con `setView(null)` + `scene.dispose()` al volver a 2D, al reiniciar y al desmontar. No quedan contextos WebGL vivos.
- **Tamaño:** un `ResizeObserver` sobre el contenedor llama a `scene.resize(ancho, alto)`.
- **Pausa y ayuda:** no cambian. En pausa el motor llama a `render(0)` y la tarjeta "PAUSA" se ve encima.
- **Imán (spec 10):** igual que en 2D en las cámaras general, tercera y primera; el halo copia el canvas visible (`gameCanvas` pasa a ser el canvas 3D mientras la vista es 3D, por eso `preserveDrawingBuffer: true`). **En la cámara libre el imán no se activa** (el botón izquierdo gira la cámara, igual que en los juegos con ratón no hay imán); si se entra en la libre con el imán activo, el efecto se cancela. *(Decisión mía.)*
- **Juegos con ratón (LADRILLOS, spec 13) en 3D:** el ratón sigue moviendo al juego en todas las cámaras: `unproject` corta el rayo de la cámara activa con el plano de la pala, y si el puntero no cae en el campo el movimiento se ignora (las flechas siguen funcionando). En la cámara libre la órbita usa el botón derecho y la rueda. Cada spec de juego con ratón confirma el plano y qué hace en primera persona. *(Decisión mía.)*
- **Pantalla completa:** igual que en 2D; la barra no se ve, así que V y C son la forma de cambiar y el rótulo de cámara del HUD dice cuál está puesta.
- **Capa de televisor:** la viñeta y las scanlines de la pantalla (en ventana) y la capa global del spec 04 quedan encima del canvas 3D sin cambios.
- **Fallback:** si `import()` falla, si la fábrica lanza (sin WebGL) o si llega `webglcontextlost`, la cabina vuelve a 2D sin reiniciar la partida, libera lo que haya y el botón queda `disabled` con "3D NO DISPONIBLE" hasta salir de la cabina; "CÁMARA" desaparece. `av_view` no se sobrescribe. V y C no hacen nada. Se escribe `console.warn("[jugar] vista 3D no disponible", error)`.
- **Escena de prueba:** con `process.env.NODE_ENV !== "production"` y `?skin3d=prueba` (leído en un efecto con `window.location.search`), la cabina usa `lib/arcade/3d/prueba.ts` para cualquier juego de `ARCADE_GAMES`.

### Escena de prueba (`lib/arcade/3d/prueba.ts`)

El escenario común, un "personaje" (pirámide de 4 caras de 32 de base y 24 de alto) que recorre una circunferencia de radio 140 alrededor del centro a 1 vuelta cada 8 s (solo con `dt > 0`), tres poliedros facetados de prueba (icosaedro de radio 24, prisma hexagonal de 40, cubo de 48), un monumento con el ranking real del juego, indicadores para los tres poliedros, las cuatro cámaras y un HUD "PRUEBA 3D". No lee el estado del juego.

### Rendimiento

- `devicePixelRatio` limitado a 2. Nada se crea en `render`: vectores, matrices y colores temporales son de la escena y se reutilizan.
- Objetivo: 60 fps a 1280×720 en un portátil normal. `perf.ts` mide la media de fps cada 2 s; si baja de 30, rebaja en este orden y no vuelve a subir en esa partida: (1) `pixelRatio` a 1; (2) aristas `LineSegments` de 1 px; (3) sin horizonte ni decorado del juego (lo que su spec marque como decorado); (4) sin animaciones decorativas. Las figuras jugables, el monumento y el HUD nunca se quitan. *(Decisión mía.)*

### Movimiento reducido

Con `prefers-reduced-motion: reduce` (leído en vivo): cámara inicial general, transiciones de cámara y viaje al monumento instantáneos, sin amortiguado, sin sacudidas, sin balanceo, sin paralaje y sin partículas. Cada spec de juego da la versión reducida de cada animación.

### Marca (spec 04) en 3D

- Solo los seis tonos de `PALETTE_3D`; ninguno de los prohibidos de `CLAUDE.md`.
- Sin luces de three.js: el volumen lo da el material por caras cuantizado, con aristas negras. Sin `emissive`, bloom, niebla, mapas de sombras ni transparencias de color.
- Las figuras jugables se distinguen por forma y aristas negras, como en 2D. Sin color por juego.

---

## Plan de implementación

Cada paso pasa `source ~/.nvm/nvm.sh && nvm use >/dev/null && npx tsc --noEmit` y `npx eslint` de los archivos tocados, y se guarda en un commit `spec-NN-step-MM`. Evidencias del navegador en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`.

1. **Contrato del motor.** `snapshot`, `GameView`, `state`, `setView`, `render` en lugar de `draw` en `tick`, `fieldResize` en `applyAspect`, `unproject` en `readPointer`. Manual: los cuatro juegos se juegan igual en 2D.
2. **Dependencia y kit base.** `npm install three@0.187.0` y `npm install -D @types/three@0.187.0`. Leer en `node_modules/three` las APIs de `LineSegments2`, `LineMaterial`, `OrbitControls`, `onBeforeCompile` y planos de recorte. Crear `types.ts`, `palette.ts`, `renderer.ts`, `facet-material.ts`, `edges.ts`, `pool.ts`, `dispose.ts`. Medir el chunk con `next build` (con `next dev` parado) y apuntarlo aquí.
3. **Registro, preferencias y lectura del ranking.** `ARCADE_SKINS_3D` vacío, `lib/view-preference.ts`, `lib/scores-client.ts`. Sin cambios visibles.
4. **Escenario, cámaras, HUD, indicadores y monumento.** `stage.ts`, `cameras.ts`, `hud.ts`, `offscreen-markers.ts`, `ranking-board.ts`, `perf.ts`.
5. **Escena de prueba.** `prueba.ts` con todo lo anterior.
6. **Cabina: vista.** Botón "VISTA 3D", tecla V, segundo canvas, carga, `setView`, `ResizeObserver`, liberación y fallback. Manual con `?skin3d=prueba` en `/juegos/asteroides/jugar`.
7. **Cabina: cámaras.** Botón "CÁMARA", tecla C, `av_camera`, rótulo del HUD, cámara libre con el ratón, imán desactivado en la libre. Manual con `?skin3d=prueba` en ASTEROIDES y en LADRILLOS.
8. **Cabina: ranking en el mundo.** Petición al crear la escena, viaje al fin de partida, modal en 3D, nueva fila tras guardar (con `USUARIO-TEST`), "NO SE PUDO CARGAR" con la red de Supabase cortada.
9. **Pantalla completa, imán, pausa y rendimiento.** Comprobar con la escena de prueba.
10. **Documentación.** `.claude/rules/juegos.md` (vista 3D, `snapshot`, `setView`, `unproject`, teclas V y C, `av_view`, `av_camera`, kit, monumento), `CLAUDE.md` (resumen) y `.claude/skills/add-game/guia-integracion.md` (un juego nuevo puede dar `snapshot()` para tener 3D después).

---

## Criterios de aceptación

**Sin cambios para nadie**

- [x] Con `ARCADE_SKINS_3D` vacío y sin `?skin3d=prueba`, ninguna cabina muestra "VISTA 3D" ni "CÁMARA" y V y C no hacen nada.
- [x] ASTEROIDES, BLOQUES, LADRILLOS y CULEBRA se juegan igual en 2D: controles, puntuación, vidas, nivel, pausa, ayuda, imán, modal de fin y pantalla completa como antes del spec.
- [x] Al abrir una cabina en 2D no se descarga ningún archivo de three.js (peticiones de red).
- [x] `lib/arcade/engine.ts` y `components/play-screen.tsx` no nombran ningún juego (`grep`).
- [x] No hay migraciones nuevas en `supabase/migrations/`.

**Vista (con `?skin3d=prueba`, fuera de producción)**

- [x] "VISTA 3D" aparece en la barra, se activa con clic, Enter, Espacio y V, y su `aria-pressed` es correcto. V no hace nada con el foco en "TU NOMBRE".
- [x] Cambiar de vista a mitad de partida no cambia puntuación, vidas ni nivel y no reinicia la partida.
- [x] La vista se recuerda al recargar (`av_view`); con `localStorage` bloqueado la cabina funciona y empieza en 2D.
- [x] Al activar 3D se descarga el chunk de three.js; su tamaño está apuntado y es ≤ 240 kB gzip.
- [x] Con WebGL desactivado (Chrome `--disable-webgl`), la partida sigue en 2D, el botón dice "3D NO DISPONIBLE" y está desactivado, y "CÁMARA" no aparece.
- [x] Forzar la pérdida de contexto (`WEBGL_lose_context.loseContext()`) vuelve a 2D sin reiniciar la partida.

**Cámaras**

- [x] "CÁMARA" y C recorren GENERAL → TERCERA → PRIMERA → LIBRE → GENERAL; el botón y el rótulo del HUD dicen la activa; cambiar no reinicia ni pausa.
- [x] La cámara general muestra las cuatro esquinas del campo en ventana y en pantalla completa a 1280×720.
- [x] La tercera persona sigue al personaje de prueba; la primera mira hacia donde avanza y oculta su modelo.
- [x] En la libre, arrastrar con el botón izquierdo gira y la rueda acerca; la cámara nunca baja del suelo. Con `usesPointer` (LADRILLOS) gira el botón derecho y la pala sigue al ratón.
- [x] En la libre el imán no se activa; en las otras tres funciona y el halo muestra la imagen 3D.
- [x] Con un poliedro de prueba fuera del encuadre, su indicador aparece en el borde apuntando hacia él.
- [x] La cámara elegida se recuerda (`av_camera`). Con `prefers-reduced-motion: reduce`, la escena empieza en GENERAL y los cambios de cámara son instantáneos.

**Ranking en el mundo**

- [x] El monumento muestra el top 10 real del juego (los mismos nombres y puntos que `/salon-de-la-fama` para ese juego).
- [x] Con la petición a Supabase bloqueada (`page.route`), la placa dice "NO SE PUDO CARGAR" y no muestra ningún dato.
- [x] Al terminar la partida la cámara viaja al monumento y el modal (sin velo, abajo a la izquierda) deja verlo.
- [x] Tras guardar con `USUARIO-TEST`, la placa se actualiza y la fila nueva sale invertida (o en la fila 11 si no entra en el top).
- [x] Con la cámara libre se puede llegar al monumento durante la partida.

**Ciclo de vida, marca y rendimiento**

- [x] P, el menú de pausa, la ayuda "?" y el diálogo del imán pausan igual en 3D; la tarjeta "PAUSA" se ve encima.
- [x] Tras 10 cambios 2D ↔ 3D, 20 cambios de cámara y 5 reinicios no queda más de un contexto WebGL vivo y el heap no crece más de 5 MB.
- [x] La escena de prueba va a ≥ 55 fps de media en 10 s a 1280×720 con `devicePixelRatio` 1 y 2, en cada cámara. *(Sin verificar: en esta máquina solo hay Chrome sin pantalla con WebGL por software (SwiftShader), que da 24–27 fps en las cuatro cámaras; hay que medirlo en un portátil con GPU. Medidas de la persona el 2026-12-02 en Chrome con GPU (GPU raster on): 180 fps, el tope del refresco de la pantalla, en las cuatro cámaras (TERCERA, PRIMERA, LIBRE, GENERAL) y en la pose del monumento, con DPR 1; con DPR 2 (modo dispositivo de DevTools, en pantalla completa), 176,4 fps. Con más de tres veces el mínimo de margen se da por cumplido, aunque la medida con DPR 2 no fue a 1280×720 ni en cada cámara.)*
- [x] Todos los píxeles del canvas 3D son uno de los seis tonos de `PALETTE_3D` (±2 por canal) o una mezcla de antialias entre dos de ellos (a ≤ 3 de la recta entre ambos en RGB); ningún otro color. Las mezclas son ≤ 10 % de los píxeles en las cuatro cámaras. *(Criterio cambiado por la persona el 2026-12-02: antes pedía ≤ 3 % fuera de paleta, que la rejilla del suelo exterior no cumple. Medido con Playwright a 1280×720, en pausa: mezclas TERCERA 6,8 %, PRIMERA 1,1 %, LIBRE 9,0 %, GENERAL 6,6 %; otros colores, 0 %. Descartados por la persona: recortar la rejilla a 600 alrededor (LIBRE 8,9 %, no ayuda porque la que se ve es la cercana), rejilla cada 96 con tope 6 % (LIBRE 5,8 %) y quitarla con tope 5 % (máximo 3,9 %, pero se pierde la referencia de espacio). Script en `.mcp-evidencias/medir-mezclas.js`.)*
- [x] La viñeta y las scanlines de la pantalla se ven encima del canvas 3D en ventana.

**Calidad**

- [x] `npx tsc --noEmit`, `npx eslint` y `next build` sin errores.
- [x] `grep` de los valores prohibidos de `CLAUDE.md` en `lib/arcade/3d/` no devuelve nada.

---

## Decisiones tomadas y descartadas

- **Sí:** la vista 3D es solo una vista: el motor llama a `update` igual y solo sustituye `draw`.
- **Sí:** `snapshot()` una vez, objeto vivo de solo lectura. *(Decisión mía.)* Copiar el estado cada cuadro asignaría memoria a 60 fps.
- **Sí:** segundo canvas encima del 2D, que queda con `opacity: 0` y sigue recibiendo el ratón. *(Decisión mía.)*
- **Sí:** cuatro cámaras con C, general y libre obligatorias, tercera y primera sustituibles con justificación. Sustituye a la "cámara quieta en todos los juegos" de la propuesta anterior, descartada por la persona por poco inmersiva.
- **Sí:** cámara inicial tercera persona (general con movimiento reducido) y `av_camera` común a todos los juegos. *(Decisión mía.)*
- **Sí:** tecla C para la cámara. P, F, H y V ya son de la cabina y ningún juego usa C. *(Decisión mía.)*
- **Sí:** material por caras con normal de derivadas y tono cuantizado en el shader. *(Decisión mía.)* Da caras planas visibles en cualquier giro sin salir de la paleta. **No:** luces de three.js con `MeshLambertMaterial` (tonos intermedios fuera de la paleta) ni `flatShading` con luz real.
- **Sí:** `OrbitControls` sobre el canvas 2D (el que recibe el ratón). En juegos con ratón, órbita con el botón derecho. *(Decisión mía.)*
- **Sí:** imán desactivado en la cámara libre. *(Decisión mía.)* El clic izquierdo es de la cámara, igual que en los juegos con ratón es del juego.
- **Sí:** monumento fuera del campo, con datos reales sin caché y "NO SE PUDO CARGAR" si falla. Lectura desde el navegador con la política `scores_select` que ya existe: sin cambio de esquema.
- **Sí:** destacar la puntuación guardada buscando nombre + puntos + `created_at` más reciente. *(Decisión mía.)* Evita cambiar `submitScore`.
- **Sí:** en 3D, modal de fin sin velo y abajo a la izquierda. *(Decisión mía.)* Con el velo `bg-black/60` el monumento no se vería.
- **Sí:** `preserveDrawingBuffer: true` por el halo del imán.
- **Sí:** escena de prueba solo fuera de producción con `?skin3d=prueba`. *(Decisión mía.)*
- **No:** niebla, bloom, `emissive`, mapas de sombras ni texturas fotográficas.
- **No:** cargar three.js siempre en `/juegos/[id]/jugar`: la vista 2D no paga su peso.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El chunk de three.js + addons pesa más de lo previsto | Se mide en el paso 2; tope 240 kB gzip; si se supera, se para y se propone importar solo los módulos usados. |
| `onBeforeCompile` o los nombres de los trozos de shader cambian en 0.187 | Paso 2: se leen los shaders de `MeshBasicMaterial` instalados; si no encaja, se propone un `ShaderMaterial` propio con los mismos tonos. |
| Mareo con la tercera o la primera persona | La general está a una tecla y es la inicial con movimiento reducido; sin balanceo ni sacudidas. |
| Jugar en 3D es más difícil y se compara con 2D en el mismo ranking | Ayudas de visión y cámara general; separar el ranking queda como pregunta abierta. |
| Contexto WebGL perdido o demasiados contextos | `webglcontextlost` → vuelta a 2D; `forceContextLoss()` al liberar. |
| Móviles con poca GPU | Rebaja automática en cuatro escalones; 2D sigue igual. |
| La placa del monumento se lee mal de lejos | La pose de ranking la encuadra de frente; textura de 480×640 y `anisotropy` máxima. |
| La escena modifica el estado del juego | Getters y tipos `Readonly`; cada spec de juego compara la puntuación 2D / 3D con la misma semilla. |

---

## Preguntas abiertas

- **Equidad del ranking.** Las cámaras inmersivas pueden hacer el juego más difícil (o, con la general, igual). Mientras la persona no decida, 2D y 3D comparten ranking y no se cambia el esquema. **Recomendación:** un spec futuro que añada a `scores` la columna `view text not null default '2d' check (view in ('2d','3d'))` (migración en `supabase/migrations/`), que `submitScore` envíe la vista y que el Salón de la Fama y el monumento puedan filtrar o marcar las partidas 3D. **No se aplica en este spec.**
- ¿Vista por defecto 2D o 3D? Se propone 2D; cambiarlo es una línea en `readViewMode`.
- ¿Se anuncia la vista 3D en la ficha del juego? Este spec no lo hace.

---

## Lo que **no** está en este spec

- La escena 3D de cualquier juego (`specs/skin-3d/<id>/`).
- Ranking por vista y cambio de esquema.
- Anuncio en la ficha o en la biblioteca.
- Control táctil, WebGPU, posprocesado, mapas de sombras, niebla y sonido.

Cada uno, si llega, va en su propio spec.
