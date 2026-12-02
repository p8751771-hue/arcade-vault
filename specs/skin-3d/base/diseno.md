# Skin 3D base · diseño

> **Estado:** Borrador
> **Juego:** ninguno (mecanismo común: motor, cabina y three.js) · **Fecha:** 2026-12-01
> **Objetivo:** Fijar el aspecto común del mundo 3D low-poly (botones de la cabina, material por caras, escenario, cámaras, monumento del ranking y HUD) que heredan los specs 3D de cada juego.

Spec técnico: [`spec.md`](spec.md). Imágenes: `assets/base-3d-cabina.png`, `assets/base-3d-camaras.png` y `assets/base-3d-flujo.png`.

---

## Paleta usada

Solo los seis tonos de la marca (spec 04), los de `PALETTE_3D`:

| Tono | En la cabina | En el mundo 3D |
| --- | --- | --- |
| `#6e8677` | pantalla | suelo del campo; placa del HUD |
| `#748c7d` | fondo de página | suelo exterior; cara media del material "claro" |
| `#8aa293` | fichas; texto del botón activo | cielo (color de borrado); cara iluminada "claro"; placa del monumento; texto de la fila destacada |
| `#2f3b34` | bordes secundarios; botón no disponible | rejilla exterior; cara en sombra "claro"; cara iluminada "oscuro" |
| `#0e1511` | texto secundario; texto del botón no disponible | cara media "oscuro" |
| `#000000` | texto, bordes, relleno del botón activo | aristas de todo; cara en sombra "oscuro"; HUD; texto y fila destacada del monumento; indicadores |

Sin luces de three.js, sin niebla, sin `emissive`, sin bloom, sin transparencias de color, sin sombras difuminadas.

## Botones de la cabina

Barra superior, orden: "?" (si hay ayuda) · **VISTA 3D** · **CÁMARA** (solo en 3D) · PANTALLA COMPLETA · PAUSA · SALIR. Mismas clases que "PANTALLA COMPLETA" (borde negro 2 px, `font-pixel text-[10px]`, `px-3.5 py-2.5`, `active:scale-[0.92]`).

| Botón | Estado | Aspecto |
| --- | --- | --- |
| VISTA 3D | normal (`aria-pressed="false"`) | borde `#000`, fondo transparente, texto `#000` |
| VISTA 3D | activo (`aria-pressed="true"`) | relleno `#000`, texto `#8aa293` (7,67:1) |
| VISTA 3D | hover / foco | invertido; foco de teclado: contorno `#000` 2 px a 2 px |
| VISTA 3D | no disponible (`disabled`) | "3D NO DISPONIBLE" en `#0e1511`, borde `#2f3b34` discontinuo, sin hover *(Decisión mía.)* |
| CÁMARA | normal | dos líneas: "CÁMARA" y el rótulo de la activa ("TERCERA"); `aria-label="Cambiar cámara (ahora: tercera persona)"` |

## Material por caras y aristas

Cada cara toma un tono según su orientación respecto a una luz fija `L = (-0,35; 0,45; 0,82)` normalizada (arriba, a la izquierda y al fondo). El tono se elige en el shader, así ningún píxel sale de la paleta aunque la figura gire.

| `dot(normal, L)` | "claro" (figuras jugables, pared, monolito) | "oscuro" (horizonte, peana, huecos) |
| --- | --- | --- |
| ≥ 0,75 | `#8aa293` | `#2f3b34` |
| ≥ 0,35 | `#748c7d` | `#0e1511` |
| < 0,35 | `#2f3b34` | `#000000` |

Aristas: `EdgesGeometry` (ángulo 20°) en negro, **2 px** de pantalla a cualquier distancia (1 px en la rebaja de rendimiento). Low-poly: 4–12 lados por figura, ≤ 300 triángulos por figura, ≤ 40 000 por escena, sin texturas salvo el texto.

## Escenario común

| Pieza | Forma | Tamaño (unidades = px lógicos) | Tonos | Cómo se distingue sin color |
| --- | --- | --- | --- | --- |
| Suelo del campo | plano `z = 0` | `W × H` | `#6e8677`, borde `#000` 2 px | rectángulo con borde negro |
| Pared baja | 4 prismas | 16 de alto, 12 de grueso | "claro" + aristas | marco alrededor del campo |
| Suelo exterior | plano | 2 400 × 2 400 | `#748c7d`, rejilla `#2f3b34` cada 48 | rejilla |
| Horizonte | 16 bloques facetados a 1 100 del centro | 60–180 de alto | "oscuro" + aristas | siluetas oscuras contra el cielo |
| Cielo | color de borrado | — | `#8aa293` | — |

Escena de prueba: escenario + pirámide "personaje" (32 de base, 24 de alto) en un círculo de radio 140 a una vuelta cada 8 s, icosaedro de radio 24, prisma hexagonal de 40, cubo de 48, monumento y HUD "PRUEBA 3D".

## Cámaras

```
  GENERAL (quieta)                 TERCERA (sigue)            PRIMERA (dentro)
        ●  30° desde la vertical          ● up 110                 ●→  ojo a 0,8 × altura
         \                                 \                        mira hacia donde avanza
          \   FOV 40°                       \ back 140
  ─────────●─────────  campo          ───────▲────●──→ 80 delante    ────▲────────────
           centro                           personaje                 personaje (oculto)

  LIBRE: órbita alrededor del centro del campo, distancia 150–1 600, polar 5°–85°
  RANKING: frente al monumento (pose de cada juego); no entra en el ciclo de C
```

| Cámara | Rótulo | FOV | Movimiento | Con movimiento reducido |
| --- | --- | --- | --- | --- |
| General | GENERAL | 40° | quieta; encuadra las 4 esquinas con 8 px CSS de margen | igual; es la inicial |
| Tercera persona | TERCERA | 60° | sigue con amortiguado de 0,15 s | se pega a su pose, sin amortiguado |
| Primera persona | PRIMERA | 75° | giro amortiguado 0,1 s; oculta el modelo del personaje | sin amortiguado |
| Libre | LIBRE | 50° | ratón: izquierdo gira, rueda acerca (en juegos con ratón gira el derecho) | sin inercia |
| Ranking | — | 45° | viaje de 1,2 s al fin de partida | instantáneo |

Transición entre cámaras: 0,6 s con `smoothstep` (posición interpolada, orientación con `slerp`); instantánea con movimiento reducido. Ayudas de visión en tercera y primera: triángulo negro de 14 px en el borde de la pantalla apuntando a lo que no se ve (máx. 8), con contorno de 3 px si está a menos de 120 unidades. *(Las cifras del FOV de la libre y del ranking: Decisión mía.)*

## Monumento del ranking

| Pieza | Forma | Tamaño | Tonos |
| --- | --- | --- | --- |
| Peana | prisma octogonal de 2 escalones | 300 × 80 × 24 | "oscuro" + aristas |
| Monolito | prisma de 6 caras con remate en punta facetada | 240 × 340 × 40 | "claro" + aristas |
| Placa | `CanvasTexture` 480 × 640 px | 216 × 288 | fondo `#8aa293`, texto `#000` |

Placa: título del juego, línea negra, hasta 10 filas "pos nombre puntos". Fila recién guardada invertida (barra `#000`, texto `#8aa293`); si no entra en el top, fila 11 "TU PUNTUACIÓN". Estados: "CARGANDO", "NO SE PUDO CARGAR", "SIN PUNTUACIONES". Siempre fuera del campo; cada juego da su sitio y su pose de cámara.

Modal de fin de partida en 3D: el mismo de siempre, sin velo negro y alineado abajo a la izquierda (máx. 420 px) para que se vea el monumento.

## HUD

Press Start 2P, texto negro, mismas posiciones y valores que el HUD 2D del juego, placa `#6e8677` (5,34:1) con 4 px de margen. Rótulo de cámara centrado abajo durante 1,5 s tras cada cambio (también en pantalla completa, donde la barra no se ve). La textura solo se redibuja cuando cambia un valor.

## Capas de la pantalla (de arriba abajo)

1. Capa de televisor del sitio (spec 04): scanlines ≤ 8 %, viñeta ≤ 12 %, banda de refresco.
2. Viñeta y scanlines de la pantalla de la cabina (en ventana).
3. Canvas 3D (WebGL): `aria-hidden`, `pointer-events: none`.
4. Canvas 2D del motor: `opacity: 0` en 3D; recibe el ratón (juego y cámara libre) y conserva su `aria-label`.

## Animaciones

| Animación | Normal | Con `prefers-reduced-motion: reduce` |
| --- | --- | --- |
| Cambio de cámara | 0,6 s `smoothstep` | instantáneo |
| Viaje al monumento | 1,2 s | instantáneo |
| Seguimiento en tercera / primera | amortiguado 0,15 s / 0,1 s | sin amortiguado |
| Inercia de la cámara libre | amortiguado de `OrbitControls` | sin inercia |
| Rótulo de cámara | 1,5 s, sin fundido | igual |
| Sacudidas, balanceo, paralaje, partículas | los que defina cada juego | ninguno |
| Rebaja bajo 30 fps | 1) `pixelRatio` 1; 2) aristas 1 px; 3) sin horizonte ni decorado; 4) sin animaciones decorativas | igual |

## Imágenes de propuesta

- `assets/base-3d-cabina.png`: barra con "VISTA 3D" y "CÁMARA", estados del botón y modal de fin delante del monumento.
- `assets/base-3d-camaras.png`: la escena de prueba desde las cuatro cámaras, con rótulo e indicadores, y el esquema de posiciones.
- `assets/base-3d-flujo.png`: contrato, carga diferida, fallback, flujo del ranking y kit low-poly.

Fuente: `assets/propuesta.html` (`?img=1`, `?img=2`, `?img=3`).
