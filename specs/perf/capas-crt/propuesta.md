# Propuesta perf: capas CRT más baratas, con el mismo aspecto

> **Autor:** `@perf-tester` · **Fecha:** 2026-12-10 · **Informe:** [`specs/perf/informes/2026-12-10.html`](../informes/2026-12-10.html)
> **Estado:** propuesta. La persona decide; si sigue adelante, va por `/spec` → `/spec-impl`. El spec 28 dejó esto fuera de alcance a propósito («que cuesten menos sin cambiar su aspecto va en un spec propio»).

## Problema

Con una pantalla de 1920 × 1080 a DPR 2 (3840 × 2160 píxeles físicos), los cinco juegos 2D se quedan en unos 35 FPS con un p95 de 33,4 ms, que son dos vsync por cuadro. Da igual que el juego haga 23 o 542 llamadas de canvas por cuadro. Lo que los frena es la página, no el juego: las cuatro capas CRT de pantalla completa del spec 04, que se recomponen en cada cuadro encima del canvas.

## Evidencia

**Contenedor** (Chromium headless sin GPU, 1920 × 1080, DPR 2, CPU ×4, 30 s), Cruce:

| Fecha y código                | `normal` FPS | `sin-crt` FPS | Diferencia | LoAF `normal` → `sin-crt` |
| ----------------------------- | -----------: | ------------: | ---------: | ------------------------: |
| 2026-12-10, línea base del paso 1 (`940a4bf`) |         34,8 |          51,8 |      +49 % |      19 / 1058 ms → 2 / 106 ms |
| 2026-12-10, pasada B1 (`940a4bf`) |         34,4 |          50,0 |      +45 % |        9 / 528 ms → 2 / 122 ms |
| 2026-12-10, pasada A1 (`d06b9ef`) |         34,4 |          51,3 |      +49 % |        16 / 892 ms → 2 / 131 ms |
| 2026-12-10, pasada A2 (`d06b9ef`) |         32,5 |          51,3 |      +58 % |       24 / 1421 ms → 2 / 123 ms |

- Con dos códigos de juego muy distintos (1427 frente a 542 llamadas por cuadro), quitar las capas da los mismos +17 FPS.
- Los fotogramas largos de animación casi desaparecen.
- **Es la causa principal del FPS bajo en el contenedor a DPR 2.**

**Emulador** (Opción A, RTX 2060, 411 × 810 a DPR 1,75): quitar las capas **no** mejora Cruce (41,8 · 43,9 · 37,1 FPS sin ellas, frente a 46,4 · 42,1 · 41,1 con ellas).

- Ahí el AVD tenía las animaciones de Android a 0, así que Chrome aplica `prefers-reduced-motion` y **la banda de refresco (`body::after`) ya estaba oculta**.
- Las otras tres capas son estáticas y, con GPU, salen baratas.
- En el emulador manda otra cosa (ver [`arreglos-2d`](../arreglos-2d/propuesta.md), «Comparación final»).

## Causa sospechosa

`app/globals.css`, sección 3, «Capa de televisor antiguo»: cuatro pseudoelementos `position: fixed`, `inset: 0` y `z-index: 1000` sobre todo el contenido.

- **`html::before`:** viñeta con `radial-gradient` a pantalla completa.
- **`body::before`:** scanlines con `repeating-linear-gradient` (1 px de cada 3) a pantalla completa.
- **`html::after`:** ruido, una imagen SVG con `feTurbulence` en mosaico de 160 × 160 y `opacity: 0.15`.
- **`body::after`:** banda de refresco animada (`--animate-crt-roll`, 8 s, `transform: translateY` con `will-change: transform`). Tiene su propia capa de composición, pero al moverse daña cada cuadro un rectángulo de 18 vh por todo el ancho, y debajo cambia el canvas en cada cuadro.

Sin GPU (el contenedor, y un escritorio con la aceleración desactivada o en lista negra), el compositor mezcla por software cuatro capas semitransparentes del tamaño de la pantalla sobre cada zona dañada: unos 8,3 millones de píxeles por capa a DPR 2. Además, si las tres capas estáticas no acaban en capas de composición propias, se vuelven a rasterizar (degradados y mosaico del ruido) en cada zona dañada.

## Arreglo propuesto (mismo aspecto, sin tocar el spec 04)

El aspecto debe quedar igual: mismos colores, opacidades, tamaños y orden de apilado. No se toca `MAX_DT` ni los juegos. Opciones, de menos a más invasiva, para medir una a una:

1. **Capas de composición estáticas:** `will-change: transform` (o `transform: translateZ(0)`) en las tres capas fijas, `html::before`, `body::before` y `html::after`. Así se rasterizan una vez y solo se mezclan, sin repintar los degradados ni el ruido en cada cuadro. No cambia ningún píxel.
2. **Ruido rasterizado una vez:** sustituir la SVG con `feTurbulence` por el mismo mosaico de 160 × 160 ya rasterizado (PNG en `data:`, generado una vez con la misma SVG). Hay que comprobar con capturas que el resultado es idéntico al de Chrome, porque `feTurbulence` depende del DPR al rasterizar. Si no lo es, se descarta.
3. **Una capa estática en vez de tres:** juntar viñeta, scanlines y ruido en un solo pseudoelemento con varios `background-image`. La opacidad del ruido pasa al canal alfa de su imagen. Es la opción que más ahorra, pero el orden de mezcla cambia (la banda queda encima o debajo del ruido), así que solo vale si las capturas salen iguales al píxel o con una diferencia que la persona acepte. Si no, se descarta.
4. **La banda sin dañar el canvas entero:** comprobar en el trazado de capas (DevTools → Layers / Rendering → Paint flashing) que la banda solo provoca composición y ningún repintado. Si repinta, ponerle `contain: strict` y `backface-visibility: hidden`.

## Cómo se verificaría con `/perf`

- **Contenedor:** Cruce `normal` debe acercarse a `sin-crt` (51 FPS), en A/B alterno con el código actual (dos pasadas de cada uno, como en el spec 28). Lo mismo en los cinco juegos `normal`.
- **Aspecto:** capturas de `/juegos/cruce/jugar` y de la landing con la animación de la banda pausada (`animation-play-state: paused` solo en la prueba) en el mismo instante, comparadas byte a byte con las de antes. El proyecto `pixel` no sirve aquí: solo mira el canvas.
- **Emulador:** con las animaciones de Android a 1 (banda visible) y a 0, Cruce `normal` frente a `sin-crt`. Hoy solo se ha medido con 0. Hay que volver a dejar el AVD como estaba.
- **Qué vigilar:** si el escritorio de la persona tiene GPU, el coste de las capas puede ser mucho menor que en el contenedor. Entonces este arreglo ayudaría sobre todo a equipos sin aceleración y a pantallas 4K.

## Evidencia nueva (2026-12-14, [`informe`](../informes/2026-12-14.html), registros en `specs/perf/juegos/<id>/2026-12-14.json`)

Primera ejecución con un `@perf-juego` por juego (spec 30), commit `4fe2aaa`. Los cinco juegos en `normal` vuelven a quedar por debajo de 58 FPS con el mismo p95 de 33,4 ms: Asteroides 38,3, Bloques 37,7, Ladrillos 35,6, Culebra 40,3 y Cruce 40,3. Cruce `sin-crt`, en el mismo turno, da **57,6 FPS con p95 de 16,8 ms** (2 cuadros largos, 2 LoAF / 108 ms) frente a 40,3 / 33,4 ms (4 cuadros largos, 7 LoAF / 413 ms) en `normal`: +17,3 FPS (+43 %) al quitar las capas, y es la primera vez que `sin-crt` cumple casi el umbral de p95. Los cinco subagentes atribuyen su fallo de umbral a esta causa. Sigue siendo la propuesta con más efecto medible en el contenedor.
