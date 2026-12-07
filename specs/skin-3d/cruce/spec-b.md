# SPEC ?? — Skin 3D: CRUCE (variante B)

> **Estado:** Borrador
> **Depende de:** SPEC 04, SPEC 07, SPEC 08, SPEC 09, SPEC 14, SPEC 16 (skin 3D base), SPEC 17 (menú radial y modo libre), SPEC 19 (modalidades), SPEC 20 (gamepad táctil), SPEC 23 (CRUCE)
> **Fecha:** 2026-12-07
> **Objetivo:** Convertir el campo de CRUCE en un cruce low-poly que se recorre (muro de refugios, río con plataformas, carretera con vehículos) con las cámaras GENERAL, TERCERA y PRIMERA del SPEC 16 y el modo libre del SPEC 17, con el erizo, los vehículos y las plataformas como modelos con volumen, un radar de carriles para lo que queda fuera de cámara y el ranking como monumento detrás de los refugios, y además un escenario rico (túneles, esclusas, farolas, cañas, árboles, plaza y banderines), animaciones de cada evento y una sombra de aviso delante del tráfico, sin cambiar ninguna regla.

---

## Por qué existe este spec

La persona pidió una vista 3D **inmersiva** de cada juego (decisión del 2026-12-01): un mundo que se recorre, modelos low-poly con todas sus caras, varias cámaras y el ranking dentro del mundo. El SPEC 16 da el mecanismo común (botón VISTA 3D / tecla V, kit low-poly, cámaras, monumento, HUD, indicadores, carga diferida y fallback), el SPEC 17 las herramientas (menú radial con Q, modo libre de vuelo, imán apagado en 3D) y el SPEC 19 un ranking por modalidad. El SPEC 23 dejó a CRUCE con `snapshot()` y sin escena (`ARCADE_SKINS_3D` solo tiene `culebra`). Este spec dice cómo es CRUCE dentro de ese mecanismo en su versión de **inmersión completa** (variante B): todo el núcleo de la variante A (mundo, modelos, cámaras, ayudas y monumento) más escenario, eventos animados, partículas low-poly, sacudidas y una ayuda más, siempre dentro de la paleta.

CRUCE es de los juegos más directos de pasar a 3D: el campo es una rejilla fija de 15 × 15 casillas de 32, siempre cuadrado (no implementa `resize`, spec 09), no usa el ratón y el erizo salta de casilla en casilla. Lo que cambia respecto a CULEBRA: el objetivo está **siempre al norte** (los refugios) y el peligro llega **de lado** (el tráfico y la corriente cruzan la vista). Por eso TERCERA y PRIMERA miran fijas al norte (las teclas siguen siendo absolutas, sin traducir) y la ayuda principal es un **radar de carriles** que enseña las cinco filas alrededor del erizo.

**Referencia visual:** [`diseno.md`](diseno.md) (aspecto compartido con la variante A) y las imágenes:

- `specs/skin-3d/cruce/assets/cruce-3d-camaras.png`: el mismo instante en 2D, GENERAL, TERCERA, PRIMERA y vuelo, con el radar y los indicadores.
- `specs/skin-3d/cruce/assets/cruce-3d-modelos.png`: cada modelo desde dos ángulos con su ficha, la losa en sus tres estados y el muro de refugios; la ficha "SOLO VARIANTE B" (túnel, esclusa, farola y banderín) es de este spec.
- `specs/skin-3d/cruce/assets/cruce-3d-ranking.png`: el monumento con el modal de fin, la planta, el viaje de cámara y, en el recuadro "SOLO VARIANTE B", el escenario rico y la lista de eventos de este spec.

La fuente de las tres es `specs/skin-3d/cruce/assets/propuesta.html`.

---

## Kit real (SPEC 16), herramientas (SPEC 17) y modalidades (SPEC 19)

- **Firmas del kit** (`lib/arcade/3d/kit/`, plantilla en `lib/arcade/3d/culebra.ts`): `createRenderer(canvas)`, `createEdgeKit()` (`edges.create(geometry, umbralGrados, clip)`, `setThin`, `setResolution`), `createStage(field, edges)` (`root`, `clip`, `decor`, `resize`), `sceneY`, `createFacetMaterial(tono, clip)`, `createCameraRig(ctx, { kinds, general, tercera, primera, rankingPose })` con `rig.update(realDt, target, frozen)` y `rig.hidesTarget`, `createHud(font, field)` + `hud.setPainter(fn)` + `drawPlatedText`, `createOffscreenMarkers(hud, max)` con `begin()` / `point(x, y, z, cerca, hueco)` / `end(camera, mostrar)`, `createRankingBoard(ctx, ancla, edges, renderer)`, `createPerfMonitor()`, `createPool` y `disposeAll(scene, renderer, extra)`.
- **Ninguna extensión del kit.** Todo lo que pide este spec existe en `main` (los indicadores huecos son del SPEC 18). La sacudida de cámara la aplica la escena tras `rig.update`, como en el SPEC 18.
- **Cámaras:** `CAMERA_KINDS` = GENERAL, TERCERA y PRIMERA (la órbita LIBRE se retiró en el SPEC 19). Se eligen en el menú radial (Q por defecto o "MENÚ 3D"); MODO LIBRE es la cámara `vuelo` con la partida en pausa (W A S D, Shift, Espacio y C son del vuelo). `setCamera("vuelo")` no oculta el erizo.
- **Teclas:** CRUCE solo usa las flechas (W A S D como alias). No añade ninguna tecla, así que `RESERVED_KEYS` no cambia. No implementa `mapKey`: las teclas son absolutas en todas las cámaras.
- **Imán:** en 3D arranca apagado y solo se monta tras encenderlo en el sector IMÁN (SPEC 17); nunca en vuelo.
- **Gamepad táctil (SPEC 20):** `TOUCH_PADS.cruce` no cambia; sus pulsaciones llegan al motor igual en 3D (sin `mapKey`, pasan tal cual).
- **Modalidades (SPEC 19):** cada cámara de juego es una modalidad con su ranking (`3d-general`, `3d-tercera`, `3d-primera`). CRUCE solo tiene `2d` en `game_modes`; sin las otras tres filas, una partida en 3D no se puede guardar. Este spec añade esas filas con una migración de datos (no cambia el esquema).

## Alcance

**Dentro:**

- `lib/arcade/cruce.ts`: ampliar `CruceSnapshot` con getters de solo lectura (`score`, `lives`, `ended`, `cartel`, `textos`, `jugadora.animT`). Las reglas, el dibujo 2D y los avisos no cambian.
- `lib/arcade/3d/cruce.ts`: la escena (`cruce3d: Scene3DFactory`) con el mundo, las cámaras, el radar, los indicadores, el HUD y el monumento.
- `lib/arcade/3d/cruce-modelos.ts`: geometrías low-poly del erizo, los 3 vehículos, las 3 plataformas, el muro de refugios, las matas y el escenario rico (túneles, esclusas, farolas, cañas, árboles, banderines), construidas en código (sin archivos externos).
- `lib/arcade/3d/cruce-eventos.ts`: detección de eventos a partir del snapshot y sus animaciones (aplastado del salto, púas, salpicadura, salto en el refugio, ola de la ronda, burbujas), con sus `pool` de partículas.
- `lib/arcade/index.ts`: entrada `cruce` en `ARCADE_SKINS_3D`.
- `supabase/migrations/<AAAAMMDDHHMMSS>_skin_3d_cruce.sql`: filas `(cruce, 3d-general)`, `(cruce, 3d-tercera)` y `(cruce, 3d-primera)` en `game_modes`, aplicada con el MCP de Supabase.

**Fuera de alcance (para specs futuros):**

- Cualquier cambio de reglas, velocidades, carriles, puntos, tiempo o vidas de CRUCE.
- Enseñar vehículos o plataformas fuera del campo (se recortan en `x` = 0 y 480, como en 2D).
- Teclas relativas a la cámara: TERCERA y PRIMERA miran fijas al norte, así que no hacen falta.
- Sonido, vibración, la ayuda "?" en 3D (el diálogo de React no cambia) y cambios del gamepad táctil.
- Cambiar la dificultad por defecto de las modalidades 3D de CRUCE (se copian de `modes`).

---

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una migración de datos, igual que la del SPEC 23 para `2d`:

```sql
-- Skin 3D de CRUCE: sus tres modalidades 3D con la dificultad por defecto.
insert into public.game_modes (game_id, mode_id, difficulty)
select 'cruce', id, default_difficulty from public.modes
where id in ('3d-general', '3d-tercera', '3d-primera');
```

### Estado de solo lectura (`lib/arcade/cruce.ts`)

```ts
export interface CruceTexto {
  readonly s: string; // "+150"
  readonly x: number;
  readonly y: number; // sube 20 px/s
  readonly t: number; // 0..0,8 s
}

export interface CruceSnapshot {
  readonly jugadora: {
    readonly x: number;
    readonly fila: number;
    readonly x0: number;
    readonly fila0: number;
    readonly salto: number; // 0..1
    readonly estado: "viva" | "salto" | "muerta" | "refugio";
    readonly causa: Causa | null;
    /** Nuevo: segundos de la animación de muerte (0 si no está muerta). */
    readonly animT: number;
  };
  readonly carriles: readonly { /* fila, dir, objeto, celdas, izq, estado */ }[]; // ya existe, sin cambios
  readonly refugios: readonly boolean[];
  readonly tiempo: number;
  readonly tiempoMax: number;
  readonly nivel: number;
  readonly reloj: number;
  /** Nuevos, para el HUD de la escena. */
  readonly score: number;
  readonly lives: number;
  readonly ended: boolean;
  /** Texto del cartel visible ("NIVEL 2", "+200") o "" si no hay. */
  readonly cartel: string;
  /** El array vivo de textos flotantes del juego (no se copia). */
  readonly textos: readonly CruceTexto[];
}
```

`snapshot()` sigue devolviendo **el mismo objeto**, con getters sobre las variables del juego. `Causa` pasa a exportarse como tipo. La escena no guarda referencias a `izq` / `estado` / `textos` entre cuadros más allá de leerlas.

### Registro (`lib/arcade/index.ts`)

```ts
export const ARCADE_SKINS_3D: Partial<Record<GameId, Scene3DLoader>> = {
  culebra: () => import("./3d/culebra").then((m) => m.culebra3d),
  cruce: () => import("./3d/cruce").then((m) => m.cruce3d),
};
```

### Mundo (1 unidad = 1 px lógico; `z` hacia arriba; `sceneY(y) = H − y`)

El campo lógico de 480 × 480 es el **suelo del cruce**: la fila `f` ocupa `y` = `32 f` … `32 f + 32`, su centro está en `32 f + 16`. El norte (fila 0) queda al fondo en la GENERAL.

| Fila | Zona | Piezas | Tonos |
| --- | --- | --- | --- |
| 0 | Jardín | el suelo del campo del kit (en 2D, banda del HUD) | `#6e8677` |
| 1 | Muro de refugios | 6 tramos en `x` ∈ [0, 24], [72, 120], [168, 216], [264, 312], [360, 408], [456, 480], `y` 32–64: 3 hiladas de 12 (z 0–36) y albardilla de 4 (z 36–40, 2 más ancha); sobre cada abertura (centros `x = 48 + 96 k`) un dintel de 48 × 32 × 8 (z 32–40) y al fondo una pared de 48 × 4 × 32 (`y` 32–36). Una geometría fusionada por material con su arista. | hiladas y dinteles "claro"; albardillas y fondos "oscuro" |
| 2–6 | Río | plano de agua de 480 × 160 (`y` 64–224) a z 0,3; rayitas de 14 × 3 a z 0,4 en las posiciones y con el desplazamiento de `dibujarZonas` (12 px/s en la dirección del carril); bordillos de 480 × 4 × 4 centrados en `y` 64 y 224 | agua `#748c7d`; rayitas `#2f3b34`; bordillos "claro" |
| 7 y 13 | Mediana y salida | 120 matas (tetraedros r 3, alto 5) en las posiciones de la hierba de 2D, en una geometría fusionada | "claro" |
| 8–12 | Carretera | bordillos de 480 × 4 × 3 centrados en `y` 256 y 416; 60 rayas de carril planas de 16 × 3 a z 0,3 en `(32 k + 8, 32 f − 1)`, `f` = 9…12 | bordillos "oscuro"; rayas `#2f3b34` |
| 14 | Acera | 15 losetas planas de 30 × 30 a z 0,3 con contorno de 1 px | `#6e8677`, contorno `#2f3b34` |
| — | Escenario común | `createStage(field, edges)` | los del kit |
| — | Monumento | `createRankingBoard(ctx, { x: 240, y: −300, facingDeg: 90 }, edges, renderer)` (ancla en lógico, como el SPEC 18): detrás del muro, mirando al sur | los del kit |

El agua, las rayitas, las rayas de carril y la acera van a z 0,3–0,4 sobre el suelo del kit, como los puntos de la rejilla del SPEC 18. Las matas y la acera son "decorado" (escalón 3 de la rebaja).

### Modelos low-poly (`lib/arcade/3d/cruce-modelos.ts`)

Origen: centro de la huella, en el suelo. "Frente" = `+x` local. Material por caras del kit ("claro": `#8aa293` / `#748c7d` / `#2f3b34`; "oscuro": `#2f3b34` / `#0e1511` / `#000000`), aristas negras de 2 px. Tamaño: largo (`x`) × ancho (`y`) × alto (`z`).

| Modelo | Forma | Triángulos | Tamaño | Material | Cómo se distingue sin color |
| --- | --- | --- | --- | --- | --- |
| ERIZO | dos troncos de cono de 8 lados (r 11 → 9, z 0–5; r 9 → 4, z 5–12); 7 púas (conos de 3 caras, r 2,4, largo 6, inclinadas hacia atrás); hocico (cono de 4 caras, r 3,5, largo 8, a z 4); 2 ojos (cajas 2 × 2 × 2) | ≈ 110 | 26 × 22 × 15 | cuerpo y púas "oscuro"; hocico y ojos "claro" | el único redondo y con púas |
| COCHE | carrocería 60 × 22 × 10 (z 4–14); cabina tronco de pirámide de 4 lados (base 32 × 20 → techo 24 × 16, alto 8) 6 hacia atrás; 4 ruedas (prisma de 8, r 5, ancho 4) en `x` ± 18; 2 faros 2 × 5 × 3 | ≈ 170 | 60 × 22 × 22 | "oscuro"; laterales de la cabina y faros "claro" | macizo con ventanas claras |
| CAMIÓN | remolque abierto (suelo 64 × 24 × 2 a z 4 y 4 paredes de 2 de grueso y 20 de alto) detrás; cabina 26 × 22 × 18 (z 4–22) delante con parabrisas 1 × 18 × 8; 6 ruedas (r 5) | ≈ 260 | 92 × 24 × 26 | "oscuro"; suelo del remolque y parabrisas "claro" | el más largo; hueco por arriba |
| MOTO | 2 ruedas (r 6, ancho 3) en `x` ± 9; chasis 16 × 4 × 4; asiento 8 × 6 × 3; torso 6 × 6 × 10 (z 13–23); casco octaedro r 4 a z 27; visera 1 × 5 × 2; manillar 2 × 12 × 2 | ≈ 120 | 30 × 12 × 31 | "oscuro"; visera "claro" | estrecha y alta |
| TRONCO | prisma de 8 lados tumbado en `x` (r 11, largo 124, eje a z −2); 3 nudos (troncos de pirámide de 6, r 3 → 2, alto 3) | ≈ 90 | 124 × 22 × 10 | costado "claro", testas "oscuro" | largo y redondo |
| BALSA | 4 tablones 20 × 22 × 6 (z 0–6) cada 24; 2 largueros 92 × 3 × 3 (z −1–2, `y` ± 7) | ≈ 72 | 92 × 22 × 6 | tablones "claro", largueros "oscuro" | tablones con huecos |
| LOSA | 3 piedras (tronco de pirámide de 6 lados, r 15 → 12, alto 10) a 16, 48 y 80 de `izq` | 72 | 96 × 30 × 6 | ver "Losa" | piedras sueltas |
| SOMBRA | octógono plano r 8 | 6 | — | `#2f3b34` | — |

- **Colocación:** cada objeto de carril se pone en `x = izq + celdas × 16`, `y = 32 × fila + 16`, girado 0 si `dir = 1` y π si `dir = −1`. Las mallas de las figuras jugables usan `stage.clip`: lo que pasa de `x` = 0 o 480 se corta, como en 2D.
- **Losa:** firme (`estado` 0): "claro", techo a z 6. Aviso (1): techo a z 4 y material "claro" u "oscuro" según `floor(reloj × 10)` par o impar (el mismo reloj que el relleno de 2D). Hundida (2): las piedras bajan a techo z −4 (bajo el agua) y se ve un anillo plano `#2f3b34` (r 13, grueso 2,6) a z 0,4 en cada piedra.
- **Altura del apoyo** del erizo quieto: tierra 0; en el río, la de la plataforma del carril (tronco 8, balsa 6, losa 6 firme o 4 en aviso).
- **Pools:** un `Group` por objeto, creado al montar: 8 coches, 6 camiones, 5 motos, 6 troncos, 8 balsas, 4 losas (el `n` de cada carril de `CARRILES`), 1 erizo del campo y 5 de los refugios. Cada uno con a lo sumo dos mallas (geometrías fusionadas por material) y una arista. Nada se crea por cuadro.
- **Presupuesto:** ≈ 6 300 triángulos de CRUCE y ≤ 160 llamadas de dibujo, escenario y monumento del kit aparte. Por debajo de los 40 000 del SPEC 16.

### Erizo

- **Posición:** `x = x0 + (x − x0) · salto`, `y = 32 × (fila0 + (fila − fila0) · salto) + 16`, `z = apoyo(salida) + (apoyo(llegada) − apoyo(salida)) · salto + 12 · sen(π · salto)` (en 2D el arco es de 8 en casillas de 32; en 3D, 12 para que se lea en perspectiva. *Decisión mía.*). En el río, el apoyo es el de la plataforma bajo `x` en ese momento.
- **Orientación:** hacia el último salto (`atan2` de `fila − fila0` y `x − x0`, solo cuando cambian); al empezar y al reaparecer, al norte.
- **Sombra:** mientras `estado = "salto"`, octógono a 0,4 sobre el apoyo de llegada, bajo la posición interpolada.
- **Estados:** `muerta`: ver "Animaciones". `refugio`: el erizo del campo se oculta (en 2D lo dibuja el muro) y el refugio ocupado enseña el suyo. En PRIMERA se oculta siempre (`rig.hidesTarget`).
- **Refugios ocupados:** un erizo por refugio con `refugios[k] = true`, en `(48 + 96 k, 46)`, mirando al sur.

### Cámaras

`cameras`: **GENERAL, TERCERA, PRIMERA**, en este orden. Ninguna se sustituye. La inicial es la de la cabina (la recordada; si no, TERCERA; con movimiento reducido, GENERAL).

`CameraTarget` en cada cuadro: `x`, `y` = posición interpolada del erizo (arriba); `z` = altura del apoyo **sin** el arco (la cámara no bota en cada salto; *Decisión mía.*); `heading` = −π/2 (norte) siempre; `alive` = `estado` es `viva` o `salto` (con `muerta` o `refugio` la cámara se queda; al reaparecer en la salida viaja con su amortiguado).

| Cámara | Qué ve | Valores (opciones de `createCameraRig`) |
| --- | --- | --- |
| GENERAL | todo el campo, quieta, desde el sur: los refugios al fondo, como arriba en 2D | `pitchDeg` 30, `fovDeg` 40, `maxHeight` 40 (el muro) |
| TERCERA | detrás y encima del erizo, mirando siempre al norte; ve unas 5 filas por delante y ± 5 casillas a los lados | `back` 96, `up` 150, `ahead` 128, `fovDeg` 65; amortiguado de 0,15 s del kit |
| PRIMERA | desde el erizo, mirada horizontal al norte; no ve su propia fila | `eye` 10, `fovDeg` 80 |
| *(vuelo, SPEC 17)* | modo libre con la partida en pausa | la del kit; el erizo se ve |
| *(ranking)* | el monumento, con la placa a la derecha del encuadre | `rankingPose`: ojo `(380, 200, 240)`, mira a `(130, −300, 190)` lógicos (FOV 45° del kit) |

**Pantalla completa y campo panorámico (spec 09):** CRUCE no implementa `resize`; el campo es siempre 480 × 480 y el contenedor de pantalla completa es cuadrado. La GENERAL recalcula su distancia en `resize` como dice el kit.

### Ayudas de visión

| Ayuda | Cámaras | Qué hace |
| --- | --- | --- |
| Radar de carriles | TERCERA, PRIMERA y vuelo; nunca en GENERAL ni con `ended` | Placa `#6e8677` de 128 × 68 con borde negro de 2 en `(12, 384)` lógicos. 5 bandas de 12 de alto (filas `fila − 2` … `fila + 2`), el campo entero a escala 1/4 (120 de ancho); la central con contorno negro de 1. Río: banda `#748c7d`; mediana y salida: 30 puntos `#2f3b34` de 1 × 2; fila 1: los 6 tramos de muro en negro y una marca negra de 4 × 6 en cada refugio ocupado; filas fuera de 1…13: rayado `#2f3b34`. Vehículo: barra negra maciza de alto 6; tronco y balsa: contorno negro de 1,5; losa: 3 cuadros de 7 × 6 de contorno (discontinuo en aviso; 2 puntos negros si está hundida). Erizo: rombo negro de 10 con borde `#8aa293`, en la banda central. Se redibuja la textura del HUD solo cuando cambia alguna posición redondeada a 4 unidades lógicas (1 px del radar), un estado de losa, la fila del erizo o un refugio. |
| Indicadores del borde (`createOffscreenMarkers(hud, 3)`) | TERCERA, PRIMERA y vuelo; nunca con `ended` | Para la fila del erizo y la de delante (`fila − 1`), si son de carretera: el vehículo más cercano **que se acerca** al erizo con su frente a ≤ 192 (6 casillas) del borde de su hitbox, en `(frente, 32 × f + 16, 10)`, con `hueco = true` (se lee sobre lo oscuro) y `cerca` si está a < 64. Si el erizo está en el río quieto con `x` < 64 o > 416: uno macizo en el borde hacia el que lo lleva la corriente (`x` 0 o 480), con `cerca`. Si el punto está en el encuadre no se dibuja (regla del kit). |
| Sombra del salto | todas | Ver "Erizo". |
| Barra de tiempo | todas | En el HUD, igual que 2D. |

El radar enseña lo mismo que el campo 2D en esas cinco filas: no da información que 2D no tenga. *(Decisión mía: es la ayuda que hace jugable la PRIMERA, que mira al norte y no ve su propia fila.)*

### Animaciones

Las que dependen del juego usan su reloj (`reloj`, `animT`) o el `dt` de `render` (0 en pausa y con la partida terminada), así que se paran en pausa. "Igual" = información que 2D también enseña.

| Animación | Normal | Con movimiento reducido |
| --- | --- | --- |
| Salto (0,12 s) | posición, arco y sombra de "Erizo"; giro hacia el salto | igual |
| Rayitas del río | 12 px/s, las de 2D | igual |
| Losa en aviso | techo a 4 y tono alterno cada 0,1 s | igual |
| Atropello (0,9 s) | erizo aplastado (escala `x` / `y` 1,3, `z` 0,25) visible si `floor(animT / 0,15)` es 0, 2 o 4 | igual |
| Agua (0,9 s) | el erizo baja de su apoyo a z −14 en 0,3 s y se oculta; cuadrados planos de contorno negro de 2 (lados 15, 27 y 39) sobre el agua, centrados en el erizo: el primero desde 0 s, el segundo desde 0,3 s y el tercero desde 0,6 s | el erizo se oculta sin bajar; los cuadrados igual |
| Tiempo y golpe (0,9 s) | el erizo parpadea (visible si `floor(animT × 8)` es par) | igual |
| Cambio de cámara | 0,6 s (kit) | instantáneo |
| Viaje al monumento | 1,2 s (kit) | instantáneo |

### HUD (capa del SPEC 16)

Mismos valores y posiciones que el HUD 2D de `cruce.ts`, en Press Start 2P negro sobre placas `#6e8677` (5,34:1):

| Elemento | Posición |
| --- | --- |
| Puntuación | `(12, 22)`, 12 px, `score.toLocaleString("de-DE")` |
| Nivel | `NIVEL n` alineado a `W − 12`, `y` 22, 12 px |
| Vidas | `SPR.erizo1` a ×1 en `(164 + 18 i, 10)`, uno por vida, cada uno sobre una placa de 16 × 15 |
| Tiempo | `TIEMPO` 8 px en `(12, 472)`; barra de 280 × 14 en `(68, 460)`: contorno negro de 2, interior `#6e8677`, relleno negro de `276 × tiempo / tiempoMax` × 10; con ≤ 5 s el relleno parpadea (`floor(reloj × 4)` impar = oculto) |
| Textos flotantes | cada `textos[i]`, 8 px en placa, en la proyección de `(t.x, 48, 44 + 48 − t.y)` (lógico, z); si el punto queda detrás de la cámara no se dibuja |
| Cartel | `cartel` (si no es ""), 16 px en placa, centrado en `(W/2, 250)` |
| Rótulo de cámara (kit) | abajo en el centro, de `y` 442 a 460: justo encima de la barra, sin taparla |
| Radar | `(12, 384)`, 128 × 68 |

La misma línea base que la función `texto()` de 2D, para que los valores coincidan píxel a píxel con el HUD de React y del canvas 2D.

### Rendimiento

- Las posiciones de los objetos se escriben en sus `Group` en cada cuadro (37 `position.x` y, en las losas, un cambio de material); sin asignaciones por cuadro.
- Rebaja del kit: (1) `pixelRatio` 1; (2) aristas de 1 px; (3) sin horizonte, matas, acera, túneles, esclusas, farolas, cañas, árboles, plaza ni banderines; (4) rayitas del río quietas y sin aplastado, púas, salpicadura, salto en el refugio, ola, burbujas, ruedas que giran, cabeceo ni sacudida. El radar, los indicadores, la sombra de aviso, los vehículos, las plataformas, el erizo y el monumento nunca se quitan.
- El radar redibuja la textura del HUD como mucho una vez por cuadro y solo si cambió algo (ver "Ayudas").
- Presupuesto de B: escenario rico < 2 500 triángulos y ≤ 20 llamadas de dibujo (geometrías fusionadas por material, como el SPEC 18); partículas ≤ 40 objetos visibles; total de CRUCE ≤ 10 000 triángulos y ≤ 200 llamadas.

### Escenario rico

Todo es "decorado" del SPEC 16 (escalón 3 de la rebaja) y no afecta al juego. Cada grupo de piezas del mismo material es una sola geometría fusionada (`mergeGeometries` de `three/addons/utils/BufferGeometryUtils.js`) con una sola arista, como el SPEC 18.

| Pieza | Forma | Tamaño (unidades, lógico) | Tonos | Para qué |
| --- | --- | --- | --- | --- |
| Túneles | 2 cajas a cada lado de la carretera, en `x` −64…0 y 480…544, `y` 248–424; en la cara del campo, 5 bocas planas de 26 × 22 (una por carril, centradas en su fila) a 0,6 de la cara | 64 × 176 × 56 | caja "claro"; bocas `#2f3b34` | los vehículos salen de un túnel: el recorte en `x` = 0 y 480 se ve como una boca |
| Esclusas | a cada lado del río, centradas en `x` −24 y 504: 2 pilares de 14 × 14 × 44 en `y` 64 y 224, una viga de 14 × 174 × 8 a z 40 y 5 compuertas de 6 × 28 × 22 (una por carril) | — | pilares y viga "oscuro"; compuertas "claro" | las plataformas entran y salen por una esclusa |
| Farolas | 4, en `x` −26 y 506, en las filas 7 y 13: poste 4 × 4 × 60 y cabeza 16 × 8 × 6 hacia el campo | — | "oscuro", sin luz | marcan la mediana y la salida desde lejos |
| Cañas | 24 conos de 4 caras (r 2, alto 22–36) en las orillas, fuera del campo (`x` −110…−60 y 540…590, `y` 66–222), en posiciones fijas sin azar | — | "claro" | orilla del río |
| Árboles | 16 como los del SPEC 18 (tronco prisma de 4, r 4, alto 16; copa cono de 6, r 16, alto 40) a 430–670 del centro del campo, 8 al este y 8 al oeste, fuera del sector norte del monumento | — | "oscuro" | horizonte cercano |
| Plaza del monumento | octógono plano bajo la peana | r 200, z 0,3 | `#8aa293`, borde negro de 2 | da lugar al monumento |
| Banderines | sobre el dintel de cada refugio ocupado: mástil 2 × 2 × 20 (z 40–60) y triángulo plano de 12 × 8 hacia el este | — | mástil "oscuro"; tela "claro" | se ven desde lejos los refugios llenos |

### Sombra de aviso

En todas las cámaras: delante de cada vehículo **que se acerca** al erizo por su fila o por la de delante con el frente a ≤ 192 de su hitbox, una franja plana `#2f3b34` de 48 × 20 a z 0,35 pegada a su frente, del lado hacia el que va. Un `pool` de 4 franjas creadas al montar. Es una ayuda (no decorado): no la quita la rebaja y sale también con movimiento reducido. *(Decisión mía: es la "sombra de lo que se acerca" de la dirección de diseño; en PRIMERA se ve en la fila de delante aunque el vehículo esté fuera de cámara.)*

### Eventos

La escena **deduce** los eventos del snapshot sin cambiar el juego: guarda del cuadro anterior (en variables y arrays preasignados) `jugadora.estado`, `jugadora.salto`, `causa`, el número de refugios ocupados y `nivel`.

| Evento | Cómo se detecta | Animación (normal) | Con movimiento reducido |
| --- | --- | --- | --- |
| Despegue y aterrizaje | `estado` pasa a `salto` / deja de ser `salto` | el erizo escala 1,15 × 1,15 × 0,85 y vuelve en 0,06 s | ninguna |
| Atropello | `estado` pasa a `muerta` con `causa = "atropello"` | además de lo de A: 4 tetraedros "oscuro" (r 3) salen 24 en horizontal y caen al suelo en 0,5 s; sacudida de cámara de 0,25 s y 4 unidades (solo TERCERA y PRIMERA) | ninguna (sin sacudida) |
| Agua | ídem con `causa = "agua"` | además de lo de A: 6 tetraedros "claro" (r 3) suben 20 y caen al agua en 0,4 s | ninguna |
| Refugio lleno | sube el número de refugios ocupados | el erizo de ese nicho da un salto de 10 en 0,3 s y aparece su banderín | el banderín aparece; sin salto |
| Ronda completa | los 5 refugios pasan a libres a la vez | las 6 albardillas suben 4 y vuelven, en ola de oeste a este (0,1 s de retraso entre tramos), 0,6 s en total | ninguna |
| Losa hundida | `estado` de una losa = 2 | 3 octaedros "claro" (r 2) suben de z −6 a 0,4 desde el anillo, en ciclo de 1 s con 0,33 s de desfase | ninguna |
| Movimiento | siempre | ruedas que giran (`ángulo = recorrido / r`, con el `dt` del juego); troncos que cabecean ± 2° alrededor de su eje con periodo de 2 s | quietos |

- Ninguna tapa el erizo más de 0,12 s ni cambia dónde está una figura: las partículas son decorado (escalón 4 de la rebaja).
- Partículas: un `pool` de 12 tetraedros (2 muertes a la vez) y otro de 12 octaedros (4 losas × 3), creados al montar. Las ruedas van en una malla aparte por vehículo para poder girarlas (+1 llamada por vehículo).

---

## Plan de implementación

Cada paso pasa `source ~/.nvm/nvm.sh && nvm use >/dev/null && npx tsc --noEmit` y `npx eslint` de los archivos tocados y se guarda en un commit `spec-NN-step-MM`. Evidencias en `.mcp-evidencias/specNN/`.

1. **Estado de solo lectura.** Getters nuevos en `CruceSnapshot` (`score`, `lives`, `ended`, `cartel`, `textos`, `jugadora.animT`) y `export type Causa`. Manual: CRUCE se juega igual en 2D; un script de Node con `Math.random` fijado y la misma secuencia de teclas da la misma puntuación, vidas y nivel antes y después (30 partidas).
2. **Modalidades 3D.** Migración `supabase/migrations/<AAAAMMDDHHMMSS>_skin_3d_cruce.sql` aplicada con el MCP de Supabase; consulta: `game_modes` tiene 4 filas para `cruce`.
3. **Mundo y GENERAL.** `lib/arcade/3d/cruce.ts` con el escenario del kit, las zonas, el muro de refugios, el monumento, la GENERAL, el HUD y la entrada en `ARCADE_SKINS_3D`. Manual: "VISTA 3D" en `/juegos/cruce/jugar` enseña el cruce vacío con el HUD correcto.
4. **Modelos.** `lib/arcade/3d/cruce-modelos.ts` con el erizo, los vehículos, las plataformas y las matas; pools; colocación desde `carriles`; losa en sus tres estados; salto con arco y sombra; refugios ocupados.
5. **TERCERA y PRIMERA.** `CameraTarget`, opciones del rig, ocultar el erizo en PRIMERA, radar de carriles e indicadores.
6. **Muerte, refugios y textos.** Animaciones de atropello, agua, tiempo y golpe; textos flotantes y cartel; movimiento reducido; escalones de la rebaja.
7. **Escenario rico.** Túneles, esclusas, farolas, cañas, árboles, plaza y banderines (geometrías fusionadas); escalón 3 de la rebaja.
8. **Eventos y sombra de aviso.** `lib/arcade/3d/cruce-eventos.ts`: detección desde el snapshot, aplastado, púas con sacudida, salpicadura, salto en el refugio, ola de la ronda, burbujas, ruedas y cabeceo; sombra de aviso; escalón 4 de la rebaja.
9. **Verificación** con el MCP de Playwright (o `playwright-core` con `/usr/bin/google-chrome`) a 1280 × 900, 1280 × 720 en pantalla completa y 390 × 844 con puntero táctil; y documentación (`CLAUDE.md` y `.claude/rules/juegos.md`: CRUCE tiene escena 3D).

---

## Criterios de aceptación

**Sin cambios en 2D**

- [ ] CRUCE se juega igual en 2D: teclas, salto, carriles, losas, refugios, puntos, tiempo, vidas, nivel, ayuda "?", pausa, imán, pantalla completa, gamepad y modal de fin (script con semilla fija: mismos resultados antes y después del paso 1).
- [ ] ASTEROIDES, BLOQUES, LADRILLOS y CULEBRA no cambian (2D sin errores; CULEBRA 3D sigue funcionando).
- [ ] Al abrir CRUCE en 2D no se descarga three.js ni la escena.

**Opción 3D**

- [ ] `ARCADE_SKINS_3D.cruce` carga `lib/arcade/3d/cruce.ts` con `import()`.
- [ ] "VISTA 3D" / V y "MENÚ 3D" / Q funcionan en `/juegos/cruce/jugar`; la vista y la cámara se recuerdan al recargar.
- [ ] Cambiar de vista o de cámara a mitad de partida no cambia puntuación, vidas, nivel, tiempo ni la posición del erizo y los carriles (salvo el diálogo de cambio de modalidad del SPEC 19 pasados 3 s o el primer punto).
- [ ] Con WebGL desactivado, CRUCE sigue en 2D y el botón dice "3D NO DISPONIBLE".
- [ ] P, la ayuda "?" (H), el imán (tras encenderlo en el menú) y F funcionan igual en 3D; F pausa como en 2D; el gamepad táctil mueve el erizo en 3D.
- [ ] Tras 10 cambios de vista, 20 de cámara y 5 reinicios no queda más de un contexto WebGL vivo.
- [ ] `game_modes` tiene `cruce` con `2d`, `3d-general`, `3d-tercera` y `3d-primera`; una partida en TERCERA se guarda con `mode_id = 3d-tercera` (con `USUARIO-TEST`).

**Mundo y modelos**

- [ ] Cada vehículo y plataforma ocupa en 3D el mismo tramo de `x` que en 2D en el mismo instante (captura 2D y GENERAL del mismo estado) y se corta en `x` = 0 y 480.
- [ ] La losa se ve firme, en aviso (más baja y parpadeando) y hundida (anillo) en los mismos instantes que en 2D.
- [ ] El erizo salta con arco y sombra, gira hacia el salto, viaja sobre troncos y balsas a su altura, y los refugios ocupados enseñan un erizo mirando al sur.
- [ ] Los vehículos se leen oscuros y las plataformas claras en la GENERAL y de cerca.

**Cámaras y ayudas**

- [ ] Los sectores TERCERA, PRIMERA y GENERAL del menú radial cambian de cámara y el modo libre vuela por el escenario; la GENERAL enseña las cuatro esquinas del campo en ventana y en pantalla completa.
- [ ] En las tres cámaras ↑ mueve el erizo hacia el fondo de la pantalla (hacia los refugios); en TERCERA y PRIMERA la cámara no bota al saltar.
- [ ] En PRIMERA el erizo no se ve.
- [ ] El radar sale en TERCERA, PRIMERA y vuelo, no en GENERAL ni con la partida terminada, y sus cinco bandas coinciden con las filas del 2D en el mismo instante.
- [ ] Con un vehículo acercándose por la fila del erizo fuera de cámara sale su triángulo hueco en el borde; con el erizo arrastrado a < 64 del borde, el macizo.

**Escenario y eventos (variante B)**

- [ ] Los túneles y las esclusas están fuera del campo en las bocas de cada carril y los vehículos y plataformas "salen" de ellos (el recorte en `x` = 0 y 480 coincide con sus caras).
- [ ] Al llenar un refugio aparece su banderín y el erizo del nicho salta; al completar la ronda, la ola de albardillas.
- [ ] Un atropello lanza las púas y sacude la cámara solo en TERCERA y PRIMERA; caer al agua lanza la salpicadura; las losas hundidas sueltan burbujas (capturas con estado forzado).
- [ ] La sombra de aviso sale delante de cada vehículo que se acerca por la fila del erizo o la de delante a ≤ 192, también con movimiento reducido.
- [ ] Con movimiento reducido no hay aplastado, partículas, ola, burbujas, ruedas que giran, cabeceo ni sacudida.
- [ ] Con la rebaja forzada (fps simulados < 30) desaparecen túneles, esclusas, farolas, cañas, árboles, plaza y banderines, y después las animaciones, y el juego sigue igual.

**Ranking en el mundo**

- [ ] El monumento está detrás del muro de refugios, fuera del campo, y nunca tapa una figura en la GENERAL.
- [ ] Al terminar, la cámara viaja a la placa y el modal (sin velo, abajo a la izquierda) no la tapa a 1280 × 900; la placa dice la modalidad de la partida.
- [ ] Tras guardar con `USUARIO-TEST` la fila sale invertida; con Supabase bloqueado la placa dice "NO SE PUDO CARGAR".

**Marca y rendimiento**

- [ ] Todos los píxeles del canvas 3D son uno de los seis tonos (± 2 por canal) o una mezcla de antialias entre dos de ellos, y las mezclas son ≤ 10 % en cada cámara (criterio del SPEC 16).
- [ ] HUD con los mismos valores y posiciones que el 2D; contraste ≥ 4,5:1 sobre su placa.
- [ ] Con `prefers-reduced-motion: reduce` empieza en GENERAL y los cambios de cámara son instantáneos.
- [ ] ≥ 55 fps de media en 10 s a 1280 × 720 en cada cámara (lo mide la persona con GPU; con WebGL por software solo se anota).
- [ ] `grep` de los colores prohibidos de `CLAUDE.md` en `lib/arcade/3d/` vacío; `npx tsc --noEmit`, `npx eslint` y `next build` sin errores.
- [ ] `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx` no nombran a CRUCE.

---

## Decisiones tomadas y descartadas

- **Sí:** TERCERA y PRIMERA miran **siempre al norte**. *(Decisión mía.)* En CRUCE el objetivo está siempre al norte y las cuatro flechas son simétricas: con la cámara fija, ↑ es "adelante" en todas las cámaras y no hace falta traducir teclas. **No:** girar la cámara hacia el último salto (como CULEBRA): un salto lateral giraría la vista 90° y ↑ dejaría de ser "adelante".
- **Sí:** radar de carriles en TERCERA, PRIMERA y vuelo. *(Decisión mía.)* El peligro cruza de lado y la PRIMERA no ve su fila; el radar es el 2D de esas cinco filas. **No:** cámara que mira de lado (no ve los refugios).
- **Sí:** indicadores **huecos** para los vehículos. *(Decisión mía.)* Los vehículos son oscuros: un triángulo negro sobre ellos no se lee.
- **Sí:** la cámara sigue la altura del apoyo sin el arco del salto. *(Decisión mía.)* Un bote de 12 cada 0,12 s marea en primera persona.
- **Sí:** vehículos y plataformas recortados en los bordes del campo (planos del kit). **No:** enseñarlos fuera del campo: daría en 3D información que 2D no da.
- **Sí:** oscuro mata, claro sostiene. *(Decisión mía.)* Sigue la lectura de 2D (lo negro macizo mata, las plataformas tienen huecos) y la de CULEBRA (lo oscuro resta).
- **Sí:** monumento detrás del muro de refugios con la misma ancla que CULEBRA; **pose de ranking propia** (`(380, 200, 240)` → `(130, −300, 190)`). *(Decisión mía.)* Con la del SPEC 18 el modal de fin tapaba las filas 7–10 de la placa en la imagen de propuesta.
- **Sí:** arco del salto de 12 en 3D (8 en 2D). *(Decisión mía.)*
- **Sí:** migración de datos para las tres modalidades 3D. Sin ella el SPEC 19 no deja guardar una partida 3D de CRUCE.
- **No:** extensiones del kit. Todo cabe en lo que ya existe.
- **Sí:** túneles y esclusas en las bocas de los carriles. *(Decisión mía.)* Dan sentido al recorte de las figuras en el borde del campo.
- **Sí:** sombra de aviso como ayuda que no se quita con la rebaja ni con movimiento reducido. *(Decisión mía.)*
- **Sí:** eventos deducidos del snapshot, sin contadores nuevos en el juego. *(Decisión mía, como el SPEC 18.)*
- **No:** partículas con color, brillos, estelas o transparencias: todo son tetraedros y octaedros de la paleta con aristas.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La PRIMERA no ve el tráfico de su fila | Radar e indicadores huecos; GENERAL a un sector del menú; cada modalidad tiene su ranking (SPEC 19). |
| Los vehículos altos (camión 26, moto 31) tapan filas en PRIMERA | Es parte de la inmersión; el radar enseña lo tapado. |
| El radar redibuja la textura del HUD muy a menudo (las motos van a 110 × 2,2 px/s) | Solo cuando cambia una posición redondeada a 4 unidades; a lo sumo una vez por cuadro. Si baja de 30 fps, el escalón 1 de la rebaja ya baja la resolución. |
| La escena desfasa el estado (posiciones de 2D y 3D distintas) | Todo se lee del `snapshot()` del mismo cuadro; criterio de comparación 2D / GENERAL. |
| La escena modifica el estado | Getters y tipos `readonly`; script con semilla fija en el paso 1. |
| Escenario y partículas bajan los fps | Geometrías fusionadas, `pool`, rebaja en cuatro escalones; las ayudas nunca se quitan. |
| Las animaciones tapan información (púas o salpicadura sobre el carril) | Ninguna dura más de 0,5 s ni pasa de 24 unidades; con movimiento reducido no hay ninguna. |
| La migración falla o se olvida | Paso 2 propio con su consulta; sin las filas el modal no ofrece guardar (SPEC 19), no rompe nada. |

---

## Preguntas abiertas

- **Dificultad de las modalidades 3D de CRUCE:** se copian las de `modes` (GENERAL NORMAL, TERCERA DIFÍCIL, PRIMERA MUY DIFÍCIL). Con el radar la PRIMERA de CRUCE podría ser más fácil que la de CULEBRA. Recomendación: dejar las de por defecto y revisarlas con partidas reales.
- **Tope de mezclas de antialias:** en CULEBRA la órbita LIBRE pasaba del 10 % con DPR 1; aquí no hay LIBRE, pero las 60 rayas de carril y las 120 matas añaden aristas finas. Recomendación: mantener el 10 % y, si no se cumple, quitar el contorno de las losetas de la acera.
- ¿El radar debería poder ocultarse? Este spec lo deja siempre visible en TERCERA, PRIMERA y vuelo. *(Decisión mía.)*

---

## Verificación

- Puntuaciones de prueba solo con el nombre `USUARIO-TEST`.
- MCP de Playwright (headless, solo `localhost:3000`, WebGL por software con `--use-angle=swiftshader --enable-unsafe-swiftshader`) o `playwright-core` con `/usr/bin/google-chrome` (el MCP no llega a `supabase.co`). El estado se fuerza con un parche temporal de prueba que no se commitea.
- Capturas en `.mcp-evidencias/specNN/`: cada cámara, la losa en sus tres estados, cada muerte, refugio ocupado, radar con un vehículo cerca, indicador hueco y macizo, monumento con fila destacada, "NO SE PUDO CARGAR", movimiento reducido, pantalla completa y móvil con el gamepad.
