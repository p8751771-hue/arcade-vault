# SPEC ?? — Skin 3D: ASTEROIDES (variante B)

> **Estado:** Borrador
> **Depende de:** SPEC 04, SPEC 07, SPEC 08, SPEC 09, SPEC 10, spec base (`specs/skin-3d/base/`)
> **Fecha:** 2026-12-01
> **Objetivo:** Convertir ASTEROIDES en un campo espacial low-poly vivo que se recorre con las cuatro cámaras del spec base (envoltura visible, ayudas para las rocas que llegan por la espalda, ranking en un monumento) y que reacciona a cada evento con esquirlas, explosiones, cinturón de escombros y cabina, sin cambiar ninguna regla, tecla ni puntuación.
> **Referencia visual:** [`diseno.md`](diseno.md), `specs/skin-3d/asteroides/assets/asteroides-3d-camaras.png`, `specs/skin-3d/asteroides/assets/asteroides-3d-modelos.png` y `specs/skin-3d/asteroides/assets/asteroides-3d-ranking.png`.

---

## Por qué existe este spec

La persona encontró poco inmersiva la propuesta anterior (una mesa inclinada con la cámara quieta). Esta variante aplica la dirección de diseño del spec base (`specs/skin-3d/base/`): un mundo 3D que se recorre, modelos low-poly con caras planas y aristas negras, cuatro cámaras y el ranking dentro del mundo.

ASTEROIDES es el juego más exigente para eso:

- **Los bordes envuelven** (lo que sale por un lado entra por el opuesto). En 2D eso no se ve; en una cámara que sigue a la nave, cruzar un borde haría saltar la cámara de un lado a otro del campo. Este spec muestra lo que hay al otro lado del borde (**franja de envoltura**) y mueve la cámara con la nave sin transición.
- **Las rocas llegan desde cualquier dirección.** En tercera y sobre todo en primera persona, las de detrás no se ven. Este spec añade un **radar de 8 sectores** a los indicadores del kit.
- **La nave es pequeña y puede estar dentro de una roca** mientras es invulnerable. La propuesta anterior tenía ese fallo: una roca con tapa tapaba la nave invulnerable. Aquí la silueta de la nave se dibuja **siempre encima** y una roca que se interpone entre la cámara y la nave pasa a **solo aristas**.

Es la variante B (inmersión completa) de `specs/skin-3d/asteroides/propuesta.md`: todo lo de la variante A (`spec-a.md`) más escenario, eventos y efectos, siempre en la paleta. Las piezas que solo existen en B van marcadas **(B)**. No se implementa hasta que el spec base esté `Implementado`.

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

- `lib/arcade/asteroides.ts`: `snapshot()` de solo lectura y `export` de los tipos `Rock`, `Ship`, `Bullet`, de `HUD`, `LARGE_R` y de `SHIP_OUTLINE` (los 4 puntos del contorno de la nave, que `traceShip` pasa a usar sin cambiar el dibujo). Reglas, `update`, `draw` y `resize` sin cambios.
- `lib/arcade/3d/asteroides.ts`: la escena `asteroides3d` (mundo, modelos, cámaras, ayudas, monumento, HUD).
- `lib/arcade/index.ts`: entrada `asteroides` en `ARCADE_SKINS_3D`.
- **(B)** Esquirlas al romper una roca, explosión de la nave con temblor de cámara, giro de las rocas, entrada de la oleada, estela de las balas, cinturón de escombros, marco de cabina en PRIMERA y anillo de proximidad en el suelo. Todo en la escena: el juego no emite eventos nuevos.

**Fuera de alcance (para specs futuros):**

- Sonido, partículas con transparencia, posprocesado (prohibidos por el spec base).
- Cambiar reglas, velocidades, puntos, teclas o el tamaño del campo.
- Separar el ranking por vista (pregunta abierta del spec base).
- Control táctil.

---

## Modelo de datos

### Estado de solo lectura (`lib/arcade/asteroides.ts`)

```ts
export interface Rock { x: number; y: number; r: number; pts: [number, number][]; vx: number; vy: number }
export interface Ship { x: number; y: number; a: number; vx: number; vy: number }
export interface Bullet { x: number; y: number; vx: number; vy: number; l: number }

/** Contorno de la nave apuntando a +x: nariz, ala, muesca, ala (el de `traceShip`). */
export const SHIP_OUTLINE: readonly (readonly [number, number])[] = [[14, 0], [-10, -9], [-6, 0], [-10, 9]];

/** Lo que devuelve `snapshot()`: un único objeto con getters, creado una vez. */
export interface AsteroidesState {
  readonly ship: Readonly<Ship>; // `ship` se reasigna al reaparecer: getter
  readonly rocks: readonly Readonly<Rock>[]; // `rocks` se reasigna en cada oleada: getter
  readonly bullets: readonly Readonly<Bullet>[];
  readonly invulnerable: number; // segundos (parpadeo igual que en 2D)
  readonly thrust: boolean; // g.keys.ArrowUp: la llama del 2D
  readonly turn: -1 | 0 | 1; // ArrowLeft / ArrowRight: alabeo de la nave
  readonly score: number;
  readonly lives: number;
  readonly level: number;
}
```

`snapshot()` no copia nada y no escribe nada. `g.W` / `g.H` llegan a la escena por `Scene3DContext.field`.

### Mundo (unidades del kit: 1 unidad = 1 px lógico, `z` hacia arriba)

| Pieza | Qué es | Cifras |
| --- | --- | --- |
| Escenario | El común del kit (`createStage`): suelo del campo `W × 480` `#6e8677`, pared baja de 16, suelo exterior con rejilla, 16 montañas a 1 100, cielo `#8aa293` | Sin cambios |
| **(B) Cinturón de escombros** | 20 rocas de decorado alrededor del campo, fuera de la franja | Icosaedros deformados (20 caras, achatados a 0,75 en `z`) de radio 18–58, a 700–950 del centro del campo y 40–200 de altura; material "oscuro" + aristas. Giran alrededor del centro del campo a una vuelta cada 240 s. Es decorado: paso (3) de la rebaja *(Decisión mía)* |
| **Plano de vuelo** | Altura del centro de nave, rocas y balas | `z = 48`. La roca grande va de `z = 24` a `72`: nada jugable toca la pared baja (16) *(Decisión mía)* |
| **Sombras** | El contorno 2D de cada figura, proyectado en el suelo | `z = 1`. Rocas: polígono `pts` relleno `#2f3b34`. Nave: `SHIP_OUTLINE` relleno `#000000`. Sin balas. Recortadas como las figuras |
| **Franja de envoltura** | Lo que hay al otro lado de cada borde, a su lado | 160 de ancho alrededor del campo. Suelo `#6e8677` (z 0,2) rayado en diagonal con líneas `#2f3b34` de 1 px cada 24, borde exterior negro discontinuo (8/6). Solo en TERCERA y PRIMERA *(Decisión mía)* |
| **Copias de envoltura** | La misma roca (o bala) desplazada `±W` / `±H` | Se dibujan las copias cuyo centro cae dentro de la franja más su radio. Mismo modelo y sombra que la original (no son figuras nuevas: es la misma vista por el otro lado). Solo en TERCERA y PRIMERA |
| **Recorte** | Planos de recorte del kit en las figuras jugables y sus sombras | GENERAL y LIBRE: en los bordes del campo (como el 2D). TERCERA y PRIMERA: en el borde exterior de la franja (`-160`, `W + 160`, `-160`, `480 + 160`). Se cambia la constante de los 4 `Plane` al cambiar de cámara (sin crear objetos) |
| **Monumento** | `createRankingBoard(ctx, anchor, edges, renderer)` del kit | `anchor = { x: W/2, y: -600, facingDeg }` en coordenadas lógicas: lejos, detrás del borde de arriba, de cara al campo. Fuera del campo y de la franja (el borde más cercano de la peana queda en `y = -450`). En `fieldResize` se recoloca en `x = W/2` *(Decisión mía: a -340 tapaba el cielo y el HUD en TERCERA)* |

Las coordenadas lógicas pasan a la escena con la regla del kit (`y` invertida). En este spec, "arriba" y "abajo" son los del 2D.

### Modelos low-poly

Todos con el material por caras del kit (`createFacetMaterial`) y aristas negras de 2 px (`createEdges`, umbral 20°).

| Objeto | Forma | Caras | Tamaño (unidades) | Material | Aristas |
| --- | --- | --- | --- | --- | --- |
| **Nave** | Dardo: su "ecuador" (`z = 0` local) es `SHIP_OUTLINE`; lomo `(-3, 0, +6)` y quilla `(-3, 0, -3)` | 8 triángulos (4 arriba, 4 abajo) | 24 de largo × 18 de ancho × 9 de alto | "oscuro" (arriba `#2f3b34`, lados `#0e1511` / `#000000`) | 2 px + **silueta** (abajo) |
| **Silueta de la nave** | Los 4 lados de `SHIP_OUTLINE` a `z = 48` | 4 segmentos | la de la nave | `LineMaterial` negro 2 px, `depthTest: false`, `renderOrder` 10 | — |
| **Llama** | Pirámide de base triangular en la muesca (`(-6, ±4, 0)`, `(-6, 0, 3)`) y punta en `(-6 - largo, 0, 0)` | 4 triángulos | largo 8–14 (aleatorio por cuadro, como el 2D); 11 fijo con movimiento reducido | "oscuro" | 2 px |
| **Roca** (r 40 / 20 / 10) | Bipirámide facetada sobre su contorno: ecuador = los `n` puntos de `pts` (8–11); anillo alto y bajo a 0,55 de cada radio y `±0,42 × |p|` de altura; vértice arriba y abajo a `±0,6 r`, desplazado hasta `±0,15 r` en horizontal (derivado de `pts`, sin aleatorio nuevo) | `6n` = 48–66 triángulos | ancho el del 2D (0,75–1,15 r); alto 48 / 24 / 12 | "claro" (`#8aa293` / `#748c7d` / `#2f3b34`) | 2 px |
| **Bala** | Octaedro | 8 triángulos | radio 3 (el cuadrado 4×4 del 2D) | "oscuro", `depthTest: false` (siempre encima) | 2 px |
| **(B) Estela de bala** | 2 octaedros detrás de cada bala, a 8 y 16 en sentido contrario a su velocidad | 8 triángulos cada uno | radio 2 y 1,2 | "oscuro", sin aristas | — |
| **(B) Esquirla** | Tetraedro irregular | 4 triángulos | lado `r/4` de la roca rota | "claro" | 2 px |
| **(B) Pieza de la nave** | Las 4 caras de arriba de la nave, sueltas | 1 triángulo cada una | las de la nave | "oscuro" | 2 px |
| **(B) Marco de cabina** | Dos montantes en V y un salpicadero facetado, pegados a la cámara de PRIMERA (a 2–6 de distancia) | 24 triángulos | ocupa como mucho el 18 % de abajo de la pantalla y nunca el centro | "oscuro" | 2 px |
| **(B) Anillo de proximidad** | Octógono de radio 120 en el suelo (`z = 1,5`) centrado en la sombra de la nave, 8 tramos | 8 segmentos | radio 120 | tramo con roca cerca: negro 3 px; sin roca: `#2f3b34` 1 px | — |

- **(B)** Las rocas giran alrededor de su eje vertical a `0,3 + 0,6 × frac(|pts[0][0] × 7,13 + pts[0][1] × 3,71|)` rad/s, con el signo de `vx` (estable por roca, sin estado nuevo); su sombra gira con ellas. La colisión (círculos) no cambia. Sin giro con movimiento reducido: entonces cada roca vista desde arriba es exactamente su contorno 2D.
- Las figuras se distinguen por forma (dardo, poliedro irregular de tres tamaños, octaedro) y aristas negras, nunca por color.

**Cómo se dibujan sin crear nada por cuadro** *(Decisión mía)*:

- Rocas: una sola `BufferGeometry` dinámica con capacidad para `max(160, 6 × rocas de la oleada)` rocas × 66 triángulos (más copias); cada cuadro se reescriben sus posiciones en el `Float32Array` y se ajusta `drawRange`. Las aristas de las rocas, en un `LineSegmentsGeometry` preasignado que se actualiza en sitio, y las de las rocas "solo aristas" en otro con `LineMaterial` discontinuo (1,5 px, 5/4). Las sombras, en otra geometría dinámica. La capacidad solo se amplía al empezar una oleada que no cabe (una asignación por oleada, nunca por cuadro).
- Balas: `InstancedMesh` de 5 + copias (capacidad 20); **(B)** estelas en otro `InstancedMesh` de 40.
- **(B)** Esquirlas: `createPool(60, …)` (10 roturas a la vez); si se agota, la rotura nueva no tiene esquirlas. Piezas de la nave: 4 mallas fijas.
- **(B)** Detección de eventos sin tocar el juego: la escena guarda las referencias de las rocas del cuadro anterior en un array preasignado; una roca que ya no está y no es de una oleada nueva (el nivel no cambió) se ha roto → esquirlas en su última posición. `lives` que baja → explosión de la nave en su última posición. Un `level` que sube → entrada de la oleada.
- Nave, llama y silueta: mallas fijas que se mueven.

### Cámaras

Las cuatro del spec base, en el orden de C: GENERAL → TERCERA → PRIMERA → LIBRE. `CameraTarget` = `{ x: ship.x, y: ship.y, z: 48, heading: ship.a, alive: lives > 0 }`.

| Cámara | Rótulo | Posición y mirada | FOV | Movimiento | Qué ve | Ayudas |
| --- | --- | --- | --- | --- | --- | --- |
| General | GENERAL | La del kit: inclinada 30° desde la vertical, mirando desde el borde de abajo, distancia mínima que encuadra las 4 esquinas a `z = 72` con 8 px | 40° | quieta | todo el campo; recorte en los bordes, como el 2D | ninguna |
| Tercera persona | TERCERA | 110 detrás de la nave y 70 por encima del plano de vuelo (`z = 118`); mira a 120 por delante, a `z = 48` (`back 110, up 70, ahead 120`) | 65° | sigue posición y giro de la nariz (`ship.a`), amortiguado 0,15 s del kit | la nave y lo que tiene delante; ve por encima de las rocas (la más alta llega a 72) | silueta, rocas solo aristas, indicadores, radar, franja |
| Primera persona | PRIMERA | Desde la cabina: 4 por delante del centro de la nave y 5 sobre el plano de vuelo; mira hacia la nariz, 6° hacia abajo. `near` 1 | 80° | giro amortiguado 0,1 s del kit | lo que tiene delante; la nave, su silueta y la llama se ocultan; **(B)** marco de cabina abajo | mira, indicadores, radar, franja |
| Libre | LIBRE | La del kit: órbita alrededor del centro del campo con el ratón (izquierdo gira, rueda acerca, 150–1 600, polar 5°–85°) | 50° | la mueve la persona | todo el escenario y el monumento; recorte en los bordes | silueta, rocas solo aristas, radar |
| *(Ranking)* | — | Ojo en `(W/2 + 60, 0, 210)` lógico (sobre el borde de arriba), mira a `(W/2, -600, 190)` | 45° | viaje de 1,2 s del kit al terminar | el monumento de frente | — |

- **Cruzar un borde en TERCERA y PRIMERA.** Cuando la nave envuelve (su `x` o `y` salta más de `W/2` o `240` en un cuadro), la cámara se desplaza **el mismo salto en el mismo cuadro**, con su pose amortiguada incluida, sin transición: lo cercano se ve igual porque la franja de envoltura ya enseñaba ese lado. Lo lejano (montañas, monumento) cambia de golpe. Necesita `rig.shift(dx, dy)` en el kit (ver "Preguntas abiertas"). *(Decisión mía.)*
- **Reaparición** (vida perdida) y **cambio de oleada**: la nave vuelve al centro apuntando arriba; la cámara usa el amortiguado normal del kit (0,15 s), sin corte.
- **Campo panorámico (spec 09).** El FOV es vertical y fijo: con el campo ancho y el canvas 16:9, TERCERA y PRIMERA ven más a los lados; la GENERAL recalcula su distancia (lo hace el kit); la franja sigue siendo de 160; el monumento va a `x = W/2`. Al cambiar de ancho, la nave es invulnerable 1,5 s como en 2D (lo hace el juego).
- **Pausa:** `render(0)`: nada se mueve salvo la LIBRE; la llama conserva su largo.

### Ayudas de visión

Ninguna cambia una regla ni una colisión.

| Ayuda | Dónde | Regla |
| --- | --- | --- |
| **Silueta de la nave** | TERCERA, LIBRE (en GENERAL también, es la misma malla) | El contorno 2D de la nave, negro 2 px, siempre encima de todo (`depthTest: false`). Parpadea con la nave mientras es invulnerable |
| **Rocas que tapan la nave → solo aristas** | TERCERA y LIBRE | Cada cuadro, para cada roca: si la distancia de su centro al segmento cámara → nave es menor que `0,6 r + 6` y el punto más cercano está entre el 5 % y el 100 % del segmento, la roca se dibuja sin caras, solo con sus aristas discontinuas (1,5 px). Se calcula con vectores de la escena, sin asignar |
| **Sombras** | todas | El contorno 2D en el suelo: la posición real en el plano del juego, desde cualquier ángulo |
| **Indicadores del kit** | TERCERA y PRIMERA | `createOffscreenMarkers(hud, 8)`: las 8 rocas fuera de cuadro con menor distancia al borde de la roca (`dist − r`), usando la **copia más cercana** (desplazamiento toroidal: `dx − W·round(dx/W)`, igual en `y`). Contorno de 3 px a menos de 120 |
| **Radar de proximidad** | TERCERA, PRIMERA y LIBRE | HUD abajo a la izquierda: octógono de 56 px lógicos (radio 28) a 12 del borde, 8 sectores de 45°; el de arriba es hacia donde apunta la nave. Un sector se rellena de `#000000` si una roca (copia más cercana) tiene `dist − r < 120` en su dirección. Placa `#6e8677` y la nave en el centro (contorno negro). Es lo que avisa de **las rocas que llegan por la espalda** *(Decisión mía)* |
| **Mira** | PRIMERA | Cruz negra de 4 trazos de 8 px lógicos con hueco de 4 en el centro de la pantalla |
| **Franja de envoltura** | TERCERA y PRIMERA | ver "Mundo" |
| **(B) Anillo de proximidad** | TERCERA y LIBRE | El radar dibujado en el suelo alrededor de la sombra de la nave (mismos sectores y misma regla de 120), para no tener que mirar el HUD |

En GENERAL no hay radar ni indicadores (lo ve todo, como el 2D). La GENERAL sigue a una tecla.

### HUD

El del kit (`hud.ts`) con los mismos valores y posiciones que el HUD 2D (`HUD` exportado): puntuación (`toLocaleString("de-DE")`) a `(12, 22)` y "NIVEL n" alineado a la derecha a `W − 12`, Press Start 2P de 12 px; una nave (contorno `SHIP_OUTLINE` × 0,6 apuntando arriba, 1,5 px) por vida en `y = 44`, cada 18. Texto y trazos negros sobre placa `#6e8677` (5,34:1). Más el rótulo de cámara del kit, el radar y la mira de la tabla anterior. El HUD de React no cambia.

### Animaciones

| Animación | Normal | Con `prefers-reduced-motion: reduce` |
| --- | --- | --- |
| Parpadeo de la nave invulnerable | regla del 2D: oculta si `floor(invulnerable × 8) % 2 === 1` (nave, silueta y sombra) | igual (es información del juego) |
| Llama | visible con `thrust`; largo 8–14 aleatorio por cuadro (como el 2D) | largo fijo 11 |
| Alabeo de la nave | 18° hacia el lado del giro mientras `turn ≠ 0`, entra y sale en 0,12 s | sin alabeo |
| Cámaras | transiciones, seguimiento y viaje al monumento del kit | las del kit (instantáneas, sin amortiguado) |
| Cruce de borde | desplazamiento de la cámara en el mismo cuadro | igual |
| **(B)** Giro de las rocas | 0,3–0,9 rad/s en `z` | sin giro |
| **(B)** Esquirlas | 6 por roca rota, salen del centro en 6 direcciones (cada 60°, ±15° en `z`) a 80–140 u/s, giran 6 rad/s y desaparecen a los 0,5 s; recortadas como las figuras | ninguna (la roca desaparece como en 2D) |
| **(B)** Nave perdida | las 4 piezas se separan desde la última posición a 60 u/s girando y desaparecen a los 0,8 s; la nave nueva ya está en el centro (regla del juego) | ninguna |
| **(B)** Temblor de cámara | al perder una vida, en TERCERA y PRIMERA: desplazamiento de amplitud 4 que decae en 0,25 s | ninguno |
| **(B)** Entrada de oleada | las rocas nuevas bajan de `z = 208` a `48` en 0,6 s (`easeOut`); sus sombras ya están en su sitio real; la nave es invulnerable 1,5 s (regla del juego) | aparecen en su sitio |
| **(B)** Estela de bala | 2 octaedros detrás de cada bala | sin estela |
| **(B)** Cinturón de escombros | una vuelta cada 240 s | quieto |
| **(B)** Marco de cabina | fijo a la cámara | igual (es estático) |

Rebaja de rendimiento del kit: el paso (3) quita las montañas, el rayado de la franja, **(B)** el cinturón y el anillo (el suelo de la franja y las copias se quedan: son información); el paso (4) quita el alabeo, el parpadeo aleatorio de la llama (largo 11) y **(B)** giro, esquirlas, piezas, temblor, entrada de oleada y estelas.

---

## Plan de implementación

Requisito: spec base `Implementado`. Cada paso pasa `source ~/.nvm/nvm.sh && nvm use >/dev/null && npx tsc --noEmit` y `npx eslint` de los archivos tocados, y se guarda en un commit `spec-NN-step-MM`. Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`.

1. **Estado del juego.** En `asteroides.ts`: `export` de `Rock`, `Ship`, `Bullet`, `HUD`, `LARGE_R`, `SHIP_OUTLINE` (y `traceShip` lo usa), y `snapshot()` con getters. Manual: ASTEROIDES se juega igual en 2D (mismo dibujo, mismas teclas).
2. **Escena mínima.** `lib/arcade/3d/asteroides.ts` con escenario del kit, nave (modelo, silueta, sombra, llama), cámaras GENERAL y LIBRE, HUD; entrada en `ARCADE_SKINS_3D`. Manual: "VISTA 3D" aparece en ASTEROIDES y la nave responde a las teclas.
3. **Rocas y balas.** Geometrías dinámicas, sombras, octaedros, recorte en los bordes. Manual: con la GENERAL, las rocas se recortan al cruzar un borde como en 2D.
4. **TERCERA, PRIMERA y envoltura.** Las dos cámaras con sus cifras, franja de envoltura, copias, recorte en la franja y `rig.shift` al envolver. Manual: cruzar los cuatro bordes en TERCERA sin barrido de cámara.
5. **Ayudas.** Rocas solo aristas, indicadores con distancia toroidal, radar, mira. Manual: una roca detrás de la nave enciende el sector de abajo del radar y tiene indicador en PRIMERA.
6. **Monumento y campo ancho.** Ancla, pose de ranking, recolocación en `fieldResize`. Manual: fin de partida → viaje al monumento; pantalla completa a 1280×720.
7. **Animaciones, movimiento reducido y rebaja.** Alabeo, llama, parpadeo; versión reducida; pasos (3) y (4) de la rebaja.
8. **(B) Decorado y eventos.** Cinturón de escombros, giro de las rocas, estelas, detección de eventos, esquirlas, piezas de la nave, temblor, entrada de oleada; versión reducida. Manual: romper una roca de cada tamaño y perder una vida en TERCERA.
9. **(B) Cabina y anillo.** Marco de cabina en PRIMERA, anillo de proximidad en el suelo.
10. **Verificación final** (ver abajo) y `.claude/rules/juegos.md`: una línea sobre `snapshot()` de ASTEROIDES y `SHIP_OUTLINE`.

---

## Criterios de aceptación

**Mismo juego**

- [ ] ASTEROIDES se juega igual en 2D que antes del spec: dibujo, teclas, puntos, vidas, nivel, pausa, ayuda, imán, pantalla completa y modal.
- [ ] Cambiar de vista o de cámara a mitad de partida no cambia puntuación, vidas, nivel ni posiciones (HUD de React y estado antes y después del cambio) y no reinicia.
- [ ] Las teclas del juego son las mismas en 2D y 3D (flechas / W A S D y Espacio); V y C son del spec base.
- [ ] `snapshot()` no escribe en el estado (revisión de código: solo getters).

**Mundo, modelos y cámaras**

- [ ] Nave, rocas de tres tamaños y balas son los modelos de la tabla, con caras en los tonos del kit y aristas negras; desde arriba (LIBRE a 85°, con movimiento reducido para que no giren) cada roca coincide con su contorno 2D.
- [ ] Los sectores TERCERA, PRIMERA y GENERAL del menú radial (SPEC 17) cambian de cámara y el modo libre vuela por el escenario con las cifras de la tabla.
- [ ] La GENERAL enseña las cuatro esquinas del campo en ventana (480) y en pantalla completa (853) a 1280×720.
- [ ] En TERCERA y PRIMERA se ve la franja de envoltura con las copias de lo que hay al otro lado; en GENERAL y LIBRE no.
- [ ] Al cruzar cada uno de los cuatro bordes en TERCERA y PRIMERA, la cámara no barre el campo (dos capturas consecutivas muestran la nave en el mismo sitio de la pantalla).
- [ ] En PRIMERA no se ven la nave ni la llama, y se ve la mira.

**Ayudas**

- [ ] Con la nave invulnerable dentro de una roca grande, en TERCERA se ve su silueta y la roca pasa a solo aristas (el caso del fallo anterior).
- [ ] Una roca a menos de 120 detrás de la nave rellena el sector de abajo del radar y tiene indicador de 3 px en PRIMERA.
- [ ] Una roca justo al otro lado de un borde cuenta en el radar y en los indicadores por el camino corto.
- [ ] En GENERAL no hay radar ni indicadores.

**Variante B**

- [ ] Al romper una roca salen 6 esquirlas que desaparecen en 0,5 s; al perder una vida la nave se rompe en 4 piezas y la cámara tiembla 0,25 s en TERCERA y PRIMERA.
- [ ] Las rocas giran; al empezar una oleada bajan en 0,6 s con su sombra ya en su sitio.
- [ ] El cinturón de escombros rodea el escenario fuera de la franja y no tapa nunca una figura jugable en GENERAL.
- [ ] En PRIMERA el marco de cabina no tapa el centro ni más del 18 % de abajo.
- [ ] Con `prefers-reduced-motion: reduce` no hay giro, esquirlas, piezas, temblor, entrada de oleada, estelas ni movimiento del cinturón.
- [ ] Las esquirlas y piezas no asignan memoria por cuadro (pool de 60) y no cambian ninguna colisión.

**Ranking, ciclo de vida y marca**

- [ ] El monumento está detrás del borde de arriba, fuera del campo y de la franja, con el top 10 real de `asteroides` (mismo que `/salon-de-la-fama`) o "NO SE PUDO CARGAR" con la petición bloqueada; al terminar la cámara viaja a él y, tras guardar con `USUARIO-TEST`, la fila nueva sale invertida.
- [ ] P, menú, ayuda, imán (no en LIBRE), F con cambio de ancho y reinicio funcionan igual en 3D; tras 10 cambios 2D ↔ 3D y 5 reinicios queda como mucho un contexto WebGL.
- [ ] ≥ 55 fps de media en 10 s a 1280×720 en las cuatro cámaras, en el nivel 1 y con 40 rocas (nivel 5 en pantalla completa), con el cinturón y rompiendo rocas.
- [ ] Todos los píxeles del canvas 3D, salvo el antialias (≤ 3 %), son uno de los seis tonos del kit en las cuatro cámaras.
- [ ] Con `prefers-reduced-motion: reduce` empieza en GENERAL, sin alabeo y con la llama de largo fijo; la nave sigue parpadeando.

**Calidad**

- [ ] `npx tsc --noEmit`, `npx eslint` y `next build` sin errores; `grep` de los colores prohibidos de `CLAUDE.md` en `lib/arcade/3d/` vacío; `engine.ts` y `play-screen.tsx` no nombran ASTEROIDES.

---

## Decisiones tomadas y descartadas

- **Sí:** plano de vuelo a 48 con sombras en el suelo. *(Decisión mía.)* Da volumen y lugar sin que nada toque la pared baja, y la sombra devuelve la lectura exacta del 2D. **No:** figuras apoyadas en el suelo (atravesarían la pared al envolver).
- **Sí:** el contorno 2D es el ecuador de cada modelo. *(Decisión mía.)* Lo que se ve desde arriba es el juego de siempre; la colisión (círculos) no cambia.
- **Sí:** franja de envoltura de 160 con copias, solo en TERCERA y PRIMERA, y desplazamiento de cámara en el mismo cuadro. *(Decisión mía.)* Es la forma de que la envoltura se vea en 3D sin que la cámara cruce el campo. **No:** mosaico 3×3 completo (9 veces la geometría y un campo repetido hasta el horizonte); **no:** dejar que la cámara barra el campo en 0,15 s (marea y engaña).
- **Sí:** silueta siempre encima + roca solo aristas + sombra negra. Corrige el fallo de la propuesta anterior (roca tapando la nave invulnerable).
- **Sí:** radar de 8 sectores además de los indicadores. *(Decisión mía.)* Los indicadores dicen dónde; el radar dice qué está cerca alrededor, también detrás, de un vistazo.
- **Sí:** TERCERA gira con la nariz (no con la velocidad). *(Decisión mía.)* En ASTEROIDES se apunta con la nariz; la cámara mira hacia donde se dispara.
- **Sí:** nave en material "oscuro" y rocas "claro". *(Decisión mía.)* La figura más importante destaca sobre el suelo y las rocas; la lectura sigue siendo por forma.
- **Sí:** monumento en `y = -600`, lejos. *(Decisión mía.)* A `-340` ocupaba media pantalla en TERCERA.
- **Sí (B):** efectos calculados en la escena comparando el estado entre cuadros. *(Decisión mía.)* El juego no cambia ni emite eventos.
- **Sí (B):** temblor solo en TERCERA y PRIMERA, nunca en GENERAL ni en LIBRE. *(Decisión mía.)* La GENERAL es la cámara de recuperar la visión.
- **Sí (B):** esquirlas "claro" (como la roca) y piezas "oscuro" (como la nave): se sabe qué se ha roto sin color.
- **No:** esquirlas o explosiones con brillo, transparencia o color (prohibidos por la marca).

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Marea con TERCERA y PRIMERA (la nave gira a 4,2 rad/s) | Amortiguado del kit; GENERAL a una tecla; inicial GENERAL con movimiento reducido. |
| Rocas por la espalda en PRIMERA | Radar e indicadores; la ayuda "?" no cambia (las reglas son las mismas). |
| El salto de montañas y monumento al envolver se nota | Están lejos; lo cercano no cambia. Alternativa en "Preguntas abiertas". |
| **(B)** Demasiado movimiento en pantalla (giros, esquirlas, temblor) | Todo decorativo cae en los pasos (3) y (4) de la rebaja y desaparece con movimiento reducido. |
| **(B)** Una esquirla se confunde con una roca pequeña | Tetraedros de 4 caras, menores que la roca pequeña (lado ≤ 10), sin sombra y solo 0,5 s. |
| Muchas rocas en niveles altos con campo ancho | Geometría dinámica única, capacidad por oleada, ≤ 66 triángulos por roca (160 rocas ≈ 10 600 triángulos). |
| `LineSegmentsGeometry` no se puede actualizar en sitio en 0.187 | Paso 3 lo comprueba; si no, aristas de las rocas con `LineSegments` de 1 px (la rebaja (2) del kit). |
| Jugar en 3D es más difícil y comparte ranking | Pregunta abierta del spec base. |

---

## Preguntas abiertas

- **`rig.shift(dx, dy)` en el kit de cámaras.** El spec base no tiene forma de mover la cámara sin transición ni amortiguado. **Recomendación:** añadir al spec base `rig.shift(dx, dy)` ("desplaza la pose actual y la amortiguada, sin transición"), antes de aprobarlo. Si no se añade, la escena de ASTEROIDES necesita su propia cámara para TERCERA y PRIMERA.
- ¿Que las montañas y el monumento no salten al envolver? Se podría mover el horizonte con la cámara (como un fondo lejano). Se propone no hacerlo en A: el horizonte es del kit y es común.
- ¿Radar también en GENERAL? Se propone que no (lo ve todo, como el 2D).
- Equidad del ranking 2D / 3D: la del spec base.

---

## Verificación

- Navegador con `next dev`: `/juegos/asteroides/jugar`, Playwright (MCP o `playwright-core` con `/usr/bin/google-chrome`, ver `.claude/rules/juegos.md`). Capturas de cada cámara, del cruce de los cuatro bordes en TERCERA, del radar con una roca detrás, de la nave invulnerable dentro de una roca y del monumento en ventana y pantalla completa, en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`.
- Misma partida: leer el HUD de React y los valores del `snapshot` antes y después de pulsar V y C.
- Ranking: guardar con el nombre `USUARIO-TEST` (y solo ese) y comprobar la fila invertida; bloquear Supabase con `page.route` para "NO SE PUDO CARGAR".
- Paleta: contar los píxeles del canvas 3D (`preserveDrawingBuffer`) por tono en las cuatro cámaras.
- No usar `addInitScript` sobre `Math.random` con los botones (rompe React en `next dev`).
