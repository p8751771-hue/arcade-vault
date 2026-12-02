# SPEC ?? — Skin 3D: LADRILLOS (variante B)

> **Estado:** Borrador
> **Depende de:** SPEC 04, SPEC 07, SPEC 08, SPEC 09, SPEC 10, SPEC 13, spec base (`specs/skin-3d/base/`)
> **Fecha:** 2026-12-01
> **Objetivo:** Convertir LADRILLOS en un patio amurallado low-poly vivo, que reacciona a cada golpe, vida y nivel, y que se recorre con las cuatro cámaras del spec base, con el ranking en un monumento junto a la muralla, la pala siempre bajo el ratón y las mismas reglas que en 2D.
> **Referencia visual:** [`diseno.md`](diseno.md), `specs/skin-3d/ladrillos/assets/ladrillos-3d-camaras.png`, `specs/skin-3d/ladrillos/assets/ladrillos-3d-modelos.png` y `specs/skin-3d/ladrillos/assets/ladrillos-3d-ranking.png`.

---

## Por qué existe este spec

La persona pidió que cada juego tenga una versión 3D inmersiva: un espacio que se recorre, figuras low-poly con volumen, cuatro cámaras y el ranking dentro del mundo. El spec base (`specs/skin-3d/base/`) pone el mecanismo común (vista, cámaras, kit low-poly, monumento, HUD, indicadores); este spec decide qué es LADRILLOS en ese mundo.

LADRILLOS es el caso más delicado porque **se juega con el ratón** (`usesPointer`, spec 13): con una cámara en perspectiva, y más si la cámara sigue a la pala, la regla lineal del motor ya no deja la pala bajo el puntero. Este spec da a cada cámara su propio `unproject` y lo comprueba con un criterio medible.

**La skin 3D es solo una vista.** `update`, la puntuación, las vidas, el nivel, la velocidad de la bola, el campo de 480 × 480 (LADRILLOS no implementa `resize`, spec 13) y los controles (← → / A D, ratón, Espacio, ↑ y clic) son los del spec 13. Las colisiones siguen siendo las del plano 2D: la altura (`z`) de cada figura es decorativa. La escena lee el estado y nunca lo modifica.

Variante B, **inmersión completa**: todo lo de la variante A (mundo, modelos, cuatro cámaras, ayudas básicas y monumento) más decorado que reacciona al juego (montón de escombros, palas de repuesto, anillos de nivel), una animación para cada evento, un sonar de proximidad y efectos de cámara, siempre en la paleta. La variante A (`spec-a.md`) es solo el núcleo; la comparación está en `propuesta.md`.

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

- `lib/arcade/ladrillos.ts`: `snapshot()` de solo lectura y `export` de las constantes que la escena necesita. Las reglas y el dibujo 2D no cambian.
- `lib/arcade/3d/ladrillos.ts`: la escena `ladrillos3d: Scene3DFactory` (mundo, modelos, cámaras, `unproject` por cámara, ayudas, HUD, monumento).
- `lib/arcade/3d/ladrillos-fx.ts`: decorado reactivo, animaciones, sonar y efectos de cámara de la variante B (separado para que la escena principal sea la de A y la rebaja pueda apagarlo entero).
- `lib/arcade/index.ts`: entrada `ladrillos` en `ARCADE_SKINS_3D` con `import()`.
- `.claude/rules/juegos.md`: una línea con el `unproject` de LADRILLOS por cámara.

**Fuera de alcance (para specs futuros):**

- Partículas que no sean tetraedros, efectos de luz, posprocesado o cualquier tono fuera de la paleta.
- Decorado de ciudad más allá de la muralla (casas, calles): el horizonte común basta.
- Control táctil (sigue sin conectar, spec 13) y bloqueo del puntero (`pointerLock`).
- Cambiar cualquier regla, velocidad, tamaño de colisión o tecla del spec 13, o el campo panorámico (LADRILLOS sigue cuadrado).
- Separar el ranking por vista o por cámara (cambio de esquema; ver "Preguntas abiertas").
- Sonido.

---

## Modelo de datos

### `snapshot()` (`lib/arcade/ladrillos.ts`)

Objeto vivo creado una vez por partida: getters sobre las variables del cierre, sin copias por cuadro.

```ts
export interface LadrillosBrickView {
  readonly x: number; // esquina superior izquierda del hueco de 44 × 18
  readonly y: number;
  readonly row: number; // 0 = arriba (fondo del patio)
  readonly points: number;
}

export interface LadrillosView {
  readonly paddleX: number; // px, centro de la pala
  readonly ballX: number;
  readonly ballY: number;
  readonly ballVX: number;
  readonly ballVY: number;
  readonly stuck: boolean; // bola pegada a la pala
  /** El array vivo del juego (se sustituye entero al subir de nivel). Solo lectura. */
  readonly bricks: readonly LadrillosBrickView[];
  readonly score: number;
  readonly lives: number;
  readonly level: number;
}

/** Constantes que ya existen en el archivo, ahora exportadas (mismos valores). */
export const LADRILLOS_DIMS: {
  readonly ROWS: 6; readonly COLS: 10;
  readonly BRICK_W: 44; readonly BRICK_H: 18; readonly BRICK_X0: 20; readonly BRICK_Y0: 56; readonly BRICK_GAP_Y: 4;
  readonly PADDLE_W: 84; readonly PADDLE_H: 12; readonly PADDLE_BOTTOM: 34; // pala en y = H − 34
  readonly BALL_R: 6;
};
export const LADRILLOS_HUD: typeof HUD; // margin 12, textY 22, fontPx 12, lifeY 32, lifeW 24, lifeH 6, lifeStep 32, hintPx 10, hintY 410
export const LAUNCH_HINT: string; // "ESPACIO O CLIC PARA LANZAR"
```

La escena tipa `ctx.state` como `LadrillosView`. El hueco de cada ladrillo se identifica por `slot = row × 10 + round((x − 20) / 44)` (0..59).

### Mundo (unidades del spec base: 1 unidad = 1 px lógico, `z` hacia arriba)

El campo de 480 × 480 es el **patio** de una fortaleza: el muro de ladrillos se levanta dentro del patio, contra la muralla del fondo, y la pala defiende la entrada del patio, sobre el foso. Sustituye a la pared baja del escenario común (`createStage`) en los cuatro lados; el resto del escenario común (suelo del campo, suelo exterior con rejilla, horizonte de 16 montañas, cielo) se queda.

| Pieza | Dónde (coordenadas lógicas) | Forma y tamaño | Tono | ¿Decorado rebajable? |
| --- | --- | --- | --- | --- |
| Muralla (norte) | `x ∈ [−12, W + 12]`, `y ∈ [−40, 0]` | 9 prismas de 56 de largo (el último, 56), 96 de alto | "claro" + aristas | no |
| Almenas | sobre la muralla, `x = 6 + 32 i` (i = 0..15) | cajas 16 × 40 × 16, `z` 96 → 112 | "claro" + aristas | sí |
| Torres | centros (−20, −20) y (W + 20, −20) | prisma octogonal r 30, 150 de alto + tejado piramidal de 8 caras hasta z 196 | cuerpo "claro", tejado "oscuro" | sí |
| Muros laterales | `x ∈ [−12, 0]` y `[W, W + 12]`, `y ∈ [0, H]` | 6 prismas de 80 por lado, 28 de alto | "claro" + aristas | no |
| Pilastras | centros (−10, y) y (W + 10, y), y = 80, 160, 240, 320, 400 | caja 20 × 20 × 48 + pirámide de 4 caras hasta z 60 | caja "claro", remate "oscuro" | sí |
| Foso (sur) | `x ∈ [−12, W + 12]`, `y ∈ [H, H + 48]` | zanja de 24 de hondo: fondo y dos paredes | fondo `#2f3b34`, paredes `#0e1511`, aristas | no |
| Monumento | ancla (W + 220, −120) = (700, −120), `facingDeg` 140 | `createRankingBoard` del kit | el del kit | no |

- La muralla y los muros laterales coinciden con las paredes donde rebota la bola en 2D (arriba, izquierda y derecha); el foso, con el lado abierto por donde se pierde. Ninguna pieza cambia una regla: la bola rebota en `x = 6`, `x = W − 6` e `y = 6` como en 2D.
- `facingDeg` usa la misma convención que `heading` (0 = hacia +x lógico, sentido lógico): 140° apunta al centro del campo. El monumento queda fuera del encuadre de la cámara general, a la derecha del fondo, y no tapa ninguna figura. *(Decisión mía.)*
- "Rebajable" es el escalón (3) de `perf.ts` del spec base.

### Modelos low-poly de las figuras

Todas con el material por caras del kit (`createFacetMaterial`) y aristas negras de 2 px (`createEdges`), con los planos de recorte del campo. Tamaños en planta = los del dibujo 2D; la altura es decorativa.

| Figura | Forma | Triángulos | Planta (x × y) | Altura (`z`) | Tono | Cómo se distingue sin color |
| --- | --- | --- | --- | --- | --- | --- |
| **Sillar** (filas 0–1, 60 y 50 puntos) | caja | 12 | 42 × 16, centrada en su hueco de 44 × 18 | fila 0: 22, fila 1: 20 | "oscuro" (`#2f3b34` / `#0e1511` / `#000000`) | bloque macizo negro, como el relleno `#000` del 2D |
| **Biselado** (filas 2–3, 40 y 30 puntos) | prisma octogonal: el rectángulo con las 4 esquinas en chaflán de 4 | 28 | 42 × 16 | fila 2: 18, fila 3: 16 | "claro" | claro y con las esquinas cortadas (2D: relleno `#2f3b34`) |
| **Marco** (filas 4–5, 20 y 10 puntos) | 4 barras de 4 de grueso (2 de 42 × 4 y 2 de 4 × 8) | 48 | 42 × 16 por fuera | fila 4: 14, fila 5: 12 | "claro" | hueco: por dentro se ve el suelo (2D: solo contorno) |
| **Pala "trineo"** | cuerpo: hexágono en planta (chaflán 6 en cada punta) extruido; cabina: pirámide de 4 caras | 20 + 6 | cuerpo 84 × 12; cabina 24 × 8 | cuerpo 0 → 12; cabina 12 → 20 | cuerpo "oscuro", cabina "claro" | negra y alargada como en 2D; la cabina marca su centro |
| **Bola** | icosaedro (detalle 0) | 20 | radio 6 | centro a z = 8 | "claro" | gema facetada clara con aristas negras, distinta de los sillares negros |
| **Sombra de la bola** | octógono plano bajo la bola | 6 | radio 6 | z = 0,3 | `#2f3b34` plano (sin aristas) | — |
| **Fragmento** | tetraedro | 4 | radio 6 | animado | tono del ladrillo roto | — |
| **Escombro** (montón) | tetraedro | 4 | radio 6 | apilado, z 4–16 | tono del ladrillo roto | — |
| **Pala de repuesto** | cuerpo de la pala a escala 0,5 (sin cabina) | 20 | 42 × 6 | 0 → 6 | "oscuro" | — |
| **Anillo de nivel** | prisma octogonal hueco por fuera (r 34) | 16 | r 34 | 6 de alto, en z 40 + 16 × (n − 1) | "oscuro" | — |
| **Onda del sonar** | octógono de líneas en el suelo | — | r 6 → 30 | z = 0,5 | `#000000`, 2 px | — |

- Las filas suben hacia el fondo (22 → 12): desde detrás de la pala el muro se lee como una fachada escalonada. *(Decisión mía.)*
- La bola cambia de tono respecto al 2D (negra allí, clara aquí) porque en 3D pasa por delante y por detrás de sillares negros; la forma y las aristas negras la siguen distinguiendo. *(Decisión mía.)*
- Los 60 ladrillos son un `pool` de 60 mallas (tres geometrías compartidas, una por forma) con sus aristas como hijo; cada cuadro se muestran u ocultan según el estado. Presupuesto estimado: ≈ 190 llamadas de dibujo y ≈ 6 000 triángulos (límites del kit: 250 y 40 000). Si en el paso 2 se superan las 250 llamadas, los ladrillos pasan a `InstancedMesh` por forma con las aristas fusionadas por forma. *(Decisión mía.)*

### Estado → escena, por cuadro (sin asignaciones)

- `alive: Uint8Array(60)` de la escena: se pone a 0 y se marca cada `slot` de `state.bricks`. Un `slot` que estaba vivo y ya no lo está es un **ladrillo roto** (fragmentos desde su sitio).
- Si `state.level` subió desde el cuadro anterior, los `slot` que estaban vivos en el cuadro anterior son los últimos rotos (el juego rehace el muro en el mismo `update`): también sueltan fragmentos, y el muro nuevo existe entero desde ese cuadro, como en 2D (en B se ve levantarse en 0,6 s).
- `state.lives` bajó: **vida perdida** (bola fantasma, palas de repuesto, sacudida). `state.stuck` pasó de `true` a `false`: **lanzamiento**. `ballVY` pasó de positivo a negativo con la bola a menos de 20 de la pala: **golpe de pala**.
- Pala en `(paddleX, H − 34 + 6)`; bola y sombra en `(ballX, ballY)`. Con `stuck`, la bola va pegada a la pala como en 2D.
- La pala no gira: `heading = −π/2` (hacia el muro) siempre.

### Cámaras

Orden de C: **GENERAL → TERCERA → PRIMERA → LIBRE** (las cuatro del spec base, ninguna sustituida). Las transiciones, el amortiguado y el movimiento reducido son los del kit.

| Cámara (`label`) | Qué ve | Valores | `CameraTarget` que pasa la escena |
| --- | --- | --- | --- |
| **GENERAL** | todo el patio, quieta, desde el lado de la pala | la del kit: 30° desde la vertical, FOV 40°, distancia mínima con las 4 esquinas del campo elevadas a z = 24 (el sillar más alto) | — |
| **TERCERA** | detrás y encima de la pala, mirando al muro | `back` 190, `up` 190, `ahead` 200, FOV 70° | `x = 240 + 0,4 × (paddleX − 240)`, `y = H − 28`, `z = 0`, `heading = −π/2`, `alive = true` |
| **PRIMERA** | desde la cabina de la pala, mirando al muro | `eye` 16 (z), mirada 6° hacia abajo, FOV 75°, `near` 1; la pala se oculta | `x = paddleX`, `y = H − 28`, `z = 0`, `heading = −π/2` |
| **LIBRE** | órbita alrededor del escenario | la del kit; LADRILLOS usa el ratón, así que gira el **botón derecho** y la rueda acerca (150–1 600) | — |
| *(Ranking)* | el monumento de frente | FOV 45°; `rankingPose`: ojo a 560 por delante de la placa y 200 a su derecha, z 250 (≈ (400, 393, 250) lógico), mirando a (700, −120, 180) | — |

- **Por qué la tercera recorre solo el 40 % del camino de la pala.** Si la cámara fuera pegada a la pala (100 %), el ratón no podría colocar la pala: con la cámara moviéndose con ella, el mismo píxel siempre caería a la misma distancia de la pala. Con el 40 %, la cámara se nota acompañar a la pala y el muro entero sigue en el encuadre con la pala en un extremo. *(Decisión mía.)*
- **Por qué 200 por delante y FOV 70°.** Con los valores por defecto del kit (`ahead` 80, FOV 60°) la pala y la bola cerca de la pala quedan por debajo del encuadre; con estos, la pala sale en el tercio inferior y la muralla arriba (`ladrillos-3d-camaras.png`, vista 2). *(Decisión mía.)*
- La pose de ranking se separa 200 a la derecha para que la torre noreste no tape la placa (`ladrillos-3d-ranking.png`). *(Decisión mía.)*
- **Pantalla completa y campo panorámico.** LADRILLOS no implementa `resize`: el campo y el canvas 3D son cuadrados en ventana y en pantalla completa (spec 09). Las cámaras no necesitan adaptarse a otro ancho.

### Ratón: `unproject` por cámara

La escena implementa su propio `GameView.unproject(nx, ny, out)` (el contrato lo permite: el motor solo lo llama). En todas las cámaras **el clic izquierdo lanza la bola** igual que en 2D y **las flechas siguen funcionando**. Plano de la pala: `z = 6` (mitad de su cuerpo).

| Cámara | Regla | Resultado |
| --- | --- | --- |
| GENERAL | rayo de la cámara (pose fija) cortado con `z = 6` | la pala queda bajo el puntero |
| LIBRE | rayo de la pose actual de la órbita cortado con `z = 6` | la pala queda bajo el puntero aunque se gire la cámara |
| TERCERA | rayo de la **pose de reposo** de la tercera calculada para `x_cam = 240`; `u = x_corte − 240`; `out.x = 240 + u / (1 − 0,4) = 240 + u / 0,6` | con la cámara asentada (≤ 0,5 s), la pala queda bajo el puntero (solución exacta del punto fijo: la cámara solo se traslada en `x` y no gira) |
| PRIMERA | lineal, como en 2D: `out.x = nx × W` | la pala es la cámara y no puede quedar bajo el puntero; la REGLETA del HUD enseña dónde está |
| Viaje al monumento | se usa la regla de la cámara de destino | (la partida ya terminó) |

- Devuelve `true` siempre que el rayo corte el plano por delante de la cámara, **aunque caiga fuera del campo** (p. ej. por debajo de la pala, sobre el foso): la pala solo usa `x` y el juego ya la limita a `[42, W − 42]`. Si el rayo no corta el plano (mira al cielo), devuelve `false` y el movimiento se ignora. Es más permisivo que `rig.unproject` del kit (que da `false` fuera del campo) porque en LADRILLOS la pala está en el borde del campo. *(Decisión mía.)*
- Durante una transición entre cámaras se usa la regla de la cámara de destino.
- `out.y` es el corte con el plano (en PRIMERA, `H − 28`); el juego no lo usa.

### Ayudas de visión

| Ayuda | Cámaras | Qué es |
| --- | --- | --- |
| Sombra de la bola | las cuatro | octógono `#2f3b34` de radio 6 en el suelo bajo la bola: da su posición en el plano aunque se vea en perspectiva |
| **ARO** | las cuatro | en la capa de HUD (encima de todo): octógono centrado en la bola proyectada, radio = radio proyectado + 3 px lógicos, trazo `#8aa293` de 4 px y encima `#000000` de 2 px. La bola se ve aunque la tape un sillar negro o la muralla |
| Indicador en el borde | TERCERA y PRIMERA | `createOffscreenMarkers` del kit con la bola: triángulo negro de 14 px en el borde, más grueso (3 px) si la bola está a menos de 120 de la pala |
| **REGLETA** | PRIMERA | en el HUD, centrada arriba: rectángulo de 240 × 14 px lógicos en (120, 40), borde negro de 2 px sobre placa `#6e8677` de 4 px de margen; la pala es una barra negra de 42 × 4 en `x = 120 + (paddleX − 42) / 2` (abajo) y la bola un cuadrado negro de 6 × 6 en `x = 120 + ballX / 2 − 3` (arriba). Escala ½ del campo |

- El ARO también está en la GENERAL, aunque el spec base no pone ayudas en ella: con 30° de inclinación, la bola por detrás de un sillar de 22 queda tapada a medias. Es una ayuda de lectura, no de fuera de cámara. *(Decisión mía.)*
| **SONAR** (solo B) | TERCERA y PRIMERA | con la bola bajando (`ballVY > 0`) y a menos de 160 de la línea de la pala: una onda (octógono negro de 2 px en el suelo bajo la bola) crece de radio 6 a 30 en 0,4 s y se repite mientras dure. Con movimiento reducido: un octógono fijo de radio 18 |

- Ninguna ayuda adelanta información que el 2D no dé (ni trayectoria ni punto de caída). El sonar solo marca dónde está la bola y que baja, lo mismo que se ve en 2D.

### HUD (capa `hud.ts` del kit)

Mismos valores y posiciones que el HUD 2D (spec 13), Press Start 2P negro con placa `#6e8677`:

| Elemento | Posición | Tamaño |
| --- | --- | --- |
| Puntuación (`de-DE`) | (12, 22), izquierda | 12 px |
| `NIVEL n` | (W − 12, 22), derecha | 12 px |
| Vidas | barras negras de 24 × 6 en `y = 32`, desde `x = 12` cada 32 | — |
| `ESPACIO O CLIC PARA LANZAR` (con `stuck`) | (W / 2, 410), centrado | 10 px |
| Rótulo de cámara | el del kit, centrado abajo, 1,5 s | 12 px |
| REGLETA | solo en PRIMERA (ver "Ayudas") | — |

### Decorado que reacciona al juego

| Pieza | Dónde | Qué hace | Con movimiento reducido |
| --- | --- | --- | --- |
| **Montón de escombros** | fuera de los muros laterales, en `x = −36` (ladrillos de las columnas 0–4) o `x = W + 36` (columnas 5–9), a la `y` del ladrillo | cada ladrillo roto deja un escombro (el fragmento que aterriza); `InstancedMesh` de 60. Con muro nuevo, los escombros se hunden en el suelo en 0,4 s y el montón se vacía | los escombros aparecen y desaparecen sin animación |
| **Palas de repuesto** | junto al foso, al oeste: centros (−60, 470), (−60, 420), (−60, 370), giradas 90° | una por vida que queda (3 al empezar). Al perder una vida, la más cercana al foso se hunde 6 en 0,4 s | desaparece al instante |
| **Anillos de nivel** | en las dos torres | un anillo por nivel alcanzado (nivel 1 = 1 anillo), hasta 9; uno nuevo baja desde z 196 hasta su sitio en 0,5 s | aparece en su sitio |

Las palas de repuesto y los anillos dicen lo mismo que el HUD (vidas y nivel): no son información nueva. Todo el decorado reactivo es rebajable (escalón 3).

### Animaciones

| Evento | Variante B | Duración | Con movimiento reducido |
| --- | --- | --- | --- |
| Ladrillo roto | el ladrillo desaparece en el mismo cuadro que en 2D; 6 fragmentos salen de su centro en parábola (hasta z 40) hacia el muro lateral más cercano y el último cae al montón | 0,8 s | sin fragmentos; el escombro aparece en el montón |
| Muro nuevo (nivel) | los 60 ladrillos suben desde z = −altura hasta su sitio, fila a fila desde el fondo (0,1 s por fila); la colisión ya existe desde el primer cuadro, como en 2D | 0,6 s | aparecen en su sitio |
| Golpe de pala | el cuerpo de la pala se aplasta a 0,8 de alto y vuelve | 0,12 s | nada |
| Lanzamiento | la cabina salta 4 y vuelve | 0,15 s | nada |
| Vida perdida | una **bola fantasma** (copia de la bola, sin colisión) sigue desde la última posición vista, cae al foso hasta z −24 girando y desaparece; la bola real ya está en la pala | 0,5 s | sin bola fantasma |
| Vida perdida (cámara) | sacudida de la TERCERA y la PRIMERA: desplazamiento de amplitud 4 que decae | 0,25 s | sin sacudida |
| Nivel nuevo (cámara) | la TERCERA sube 40 y vuelve, para ver el muro nuevo levantarse | 1,0 s | nada |
| Récord guardado (entra en el top 10) | 8 tetraedros "claro" caen alrededor del monumento desde z 400 y se quedan en el suelo hasta "JUGAR DE NUEVO" | 1,5 s | aparecen en el suelo |
| Cambio de cámara | el del kit | 0,6 s | instantáneo |
| Fin de partida | viaje al monumento (kit) | 1,2 s | instantáneo |

- Fragmentos: `pool` de 24 (máximo 3 ladrillos por cuadro × 6, más margen); si se agota, se reutiliza el más antiguo. Material sin planos de recorte: pasan por encima del muro lateral.
- Todo avanza solo con `dt > 0` (congelado en pausa). La sacudida y la subida de la TERCERA se suman a la pose de la cámara **después** de calcular `unproject` (que usa siempre la pose de reposo sin efectos), así que nunca separan la pala del puntero.
- Escalón (4) de la rebaja: sin fragmentos, sin bola fantasma, sin muro que se levanta, sin confeti; los escombros y las palas de repuesto se quedan (dicen algo del estado).

### Monumento del ranking

`createRankingBoard(ctx, { x: 700, y: -120, facingDeg: 140 }, edges, renderer)` y `rankingPose` de la tabla de cámaras. Título de la placa: `LADRILLOS`. Todo lo demás (top 10 sin caché, "NO SE PUDO CARGAR", fila nueva invertida, fila 11, viaje de 1,2 s, modal sin velo) es del spec base. Se ve de refilón desde la TERCERA y se visita con la LIBRE durante la partida.

---

## Plan de implementación

Requisito: el spec base está `Implementado`. Cada paso pasa `source ~/.nvm/nvm.sh && nvm use >/dev/null && npx tsc --noEmit` y `npx eslint` de los archivos tocados y se guarda en un commit `spec-NN-step-MM`. Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`.

Los pasos 1–5 son los de la variante A; la variante B añade los pasos 6–9.

1. **`snapshot()` y constantes.** En `lib/arcade/ladrillos.ts`: `LadrillosView`, `LadrillosBrickView`, `snapshot()` con getters, `LADRILLOS_DIMS`, `LADRILLOS_HUD` y `LAUNCH_HINT` exportados. Sin cambios de reglas ni de dibujo. Verificación: un script de Node que juega 30 s con `Math.random` fijo da la misma puntuación, vidas y nivel antes y después del cambio, y LADRILLOS se juega igual en 2D.
2. **Mundo y modelos con la cámara general.** `lib/arcade/3d/ladrillos.ts` con el escenario común, las piezas propias, los tres ladrillos, la pala, la bola y su sombra, recorte del campo, solo la cámara GENERAL y `unproject` de la general. Entrada en `ARCADE_SKINS_3D`. Contar llamadas de dibujo y triángulos (`renderer.info`) y apuntarlos aquí. Verificación: "VISTA 3D" en `/juegos/ladrillos/jugar`, partida completa en la general.
3. **Las otras tres cámaras y su `unproject`.** TERCERA, PRIMERA y LIBRE con los valores de la tabla; `unproject` por cámara. Verificación: el criterio del ratón (ver "Criterios") en las cuatro cámaras, en ventana y en pantalla completa.
4. **Ayudas.** Sombra, ARO, indicador en el borde y REGLETA. Verificación: bola tapada por un sillar con su ARO visible; bola fuera del encuadre de la TERCERA y de la PRIMERA con su indicador.
5. **HUD y monumento.** HUD con los valores del 2D, rótulo de cámara, monumento en (700, −120) con `rankingPose`. Verificación: top 10 real, "NO SE PUDO CARGAR" con la red de Supabase cortada, guardado con `USUARIO-TEST`.
6. **Detección de eventos y fragmentos.** Ladrillo roto (incluido el último de cada muro), vida perdida, lanzamiento y golpe de pala; pool de fragmentos y montón de escombros en `ladrillos-fx.ts`.
7. **Decorado reactivo y animaciones.** Palas de repuesto, anillos de nivel, muro que se levanta, golpe de pala, lanzamiento, bola fantasma, confeti.
8. **Sonar y efectos de cámara.** Sonar en TERCERA y PRIMERA, sacudida y subida de la TERCERA, sumadas después de `unproject`. Verificación: el criterio del ratón sigue cumpliéndose durante la sacudida.
9. **Movimiento reducido y rendimiento.** Versión reducida de cada animación, rebaja en cuatro escalones. Verificación de fps, paleta de píxeles y movimiento reducido.
10. **Documentación.** Línea de LADRILLOS en `.claude/rules/juegos.md` (`unproject` por cámara). Criterios marcados y estado `Implementado`.

---

## Criterios de aceptación

**Sin cambios para nadie**

- [ ] LADRILLOS se juega igual en 2D que antes: controles, puntuación, vidas, nivel, pausa, pantalla completa, modal y guardado (mismo script de Node con semilla fija: mismos números).
- [ ] ASTEROIDES, BLOQUES y CULEBRA no cambian y `lib/arcade/engine.ts` y `components/play-screen.tsx` no nombran LADRILLOS (`grep`).
- [ ] No hay migraciones nuevas.

**Misma partida**

- [ ] Con la misma partida, la puntuación, las vidas y el nivel del HUD 3D, del HUD de React y del 2D coinciden en todo momento; cambiar de vista (V) o de cámara (menú radial, SPEC 17) a mitad de partida no reinicia, no pausa y no cambia ningún valor.
- [ ] Romper un ladrillo en 3D suma los mismos puntos que en 2D para su fila (60, 50, 40, 30, 20, 10) y el muro nuevo aparece al romper el último.

**Mundo y modelos**

- [ ] Se ven el patio, la muralla con almenas, las dos torres, los muros laterales con pilastras, el foso y el monumento; ninguno cambia un rebote.
- [ ] Filas 0–1 son sillares macizos oscuros, filas 2–3 biselados claros y filas 4–5 marcos huecos, con las alturas 22, 20, 18, 16, 14 y 12.
- [ ] Cada figura tiene aristas negras visibles desde cualquier cámara y ninguna cara sale de la paleta.

**Cámaras y ratón**

- [ ] Los sectores TERCERA, PRIMERA y GENERAL del menú radial (SPEC 17) cambian de cámara y el modo libre vuela por el escenario y el rótulo dice la activa.
- [ ] La GENERAL muestra las cuatro esquinas del patio en ventana y en pantalla completa.
- [ ] La TERCERA va detrás de la pala, la acompaña (40 % de su recorrido) y con la pala en `x = 42` y en `x = 438` se ven los 10 ladrillos de cada fila.
- [ ] La PRIMERA mira al muro desde la cabina y la pala no se ve.
- [ ] **Ratón:** con la bola pegada, se coloca el puntero en 5 puntos de la fila de la pantalla donde está la pala (`x` lógico 80, 160, 240, 320, 400): en GENERAL, LIBRE (en dos órbitas distintas) y TERCERA (tras 0,5 s quieto), el centro de la pala dibujado queda a ≤ 4 px CSS del puntero en horizontal; en PRIMERA, `paddleX = nx × W` (± 1).
- [ ] Con el puntero por debajo de la pala (sobre el foso) la pala sigue al ratón; mirando al cielo en la LIBRE, no se mueve.
- [ ] El clic izquierdo lanza en las cuatro cámaras; en la LIBRE el botón derecho gira, la rueda acerca y el menú contextual no aparece.

**Ayudas, HUD y ranking**

- [ ] La sombra y el ARO siguen a la bola en las cuatro cámaras; con la bola detrás de un sillar, el ARO se ve.
- [ ] Con la bola fuera del encuadre de la TERCERA o de la PRIMERA aparece su indicador en el borde, más grueso a menos de 120 de la pala.
- [ ] En la PRIMERA, la REGLETA enseña la pala y la bola en su `x` a escala ½.
- [ ] El HUD 3D tiene los mismos valores y posiciones que el 2D y el aviso de lanzar aparece con la bola pegada.
- [ ] El monumento muestra el top 10 real de LADRILLOS; con Supabase bloqueado dice "NO SE PUDO CARGAR"; al terminar, la cámara viaja a él y la placa no queda tapada por la torre; tras guardar con `USUARIO-TEST`, la fila sale invertida.

**Ciclo de vida, marca y rendimiento**

- [ ] Pausa (P y botón), pantalla completa (entrar o salir pausa la partida, como en 2D), reinicio y salir funcionan igual en 3D, y todas las animaciones se congelan en pausa.
- [ ] Al romper un ladrillo salen 6 fragmentos y queda un escombro junto al muro lateral más cercano; con el muro nuevo el montón se vacía y el muro se levanta fila a fila en 0,6 s.
- [ ] Hay una pala de repuesto por vida que queda y un anillo por nivel en cada torre, siempre iguales al HUD.
- [ ] Al perder una vida, la bola fantasma cae al foso, la cámara se sacude 0,25 s (TERCERA y PRIMERA) y la pala de repuesto se hunde.
- [ ] El sonar aparece en TERCERA y PRIMERA solo con la bola bajando a menos de 160 de la pala.
- [ ] Durante una sacudida o la subida de nivel, el criterio del ratón se sigue cumpliendo.
- [ ] Con `prefers-reduced-motion: reduce`: empieza en GENERAL, cambios de cámara y viaje instantáneos, sin fragmentos, sin bola fantasma, sin sacudidas, sin muro que se levanta y con el sonar fijo.
- [ ] Todos los píxeles del canvas 3D, salvo el antialias (≤ 3 %), son uno de los seis tonos (± 2 por canal), en las cuatro cámaras.
- [ ] ≥ 55 fps de media en 10 s a 1280 × 720 con `devicePixelRatio` 1 y 2, en cada cámara, con el muro completo y con 3 ladrillos rotos por segundo (fragmentos en vuelo).
- [ ] Tras 10 cambios 2D ↔ 3D y 5 reinicios queda como mucho un contexto WebGL.
- [ ] `npx tsc --noEmit` y `npx eslint` limpios; `grep` de los colores prohibidos en `lib/arcade/3d/` vacío.

---

## Decisiones tomadas y descartadas

- **Sí:** el patio de una fortaleza (muralla, torres, muros laterales, foso) cuyas piezas coinciden con las paredes del 2D. *(Decisión mía.)* Da lugar al campo sin inventar paredes que el juego no tiene.
- **Sí:** tres formas de ladrillo (sillar, biselado, marco) que repiten la lectura del 2D (relleno negro, relleno gris, contorno) con volumen. *(Decisión mía.)*
- **Sí:** filas más altas hacia el fondo (22 → 12). *(Decisión mía.)* Fachada escalonada vista desde la pala, sin tapar la bola delante.
- **Sí:** TERCERA al 40 % de la pala y `unproject` con la pose de reposo. *(Decisión mía.)* **No:** cámara pegada a la pala (el ratón no podría colocarla) ni cámara fija (no sería tercera persona).
- **Sí:** PRIMERA con regla lineal y REGLETA. *(Decisión mía.)* **No:** `pointerLock` con movimiento relativo: cambia cómo se controla la pala respecto al 2D.
- **Sí:** `unproject` que acepta puntos fuera del campo. *(Decisión mía.)* La pala está en el borde; el puntero bajo ella tiene que valer.
- **Sí:** bola clara con aristas negras, sombra y ARO. *(Decisión mía.)*
- **Sí:** monumento en (700, −120) mirando al patio. *(Decisión mía.)* Fuera del encuadre de la general, visible desde la libre y de refilón desde la tercera.
- **Sí:** decorado reactivo que repite el estado (vidas = palas de repuesto, nivel = anillos, ladrillos rotos = escombros). *(Decisión mía.)* Da vida al patio sin información nueva.
- **Sí:** efectos de cámara sumados después de `unproject`. *(Decisión mía.)* La sacudida no debe mover la pala.
- **Sí:** sacudida solo en TERCERA y PRIMERA. *(Decisión mía.)* La GENERAL es "quieta" en el spec base y la LIBRE es de la persona.
- **No:** trayectoria o punto de caída de la bola como ayuda: daría al 3D información que el 2D no da.
- **No:** bloom, chispas brillantes o destellos al romper: sin neón (spec 04).

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La pala se separa del puntero en la TERCERA mientras la cámara se asienta (0,15 s) | Se mide tras 0,5 s quieto; la solución del punto fijo es exacta con la cámara asentada. Si molesta, se baja `0,4` (más cerca de una cámara fija). |
| En PRIMERA es mucho más difícil jugar | GENERAL a una tecla, REGLETA, indicador; el ranking compartido es pregunta abierta. |
| Sillares negros que tapan la bola | ARO en la capa de HUD y bola clara. |
| 120 objetos de ladrillo (malla + aristas) superan el presupuesto de llamadas | Se mide en el paso 2; plan B con `InstancedMesh` por forma. |
| Fragmentos y escombros bajan los fps en equipos lentos | Escalones (3) y (4) de la rebaja los quitan; el criterio de fps se mide con fragmentos en vuelo. |
| La sacudida o la subida de la cámara marean | Amplitud 4 y 0,25 s, solo al perder una vida; nada con movimiento reducido. |
| El muro que se levanta engaña: la bola choca con un ladrillo que aún no se ve entero | 0,6 s con la bola pegada a la pala (el muro nuevo siempre empieza con la bola pegada); lanzando al instante, la bola tarda ≥ 0,8 s en llegar a la fila más cercana. |
| El campo cuadrado en pantalla completa deja mucho borde | Es lo mismo que en 2D (spec 09: LADRILLOS no es panorámico). |

---

## Preguntas abiertas

- **Equidad del ranking.** La PRIMERA persona hace LADRILLOS bastante más difícil. Mientras la persona no decida, 2D y 3D comparten ranking y no cambia el esquema. **Recomendación:** la del spec base (columna `view` en `scores`, spec futuro); no se aplica aquí.
- ¿Factor 0,4 de la TERCERA? Se elige por encuadre; probarlo jugando puede pedir 0,3–0,5 (cambia la fórmula `u / (1 − k)`).
- Nota para el spec base: su `rig.unproject` devuelve `false` fuera del campo; LADRILLOS no lo usa por eso (implementa el suyo). Si otros juegos con ratón lo necesitan, convendría una opción en el kit.

---

## Verificación

- Script de Node con `Math.random` fijo sobre `lib/arcade/ladrillos.ts` antes y después del paso 1.
- `playwright-core` con `/usr/bin/google-chrome` (headless con WebGL por SwiftShader; si no hay WebGL, se prueba el fallback y se repite en Chrome con ventana), `next dev` en marcha: `/juegos/ladrillos/jugar`, V, C por las cuatro cámaras, el criterio del ratón con `page.mouse.move` y lectura de la pala proyectada (`snapshot` expuesto solo en desarrollo o píxeles del canvas), pantalla completa con F, pausa, fin de partida y guardado con `USUARIO-TEST` (la fila de prueba se comprueba con el MCP de Supabase).
- Capturas de cada cámara, del ARO, del indicador, de la REGLETA, del sonar, de los fragmentos y el montón, de las palas de repuesto y los anillos, del monumento con el confeti y de "NO SE PUDO CARGAR" en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`.
