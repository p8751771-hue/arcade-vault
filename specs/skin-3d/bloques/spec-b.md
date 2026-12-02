# SPEC ?? — Skin 3D: BLOQUES (variante B)

> **Estado:** Borrador
> **Depende de:** SPEC 04, SPEC 07, SPEC 08, SPEC 09, SPEC 12, spec base (`specs/skin-3d/base/`)
> **Fecha:** 2026-12-01
> **Objetivo:** Dar a BLOQUES una vista 3D de inmersión completa: el pozo de 10×20 es una torre low-poly en una plaza con decorado que reacciona al juego, la pieza cae de verdad hacia abajo, hay cuatro cámaras, cada evento tiene su animación en la paleta y el ranking es un monumento junto a la torre, sin cambiar ninguna regla del juego.
> **Referencia visual:** [`diseno.md`](diseno.md), `specs/skin-3d/bloques/assets/bloques-3d-camaras.png`, `specs/skin-3d/bloques/assets/bloques-3d-modelos.png` y `specs/skin-3d/bloques/assets/bloques-3d-ranking.png` (incluido lo rotulado "SOLO VARIANTE B").

---

## Por qué existe este spec

La persona pidió que cada juego tenga una versión 3D **mucho más inmersiva** que una mesa inclinada con la cámara quieta: un espacio 3D real low-poly, varias cámaras y el ranking dentro del mundo. El spec base (`specs/skin-3d/base/`) pone el mecanismo común (botón "VISTA 3D" y tecla V, cámaras y tecla C, kit low-poly, monumento, carga diferida, fallback). Este spec define **el mundo de BLOQUES** sobre ese contrato: qué es el campo en 3D, los modelos, qué significan "tercera" y "primera persona" con una pieza que cae, las ayudas de visión y dónde está el monumento.

**Idea central: el pozo es una torre.** En 2D el tablero es vertical y las piezas caen hacia abajo. En lugar de tumbarlo en el suelo (donde la "caída" sería un deslizamiento sin sentido), el pozo se levanta como una torre de 480 de alto en el centro de una plaza: la gravedad del juego es la gravedad del mundo. Es la única desviación de la regla general del kit ("el campo es el plano `z = 0`") y está justificada aquí; la cubren cuatro extensiones genéricas y opcionales del kit (ver "Extensiones genéricas del kit").

**La skin 3D es solo una vista.** Las reglas de `lib/arcade/bloques.ts` (spec 12) no cambian: mismo tablero 10×20, mismas piezas, mismo giro con desplazamientos, misma caída, mismos puntos, mismo nivel, una sola vida, mismas teclas (← → ↑ ↓ Espacio, A y D; W y S no hacen nada). El juego solo gana un `snapshot()` de solo lectura con unos contadores de eventos (para animar fijados, caídas instantáneas y líneas borradas) que no intervienen en ninguna regla. Cambiar de vista o de cámara no reinicia la partida ni toca la puntuación.

**Qué añade B sobre A.** Es la variante A completa más: un escenario rico (dintel, lanzadera con la pieza siguiente en 3D, columna de niveles, ruinas al fondo), animaciones de cada evento (golpe al asentar, estela y sacudida en la caída instantánea, esquirlas low-poly al borrar líneas, piedra nueva al subir de nivel, apagado de la pila al terminar) y efectos de cámara, siempre en los seis tonos y con versión quieta para movimiento reducido. **Ninguna animación retrasa información:** el tablero de la escena es siempre el del juego en ese cuadro; los efectos se añaden encima.

---


## Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)

> Añadido por skin-designer-3d el 2026-12-02, sin cambiar el estado. Si este apartado contradice algo del resto del spec, manda este apartado.

- **Firmas reales del kit** (`lib/arcade/3d/kit/`, plantilla en `lib/arcade/3d/prueba.ts`): `createRenderer(canvas)`, `createEdgeKit()` (`edges.create(geometry, umbralGrados, clip)`, `setThin`, `setResolution`), `createStage(field, edges)` (devuelve `root`, `clip`, `decor`, `resize(W, H)`), `createFacetMaterial(tono, clip)`, `createCameraRig(ctx, { kinds, general, tercera, primera, rankingPose })` con `rig.update(realDt, target, frozen)` (transiciones en reloj real), `rig.hidesTarget` y `rig.unproject(nx, ny, planeZ, out)`, `createHud(font, field)` + `hud.setPainter(fn)` + `drawPlatedText`, `createOffscreenMarkers(hud)` con `begin()` / `point(x, y, z, cerca)` / `end(camera, mostrar)`, `createRankingBoard(ctx, { x, y, facingDeg }, edges, renderer)` con `pose()` y `fieldResize(H)` (ancla en coordenadas lógicas), `createPerfMonitor()` y `disposeAll(scene, renderer, extra)`. Donde este spec escribe otra firma (p. ej. `createStage(field)`, `createRankingBoard(ctx, anchor)` o una opción que el kit no tiene), vale la real; las opciones que el kit no tiene y este spec pide se añaden al kit en el paso correspondiente, sin cambiar lo que ya usan otras escenas.
- **Teclas (SPEC 17):** C **ya no recorre las cámaras**. Las cámaras de juego (TERCERA, PRIMERA, GENERAL) se eligen en el **menú radial** (Q por defecto, configurable con `av_radial_key`; también con el botón "MENÚ 3D"). Cada criterio o paso que diga "C recorre GENERAL → TERCERA → PRIMERA → LIBRE" se lee como "los sectores TERCERA, PRIMERA y GENERAL del menú radial cambian de cámara y el botón MENÚ 3D muestra la activa". En el modo libre, W A S D, Shift, Espacio y C son del vuelo y no llegan al juego.
- **Cámara libre:** la órbita con ratón (`libre`) sigue en el rig, pero el menú no tiene sector para ella (pregunta abierta del SPEC 17). La función de "recorrer el escenario con el ratón" la da el **MODO LIBRE** (cámara `vuelo`, partida en pausa), que la escena recibe sin código propio: su `setCamera` solo tiene que aceptar `"vuelo"` aunque no esté en `cameras` y no ocultar el personaje con ella. El monumento del ranking se visita volando en modo libre.
- **Imán:** en 3D arranca **apagado** y solo se monta tras encenderlo en el sector IMÁN; donde este spec diga "el imán (salvo en la libre)" se lee "el imán (apagado en 3D hasta encenderlo en el menú radial; nunca en la libre ni en vuelo)".
- **Teclas reservadas:** si este juego añade una tecla propia, va también a `RESERVED_KEYS` de `lib/view-preference.ts` para que no se pueda elegir como tecla del menú.

## Alcance

**Dentro:**

- `lib/arcade/bloques.ts`: `snapshot()` (objeto vivo de solo lectura, ver "Modelo de datos"), `export type BloquesSnapshot` y los contadores de `events` (se actualizan en `lock` y en la caída instantánea; no cambian ninguna regla).
- `lib/arcade/3d/bloques.ts`: la escena (`bloques3d: Scene3DFactory`): torre, escenario, monumento, cámaras, ayudas, HUD, decorado de B y animaciones.
- `lib/arcade/index.ts`: entrada `bloques: () => import("./3d/bloques").then((m) => m.bloques3d)` en `ARCADE_SKINS_3D`.
- Extensiones genéricas y opcionales del kit, **solo si el spec base implementado no las trae** (ver abajo): `CameraRigOptions.pose`, `CameraRigOptions.libre`, opciones de `createStage` y unidades del `anchor` del monumento.
- `.claude/rules/juegos.md`: una línea con la vista 3D de BLOQUES (torre vertical, PLANO).

**Fuera de alcance (para specs futuros):**

- Balanceo o "respiración" continua de la cámara, paralaje y posprocesado (bloom, niebla, desenfoque): fuera por el spec base y la marca.
- Pieza fantasma o sombra de aterrizaje (spec 12 la deja fuera, y daría en 3D información que la vista 2D no da).
- Cambios de reglas, teclas, puntuación, velocidad o tamaño del tablero.
- Cambios en la vista 2D, la portada (`components/game-cover.tsx`), los textos de la ficha o el esquema de `scores`.
- Control táctil, sonido y la columna `view` en `scores` (pregunta abierta del spec base).

---

## Modelo de datos

Solo firmas. La base de datos no cambia.

### Snapshot (`lib/arcade/bloques.ts`)

```ts
export interface BloquesSnapshot {
  readonly cols: 10;
  readonly rows: 20;
  /** Tablero vivo: 0 vacío, 1 ocupado. Fila 0 arriba. */
  readonly board: readonly (readonly number[])[];
  /** Pieza que cae (getter: el juego reasigna `piece`). */
  readonly piece: { readonly m: readonly (readonly number[])[]; readonly x: number; readonly y: number };
  readonly next: { readonly m: readonly (readonly number[])[] } | null;
  readonly score: number;
  readonly lines: number;
  readonly level: number;
  readonly lives: number; // 1 en juego, 0 al terminar
  readonly ended: boolean;
  /** Disposición del HUD (spec 09); la escena la usa para el HUD y la cámara general. */
  readonly layout: { readonly boardX: number; readonly left: number; readonly right: number; readonly wide: boolean };
  /** Solo para animar. Contadores que solo crecen; la escena compara con su copia. */
  readonly events: {
    readonly locks: number; // piezas fijadas
    readonly hardDrops: number; // caídas instantáneas (Espacio)
    readonly lastDropRows: number; // filas bajadas en la última caída instantánea
    readonly clears: number; // fijados que borraron al menos una línea
    readonly lastCleared: readonly number[]; // filas (0–19) borradas en el último, antes de bajar las de encima
  };
}
```

`snapshot()` devuelve siempre el mismo objeto, con getters sobre las variables internas (`board`, `piece`, `next`, `score`, `lines`, `level`, `lives`, `ended`, `layout`, `events`). No copia nada y no se llama por cuadro. La escena nunca escribe en él (tipos `readonly`).

`events` en `bloques.ts`: `locks++` al empezar `lock()`; `lastCleared` se rellena (array propio reutilizado, `length = 0` y `push`) con un recorrido previo de las 20 filas antes del borrado que ya existe, y `clears++` si tiene alguna; en Espacio, `lastDropRows` = filas bajadas y `hardDrops++`. Ninguna regla lee estos valores.

### Escena (`lib/arcade/3d/bloques.ts`)

```ts
export const bloques3d: Scene3DFactory; // del spec base
// Cámaras, en el orden de C:
// [{ kind: "general", label: "GENERAL", name: "cámara general" },
//  { kind: "tercera", label: "TERCERA", name: "tercera persona (grúa sobre la pieza)" },
//  { kind: "primera", label: "PRIMERA", name: "primera persona (desde la pieza)" },
//  { kind: "libre",   label: "LIBRE",   name: "cámara libre" }]
```

### Extensiones genéricas del kit (solo si el spec base implementado no las trae)

Todas opcionales y con el comportamiento actual por defecto: la escena de prueba y cualquier otro juego no cambian.

```ts
// lib/arcade/3d/kit/cameras.ts
export interface CameraPose {
  x: number; y: number; z: number;          // ojo, unidades de escena
  lookX: number; lookY: number; lookZ: number;
  fovDeg: number;
  /** Desplazamiento óptico en px CSS desde el centro (setViewOffset); 0 por defecto. */
  shiftX?: number; shiftY?: number;
}
export interface CameraRigOptions {
  // ...lo del spec base
  /** Pose propia de una cámara. true: usa `out`; false: la pose por defecto del kit.
   *  Las transiciones, el amortiguado y el movimiento reducido siguen siendo del rig. */
  pose?: (kind: CameraKind, target: CameraTarget, out: CameraPose) => boolean;
  /** Centro y límites de la cámara libre (por defecto, centro del campo en z = 0). */
  libre?: { target?: { x: number; y: number; z: number }; minDistance?: number; maxDistance?: number };
}

// lib/arcade/3d/kit/stage.ts
export function createStage(
  field: { W: number; H: number },
  opts?: { fieldFloor?: boolean; lowWall?: boolean; center?: { x: number; y: number } }, // por defecto true, true, centro del campo
): Stage;

// lib/arcade/3d/kit/ranking-board.ts: `anchor` en unidades de escena (x, y del suelo).
```

---

## El mundo

### Ejes y unidades

1 unidad = 1 px lógico. **x** a la derecha, **y** hacia el fondo (lejos de quien mira la torre de frente), **z** hacia arriba. El pozo ocupa `x ∈ [-120, 120]`, `z ∈ [24, 504]`, `y ∈ [-12, 12]`.

| Dato lógico | En la escena |
| --- | --- |
| Columna `i` (0–9) | `x = -120 + 24·i + 12` |
| Fila `j` (0 arriba – 19 abajo) | `z = 492 - 24·j` (centro de la celda) |
| Pieza `{m, x, y}` | sus celdas, con las mismas fórmulas |
| `layout.boardX`, `left`, `right`, `wide` | solo el HUD y el encuadre de la general (la torre no se mueve con el ancho) |

La torre no depende de `W`: al cambiar de ventana a pantalla completa (spec 09) solo se recolocan el HUD y el encuadre de la cámara general. Ninguna celda sale nunca del pozo (`piece.y ≥ 0`), así que la escena no usa planos de recorte.

### Escenario

`createStage(field, { fieldFloor: false, lowWall: false, center: { x: 0, y: 0 } })`: sin suelo de campo ni pared baja (el campo es la torre), con el suelo exterior de 2 400 × 2 400 (`#748c7d`, rejilla `#2f3b34` cada 48), el horizonte de 16 montañas a 1 100 y el cielo `#8aa293` del kit, centrados en la torre.

### La torre (no es decorado: nunca se quita en la rebaja de rendimiento)

| Pieza | Forma | Tamaño (x × y × z) | Posición | Material |
| --- | --- | --- | --- | --- |
| Zócalo | prisma (caja) | 304 × 72 × 24 | `x ±152`, `y ±36`, `z 0–24` | por caras "claro" + aristas |
| Jambas | 2 × 5 sillares (cajas) | 16 × 32 × 96 cada sillar | `x ±(120–136)`, `y -20–12`, `z 24–504` | "claro" + aristas; la junta de cada sillar marca 4 filas |
| Dintel (B, decorado) | caja | 304 × 32 × 16 | sobre las jambas, `x ±152`, `y -20–12`, `z 504–520` | "claro" + aristas |
| Remates | 2 pirámides de base rectangular | base 16 × 32, 24 de alto | sobre el dintel, en `x ±128`, `z 520–544` (sin dintel, en la rebaja: sobre las jambas, `z 504–528`) | "claro" + aristas |
| Muro trasero | caja sin cara frontal | 272 × 12 × 480 | `x ±136`, `y 12–24`, `z 24–504` | "claro" + aristas (por detrás, cara `#748c7d`) |
| Fondo del pozo | plano | 240 × 480 | `y = 12` (mira a `-y`) | `#6e8677` sin sombrear, como el suelo del campo del kit |
| Puntos de la rejilla | 171 cuadrados de 2 × 2 (9 × 19 cruces interiores) | 2 × 2 | `y = 11,9`, en cada cruce de celdas | `#2f3b34`, una sola geometría fusionada |

Toda la parte fija de la torre (zócalo, jambas, remates y muro) se fusiona en **una** geometría con **una** malla de aristas al montar la escena.

### Monumento del ranking

`createRankingBoard(ctx, { x: 430, y: 220, facingDeg: -20 }, edges, renderer)`: a la derecha de la torre y 220 por detrás de su plano, girado 20° hacia ella. Nunca tapa una celda en las cámaras de juego (está detrás del plano del pozo, que mira a `-y`) y se ve en la general al lado de la torre. Título de la placa: "BLOQUES".

`rankingPose`: ojo en `(238, -306, 230)`, mirando a `(423, 201, 194)` (centro de la placa), FOV 45°: 560 por delante de la placa, de frente. Viaje de 1,2 s al terminar la partida (instantáneo con movimiento reducido), como dice el spec base; en B empieza tras el apagado de la pila (0,6 s, ver "Animaciones").

### Decorado de la variante B (se quita en el escalón 3 de la rebaja de rendimiento del kit)

| Pieza | Forma | Tamaño | Posición | Material | Reacciona a |
| --- | --- | --- | --- | --- | --- |
| Dintel | caja (ver la tabla de la torre) | 304 × 32 × 16 | sobre las jambas | "claro" + aristas | — |
| Lanzadera: poste | prisma hexagonal | radio 8, 528 de alto | `x = 220`, `y = -4`, `z 0–528` | "claro" + aristas | — |
| Lanzadera: plataforma | caja | 96 × 56 × 8 | sobre el poste, `z 528–536` | "claro" + aristas | — |
| Pieza siguiente en 3D | 4 celdas a escala 0,75 (cubo 16,5, botón 9 × 9 × 2,25) | celda de 18 | centrada sobre la plataforma | como la celda | `next` (el HUD la sigue enseñando igual) |
| Columna de niveles | piedras: prisma octogonal + remate piramidal | radio 20, 18 de alto cada piedra; remate de base 40 × 40 y 24 de alto | `x = -230`, `y = -40`, desde `z = 0` | "claro" + aristas | `level`: una piedra por nivel, hasta 12 (después no crece) |
| Ruinas | 5 montones de 4 cubos de 46 en forma de pieza (T, L, S, O, I) | cubo 46, paso 50 | a 520–820 detrás de la torre: `(-560, 520)`, `(620, 600)`, `(-300, 760)`, `(200, 820)`, `(-820, 260)` | "oscuro" + aristas, una geometría fusionada | — |

La lanzadera queda a la izquierda del monumento (`x 172–268` frente a `310–550`) y detrás del plano del pozo no hay nada que tape celdas. *(Decisión mía: posiciones y tamaños.)*

---

## Modelos low-poly

Todas las figuras usan `createFacetMaterial` (tono por cara cuantizado a la paleta) y `createEdges` (aristas negras de 2 px). Tonos con la luz del kit `L = normalize(-0,35; 0,45; 0,82)`.

| Objeto | Forma | Triángulos | Tamaño | Tono de cada cara ("claro") | Aristas | Cómo se distingue sin color |
| --- | --- | --- | --- | --- | --- | --- |
| **Celda** (pieza que cae y bloques asentados: el mismo modelo, como en 2D) | cubo + botón: el filete de 2D hecho volumen | 12 + 10 = 22 | cubo 22 × 22 × 22 (1 de hueco por lado, como en 2D); botón 12 × 12 × 3 centrado en la cara frontal (a 5 del borde, como el filete) | frente `#2f3b34`; tapa `#8aa293`; lado izquierdo `#748c7d`; lado derecho `#2f3b34`; trasera `#748c7d`; base `#2f3b34`. El botón, igual por orientación | negras 2 px, también las del botón | cubo oscuro sobre el fondo `#6e8677`, cuadrado negro del botón |
| **Pieza que cae** (I, O, T, S, Z, J, L) | 4 celdas | 88 | según `SHAPES` | como la celda | como la celda | por la forma (las 7 son iguales salvo la forma, como en 2D) |
| **Muesca** (ayuda) | triángulo plano | 1 | 14 de base × 14 de fondo, apuntando al pozo | `#000000` | — | triángulo negro sobre la tapa clara del zócalo |
| **Esquirla** (B) | tetraedro irregular | 4 | arista ~16 | por caras "claro" | negras (geometría fusionada de 40 huecos) | forma y aristas; nunca se confunde con una celda (no es cúbica) |
| **Estela** (B) | 3 segmentos verticales | — | del alto de la caída, en `x` de las columnas izquierda, central y derecha de la pieza | — | `#000000` 2 px | líneas negras |

Nota de sombreado: el lado izquierdo de una caja alineada con los ejes da `dot(n, L) = 0,3504`, justo sobre el umbral 0,35 del kit. Ver "Preguntas abiertas".

### Cómo se dibujan

- **Bloques asentados:** una geometría fusionada con **200 huecos** preasignados (uno por celda del tablero) y una geometría de aristas (`LineSegmentsGeometry`) con sus 200 huecos. Un hueco vacío se pone a escala 0. Cada cuadro la escena compara las 200 celdas de `board` con una copia propia (`Uint8Array(200)`) y solo reescribe los búferes cuando algo cambió (al fijar una pieza y al borrar líneas). Sin asignaciones por cuadro.
- **Pieza que cae:** 4 celdas con el mismo esquema (4 huecos), reescritas cada cuadro desde `piece` (posición y forma tras girar).
- **Muescas:** 4 huecos, uno por columna que ocupa la pieza.

- **Esquirlas (B):** `InstancedMesh` de 40 tetraedros con el material por caras (que admite `instanceMatrix`, spec base) y una geometría de aristas fusionada de 40 huecos cuyas posiciones se reescriben en un `Float32Array` preasignado mientras hay esquirlas vivas. Sin asignaciones por cuadro.
- **Decorado (B):** fijo y fusionado en una geometría + una de aristas, salvo la columna de niveles (12 piedras preasignadas, se muestran hasta `level`) y la pieza siguiente (4 huecos).

Total aproximado: 6 500 triángulos y menos de 90 llamadas de dibujo por cuadro (presupuesto del kit: 40 000 y 250).

---

## Cámaras

Todas con la `pose` propia de BLOQUES (extensión del kit). El `CameraTarget` que la escena pasa al rig cada cuadro es el centro de la pieza que cae: `x = cx`, `y = 0`, `z = cz`, `heading = -π/2` (hacia abajo), `alive = !ended`. Con `alive = false` la cámara se queda donde estaba.

Datos de la pieza: `cx = -120 + 24·(piece.x + ancho/2)`, `top = 504 - 24·piece.y`, `bottom = top - 24·alto`, `cz = (top + bottom) / 2`.

| Cámara | Qué es en BLOQUES | Ojo | Mira a | FOV | Movimiento | Ayudas |
| --- | --- | --- | --- | --- | --- | --- |
| **GENERAL** | Toda la torre, quieta. Recupera la visión completa. | 18° a la izquierda del frente y 10° por encima, en la dirección `(-sin18·cos10, -cos18·cos10, sin10)` desde el centro de la caja | centro de la caja de la torre `(0, 0, 264)` | 30° | quieta; se recalcula en `resize` y `fieldResize` | ninguna (ni muescas ni PLANO) |
| **TERCERA** (grúa) | Detrás y por encima de la pieza en su sentido de avance (la caída): una grúa delante del pozo que la sigue hacia abajo. | `(clamp(cx, -60, 60), -300, cz + 90)` | `(clamp(cx, -60, 60), 0, cz - 110)` | 60° | sigue con amortiguado de 0,15 s | PLANO, muescas, indicador |
| **PRIMERA** (desde la pieza) | Desde la pieza, mirando hacia donde cae: las tapas de la pila donde va a encajar. | `(cx, -90, top + 40)` | `(cx, 0, bottom - 40)` | 75° | giro y posición amortiguados 0,1 s | PLANO, muescas, indicador |
| **LIBRE** | Órbita con el ratón alrededor de la torre (kit base). | arranca en la pose de la general | `libre.target = (0, 12, 264)` | 50° | botón izquierdo gira, rueda acerca; distancia 150–1 600, polar 5°–85°; sin pan | PLANO, muescas, indicador |
| *(Ranking)* | El monumento, de frente. No está en el ciclo de C. | `(238, -306, 230)` | `(423, 201, 194)` | 45° | viaje de 1,2 s al fin de partida | — |

**Encuadre de la general.** La distancia es la mínima que deja las 8 esquinas de la caja de la torre (`x ±152`, `y ±36`, `z 0–544` con dintel; `z 0–528` sin él tras la rebaja; la lanzadera, la columna y las ruinas no cuentan) dentro del **hueco del tablero 2D**: `x ∈ [boardX - m, boardX + 240 + m]`, `y ∈ [8, 472]` en px lógicos del campo, con `m = 32` si `W < 600` y `m = 72` si `W ≥ 600`. Un desplazamiento óptico (`shiftX`, con `setViewOffset`) pone el centro de la caja en el centro de ese hueco. Así la general reproduce la composición de 2D: la torre donde estaba el tablero y el HUD donde estaba (ventana 480: hueco `[8, 312]`; 16:9 = 853: `[235, 619]`). Con esos márgenes ningún texto del HUD cae encima del hueco.

**Ancho panorámico (spec 09).** El FOV de todas las cámaras es vertical: en pantalla completa ancha se ve más plaza a los lados, nunca menos torre. La general cambia su hueco con `layout` (arriba). Tercera, primera y libre no cambian de pose.

**Por qué no es una sustitución.** Las dos cámaras de personaje mantienen su `kind` y su rótulo:

- La **tercera persona** sigue a la pieza "por detrás" en su sentido de avance, que en BLOQUES es hacia abajo: la grúa está delante y por encima. Se limita `x` a ±60 para que la torre no se salga del encuadre al mover la pieza a un borde. *(Decisión mía.)*
- En la **primera persona la pieza no se oculta**, en contra de la norma general del kit: su forma y su giro son la información principal del juego y sin verla no se puede jugar. El ojo va 90 por delante y 40 por encima de la pieza, de modo que se ve en el tercio superior de la pantalla y la pila debajo. *(Decisión mía.)*

**Cámara inicial:** la del spec base (tercera, `av_camera` si BLOQUES la tiene; general con movimiento reducido).

---

## Ayudas de visión

En la general no hay ninguna (lo ve todo, regla del kit). En tercera, primera y libre:

| Ayuda | Qué es | Por qué no cambia el juego |
| --- | --- | --- |
| **PLANO** | En el HUD, el tablero entero a 5 px lógicos por celda (50 × 100, borde negro de 2 px, fondo `#6e8677`), con la pieza que cae, bajo la etiqueta "PLANO" (Press Start 2P 10 px). En `W ≥ 600`: centrado en el panel izquierdo, etiqueta en `y = 262` y tablero de `y = 272` a `y = 372`. En `W < 600`: arriba a la izquierda, etiqueta en `y = 22` y tablero de `y = 30` a `y = 130`, `x` de 10 a 62. | Enseña exactamente lo que enseña la vista 2D: ni sombra de aterrizaje ni datos nuevos. |
| **Muescas** | Un triángulo negro (14 × 14) en la tapa del zócalo, delante de cada columna que ocupa la pieza (1–4), apuntando al pozo. | Solo alinea columnas en perspectiva, como la rejilla de puntos de 2D. |
| **Indicador** | `createOffscreenMarkers(hud, 1)`: si el centro de la pieza sale del encuadre (sobre todo en la libre), triángulo negro de 14 px en el borde, apuntando a ella. | Ayuda del kit. |

---

## HUD

Capa `hud.ts` del kit. **Mismas posiciones y valores que el HUD 2D** de `bloques.ts`, leídos de `snapshot()` y de `layout`:

| Disposición | Panel izquierdo (`layout.left`) | Panel derecho (`layout.right`) |
| --- | --- | --- |
| `W < 600` (ventana) | — | SIGUIENTE (y 40) y su pieza (y 60, celdas 2D de 18 px), LÍNEAS (y 150 / 176), PUNTUACIÓN (y 216 / 242), NIVEL (y 282 / 308), VIDAS (y 348) y su celda de 12 px |
| `W ≥ 600` (pantalla completa ancha) | PUNTUACIÓN (y 40 / 66), NIVEL (y 120 / 146), VIDAS (y 200) y su celda | SIGUIENTE (y 40) y su pieza (y 60), LÍNEAS (y 170 / 196) |

Etiquetas a 10 px y valores a 14 px en Press Start 2P (`ctx.font`), negro, con **placa `#6e8677`** detrás de cada texto (5,34:1) y 4 px de margen. La puntuación con `toLocaleString("de-DE")`. La pieza siguiente y la celda de VIDAS se dibujan como en 2D (relleno negro, filete `#2f3b34`) sobre su placa. Rótulo de cámara del kit centrado en el hueco del tablero (`boardX + 120`), abajo, 1,5 s. La textura del HUD solo se redibuja cuando cambia un valor, la pieza siguiente, la pieza que cae (por el PLANO) o la disposición.

---

## Animaciones

| Animación | Normal | Con `prefers-reduced-motion: reduce` |
| --- | --- | --- |
| Cambio de cámara (kit) | 0,6 s `smoothstep` | instantáneo |
| Seguimiento de tercera / primera | amortiguado 0,15 s / 0,1 s | sin amortiguado |
| Viaje al monumento (kit) | 1,2 s | instantáneo |
| Caída y giro de la pieza | sin animación: la pieza se dibuja donde dice el estado (como en 2D) | igual |
| **Golpe al asentar** (`events.locks` cambia) | las celdas recién fijadas se aplastan a 0,9 de alto y vuelven a 1 en 0,10 s (escala en z desde su base; la posición lógica no cambia) | sin golpe |
| **Caída instantánea** (`events.hardDrops`) | estela: 3 segmentos negros desde donde estaba la pieza (`lastDropRows` filas por encima) hasta su tapa, visibles 0,15 s; sacudida de cámara de 3 unidades, 0,12 s, solo en tercera y primera | sin estela ni sacudida |
| **Líneas borradas** (`events.clears`) | una esquirla por celda de cada fila de `lastCleared` (10 por fila, hasta 40), nacen en el centro de la celda, salen hacia `-y` a 120–220 u/s con ±60 u/s en `x` y `z`, gravedad 600 u/s², giro 4–8 rad/s, viven 0,7 s o hasta tocar el suelo; el tablero de la escena ya está bajado en ese cuadro | sin esquirlas |
| **Cuatro líneas a la vez** | además, sacudida de 6 unidades, 0,25 s (tercera y primera) | sin sacudida |
| **Subir de nivel** | la piedra nueva de la columna sube desde `z - 18` en 0,4 s | aparece ya colocada |
| **Pieza siguiente nueva** | la de la lanzadera cae sobre la plataforma desde 40 por encima en 0,2 s | aparece ya colocada |
| **Fin de partida** (`ended`) | apagado: la pila pasa a material "oscuro" fila a fila de abajo arriba, 30 ms por fila (0,6 s); después el viaje al monumento (1,2 s) | sin apagado; viaje instantáneo |

Las sacudidas son un desplazamiento de la cámara con amplitud decreciente (no un balanceo continuo) y nunca en la general ni en la libre. Todos los relojes de animación solo avanzan con `dt > 0` (en pausa, `render(0)`, se congelan). *(Decisión mía: todas las duraciones y amplitudes.)*

---

## Plan de implementación

Requisito: el spec base está `Implementado` en la rama actual o en la de la que sale esta. Cada paso pasa `source ~/.nvm/nvm.sh && nvm use >/dev/null && npx tsc --noEmit` y `npx eslint` de los archivos tocados, y se guarda en un commit `spec-NN-step-MM`. Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`.

1. **Extensiones del kit (si faltan).** `CameraRigOptions.pose` y `libre`, `CameraPose.shiftX/shiftY` con `setViewOffset` (comprobar la firma en `node_modules/three`), opciones de `createStage`, `anchor` en unidades de escena. Manual: `?skin3d=prueba` se ve y se mueve igual que antes.
2. **Snapshot.** `snapshot()`, `BloquesSnapshot` y `events` en `lib/arcade/bloques.ts`. Script de Node: con `Math.random` sembrado, 2 000 cuadros con la misma secuencia de teclas dan el mismo tablero, puntos, líneas y nivel llamando a `snapshot()` y sin llamarlo. Manual: BLOQUES igual en 2D.
3. **Mundo y general.** `lib/arcade/3d/bloques.ts`: escenario, torre, celdas fusionadas, pieza, monumento (con "CARGANDO"), cámara general con su encuadre y HUD. Entrada en `ARCADE_SKINS_3D`. Manual: "VISTA 3D" en `/juegos/bloques/jugar`, la jugada se ve como en 2D desde la general.
4. **Tercera, primera y libre.** Poses, amortiguados, `libre.target`. Manual: el menú radial cambia entre las tres de juego y el modo libre vuela; la pieza no se oculta en primera.
5. **Ayudas.** PLANO, muescas e indicador. Manual: PLANO igual al tablero 2D en varios momentos; la general no tiene ninguna.
6. **Ranking en el mundo.** `anchor`, `rankingPose`, viaje al terminar, actualización tras guardar con `USUARIO-TEST`, "NO SE PUDO CARGAR" con la petición bloqueada.
7. **Decorado de B.** Dintel, lanzadera con la pieza siguiente, columna de niveles y ruinas, marcados como decorado para la rebaja. Manual: la pieza de la lanzadera es siempre la de "SIGUIENTE"; la columna tiene tantas piedras como el nivel.
8. **Animaciones de B.** Golpe, estela, sacudidas, esquirlas, piedra nueva, pieza siguiente y apagado, cada una con su versión de movimiento reducido. Manual: con movimiento reducido no se mueve nada salvo las cámaras al cambiar (instantáneo).
9. **Pantalla completa, pausa, rendimiento y cierre.** 16:9 y 5:4, pausa al cambiar de pantalla (sigue `pauseOnScreenChange`), fps con cuatro líneas borradas y sacudida, rebaja hasta el escalón 4, liberación; línea en `.claude/rules/juegos.md`.

---

## Criterios de aceptación

**Mismo juego**

- [ ] BLOQUES se juega igual en 2D: controles, puntuación, líneas, nivel, una vida, pausa, imán, modal de fin, pantalla completa y HUD, como antes de este spec.
- [ ] El script del paso 2 da el mismo estado final con y sin `snapshot()`.
- [ ] En 3D, ← → ↑ ↓ Espacio, A y D hacen lo mismo que en 2D; W y S no hacen nada; V y C no llegan al juego.
- [ ] Cambiar de vista o de cámara a mitad de partida no cambia tablero, pieza, puntuación, líneas ni nivel, y no reinicia ni pausa.
- [ ] `git grep -n "bloques" -- lib/arcade/engine.ts components/play-screen.tsx` no devuelve nada; `lib/arcade/3d/bloques.ts` solo se importa desde `ARCADE_SKINS_3D`.

**Mundo y modelos**

- [ ] La torre se ve como en `bloques-3d-camaras.png`: zócalo, jambas en 5 sillares, remates, fondo `#6e8677` con puntos, celdas como cubos con botón.
- [ ] Cada celda ocupada del tablero y de la pieza tiene su cubo, en la columna y fila de las fórmulas; ninguna más.
- [ ] Tras borrar líneas, las celdas de la escena coinciden con el tablero en el mismo cuadro.
- [ ] El monumento está en `(430, 220)` girado -20°, con el título "BLOQUES".

**Cámaras y ayudas**

- [ ] Los sectores TERCERA, PRIMERA y GENERAL del menú radial (SPEC 17) cambian de cámara y el modo libre vuela por el escenario, con el rótulo del HUD.
- [ ] La general enseña la torre entera (zócalo y remates) dentro del hueco del tablero en ventana (480) y en pantalla completa 16:9 (853) y 5:4 (600), y ningún texto del HUD la tapa.
- [ ] La tercera sigue a la pieza hacia abajo; con la pieza en la columna 0 o 9 la torre sigue dentro del encuadre.
- [ ] En primera la pieza se ve entera en el tercio superior y la pila debajo.
- [ ] En la libre el botón izquierdo orbita alrededor de la torre, la rueda acerca y se llega al monumento; el imán no se activa.
- [ ] El PLANO coincide celda a celda con la vista 2D en 5 momentos de una partida y solo aparece en tercera, primera y libre; las muescas marcan las columnas de la pieza; en la general no hay ayudas.

**Escenario y animaciones de B**

- [ ] La lanzadera enseña la misma pieza que "SIGUIENTE" en todo momento, y la columna de niveles tiene `min(nivel, 12)` piedras.
- [ ] Al borrar 1–4 líneas salen 10 esquirlas por fila desde esas filas, y el tablero de la escena coincide con el del juego en ese mismo cuadro (ninguna animación retrasa información).
- [ ] La caída instantánea deja la estela 0,15 s y sacude la cámara solo en tercera y primera.
- [ ] Al terminar, la pila se apaga de abajo arriba en 0,6 s y después la cámara viaja al monumento.
- [ ] En pausa todas las animaciones se congelan; con movimiento reducido no hay golpe, estela, sacudidas, esquirlas ni apagado.
- [ ] Con la rebaja en el escalón 3 desaparecen dintel, lanzadera, columna y ruinas, y la torre, las celdas, el monumento y el HUD siguen.

**Ranking**

- [ ] El monumento muestra el top 10 real de BLOQUES (igual que la pestaña BLOQUES de `/salon-de-la-fama`); con la petición bloqueada dice "NO SE PUDO CARGAR".
- [ ] Al terminar, la cámara viaja al monumento en 1,2 s; tras guardar con `USUARIO-TEST`, la fila nueva sale invertida (o en la fila 11).

**Ciclo de vida, marca y rendimiento**

- [ ] P, el menú, la ayuda, el imán y el cambio de pantalla completa pausan igual en 3D.
- [ ] Tras 10 cambios 2D ↔ 3D, 20 cambios de cámara y 5 reinicios queda como mucho un contexto WebGL y el heap no crece más de 5 MB.
- [ ] ≥ 55 fps de media en 10 s a 1280×720, con `devicePixelRatio` 1 y 2, en cada cámara, con el tablero lleno hasta la fila 4 y 40 esquirlas vivas.
- [ ] Todos los píxeles del canvas 3D (salvo antialias, ≤ 3 %) son uno de los seis tonos de la paleta (±2 por canal), en las cuatro cámaras.
- [ ] Con movimiento reducido, empieza en GENERAL y los cambios de cámara y el viaje son instantáneos.
- [ ] `grep` de los valores prohibidos de `CLAUDE.md` en `lib/arcade/3d/` no devuelve nada; `npx tsc --noEmit`, `npx eslint` y `next build` sin errores.

---

## Decisiones tomadas y descartadas

- **Sí:** torre vertical con la gravedad del mundo. **No:** el tablero tumbado en el suelo (la caída sería un deslizamiento) ni un pozo visto desde arriba (10 × 1 de sección: ilegible). *(Decisión mía.)*
- **Sí:** la misma celda para la pieza que cae y para las asentadas, como en 2D (spec 12: "la forma las identifica").
- **Sí:** el botón 12 × 12 × 3 es el filete de 2D hecho volumen, a 5 del borde. *(Decisión mía.)*
- **Sí:** fondo del pozo `#6e8677` plano, como el fondo 2D; con el material por caras su cara frontal saldría `#2f3b34`, igual que el frente de las celdas, y no se distinguirían. *(Decisión mía.)*
- **Sí:** tercera = grúa delante y encima, `x` limitada a ±60; primera sin ocultar la pieza. Justificado en "Cámaras". *(Decisión mía.)*
- **Sí:** la general encaja la torre en el hueco del tablero 2D con desplazamiento óptico, para que el HUD quede donde está en 2D. *(Decisión mía.)*
- **Sí:** PLANO como ayuda principal: devuelve en las cámaras inmersivas la información de 2D, sin más. **No:** pieza fantasma (fuera de alcance en spec 12; daría ventaja a 3D).
- **Sí:** muescas en el zócalo, no en la general (regla del kit: sin ayudas en la general). *(Decisión mía.)*
- **Sí:** tablero en geometría fusionada con 200 huecos, reescrita solo al cambiar. **No:** 200 mallas con sus aristas (400 llamadas de dibujo).
- **Sí:** monumento a la derecha y detrás del plano del pozo. **No:** detrás de la torre (el viaje de cámara la atravesaría). *(Decisión mía.)*
- **Sí (B):** las animaciones se pintan encima del estado actual; el tablero nunca espera a una animación. **No:** dejar las filas completas a la vista unos milisegundos antes de bajarlas (la escena enseñaría un tablero que el juego ya no tiene). *(Decisión mía.)*
- **Sí (B):** `events` con contadores que solo crecen, en vez de callbacks del juego a la escena: el juego no sabe que existe la vista. *(Decisión mía.)*
- **Sí (B):** sacudidas cortas solo en tercera y primera. **No:** balanceo continuo ni "respiración" de cámara (mareo; el spec base no lo prevé).
- **Sí (B):** la pieza siguiente en 3D sobre la lanzadera es decorado: repite lo que dice el HUD y se quita en la rebaja.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El spec base aprobado no trae `pose`, `libre`, opciones de `createStage` ni el `anchor` en unidades de escena | Paso 1 las añade, genéricas y opcionales; mejor añadirlas al spec base antes de aprobarlo (pregunta abierta). |
| La tercera o la primera marean | General a una tecla; sin balanceo; sacudidas de ≤ 0,25 s y solo en eventos; amortiguados cortos. |
| En primera, con la pieza arriba, la pila se ve muy en escorzo | PLANO siempre visible en esa cámara. |
| Lados izquierdos en el umbral 0,35 del material | Ver pregunta abierta; se verifica con el criterio de píxeles. |
| El `setViewOffset` del encuadre no se interpola bien entre cámaras | El rig interpola `shiftX` como un número más; si no, se aplica al final de la transición. |
| Jugar en 3D es más difícil y comparte ranking | PLANO devuelve la información de 2D; separar el ranking es la pregunta abierta del spec base. |
| Las esquirlas y las sacudidas distraen en niveles altos (una fila cada 0,07 s) | Duran ≤ 0,7 s; sacudidas solo en tercera y primera; movimiento reducido y rebaja las quitan. |
| Tocar `lock()` para los contadores cambia una regla sin querer | El recorrido de `lastCleared` es previo y solo lee; el script del paso 2 compara el estado con y sin cambios. |
| Coste L: muchas piezas nuevas | Se puede partir: implementar A (pasos 1–6) y dejar 7–8 para después sin rehacer nada. |

---

## Preguntas abiertas

- **Extensiones del kit.** BLOQUES necesita `CameraRigOptions.pose` (con `fovDeg` y `shiftX`), `CameraRigOptions.libre.target`, `createStage(field, { fieldFloor, lowWall, center })` y el `anchor` del monumento en unidades de escena. **Recomendación:** añadirlas al spec base antes de aprobarlo; si no, el paso 1 de este spec las añade igual (opcionales, sin cambiar nada más).
- **Umbral del material (spec base).** Con `L = (-0,35; 0,45; 0,82)` normalizada, una cara que mira a `-x` da `dot = 0,3504`, a 0,0004 del umbral 0,35: con el error de las derivadas del shader puede salir a ratos `#748c7d` y a ratos `#2f3b34`. **Recomendación:** en el spec base, umbral 0,34 (o `L` con `x = -0,38`). Afecta a todos los juegos con caras alineadas con los ejes.
- **Equidad del ranking:** la del spec base (2D y 3D comparten ranking; no se cambia el esquema).

---

## Verificación

Playwright (MCP en `localhost:3000`, o `playwright-core` con `/usr/bin/google-chrome` para la inserción real) a 1280×720 y 1280×900, y en pantalla completa con F. El estado del juego se lee del HUD de React y del PLANO; no sobrescribir `Math.random` con `addInitScript` en `next dev` (rompe React, ver `.claude/rules/juegos.md`). Puntuaciones de prueba solo con `USUARIO-TEST`. Capturas de las cuatro cámaras, del monumento y de los estados de la placa en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`.

---

## Lo que **no** está en este spec

- Balanceo continuo de cámara, paralaje, posprocesado, sonido.
- Pieza fantasma, cambios de reglas o teclas.
- Cambios en la vista 2D, la portada, la ficha o el esquema de `scores`.

Cada uno, si llega, va en su propio spec.
