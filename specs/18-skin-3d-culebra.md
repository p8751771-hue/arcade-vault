# SPEC 18 — Skin 3D: CULEBRA

> **Estado:** Implementado
> **Depende de:** SPEC 04, SPEC 07, SPEC 08, SPEC 09, SPEC 14, SPEC 16 (skin 3D base), SPEC 17 (menú radial y modo libre)
> **Fecha:** 2026-12-02
> **Objetivo:** Convertir el tablero de CULEBRA en un recinto amurallado low-poly que se recorre con las cámaras del SPEC 16 (general, tercera, primera y libre) y el modo libre del SPEC 17, con la culebra y las 10 comidas como modelos con volumen, el ranking como monumento al norte del recinto, y además un escenario rico (torres, almenas, plaza, árboles) y animaciones de cada evento, sin cambiar ninguna regla.
> **Nota (spec 19, 2026-12-02):** CULEBRA tiene cuatro modalidades con su propio ranking (2D FÁCIL, 3D GENERAL NORMAL, 3D TERCERA DIFÍCIL, 3D PRIMERA MUY DIFÍCIL) y su cámara LIBRE en órbita se retiró. Los criterios que la nombran describen la versión de este spec.

---

## Por qué existe este spec

Promovido desde `specs/skin-3d/culebra/` (variante B); la propuesta, la otra variante y el diseño siguen allí.

La persona pidió una vista 3D **inmersiva** de cada juego (decisión del 2026-12-01): un mundo que se recorre, modelos low-poly con todas sus caras, varias cámaras y el ranking dentro del mundo. El SPEC 16 da el mecanismo común (botón VISTA 3D / tecla V, kit low-poly, cámaras, monumento, HUD, indicadores, carga diferida y fallback) y el SPEC 17 las herramientas (menú radial con Q, modo libre de vuelo, imán apagado en 3D). Este spec dice cómo es CULEBRA dentro de ese mecanismo, en su versión de **inmersión completa** (la variante B que eligió la persona): mundo, modelos, cámaras, ayudas y monumento, más escenario, eventos animados, partículas low-poly y sacudidas, siempre dentro de la paleta.

CULEBRA es el juego más directo de pasar a 3D: el tablero es una rejilla fija de 20 × 20 casillas, el campo siempre es cuadrado (no implementa `resize`, spec 09) y no usa el ratón. Lo nuevo y lo difícil es la **primera persona**: la culebra gira 90° de golpe en cada paso y las teclas de CULEBRA son **absolutas** (↑ es "hacia arriba del tablero", no "seguir recto"). En TERCERA y PRIMERA este spec las vuelve **relativas a la cabeza** (← / → giran), traduciéndolas antes del motor sin cambiar reglas, y añade la **rosa de teclas** para que se entiendan desde cualquier cámara.

**Referencia visual:** [`diseno.md`](skin-3d/culebra/diseno.md) (aspecto compartido con la variante A) y las imágenes:

- `specs/assets/18-skin-3d-culebra/culebra-3d-camaras.png`: la misma jugada en 2D y desde las cuatro cámaras, con la rosa de teclas y los indicadores.
- `specs/assets/18-skin-3d-culebra/culebra-3d-modelos.png`: cada modelo low-poly desde dos ángulos, con su ficha; la ficha "SOLO VARIANTE B" (torre y árbol) es de este spec.
- `specs/assets/18-skin-3d-culebra/culebra-3d-ranking.png`: el monumento, la planta del recinto, el viaje de cámara y, en el recuadro "SOLO VARIANTE B", el escenario rico y la lista de eventos de este spec.

La fuente de las tres es `specs/assets/18-skin-3d-culebra/propuesta.html`.

---

## Kit real (SPEC 16) y herramientas 3D (SPEC 17)

Este apartado integra el "Ajuste al kit real" que la carpeta añadió el 2026-12-02; el resto del spec ya está escrito con él.

- **Firmas del kit** (`lib/arcade/3d/kit/`, plantilla en `lib/arcade/3d/prueba.ts`): `createRenderer(canvas)`, `createEdgeKit()` (`edges.create(geometry, umbralGrados, clip)`, `setThin`, `setResolution`), `createStage(field, edges)` (`root`, `clip`, `decor`, `resize(W, H)`), `createFacetMaterial(tono, clip)`, `createCameraRig(ctx, { kinds, general, tercera, primera, rankingPose })` con `rig.update(realDt, target, frozen)` (transiciones en reloj real) y `rig.hidesTarget`, `createHud(font, field)` + `hud.setPainter(fn)` + `drawPlatedText`, `createOffscreenMarkers(hud, max)` con `begin()` / `point(x, y, z, cerca)` / `end(camera, mostrar)`, `createRankingBoard(ctx, { x, y, facingDeg }, edges, renderer)`, `createPerfMonitor()` y `disposeAll(scene, renderer, extra)`.
- **Extensiones del kit que pide este spec** (sin cambiar lo que ya usan la escena de prueba y el SPEC 17): `edges.createDynamic(capacidad, clip)` para las aristas del cuerpo (búfer reescrito en sitio) y un quinto parámetro opcional `hollow` en `markers.point(…)` para el indicador hueco. *(Decisión mía.)*
- **Teclas y cámaras (SPEC 17):** C **no** recorre las cámaras. TERCERA, PRIMERA y GENERAL se eligen en el **menú radial** (Q por defecto, configurable con `av_radial_key`; también con el botón "MENÚ 3D"). En el modo libre, W A S D, Shift, Espacio y C son del vuelo y no llegan al juego. CULEBRA no añade ninguna tecla, así que `RESERVED_KEYS` no cambia.
- **Cámara libre:** la órbita con ratón (`libre`) sigue en el rig y en la lista `cameras` de la escena (por si `av_camera` la recuerda), pero el menú no tiene sector para ella (pregunta abierta del SPEC 17, **no se resuelve aquí**). Recorrer el escenario con el ratón lo da el **MODO LIBRE** (cámara `vuelo`, partida en pausa): `setCamera` acepta `"vuelo"` aunque no esté en `cameras` y con ella no oculta la cabeza. El monumento del ranking se visita volando en modo libre.
- **Imán:** en 3D arranca **apagado** y solo se monta tras encenderlo en el sector IMÁN; nunca en la libre ni en vuelo.

## Alcance

**Dentro:**

- `lib/arcade/culebra.ts`: `snapshot()` de solo lectura y `export` de las constantes que la escena necesita (`N`, `S`, `HUD`, `FLOAT_OFFSETS`, `FLOAT_STEP`, `BLINK_STEP`). Las reglas, el dibujo 2D y los avisos no cambian.
- `lib/arcade/3d/culebra.ts`: la escena (`culebra3d: Scene3DFactory`), con el recinto, los modelos, las cámaras, las ayudas de visión, el HUD y el monumento.
- `lib/arcade/3d/culebra-modelos.ts`: las geometrías low-poly de la culebra, de las 10 comidas, de las torres y de los árboles, construidas en código (sin archivos externos).
- `lib/arcade/3d/culebra-eventos.ts`: detección de eventos a partir del snapshot y sus animaciones (bocado, comida que resta, vida perdida, subida de nivel, aparición de la extra), con sus `pool` de partículas.
- `lib/arcade/3d/kit/edges.ts` y `lib/arcade/3d/kit/offscreen-markers.ts`: las dos extensiones de arriba.
- `lib/arcade/index.ts`: entrada `culebra` en `ARCADE_SKINS_3D`.

**Fuera de alcance (para specs futuros):**

- Cualquier cambio de reglas, velocidades, comidas o puntos de CULEBRA. Las **teclas relativas** de TERCERA y PRIMERA no cambian reglas: la escena traduce la tecla antes del motor (ver "Teclas relativas en tercera y primera persona").
- Deslizar la culebra entre casillas: los modelos saltan de casilla en casilla como en 2D (ver "Decisiones").
- Un sector del menú radial para la órbita `libre` (pregunta abierta del SPEC 17).
- Sonido y vibración.
- La ayuda "?" en 3D: el diálogo es de React y no cambia.
- Control táctil.

---

## Modelo de datos

### Estado de solo lectura (`lib/arcade/culebra.ts`)

```ts
export type CulebraCell = readonly [number, number];

export interface CulebraFoodView {
  readonly type: FoodType; // de culebra-comidas.ts (id, base, kind…)
  readonly cell: CulebraCell;
  readonly ttl: number; // Infinity para la de siempre
}

export interface CulebraSnapshot {
  readonly snake: readonly CulebraCell[]; // [0] = cabeza, la última = cola
  readonly dir: CulebraCell; // dirección actual (lógica: [1,0] derecha, [0,-1] arriba)
  readonly main: CulebraFoodView | null;
  readonly extra: CulebraFoodView | null;
  readonly clock: number; // reloj de animaciones del juego (solo avanza en update)
  readonly score: number;
  readonly lives: number;
  readonly level: number;
  readonly ended: boolean;
}
```

`snapshot()` devuelve **un único objeto** creado al arrancar, con getters sobre las variables del juego (`snake`, `dir`, `main`, `extra`, `clock`, `score`, `lives`, `level`, `ended`). No copia nada. La escena no guarda referencias a los arrays entre cuadros (el juego crea una casilla nueva en cada paso y un array nuevo al perder una vida).

**Detección de un paso:** la escena guarda la referencia de `snake[0]` y `snake.length` del cuadro anterior; si cambian, la culebra dio un paso (o reapareció) y se reescriben sus instancias. Ninguna asignación por cuadro.

### Registro (`lib/arcade/index.ts`)

```ts
export const ARCADE_SKINS_3D: Partial<Record<GameId, Scene3DLoader>> = {
  culebra: () => import("./3d/culebra").then((m) => m.culebra3d),
};
```

### Extensiones del kit

```ts
// lib/arcade/3d/kit/edges.ts
export interface DynamicEdges {
  /** Grupo con la versión de 2 px y la de 1 px (la rebaja elige una). */
  readonly group: Group;
  /** 6 floats por segmento (x1, y1, z1, x2, y2, z2); la escena escribe en sitio. */
  readonly positions: Float32Array;
  /** Dibuja los `count` primeros segmentos y sube el búfer a la GPU. */
  commit(count: number): void;
}
// EdgeKit gana: createDynamic(capacity: number, clip?: Plane[]): DynamicEdges;

// lib/arcade/3d/kit/offscreen-markers.ts
// point(x, y, z, near, hollow?: boolean): hollow = contorno negro de 2 px y relleno #6e8677.
```

### Mundo (1 unidad = 1 px lógico; `z` hacia arriba)

El campo lógico de 480 × 480 es el **suelo del recinto**: la casilla `(cx, cy)` tiene su centro en `(cx × 24 + 12, cy × 24 + 12)` lógicos. El norte del recinto es la fila 0 (arriba en 2D), el este la columna 19.

| Pieza | Forma | Tamaño (unidades) | Tonos | Notas |
| --- | --- | --- | --- | --- |
| Escenario común | `createStage(field, edges)` del SPEC 16 | suelo exterior, horizonte, cielo | los del kit | sin cambios |
| Suelo del recinto | el suelo del campo del kit | 480 × 480 | `#6e8677`, borde negro 2 px | — |
| Puntos de la rejilla | 361 cuadrados planos en cada cruce interior (`(i × 24, j × 24)`, `i, j = 1…19`), `InstancedMesh` | 4 × 4 a `z = 0,3` | `#2f3b34` | en 2D son de 2 × 2; en 3D 4 × 4 para leerse en perspectiva *(Decisión mía.)* |
| Muro del recinto | la pared baja del kit (16 de alto, 12 de grueso) **más una hilada** de 16 encima, en tramos de 48 (10 por lado) y 4 bloques de esquina de 12 × 12, en una sola geometría con sus aristas | 32 de alto en total | material "claro" + aristas | es la pared que mata, así que se ve como un muro de verdad *(Decisión mía.)* |
| Monumento del ranking | `createRankingBoard(ctx, { x: 240, y: -300, facingDeg: 90 }, edges, renderer)` | el del kit | los del kit | al norte, fuera del campo, mirando al sur (al recinto) |

### Escenario rico (decorado)

Todo es "decorado" del SPEC 16: se quita en el escalón (3) de la rebaja y no afecta al juego. Cada grupo de piezas del mismo tono es **una sola geometría fusionada** (`mergeGeometries` de `three/addons/utils/BufferGeometryUtils.js`) con una sola arista, así el escenario cuesta pocas llamadas de dibujo. *(Decisión mía: más simple que `InstancedMesh` + aristas aparte y con las mismas llamadas.)*

| Pieza | Forma | Tamaño (unidades) | Tonos | Para qué |
| --- | --- | --- | --- | --- |
| Torres de esquina | prisma de 8 lados en cada esquina exterior del muro (centros en (−24, −24), (504, −24), (−24, 504), (504, 504) lógicos) | radio 22, alto 72 | "claro" + aristas | cierran el recinto |
| Remate de cada torre | NO: pirámide de 4 caras (radio 30, alto 40); NE: cono de 8 caras (radio 28, alto 48); SO: dos escalones de 8 lados (radio 26 alto 10, radio 16 alto 14); SE: 4 almenas de 10 × 10 × 12 | — | "oscuro" + aristas | cada esquina es distinta: orientan sin mirar la rosa |
| Almenas | cajas sobre el muro, una cada 48 (10 por lado) | 24 × 12 × 8 (de `z` 32 a 40) | "claro" + aristas | muro de recinto |
| Plaza del monumento | octógono plano bajo la peana | radio 200, `z = 0,3` | `#8aa293`, borde negro 2 px | da lugar al monumento |
| Árboles | 20: tronco (prisma de 4, radio 4, alto 16) + copa (cono de 6 caras, radio 16, alto 40), fusionados en una geometría con una arista | a 420–700 del centro, fuera del sector norte ±30° (el del monumento), en posiciones fijas sin azar | "oscuro" + aristas | horizonte cercano |

El monumento hace también de **norte**: con 364 de alto asoma por encima del muro (32) desde cualquier punto del recinto, también en primera persona. Su peana deja 138 unidades de hueco hasta el muro norte.

### Modelos low-poly (`lib/arcade/3d/culebra-modelos.ts`)

Origen de cada modelo: centro de su casilla, en el suelo. "Frente" = `+x` local, que se gira hacia donde mira. Tonos: material por caras del kit ("claro": `#8aa293` / `#748c7d` / `#2f3b34`; "oscuro": `#2f3b34` / `#0e1511` / `#000000`), aristas negras de 2 px. Triángulos aproximados.

| Modelo | Forma | Triángulos | Tamaño (an × fo × al) | Material | Cómo se distingue sin color |
| --- | --- | --- | --- | --- | --- |
| Cabeza | cuña: perfil de 5 lados (atrás 20 de alto, hocico 10) extruido; 2 ojos (cajas 4 × 4 × 3) arriba | ≈ 40 | 22 × 22 × 20 | "oscuro"; ojos "claro" | la más alta y la más oscura (como la cabeza negra de 2D); el hocico dice hacia dónde va |
| Cuerpo | prisma de 8 lados (cubo achaflanado), `InstancedMesh` de 400 | 28 | 20 × 20 × 14 | "claro" | bloques iguales con 4 de hueco entre casillas |
| Cola | cuña baja: 12 de alto junto al cuerpo, 4 en la punta | 12 | 20 × 18 × 12 | "claro" | rampa que acaba la culebra; apunta en la dirección `cola − penúltima` |
| MANZANA (+10) | esfera 8 × 6 aplastada (0,85) + rabito (prisma 4) + hoja (prisma 4 que se afila) | ≈ 104 | 18 × 18 × 17 | "claro" | redonda con rabito y hoja |
| CEREZA (+15) | 2 esferas 6 × 4 (radio 5) + 2 rabitos que se unen arriba | ≈ 96 | 10 × 20 × 19 | "claro" | dos bolas colgadas |
| UVAS (+20) | 6 octaedros (radio 4) en racimo 3-2-1 + rabito | ≈ 60 | 8 × 18 × 21 | "claro" | racimo en triángulo hacia abajo |
| PLÁTANO (+25) | arco de 6 tramos de prisma de 5 lados (radio 0,6 → 4 → 0,6) | ≈ 96 | 8 × 22 × 13 | "claro" | media luna tumbada |
| FRESA (+40) | pirámide de 8 caras con la punta abajo + corona de 5 hojas | ≈ 54 | 18 × 18 × 16 | "claro" | cono invertido con corona |
| SANDÍA (+60) | gajo de pie: segmento circular de 7 tramos extruido 6 + 3 pepitas (cajas 2 × 1 × 2) | ≈ 64 | 20 × 6 × 12 | pulpa "claro", corteza (cara curva) y pepitas "oscuro" | media rodaja con borde oscuro |
| ESTRELLA (+100) | estrella de 5 puntas bipiramidal (radios 10 y 4,5, grueso 6), de pie | 20 | 20 × 6 × 19 | "claro" | cinco puntas |
| HONGO (−20) | sombrero (cúpula 8 × 2, radio 10, aplastada 0,7) + pie (prisma 8, radio 4, alto 8) | ≈ 58 | 20 × 20 × 15 | sombrero "oscuro", pie "claro" | seta oscura |
| CHILE (−40) | cuerno de 4 tramos de prisma de 5 lados que se afila (radio 4 → 0,4) + rabito "claro" | ≈ 76 | 8 × 22 × 13 | "oscuro" | cuerno oscuro curvado |
| CALAVERA (−80) | cráneo (esfera 8 × 6 aplastada 0,78) + mandíbula (caja 8 × 10 × 4) + 2 cuencas (cajas 2 × 4 × 4) | ≈ 116 | 16 × 16 × 15 | "oscuro"; cuencas "claro" | cráneo oscuro con dos ojos claros |
| Peana (las que restan) | caja | 12 | 18 × 18 × 3 | "oscuro" | las comidas que restan están sobre una peana negra; las que suman flotan |
| Sombra (las que suman) | octógono plano a `z = 0,4` | 6 | radio 9 | `#2f3b34` | marca la casilla de lo que flota |

- Las comidas se apoyan a `z = 4` (sobre la peana si restan). Las que suman son "claro" y flotan con sombra; las que restan son "oscuro" y están sobre peana: se distinguen de lejos por **tono de la paleta, peana y forma**, igual que en la ayuda "?" las que restan llevan una barra negra. *(Decisión mía.)*
- Cada tipo de comida es un `Group` creado una vez al montar la escena (10 grupos); se muestran como mucho dos (la de siempre y la extra). La de siempre y la extra nunca son del mismo tipo (las comidas "siempre" y "extra" de `culebra-comidas.ts` son disjuntas), así que no comparten grupo. Nada se crea por cuadro.
- Presupuesto: cuerpo ≤ 400 × 28 = 11 200 triángulos; todo lo demás de CULEBRA < 2 000; el escenario y el monumento del kit aparte. Por debajo de los 40 000 del SPEC 16.

### Aristas del cuerpo

Una sola `edges.createDynamic(400 × 24, clip)`: `LineSegments2` cuyo búfer (`InstancedInterleavedBuffer` de `LineSegmentsGeometry.setPositions`, que en `three@0.187.0` usa el `Float32Array` sin copiarlo) se reescribe **en sitio** solo cuando la culebra da un paso, con `instanceCount` ajustado al largo; la versión de 1 px de la rebaja comparte el mismo array con `setDrawRange`. Las dos llevan `frustumCulled = false` (su caja se calcula vacía al crearlas). La cabeza, la cola y las comidas llevan sus aristas como hijos (SPEC 16).

### Cámaras

Las cuatro del SPEC 16 en `cameras`, en este orden: **GENERAL, TERCERA, PRIMERA, LIBRE**. Ninguna se sustituye. TERCERA, PRIMERA y GENERAL se eligen en el menú radial; la órbita LIBRE solo si `av_camera` la recuerda (ver "Kit real"). La cámara inicial es la de la cabina (la recordada; si no, tercera; general con movimiento reducido).

`CameraTarget` que la escena pasa al rig en cada cuadro:

- `x`, `y`: centro de la casilla de la cabeza. En primera persona, 8 unidades por delante (el hocico) y **suavizado por la escena** con constante 0,08 s en reloj real, para que el ojo no salte 24 unidades en cada paso (sin suavizado con movimiento reducido). *(Decisión mía.)*
- `z`: 0.
- `heading`: `atan2(dir[1], dir[0])` (sentido lógico).
- `alive`: `!ended`.

| Cámara | Qué ve | Valores (opciones de `createCameraRig`) |
| --- | --- | --- |
| General | Todo el recinto, quieta, **desde el sur**: la fila 0 queda al fondo, igual que arriba en 2D. | `pitchDeg` 30, `fovDeg` 40 (los del kit). `maxHeight` 24. |
| Tercera | Detrás y encima de la cabeza; ve el cuerpo y lo que tiene delante. | `back` 120 (5 casillas), `up` 130, `ahead` 96 (4 casillas), `fovDeg` 60. Amortiguado de 0,15 s del kit. Junto al muro, la cámara queda fuera del recinto pero por encima (130 > 32). |
| Primera | Desde el hocico, mirando hacia donde avanza; la cabeza se oculta. | `eye` 16 (0,8 × 20), `fovDeg` 75, mirada horizontal; el suelo se ve desde 21 unidades por delante. Giro amortiguado de 0,1 s del kit: un giro de 90° se ve como un barrido de 0,1 s. |
| Libre | Órbita con el ratón alrededor del recinto. | La del kit (izquierdo gira, rueda acerca, 150–1 600, polar 5°–85°). Sin sector en el menú (pregunta abierta del SPEC 17). |
| *(Vuelo, SPEC 17)* | Modo libre con la partida en pausa. | La del kit; la cabeza se ve. |
| *(Ranking)* | El monumento de frente. | `rankingPose`: ojo en (330, 140, 230) lógicos, mira a (190, −280, 180), FOV 45° (del kit). La placa queda arriba a la derecha, libre del modal de fin. |

**Pantalla completa y campo panorámico (spec 09):** CULEBRA no implementa `resize`, así que el campo es siempre 480 × 480 y el contenedor de pantalla completa es cuadrado. Las cámaras no tienen que adaptarse a un ancho mayor; la general recalcula su distancia en `resize` como dice el kit.

### Teclas relativas en tercera y primera persona

*(Cambio de la persona, 2026-12-02, tras probar la rama: con teclas absolutas, mirando al este ↑ giraba "a la izquierda" en pantalla y se percibía como un fallo.)*

En **TERCERA** y **PRIMERA** las direcciones son **relativas a la cabeza**: ← / A gira 90° a la izquierda, → / D gira 90° a la derecha, ↑ / W y ↓ / S no hacen nada (seguir recto ya es lo que hace la culebra; dar la vuelta lo ignora el juego). En GENERAL, LIBRE, vuelo y 2D siguen siendo absolutas (↑ = norte), como antes.

- **Las reglas no cambian.** La escena traduce la tecla a la flecha absoluta **antes** de que llegue al motor (`Scene3D.mapKey`, opcional, ver abajo): el juego recibe un `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` normal, con la misma cola de 3 giros, la misma velocidad y el mismo giro de 180° ignorado. CULEBRA (`lib/arcade/culebra.ts`) no cambia salvo un getter de solo lectura `pending` (la cola de giros) en el snapshot.
- **Giro respecto a la dirección prevista:** "izquierda" se calcula sobre la dirección que tendrá la culebra tras los giros ya encolados (los de `pending` y los traducidos desde el último cuadro, saltando los de 180° que el juego ignorará). Así ←← encadenado da media vuelta en dos pasos, como se espera.
- **Repetición de tecla** (mantenerla pulsada) no encola giros: solo cuenta la pulsación. Soltar la tecla suelta también la flecha traducida en el motor.
- **No se traduce** con la partida terminada, con el menú radial abierto, en el modo libre ni con el foco en un campo de texto.
- **Contrato (`lib/arcade/3d/types.ts`):** `Scene3D.mapKey?(code: string): string | null | undefined`. `undefined`: la tecla pasa tal cual; `null`: se descarta; un código: la cabina la cambia por ese código (`KeyboardEvent` sintético en `window`, que el motor trata como cualquier otro). La cabina (`components/use-view-3d.ts`) la aplica en fase de captura y no conoce ningún juego.
- **Ranking:** sigue compartido con 2D (pregunta abierta del SPEC 16). Las teclas relativas no dan ninguna información extra: solo cambian qué tecla produce cada giro.

Cómo se entiende:

1. **Rosa de teclas** (HUD, abajo a la izquierda, en todas las cámaras salvo GENERAL, también en vuelo, y nunca con la partida terminada): una placa `#6e8677` de 80 × 80 lógicos con borde negro de 2 px en `(12, H − 92)`, con una marca negra de la cabeza en el centro (cuadrado de 10 y hocico triangular hacia donde avanza en pantalla) y las **cuatro teclas** (teclas de 22 × 22 con su flecha dibujada como en el teclado) colocadas **donde cae su dirección en la pantalla** con la cámara activa. La de arriba de la rosa es siempre "hacia delante en pantalla". Estados de cada tecla:
   - **Seguir recto** (la de `dir`): relleno negro, flecha `#8aa293`.
   - **Atrás** (la contraria, que el juego ignora): borde `#2f3b34` discontinuo, flecha `#2f3b34`.
   - **Casilla ocupada** (la casilla vecina en esa dirección es muro, cuerpo o cola; en CULEBRA chocar con la cola también mata, porque el choque se mira antes de quitarla): cruz negra de 2,5 px encima.
   - El resto: fondo `#8aa293`, borde y flecha negros.
   - **Con teclas relativas** (TERCERA y PRIMERA) cada tecla de la rosa lleva la flecha de la tecla que la produce: ↑ en la de seguir recto, ← en la de la izquierda de la cabeza, → en la de la derecha y ↓ en la de atrás (discontinua). Las posiciones no cambian.
   La rosa gira con el giro real de la cámara (también durante las transiciones y en la libre), así que nunca miente. Se calcula cada cuadro sin crear objetos y la textura del HUD solo se redibuja si cambia la dirección, una casilla vecina o la cámara gira más de 1°. *(Decisión mía: también en vuelo, porque orienta.)*
2. **El monumento al norte**, visible por encima del muro: mirar hacia él es mirar hacia ↑.

### Ayudas de visión (para lo que queda fuera de cámara)

| Ayuda | Cámaras | Qué hace |
| --- | --- | --- |
| Indicadores del kit (`createOffscreenMarkers(hud, 2)`) | todas salvo GENERAL | Uno por comida (la de siempre y la extra) cuando no está en el encuadre: triángulo negro de 14 px en el borde, apuntando hacia ella, contorno de 3 px si está a menos de 120 (5 casillas) de la cabeza. El de la extra se oculta mientras la extra está oculta en su parpadeo. Con la partida terminada no se enseñan. |
| Indicador hueco | ídem | El de una comida que resta (`base < 0`) es hueco: contorno negro de 2 px y relleno `#6e8677` (opción `hollow` del kit). También con movimiento reducido. |
| Rosa de teclas | todas salvo GENERAL | Ver arriba: casillas ocupadas alrededor de la cabeza, aunque el cuerpo esté a la espalda. |
| Sombra plana | todas | Bajo cada comida que flota, para leer su casilla en perspectiva. |
| Sonar de la extra | todas | Ver "Eventos". |

Ninguna ayuda cambia una regla: todo lo que enseñan se ve en 2D.

### Animaciones

Las que usan el reloj del juego (`clock`) o el `dt` de `render` (0 en pausa y con la partida terminada) se paran solas en pausa.

| Animación | Normal | Con movimiento reducido |
| --- | --- | --- |
| Comida de siempre flota | `z` − `[0, −2, 0, 2][floor(clock / 0,25) % 4]` (los `FLOAT_OFFSETS` de 2D, con el signo de `z` hacia arriba) | igual (es lo que hace en 2D) |
| Comida extra parpadea | sus últimos 2 s: 0,2 s visible / 0,2 s oculta, con la fórmula de 2D | igual (es información del juego) |
| Comidas giran sobre sí mismas | 1 vuelta cada 4 s: `yaw = clock × π / 2` | quietas, con el frente hacia el sur |
| Cambio de cámara | 0,6 s (kit) | instantáneo |
| Viaje al monumento | 1,2 s (kit) | instantáneo |
| Vida perdida | la culebra reaparece en el centro como en 2D y la cámara la sigue con su amortiguado (más los fantasmas de "Eventos") | la cámara se pega a su pose |

### Eventos

La escena **deduce** los eventos del snapshot, sin cambiar el juego: guarda en cada paso (en arrays preasignados) la casilla de la cabeza, la casilla y el tipo de la comida de siempre y de la extra, `lives`, `level` y las casillas de los 40 primeros segmentos.

| Evento | Cómo se detecta | Animación (normal) | Con movimiento reducido |
| --- | --- | --- | --- |
| Bocado que suma | la nueva cabeza está en la casilla donde estaba una comida con `base > 0` | la cabeza escala 1 → 1,15 → 1 en 0,12 s; 6 tetraedros "claro" (radio 4) salen de la casilla 36 unidades hacia fuera (1,5 casillas, para que no queden tapados por la cabeza; *Decisión mía.*), suben 16 y caen en 0,4 s | ninguna |
| Comida que resta | ídem con `base < 0` | la cabeza se hunde 4 y vuelve en 0,2 s; 6 tetraedros "oscuro" | ninguna |
| Vida perdida | `lives` baja | los 40 primeros segmentos de la culebra anterior (fantasmas de un `pool`) caen 24 y se inclinan hasta 40° en 0,6 s y desaparecen, mientras la nueva culebra ya está en el centro; sacudida de cámara de 0,25 s y 4 unidades (solo tercera y primera) | ninguna (sin sacudida) |
| Subida de nivel | `level` sube | ola en la rejilla: los puntos suben 3 al paso de un frente que sale de la cabeza a 600 unidades/s, 0,8 s en total | ninguna |
| Aparece la extra | `extra` pasa de null a una comida | cae desde `z = 120` hasta su altura en 0,3 s (`easeOutQuad`); su sombra está desde el primer cuadro; anillo de 8 triángulos planos `#2f3b34` en el suelo que se abre de radio 12 a 72 en 0,6 s ("sonar") | aparece directamente, sin anillo |

- Ninguna tapa la casilla de una comida ni la cabeza más de 0,12 s; la extra es comestible desde que aparece (como en 2D), aunque todavía esté cayendo.
- Partículas: un `pool` de 24 tetraedros (4 eventos a la vez) y otro de 40 fantasmas, creados al montar. Son "animaciones decorativas" del SPEC 16: el escalón (4) de la rebaja las quita.

### HUD (capa del SPEC 16)

Mismos valores y posiciones que el HUD 2D de `culebra.ts`: puntuación en (12, 22) con `toLocaleString("de-DE")`, `NIVEL n` alineado a `W − 12`, un cuadrado negro de 10 × 10 por vida en `y = 36` desde `x = 12` cada 18 (sobre su fondo `#6e8677` de 14 × 14). Press Start 2P 12 px, negro, sobre placa `#6e8677` (5,34:1). Rótulo de cámara del kit abajo en el centro y rosa de teclas abajo a la izquierda (no se tocan: la rosa ocupa `x` 12–92 y el rótulo más ancho, "GENERAL", ocupa unos 96 px centrados).

### Rendimiento

- Instancias del cuerpo y búfer de aristas: se reescriben solo en un paso (≤ 20 veces por segundo en el nivel más rápido).
- Rebaja del kit: (1) `pixelRatio` 1; (2) aristas de 1 px; (3) sin horizonte, torres, almenas, plaza ni árboles; (4) sin el giro de las comidas, sin partículas, sin ola, sin anillo, sin caída y sin sacudida.
- Presupuesto: torres y árboles < 1 500 triángulos y ≤ 20 llamadas de dibujo; partículas ≤ 64 objetos visibles. La rosa, los indicadores, la culebra, las comidas y el monumento nunca se quitan.

---

## Plan de implementación

Cada paso pasa `source ~/.nvm/nvm.sh && nvm use >/dev/null && npx tsc --noEmit` y `npx eslint` de los archivos tocados, y se guarda en un commit `spec-18-step-MM`. Evidencias del navegador en `.mcp-evidencias/spec18/`.

1. **Estado de solo lectura.** `CulebraSnapshot`, `snapshot()` y los `export` de constantes en `lib/arcade/culebra.ts`. Manual: CULEBRA se juega igual en 2D; un script de Node con `Math.random` fijado y la misma secuencia de teclas da la misma puntuación antes y después.
2. **Recinto y culebra.** `edges.createDynamic` en el kit; `lib/arcade/3d/culebra.ts` con el escenario del kit, la hilada del muro, los puntos de la rejilla, cabeza, cuerpo (instancias + aristas en sitio) y cola, cámaras, HUD, monumento y la entrada en `ARCADE_SKINS_3D`. Manual: "VISTA 3D" en `/juegos/culebra/jugar`.
3. **Comidas.** `lib/arcade/3d/culebra-modelos.ts` con los 10 modelos, peanas y sombras; flotación, parpadeo y giro.
4. **Tercera y primera persona.** `CameraTarget` (con el suavizado del ojo), opciones del rig, ocultar la cabeza en primera, rosa de teclas, indicadores y la opción `hollow` del kit.
5. **Escenario.** Torres con sus remates, almenas, plaza y árboles (geometrías fusionadas); escalón (3) de la rebaja.
6. **Eventos.** `culebra-eventos.ts`: detección desde el snapshot, bocado, comida que resta, vida perdida con fantasmas y sacudida, ola de nivel, caída y sonar de la extra; escalón (4) de la rebaja.
7. **Monumento.** Ancla y `rankingPose`; comprobar el flujo de fin del SPEC 16 (viaje, modal, fila invertida tras guardar con `USUARIO-TEST`).
8. **Movimiento reducido, rendimiento y verificación** con el MCP de Playwright (o `playwright-core` con `/usr/bin/google-chrome`) a 1280 × 900, 1280 × 720 en pantalla completa y 390 × 844.

---

## Criterios de aceptación

**Sin cambios en 2D**

- [x] CULEBRA se juega igual en 2D: teclas, cola de giros, velocidades, comidas, puntos, vidas, nivel, ayuda "?", pausa, imán, pantalla completa y modal de fin (script con semilla fija: misma puntuación antes y después del paso 1). Verificado: 40 partidas con `Math.random` y teclas fijadas dan las mismas puntuaciones antes y después del paso 1 (script `tsx`); `update` y `draw` no cambian; captura `.mcp-evidencias/spec18/09-culebra-2d.png`.
- [x] ASTEROIDES, BLOQUES y LADRILLOS no cambian. Verificado: `engine.ts`, sus archivos y `play-screen.tsx` sin cambios; ASTEROIDES en 2D sin errores (`.mcp-evidencias/spec18/17-asteroides-2d.png`) y la escena de prueba del kit sigue funcionando con las extensiones (`.mcp-evidencias/spec18/16-prueba-kit.png`).
- [x] Al abrir CULEBRA en 2D no se descarga three.js. Verificado: con `av_view = 2d` no se pide ningún recurso de three ni de la escena; tras V se cargan `three.core`, `three.module`, `examples/jsm` y la escena (8,1 kB gzip el chunk propio, medido con `next build`).

**Opción 3D**

- [x] `ARCADE_SKINS_3D.culebra` carga `lib/arcade/3d/culebra.ts` con `import()`. Verificado: entrada con `import()` en `lib/arcade/index.ts`; los chunks llegan solo al pulsar V.
- [x] "VISTA 3D" / V y "MENÚ 3D" / Q funcionan en `/juegos/culebra/jugar`; la vista y la cámara se recuerdan. Verificado: V activa la vista, el botón MENÚ 3D abre el menú y sus sectores cambian la cámara; `av_view` y `av_camera` se recuerdan al recargar. La tecla Q del menú se verificó en el SPEC 17 y no cambia aquí.
- [x] Cambiar de vista o de cámara a mitad de partida no cambia puntuación, vidas, nivel, largo de la culebra ni la posición de las comidas, y no pausa (el menú radial abierto sí pausa, SPEC 17). Verificado: dos cambios de vista con la partida en marcha no la pausan ni cambian vidas ni largo (la cabeza siguió avanzando); 20 cambios de cámara con el HUD igual (`0/3/1` antes y después).
- [x] Con WebGL desactivado, CULEBRA sigue en 2D y el botón dice "3D NO DISPONIBLE". Verificado con Chrome `--disable-webgl --disable-3d-apis` (`playwright-core`): botón "3D NO DISPONIBLE" desactivado y la partida sigue en 2D (`.mcp-evidencias/spec18/14-sin-webgl.png`).
- [x] P, la ayuda "?" (H), el imán (apagado en 3D hasta encenderlo en el menú radial, SPEC 17) y F funcionan igual en 3D; F pausa la partida como en 2D. Verificado: P pausa y reanuda; H abre la ayuda en 3D (`.mcp-evidencias/spec18/19-ayuda-3d.png`); el imán solo aparece tras encenderlo en el sector IMÁN (`.mcp-evidencias/spec18/20-iman-3d.png`); F entra en pantalla completa y pausa (`.mcp-evidencias/spec18/12-pantalla-completa-general.png`).
- [x] Tras 10 cambios de vista, 20 de cámara y 5 reinicios no queda más de un contexto WebGL vivo. Verificado: 11 contextos creados en total y 1 vivo tras 11 cambios de vista, 20 de cámara y 5 "JUGAR DE NUEVO"; 2 canvas en el DOM (2D y 3D).

**Mundo y modelos**

- [x] Las 10 comidas se reconocen en la cámara general y de cerca (capturas de cada una con un estado forzado por un script de prueba que no se commitea). Verificado con estado forzado (parche de prueba no commiteado): `.mcp-evidencias/spec18/08-comidas-tercera.png` (de cerca) y `08-comida-general-*.png` (general). Al girar, la sandía, la estrella y el chile se ven un momento de canto.
- [ ] La cabeza apunta hacia `dir`, la cola hacia fuera y el cuerpo ocupa exactamente las casillas de `snake` (se compara con la captura 2D del mismo instante). **Sin marcar:** la cabeza, la cola y el cuerpo se ven en sus casillas en todas las capturas, pero no se hizo la comparación con la captura 2D del mismo instante.
- [x] Las comidas que restan están sobre peana; las que suman flotan con sombra. Verificado: `.mcp-evidencias/spec18/08-comidas-tercera.png` (peana bajo HONGO, CHILE y CALAVERA; sombra bajo las demás).
- [x] El muro mide 32 y el monumento asoma por encima desde la primera persona. Verificado: `.mcp-evidencias/spec18/05-primera-escenario.png` (muro con hilada y almenas; el monumento asoma por encima).

**Cámaras y ayudas**

- [x] Los sectores TERCERA, PRIMERA y GENERAL del menú radial (SPEC 17) cambian de cámara y el modo libre vuela por el escenario; la general enseña las cuatro esquinas del recinto en ventana y en pantalla completa. Verificado: 20 cambios por los sectores del menú; vuelo en modo libre con la rosa visible (`.mcp-evidencias/spec18/11-modo-libre.png`); las cuatro esquinas en ventana (`.mcp-evidencias/spec18/05-general-escenario.png`) y en pantalla completa (`.mcp-evidencias/spec18/12-pantalla-completa-general.png`).
- [x] En la general el norte (fila 0) queda al fondo: ↑ mueve la culebra hacia el fondo de la pantalla. Verificado: con ↑ la culebra va hacia el fondo (`.mcp-evidencias/spec18/03-general.png`).
- [ ] En primera persona la cabeza no se ve y el ojo se desliza (no salta) al avanzar, salvo con movimiento reducido. **Sin marcar:** la cabeza no se ve en primera persona (`.mcp-evidencias/spec18/05-primera-escenario.png`), pero el deslizamiento del ojo (0,08 s) no se midió; con WebGL por software (12 fps) no se distingue de un salto.
- [x] La rosa de teclas aparece en TERCERA, PRIMERA, LIBRE y vuelo, no en GENERAL; la tecla de arriba de la rosa es la que mueve la culebra hacia delante en pantalla, la contraria sale discontinua y las vecinas ocupadas llevan cruz (prueba con la culebra pegada a un muro y a su cuerpo). Verificado: rosa en TERCERA, PRIMERA y vuelo, no en GENERAL; con la cabeza pegada al muro norte y a su cuerpo salen las cruces en ↑ y ↓ y la tecla → discontinua (`.mcp-evidencias/spec18/18-rosa-ocupadas.png`).
- [x] En TERCERA y PRIMERA, ← gira la culebra a su izquierda y → a su derecha desde cualquier dirección (también encadenando dos giros antes del siguiente paso), ↑ y ↓ no la giran y mantener una tecla no encola más de un giro; en GENERAL y en 2D las flechas siguen siendo absolutas. La rosa lleva ↑ en la tecla de seguir recto, ← a la izquierda de la cabeza y → a la derecha. Verificado con Playwright (2026-12-02) leyendo el snapshot: TERCERA, desde el este, ← → ↑ ↓ D dan norte, este, igual, igual, sur; PRIMERA con A D W S → igual; ←← seguidas desde el este dan oeste; mantener ← da un solo giro; GENERAL ↑ ← dan norte y oeste (absolutas). Rosa: `.mcp-evidencias/spec18/27-relativas-tercera.png`.
- [ ] Con la comida fuera de cámara sale su indicador en el borde; con la extra oculta por el parpadeo, el suyo también se oculta. **Sin marcar:** los indicadores salen en el borde con la comida fuera de cámara (`.mcp-evidencias/spec18/04-tercera-rosa.png`), pero el ocultado durante el parpadeo de la extra solo se comprobó en el código (misma función `extraHidden` que oculta el modelo).

**Escenario y eventos**

- [x] Las cuatro torres tienen remates distintos y se ven desde la primera persona por encima del muro. Verificado: `.mcp-evidencias/spec18/05-general-escenario.png` y `.mcp-evidencias/spec18/18-rosa-ocupadas.png` (torre SO con escalones vista desde la primera persona).
- [x] Comer una comida que suma lanza la escala de la cabeza y 6 tetraedros claros; una que resta, el hundimiento y 6 oscuros (capturas con estado forzado). Verificado con estado forzado: puntuación +10 con tetraedros claros y −80 → 0 con tetraedros oscuros alrededor de la cabeza (`.mcp-evidencias/spec18/26-bocados.png`). La escala de la cabeza (0,12 s) no se pudo capturar a 12 fps.
- [x] Al perder una vida los fantasmas caen mientras la nueva culebra ya está en el centro, y la puntuación, las vidas y el largo coinciden con 2D en el mismo instante. Verificado: los 10 segmentos anteriores se hunden en la fila 6 mientras la nueva culebra está en el centro; HUD de React y de la escena con las mismas vidas (`.mcp-evidencias/spec18/25-eventos-general.png`).
- [ ] Al subir de nivel la ola recorre la rejilla en 0,8 s; al aparecer la extra cae en 0,3 s con su anillo. **Sin marcar:** la caída y el anillo de la extra se ven (`.mcp-evidencias/spec18/25-eventos-general.png`, `.mcp-evidencias/spec18/06-extra-cae.png`), pero la ola (3 unidades) no se distingue en las capturas y los tiempos no se midieron.
- [x] El indicador de una extra que resta es hueco. Verificado: la calavera fuera de cámara lleva el triángulo hueco (`.mcp-evidencias/spec18/04-tercera-rosa.png`, primera captura del paso 4).
- [x] Con movimiento reducido no hay partículas, ola, anillo, caída ni sacudida. Verificado con `reducedMotion: 'reduce'`: empieza en GENERAL, la extra aparece sin anillo ni caída, la estrella mira al sur y el bocado no lanza tetraedros (`.mcp-evidencias/spec18/24-reducido-1.png`). La sacudida no se probó aparte (el mismo interruptor `animationsOn`).
- [x] Con la rebaja forzada (fps simulados < 30) desaparecen torres, árboles, plaza y almenas, y después las animaciones, y el juego sigue igual. Verificado: con WebGL por software (≈ 12 fps) la rebaja llega sola; a los 10 s no hay montañas, árboles ni almenas, las aristas son de 1 px y la partida sigue (`.mcp-evidencias/spec18/15-rebaja.png`).

**Ranking en el mundo**

- [x] El monumento está al norte del recinto, fuera del campo, y nunca tapa una figura en la general. Verificado: `.mcp-evidencias/spec18/05-general-escenario.png` (el monumento queda fuera del encuadre de la general).
- [x] Al terminar, la cámara viaja a la placa y el modal (sin velo, abajo a la izquierda) no la tapa a 1280 × 900. Verificado a 1280 × 900: `.mcp-evidencias/spec18/07-fin-guardado.png`.
- [x] Tras guardar con `USUARIO-TEST` la fila sale invertida; con Supabase bloqueado la placa dice "NO SE PUDO CARGAR". Verificado con `page.route` simulando Supabase (el navegador del MCP no llega a `supabase.co`; no se escribió ninguna fila): fila `USUARIO-TEST` invertida tras guardar (`.mcp-evidencias/spec18/07-fin-guardado.png`); con Supabase bloqueado, "NO SE PUDO CARGAR" (`.mcp-evidencias/spec18/02-recinto.png`).

**Marca y rendimiento**

- [ ] Todos los píxeles del canvas 3D son uno de los seis tonos de la paleta (±2 por canal) o una mezcla de antialias entre dos de ellos (a ≤ 3 de la recta entre ambos en RGB); ningún otro color. Las mezclas son ≤ 10 % de los píxeles en las cuatro cámaras (el mismo criterio que el SPEC 16 tras el cambio de la persona del 2026-12-02). *(Decisión mía: la variante B decía "antialias ≤ 3 %", que la rejilla del kit no cumple ni en la escena de prueba.)* **Sin marcar:** 0 % de píxeles fuera de la paleta en las cuatro cámaras, pero con DPR 1 la LIBRE tiene 11,3 % de mezclas de antialias (TERCERA 6,8 %, PRIMERA 3,7 %, GENERAL 9,8 %); con DPR 2, 3,2 / 2,2 / 5,9 / 5,1 %. Lo que añade CULEBRA a la escena de prueba son las aristas del muro, las almenas y los 361 puntos de la rejilla. Script `.mcp-evidencias/spec18/scripts/mezclas.js`. Ver "Preguntas abiertas".
- [x] HUD con los mismos valores que el HUD de React y que el 2D; contraste del texto ≥ 4,5:1 sobre su placa. Verificado: puntuación, `NIVEL n` y vidas con los valores y posiciones del 2D; negro sobre `#6e8677` (5,34:1).
- [x] Con `prefers-reduced-motion: reduce` empieza en GENERAL, los cambios de cámara son instantáneos y las comidas no giran. Verificado: con `reducedMotion: 'reduce'` el menú dice GENERAL aunque `av_camera` sea tercera y las comidas no giran (`.mcp-evidencias/spec18/10-reducido-general.png`, `.mcp-evidencias/spec18/24-reducido-1.png`); los cambios instantáneos son del rig del kit (SPEC 16).
- [ ] ≥ 55 fps de media en 10 s a 1280 × 720 con la culebra en 120 casillas, en cada cámara, con el escenario y una vida perdida (40 fantasmas) dentro de la medida (lo mide la persona con GPU; con WebGL por software solo se anota la medida). **Sin marcar:** lo mide la persona con GPU. Con WebGL por software (SwiftShader, 1280 × 720, pantalla completa) se midieron 12,3 fps, que no son una medida real.
- [x] `grep` de los colores prohibidos de `CLAUDE.md` en `lib/arcade/3d/` vacío; `npx tsc --noEmit`, `npx eslint` y `next build` sin errores. Verificado: `grep` vacío; `npx tsc --noEmit` y `npx eslint lib components app` limpios; `next build` sin errores (en un worktree aparte, con `next dev` en marcha).
- [x] `lib/arcade/engine.ts` y `components/play-screen.tsx` no nombran a CULEBRA. Verificado: `grep -i culebra` en `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx` vacío.

---

## Decisiones tomadas y descartadas

- **Sí:** las cuatro cámaras del kit sin sustituir ninguna. CULEBRA tiene un personaje que avanza: la tercera y la primera persona tienen sentido.
- **Sí:** teclas relativas a la cabeza en TERCERA y PRIMERA, traducidas a flechas absolutas antes del motor (decidido por la persona el 2026-12-02). **No:** teclas absolutas en esas cámaras (la primera versión de este spec): con la cámara girada, ↑ giraba hacia un lado de la pantalla y se percibía como un fallo. **No:** tercera persona que no gira (no resuelve la primera persona).
- **Sí:** la general mira desde el sur para que ↑ sea "al fondo", como "arriba" en 2D. *(Decisión mía.)*
- **Sí:** modelos que saltan de casilla en casilla como en 2D; solo la cámara se suaviza. *(Decisión mía.)* **No:** deslizar los segmentos entre casillas: haría falta mostrar la culebra con hasta un paso (0,132 s en el nivel 1) de retraso respecto a la lógica, o adelantarla a una casilla donde todavía no está.
- **Sí:** muro de 32 (pared baja del kit + una hilada). *(Decisión mía.)* El borde mata: se ve como un muro, y en primera persona cierra el recinto sin tapar el monumento.
- **Sí:** las que restan en tono "oscuro" sobre peana; las que suman "claro", flotando con sombra. *(Decisión mía.)*
- **Sí:** monumento al norte, que además orienta. *(Decisión mía.)*
- **Sí:** rosa de teclas con casillas ocupadas, también en vuelo. *(Decisión mía.)* Da en primera persona lo que en 2D se ve de un vistazo.
- **Sí:** eventos deducidos del snapshot (casillas de antes y después del paso) en vez de contadores nuevos en el juego. *(Decisión mía.)* El juego no cambia más que en `snapshot()`.
- **Sí:** remates distintos en cada torre para orientarse. *(Decisión mía.)*
- **Sí:** la extra cae en 0,3 s pero es comestible desde el primer cuadro, como en 2D. *(Decisión mía.)*
- **Sí:** extensiones pequeñas del kit (`createDynamic`, `hollow`) en lugar de código paralelo en la escena: la rebaja de aristas de 1 px y la resolución de las líneas siguen en un solo sitio. *(Decisión mía.)*
- **Sí:** el escenario en geometrías fusionadas en lugar de `InstancedMesh`. *(Decisión mía.)*
- **No:** partículas con color, brillos, estelas o transparencias: todo son tetraedros de la paleta con aristas.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La primera persona marea con giros de 90° cada pocos pasos | Giro amortiguado de 0,1 s; general a un sector del menú radial; general inicial con movimiento reducido. |
| Cambiar de cámara cambia qué hace cada tecla (relativas en TERCERA y PRIMERA, absolutas en el resto) | La rosa de teclas enseña en cada cámara qué flecha produce cada giro; la GENERAL no tiene rosa porque en ella coinciden pantalla y tablero. |
| Reescribir en sitio las aristas del cuerpo | Comprobado en `three@0.187.0`: `LineSegmentsGeometry.setPositions` usa el `Float32Array` recibido; basta `needsUpdate` e `instanceCount`. Alternativa de 1 px con `setDrawRange` en el mismo kit. |
| Jugar en primera persona es más difícil y comparte ranking con 2D | Pregunta abierta del SPEC 16; no se cambia el esquema. |
| La escena modifica el estado | Getters y tipos `readonly`; script con semilla fija en el paso 1. |
| Las animaciones tapan información (fantasmas sobre la culebra nueva, partículas sobre la comida) | Los fantasmas se hunden en el suelo desde la culebra anterior; ninguna animación dura más de 0,6 s; con movimiento reducido no hay ninguna. |
| Rendimiento con escenario y partículas | Instancias, `pool`, geometrías fusionadas del escenario; rebaja en cuatro escalones. |
| Las extensiones del kit rompen la escena de prueba o el SPEC 17 | Son opcionales (método nuevo y parámetro opcional); se comprueba `?skin3d=prueba` tras cambiarlas. |

---

## Preguntas abiertas

- **Equidad del ranking:** la del SPEC 16. Con la primera persona la diferencia con 2D es mayor que en otros juegos. Recomendación: la columna `view` del SPEC 16, en un spec futuro. **No se aplica aquí.**
- **Órbita `libre` sin sector en el menú** (SPEC 17): CULEBRA la deja en `cameras` por compatibilidad con `av_camera`; lo decide la persona en el SPEC 17 o en uno nuevo.
- **Mezclas de antialias en la LIBRE con DPR 1 (11,3 % > 10 %):** la LIBRE no se puede elegir desde el menú (solo si `av_camera` la recuerda) y con DPR 2 queda en 5,9 %. Recomendación: aceptar un tope de 12 % para la LIBRE con DPR 1; la alternativa es reducir el antialias de la rejilla (p. ej. puntos de 3 × 3 en lugar de 4 × 4). No se cambia sin la persona.
- ¿La rosa de teclas debería poder ocultarse? Este spec la deja siempre visible fuera de la general. *(Decisión mía.)*

---

## Verificación

- Puntuaciones de prueba guardadas solo con el nombre `USUARIO-TEST`.
- MCP de Playwright (headless, solo `localhost:3000`, WebGL por software) o `playwright-core` con `/usr/bin/google-chrome` (el navegador del MCP no deja llegar a `supabase.co`). El estado del juego se lee del HUD y de los píxeles del canvas.
- Capturas en `.mcp-evidencias/spec18/`: cada cámara, cada comida, cada evento, rosa de teclas con casillas ocupadas, monumento con fila destacada, "NO SE PUDO CARGAR", movimiento reducido y pantalla completa.
