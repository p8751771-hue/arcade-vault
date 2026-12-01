# DISEÑO — ENJAMBRE (spec de diseño visual)

> **Estado:** Borrador
> **Tema:** enjambre (formación que se mece y lanza naves en picado) · **id:** `enjambre` · **Fecha:** 2026-12-01
> **Objetivo:** Fijar el aspecto de ENJAMBRE (figuras, sprites, HUD, animaciones, portada y ayuda) con la paleta CRT, para las dos variantes, de modo que `spec-a.md`, `spec-b.md` y las imágenes de `assets/` digan lo mismo.

Lo que solo existe en la variante B va marcado **(solo B)**. Todo lo demás es de las dos variantes.

---

## Paleta

Solo estos tonos. Un lienzo no lee variables CSS, así que van como constantes hexadecimales dentro de `lib/arcade/enjambre.ts`.

| Uso | Color |
| --- | --- |
| Pantalla / fondo del lienzo (`crt-well`) y hueco `o` de los sprites | `#6e8677` |
| Tinta: naves, balas, texto del HUD (`crt-ink`) | `#000000` |
| Línea: puntos del fondo, bomba, rayas, estelas (`crt-line`) | `#2f3b34` |
| Portada: fondo, medio y claro (`game-cover.tsx`) | `#2f3b34`, `#748c7d`, `#8aa293` (y `#0e1511` solo si hiciera falta un negro) |

Sin `shadowBlur`, sin `shadowColor`, sin `globalAlpha`, sin neón ni ningún color prohibido por `CLAUDE.md`. Las scanlines y la viñeta las pone `play-screen.tsx`. Las figuras se distinguen por **forma, relleno y trazo**, nunca por color.

---

## Aspecto en el canvas

Campo cuadrado de 480 × 480 (sin `resize`). Todos los sprites se dibujan a escala ×2 (cada carácter es un cuadrado de 2 × 2 px), salvo los iconos de vidas (×1).

| Elemento | Forma y tamaño | Relleno / trazo | Cómo se distingue sin color |
| --- | --- | --- | --- |
| Fondo | `#6e8677` entero | relleno | — |
| Puntos de fondo | 24 cuadrados de 2×2 en `x = (i × 53) mod 480`, `y = (i × 97 + 30 + reloj × 24) mod 480` | `#2f3b34` | bajan 24 px/s: dan idea de avance; se congelan en pausa |
| NAVE (tú) | sprite `nave` 12×9 → 24×18, centrada en (x, 440) | negro, con hueco `o` de cabina | única figura con base ancha y cañón en punta, abajo |
| ZÁNGANO | sprite `zangano` 10×10 → 20×20 | negro macizo, dos ojos `o` | silueta ancha y maciza, con patas |
| AVISPA | sprite `avispa` 10×10 → 20×20 | negro con 3 franjas `#2f3b34` y aguijón | cuerpo estrecho, rayado, acaba en punta |
| REINA **(solo B)** | sprite `reina` 10×10 → 20×20 | negro con "corona" de 3 picos y collar `#2f3b34` | tres picos arriba: la única con corona |
| PORTADOR **(solo B)** | sprite `portador` 10×10 → 20×20 | solo contorno negro, interior `o` con un núcleo `#2f3b34` | la única hueca |
| CÁPSULA **(solo B)** | sprite `capsula` 10×10 → 20×20 | cuadrado de contorno negro con dos barras negras | cuadrada y con dos barras verticales ("doble") |
| Bala | rectángulo 4×10 | `#000000` macizo | rectángulo estrecho que sube |
| Bomba | sprite `bomba` 8×10 a ×1 | relleno `#2f3b34`, contorno `#000000` de 1 px | rombo que baja; la bala es un rectángulo |
| Estela del picado | ninguna (los puntos del recorrido en `propuesta.html` solo lo ilustran) | — | el picado se lee por el movimiento y el aleteo rápido |
| Chispas enemigas | 4 cuadrados de 3×3 (ver animaciones) | `#000000` y `#2f3b34` | — |
| Chispas de la nave | 8 cuadrados de 4 a 2 px en círculo (radio de 2 a 21 px) | `#000000` y `#2f3b34` | — |
| Texto flotante | `+40`, `+300`… Press Start 2P 8 px | negro con contorno `#6e8677` de 4 px | — |
| Cartel de oleada | `OLEADA n` Press Start 2P 16 px, centrado en (W/2, 250); **(solo B)** en un reto, debajo `RETO` en 12 px en (W/2, 276) | negro con contorno `#6e8677` de 6 px (el de 12 px, de 4 px) | — |
| HUD: puntuación | arriba a la izquierda (12, 22), Press Start 2P 12 px, separador `de-DE` | negro con contorno `#6e8677` de 4 px (`strokeText` por debajo) | — |
| HUD: nivel | arriba a la derecha, `NIVEL n`, alineado a `W − 12` | mismo contorno | — |
| HUD: vidas | una nave `nave` a escala ×1 (12×9) por vida, sobre una placa `#6e8677` de 16×13, en (10 + 18·i, 34) y la nave en (12 + 18·i, 36) | negro | — |
| HUD: doble disparo **(solo B)** | icono `capsula` a ×1 (10×10) en (12, 56) y a su derecha una barra: contorno negro de 2 px de 48×8 en (27, 58), relleno negro de `48 × tiempo / 12` px | negro | solo existe con el efecto activo |
| Cartel `PERFECTO +1.000` **(solo B)** | Press Start 2P 12 px, centrado en (W/2, 330), 1,2 s | negro con contorno `#6e8677` de 4 px | — |
| HUD encima del juego | se dibuja el último | — | — |

Abajo a la derecha no hay HUD (ahí está el botón "VENTANA" en pantalla completa).

---

## Sprites (copiar fila a fila de `SPR` en `assets/propuesta.html`)

`#` = negro `#000000`, `+` = `#2f3b34`, `o` = hueco de pantalla `#6e8677`, `.` = transparente. Cada enemigo tiene dos fotogramas de aleteo (1 y 2), salvo `capsula`, `nave` y `bomba`.

```
zangano1        zangano2        avispa1         avispa2
#........#      ..........      #...##...#      ...####...
##.####.##      ...####...      ##.####.##      .#oo##oo#.
.########.      ..######..      .#oo##oo#.      ##.####.##
..#o##o#..      ..#o##o#..      ..######..      #..####..#
..######..      #.######.#      ..++++++..      ..++++++..
..######..      ##.####.##      ...####...      ...####...
...####...      #..####..#      ...++++...      ...++++...
...#..#...      ...#..#...      ....##....      ....##....
..#....#..      ..#....#..      ....##....      ....##....
..........      ..........      .....#....      .....#....

reina1 (B)      reina2 (B)      portador1 (B)   portador2 (B)
#..#..#..#      .#.#..#.#.      #........#      ..........
##.####.##      .#.####.#.      ##.####.##      ...####...
.########.      .########.      .#oooooo#.      .##oooo##.
.#oo##oo#.      .#oo##oo#.      .#o+oo+o#.      .#o+oo+o#.
##########      ##########      .#o++++o#.      ##o++++o##
.##++++##.      .##++++##.      .#oooooo#.      #.#oooo#.#
..######..      ..######..      ##.####.##      ..######..
...#..#...      ...#..#...      ...#..#...      ...#..#...
..##..##..      ..##..##..      ..#....#..      ..#....#..
..........      ..........      ..........      ..........

capsula (B)     nave (12×9)     bomba (8×10)
##########      .....##.....    ...##...
#oooooooo#      .....##.....    ..#++#..
#oo#oo#oo#      ....####....    .#++++#.
#oo#oo#oo#      ....#oo#....    #++++++#
#oo#oo#oo#      ..########..    #++++++#
#oo#oo#oo#      .##########.    #++++++#
#oo#oo#oo#      ############    #++++++#
#oo#oo#oo#      ####....####    .#++++#.
#oooooooo#      ##........##    ..#++#..
##########                      ...##...
```

Los sprites viven en `lib/arcade/enjambre-sprites.ts` junto a la tabla de enemigos (`ENEMIGOS`; en B también `CAPSULA`); la variante B construye además la ayuda "?" (`enjambreHelp`) a partir de esa misma tabla. La variante A solo usa `zangano`, `avispa`, `nave` y `bomba`.

---

## Animaciones (todas avanzan solo en `update`: se congelan en pausa)

| Animación | Detalle |
| --- | --- |
| Aleteo | 2 fotogramas. En formación, fotograma `floor(reloj × 2 + columna) mod 2` (cambia cada 0,5 s y cada nave va desfasada de su vecina). En aviso y en picado, `floor(reloj × 10) mod 2` (cada 0,1 s) |
| Balanceo de la formación | desplazamiento horizontal `56 × sin(reloj)` px (periodo 6,3 s) y vertical `4 × sin(2 × reloj)` px. **(solo B)** además la separación entre columnas respira: `36 × (1 + 0,10 × sin(1,7 × reloj))` px |
| Aviso del picado | 0,4 s en su sitio: tiembla ±1 px en x (alterna cada 0,05 s) y aletea rápido |
| Explosión enemiga | 4 fotogramas de 0,075 s (0,3 s): cuadrado negro 8×8; cuatro cuadrados negros de 3×3 a ±4 px del centro en cada eje, con un núcleo `#2f3b34` de 4×4; cuatro de 3×3 `#2f3b34` a ±7 px; cuatro de 2×2 `#2f3b34` a ±10 px |
| Explosión de la nave | 6 fotogramas de 0,15 s (0,9 s): 8 cuadrados repartidos en círculo (cada 45°) a radio 2, 5, 9, 13, 17 y 21 px, de 4, 4, 4, 3, 3 y 2 px; los tres primeros negros, el resto `#2f3b34`; núcleo negro de 10×10 en los dos primeros |
| Nave tras reaparecer | 2 s de parpadeo: visible si `floor(inmunidad × 8)` es par |
| Texto flotante | sube 20 px/s durante 0,8 s y desaparece |
| Cartel de oleada | 1,6 s al empezar cada oleada, visible entero (sin parpadeo) |
| Cápsula que cae **(solo B)** | baja a 80 px/s sin girar; no parpadea |
| Cartel de vida extra **(solo B)** | `VIDA EXTRA` Press Start 2P 12 px, centrado en (W/2, 300), 1,2 s, mismo contorno |
| Impacto en la reina **(solo B)** | tras el primer golpe parpadea 0,3 s: visible si `floor(t × 20)` es par |
| Oleada de reto **(solo B)** | 20 zánganos con aleteo rápido (0,1 s) que cruzan el campo en curva (`y = −20 + 120 τ`, `x = 240 ± 180 cos(1,1 τ)`); sin aviso ni explosión distinta |

---

## Portada 96×56

Dibuja `drawCover` el fondo `#2f3b34` y las estrellas `#748c7d`; la rama `id === "enjambre"` añade, con `R(x, y, w, h, color)` y sin antialiasing:

- Una nave "D" (cuerpo 5×4 con dos antenas de 1×1 arriba y dos alas de 1×2 a los lados), a `D(14 + 9·c, 6 + 8·f)` con `c = 0…5` y `f = 0…2`: la fila de arriba en `#8aa293` y las otras dos en `#748c7d`. Es la formación.
- La estela de un picado: cuadrados de 2×2 `#748c7d` en (72, 8), (76, 11), (79, 15), (80, 20), (79, 25) y (76, 29), y la nave que cae, `D(72, 34)` en `#8aa293`.
- Tu nave, en `#8aa293`: `R(42, 41, 2, 3)`, `R(40, 44, 6, 3)` y `R(38, 47, 10, 3)`, y su bala `R(42, 30, 2, 8)`.
- El suelo: `R(6, 52, 84, 1)` en `#748c7d`.

---

## Ayuda "?" **(solo B)**

Diálogo genérico de la cabina (`GAME_HELP`, spec 14), título `ENJAMBRE: NAVES Y OBJETOS`: cinco filas (sprite en fotograma 1, nombre, puntos, efecto) y tres notas. Ver `enjambre-propuesta-ayuda.png`. Las filas salen de la misma tabla de enemigos que usa el juego, para que no se desincronicen.

---

## Imágenes de propuesta (`assets/`, fuente: `propuesta.html`)

| Archivo | Muestra |
| --- | --- |
| `enjambre-propuesta-sprites.png` | Fichas de ZÁNGANO, AVISPA, TU NAVE, BALA y BOMBA (variante A) y de REINA, PORTADOR, CÁPSULA y la escuadra en V (solo B), grandes y a tamaño real; una escena del campo a escala 0,75 con el HUD, la formación de la variante A, una escuadra en picado con su recorrido, un picado solitario, bombas y balas; y el picado paso a paso con sus números |
| `enjambre-propuesta-portada-hud.png` | La portada ×4 y a tamaño real, el HUD de A y el de B (5 vidas y barra del doble disparo), las animaciones en fotogramas (aleteo, balanceo, aviso, explosiones, reaparición, texto flotante, cartel de oleada y fondo) y, rotulado "SOLO VARIANTE B", la escuadra de reina con su +800, la reina con sus 2 golpes, portador → cápsula → doble disparo, la oleada de reto y los carteles |
| `enjambre-propuesta-ayuda.png` | El botón "?" en la barra de la cabina y el diálogo `ENJAMBRE: NAVES Y OBJETOS` (solo B) |

`propuesta.html` enseña una imagen según `?img=N` (1, 2 o 3) y se renderiza con Chrome headless a 1280 px de ancho (alturas 1010, 1210 y 760). Los canvas llevan su altura en `data-alto`.
