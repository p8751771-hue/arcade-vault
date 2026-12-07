# DISEÑO — CRUCE (spec de diseño visual)

> **Estado:** Borrador
> **Tema:** cruzar carriles de tráfico y un río saltando de casilla en casilla hasta los refugios · **id:** `cruce` · **Fecha:** 2026-12-06
> **Objetivo:** Fijar el aspecto de CRUCE (rejilla, figuras, sprites, recetas de vehículos y plataformas, HUD, animaciones, portada y ayuda) con la paleta CRT, para las dos variantes, de modo que `spec-a.md`, `spec-b.md` y las imágenes de `assets/` digan lo mismo.

Lo que solo existe en la variante B va marcado **(solo B)**. Todo lo demás es de las dos variantes.

---

## Paleta

Solo estos tonos. Un lienzo no lee variables CSS, así que van como constantes hexadecimales dentro de `lib/arcade/cruce.ts`.

| Uso | Color |
| --- | --- |
| Pantalla / fondo del lienzo (`crt-well`) y hueco `o` de los sprites | `#6e8677` |
| Tinta: erizo, vehículos, plataformas, muros, texto del HUD (`crt-ink`) | `#000000` |
| Línea: río, hierba, rayas de carril, ruedas, vetas, púas, losas (`crt-line`) | `#2f3b34` |
| Portada: fondo, medio y claro (`game-cover.tsx`) | `#2f3b34`, `#748c7d`, `#8aa293` (y `#0e1511` solo si hiciera falta un negro) |

Sin `shadowBlur`, sin `shadowColor`, sin `globalAlpha`, sin neón ni ningún color prohibido por `CLAUDE.md`. Las scanlines y la viñeta las pone `play-screen.tsx`. Las figuras se distinguen por **forma, relleno y trazo**, y las zonas por **patrón**, nunca por color.

---

## Aspecto en el canvas

Campo cuadrado de 480 × 480 (sin `resize`): 15 columnas × 15 filas de 32 px. Origen arriba a la izquierda; la fila `f` ocupa `y = 32 f … 32 f + 31`. El erizo, el zorro y los iconos de 10×10 se dibujan a ×2; los iconos de vidas, a ×1.

### Zonas

| Fila | Zona | Dibujo |
| --- | --- | --- |
| 0 | HUD | `#6e8677` con una línea `#2f3b34` de 2 px en `y = 30`; puntuación, vidas y nivel (ver "HUD") |
| 1 | Refugios | muros negros en `[0, 24]`, `[72, 120]`, `[168, 216]`, `[264, 312]`, `[360, 408]` y `[456, 480]` (de `y = 32` a 63) con juntas de hueco de 2 px en `y = 41` y `y = 53`; las 5 aberturas son de 48 px, centradas en `x = 48 + 96 k`, con una línea `#2f3b34` de 2 px en `y = 32` y `y = 62` |
| 2–6 | Río | `#6e8677` con rayitas `#2f3b34` de 14×2 en `y = 32 f + 7` y `32 f + 23` cada 96 px, que se desplazan `12 px/s` en la dirección del carril (el desplazamiento no tiene efecto en el juego) |
| 7 y 13 | Mediana y salida | `#6e8677` con hierba: marcas `#2f3b34` de 2×4 en `(16 k + 6, 32 f + 8)` y `(16 k + 14, 32 f + 20)` |
| 8–12 | Carretera | `#6e8677` con un borde negro de 2 px en `y = 256` y otro en `y = 414`, y rayas de carril `#2f3b34` de 16×2 cada 32 px (en `x = 32 k + 8`) en `y = 32 f − 1` para `f = 9…12` |
| 14 | Tiempo | línea `#2f3b34` de 2 px en `y = 448`; etiqueta y barra (ver "HUD") |

### Figuras

Cada carril dibuja sus objetos en `izq` (borde izquierdo) con la fila `f` y la dirección `dir`; las posiciones de las recetas son desplazamientos desde `izq` en el sentido del movimiento: con `dir = −1` se espejan (`x' = izq + anchura − x − w`). `y0 = 32 f`.

| Elemento | Casillas · caja | Receta (rectángulos `x, y, w, h`, de atrás hacia delante) | Cómo se distingue sin color |
| --- | --- | --- | --- |
| ERIZO (tú) | sprite 12×11 a ×2 → 24×22, centrado en `(x, y0 + 16)`; hitbox 16×16 | sprite `erizo1`; `erizo2` mientras salta | redondo, con púas y cabeza al frente |
| COCHE | 2 · 64 px (caja `izq + 2 … izq + 62`) | negro `(2, y0 + 8, 60, 16)`; techo negro `(14, y0 + 4, 32, 6)`; ventanas hueco `(18, y0 + 6, 10, 4)` y `(32, y0 + 6, 10, 4)`; ruedas `#2f3b34` `(10, y0 + 22, 10, 6)` y `(46, y0 + 22, 10, 6)`; faro hueco `(58, y0 + 12, 4, 4)` | cuerpo macizo con techo y ventanas |
| CAMIÓN | 3 · 96 px (caja `2 … 94`) | remolque negro `(2, y0 + 6, 64, 20)` con interior hueco `(4, y0 + 8, 60, 16)` y raya `#2f3b34` `(10, y0 + 16, 44, 2)`; cabina negra `(68, y0 + 10, 26, 16)` con ventana hueco `(84, y0 + 12, 8, 6)`; ruedas `#2f3b34` de 10×5 en `(10 / 40 / 74, y0 + 23)` | remolque hueco y cabina maciza |
| MOTO | 1 · 32 px (caja `2 … 30`) | ruedas negras `(2, y0 + 14, 10, 10)` y `(20, y0 + 14, 10, 10)` con centro hueco de 4×4 en `(5, y0 + 17)` y `(23, y0 + 17)`; barra `(10, y0 + 16, 12, 3)`; asiento `(12, y0 + 11, 8, 5)`; piloto `(14, y0 + 4, 6, 6)`; manillar `(22, y0 + 10, 2, 6)` | la más fina: dos ruedas con piloto |
| TRONCO | 4 · 128 px (caja `2 … 126`) | negro `(2, y0 + 5, 124, 22)`; vetas `#2f3b34` `(12, y0 + 11, 28, 2)`, `(52, y0 + 17, 36, 2)`, `(96, y0 + 11, 20, 2)` y `(30, y0 + 21, 24, 2)`; cortes hueco `(4, y0 + 9, 2, 14)` y `(122, y0 + 9, 2, 14)` | la plataforma larga y maciza |
| BALSA | 3 · 96 px (caja `2 … 94`) | negro `(2, y0 + 5, 92, 22)` y cuatro tablones hueco de 18×14 en `(6 + 22 k, y0 + 9)` | contorno con tablones |
| LOSA | 3 · 96 px (caja `2 … 94`) | tres piedras de 28×20 en `(2, y0 + 6)`, `(34, y0 + 6)` y `(66, y0 + 6)`: contorno negro y relleno `#2f3b34` de 20×12 a 4 px del borde. **Aviso:** cada 0,1 s alterna esa piedra con el relleno hueco. **Hundida:** solo cuatro cuadrados negros de 4×4 en las esquinas de cada piedra | piedras sueltas; hundida = esquinas |
| REFUGIO libre / ocupado | abertura de 48×30 | libre: nada dentro; ocupado: `erizo1` a ×2 centrado, con su base en `y = 59` | ocupado = sprite dentro |
| ZORRO **(solo B)** | sprite 10×10 a ×2 → 20×20, centrado en `(x, 7 × 32 + 16)`; hitbox 16×16 | sprite `zorro` (orejas y cola hacia atrás), espejado si `dir = −1` | animal alargado con orejas, en la mediana |
| CEPO **(solo B)** | sprite 10×10 a ×2 → 20×20 centrado en la abertura `(48 + 96 k, 48)` | sprite `cepo`; en aviso parpadea cada 0,1 s (visible si `floor(t × 10)` es par) | dos hileras de dientes |
| BELLOTA **(solo B)** | sprite 10×10 a ×2 → 20×20 centrado en la abertura | sprite `bellota`; parpadea cada 0,1 s los últimos 1,5 s | redonda con sombrerete |
| Texto flotante | `+150`, `+350`, `+200`… Press Start 2P 8 px, centrado en el refugio (o en `(W/2, 250)` para el `+200` de ronda) | negro con contorno `#6e8677` de 4 px; sube 20 px/s durante 0,8 s | — |
| Cartel | `NIVEL n` (y `+200` de ronda): Press Start 2P 16 px, centrado en `(W/2, 250)` | negro con contorno `#6e8677` de 6 px | — |
| Cartel `VIDA EXTRA` **(solo B)** | Press Start 2P 12 px, centrado en `(W/2, 300)`, 1,2 s | negro con contorno `#6e8677` de 4 px | — |

Abajo a la derecha no hay HUD (ahí está el botón "VENTANA"). El HUD se dibuja el último.

### HUD

| Elemento | Posición y estilo |
| --- | --- |
| Puntuación | `(12, 22)`, Press Start 2P 12 px, `#000000`, `toLocaleString("de-DE")`; sin contorno (la banda 0 está vacía) |
| Nivel | `NIVEL n` alineado a `g.W − 12`, `y = 22`, mismo estilo |
| Vidas | un `erizo1` a ×1 (12×11) por vida, en `(164 + 18 i, 10)`; hasta 3 en A y hasta 5 en B **(solo B: 4.º y 5.º)** |
| Tiempo | `TIEMPO` Press Start 2P 8 px en `(12, 472)`; barra: contorno negro de 2 px de 280×14 en `(68, 460)`, interior hueco de 276×10 y relleno negro de `276 × tiempo / tiempoMax` px; con 5 s o menos parpadea (relleno visible si `floor(reloj × 4)` es par) |

---

## Sprites (copiar fila a fila de `SPR` en `assets/propuesta.html`)

`#` = negro `#000000`, `+` = `#2f3b34`, `o` = hueco de pantalla `#6e8677`, `.` = transparente. `erizo1` y `erizo2` miden 12×11; los demás son iconos de 10×10 (los de la ayuda "?" a ×3, y el refugio, el zorro, el cepo y la bellota también en el campo a ×2). Los vehículos y las plataformas del campo no son sprites: se dibujan con las recetas de arriba; sus iconos de 10×10 son para la ayuda.

```
erizo1 (12×11)   erizo2 (12×11)   coche (10×10)    camion (10×10)
....####....     ....####....     ..........       ..........
...#o##o#...     ...#o##o#...     ..######..       #######...
....####....     ....####....     .#oo##oo#.       #ooooo#...
.#.######.#.     #..######..#     ##########       #ooooo####
.##+#++#+##.     .##+#++#+##.     ##########       #ooooo#oo#
###+#++#+###     ###+#++#+###     #########o       ##########
##+##++##+##     ##+##++##+##     .##....##.       ##########
###+#++#+###     ###+#++#+###     .##....##.       .##..##.##
.##+#++#+##.     .##+#++#+##.     ..........       .##..##.##
.#.######.#.     #..######..#     ..........       ..........
.....##.....     .....##.....

moto (10×10)     tronco (10×10)   balsa (10×10)    losa (10×10)
..........       ..........       ..........       ..........
....##....       ..........       ..........       ..........
...####.#.       ..........       ##########       ..........
...###.##.       ##########       #oo#oo#oo#       ###.###.##
.########.       #oo###+###       #oo#oo#oo#       #+#.#+#.##
#oo#..#oo#       #oo+###+##       #oo#oo#oo#       ###.###.##
.##....##.       ##########       ##########       ..........
..........       ..........       ..........       ..........
..........       ..........       ..........       ..........
..........       ..........       ..........       ..........

refugio (10×10)  zorro (10×10)    cepo (10×10)     bellota (10×10)
..........       .......#.#       ..........       .....#....
##########       .......###       ..........       ..++++++..
##########       ..######o#       #.#.#.#.#.       .++++++++.
##oooooo##       .#########       ##########       ..######..
##oooooo##       ++#######.       #oooooooo#       .########.
##oooooo##       .+.#...#..       ##########       .#o######.
##++++++##       ...#...#..       #.#.#.#.#.       .########.
##########       ..........       ..........       ..######..
..........       ..........       ..........       ...####...
..........       ..........       ..........       ....##....
```

La variante A usa `erizo1`, `erizo2`, `coche`, `camion`, `moto`, `tronco`, `balsa`, `losa` y `refugio` (9). La variante B añade `zorro`, `cepo` y `bellota` (12). Los sprites viven en `lib/arcade/cruce-datos.ts`; `OBJETOS` guarda los iconos de la ayuda y la variante B construye además `cruceHelp` con `EXTRAS`.

---

## Animaciones (todas avanzan solo en `update`: se congelan en pausa)

| Animación | Detalle |
| --- | --- |
| Salto | 0,12 s. El sprite se interpola de `(x0, fila0)` a `(x, fila)`, sube `8 × sen(π · t / 0,12)` px sobre la línea y usa `erizo2` mientras salta; deja una sombra `#2f3b34` de 14×2 en `(x − 7, 32 × fila + 27)` |
| Río | las rayitas se desplazan 12 px/s en la dirección de su carril |
| Losa | ciclo de 5,4 s: firme 3,0 s, aviso 0,8 s (alterna rellena / hueca cada 0,1 s) y hundida 1,6 s (cuatro esquinas por piedra); el desfase de la losa `i` de un carril de `n` es `i × 5,4 / n` s |
| Atropello | 0,9 s en seis fotogramas de 0,15 s: el erizo aplastado (rectángulo negro de 28×8 en `(x − 14, y0 + 20)` y cuatro púas `#2f3b34` de 2×6 en `(x − 11 + 7 s, y0 + 14)`, `s = 0…3`) se ve en los fotogramas 0, 2 y 4 y no en los otros |
| Agua | 0,9 s: contornos cuadrados negros de 2 px centrados en `(x, y0 + 16)`: de 0 a 0,3 s uno de 10 px; hasta 0,6 s además uno de 18 px; hasta 0,9 s además uno de 26 px y un núcleo `#2f3b34` de 4×4 |
| Tiempo y golpe | 0,9 s: el erizo se queda donde está y parpadea (visible si `floor(t × 8)` es par) |
| Refugio lleno | 0,6 s: el erizo en la abertura y un texto flotante `+150`, `+350`… sobre ella; después reaparece en la salida |
| Ronda completa | 1,2 s con el cartel `+200` y después el cartel `NIVEL n` 1,6 s |
| Textos flotantes | suben 20 px/s durante 0,8 s y desaparecen |
| Cartel de nivel | 1,6 s al empezar la partida y cada nivel, visible entero (sin parpadeo) |
| Barra de tiempo | con 5 s o menos parpadea cada 0,25 s |
| Zorro **(solo B)** | patrulla la fila 7 a `60 × factor(nivel)` px/s; no tiene fotogramas de aleteo, solo se espeja al dar la vuelta |
| Cepo **(solo B)** | aviso 0,8 s parpadeando cada 0,1 s y cerrado 3,2 s fijo |
| Bellota **(solo B)** | fija durante 4,5 s y parpadea cada 0,1 s los últimos 1,5 s |
| Cartel `VIDA EXTRA` **(solo B)** | 1,2 s, centrado en `(W/2, 300)` |

---

## Portada 96×56

Dibuja `drawCover` el fondo `#2f3b34` y las estrellas `#748c7d`; la rama `id === "cruce"` añade, con `R(x, y, w, h, color)` y sin antialiasing:

- **Muro de refugios:** `R(2, 2, 92, 7)` en `#748c7d` con cinco aberturas del color de fondo `#2f3b34` de 10×5 en `(9 + 18 k, 3)` y, en la tercera, un erizo `R(48, 4, 4, 3)` en `#8aa293`.
- **Río:** troncos y balsas `#748c7d` de 4 de alto: en `y = 13`, `R(6, 13, 26, 4)` y `R(50, 13, 26, 4)`; en `y = 20`, `R(16, 20, 18, 4)`, `R(46, 20, 18, 4)` y `R(76, 20, 18, 4)`; en `y = 27`, `R(2, 27, 30, 4)` y `R(44, 27, 30, 4)`. Sobre el primer tronco, la cabeza de un erizo: `R(17, 10, 4, 3)` en `#8aa293`.
- **Mediana:** `R(2, 33, 92, 2)` en `#748c7d`.
- **Carretera:** coches `#8aa293` de 10×5 en `(10, 38)`, `(44, 38)` y `(72, 38)`; un camión `R(18, 45, 22, 5)` y una moto o coche `R(62, 45, 14, 5)`; rayas de carril `#748c7d` de 3×1 cada 6 px en `y = 43`, desde `x = 2` hasta 91.
- **Salida:** `R(2, 50, 92, 1)` en `#748c7d` y el erizo, `R(45, 52, 6, 3)` en `#8aa293`.

---

## Ayuda "?" (`GAME_HELP`)

Diálogo genérico de la cabina (spec 14), título `CRUCE: QUÉ HAY EN EL CAMINO`. Cada fila lleva el icono de 10×10 (el campo `icono` de `OBJETOS` o el sprite del extra), el nombre, los puntos o el efecto corto y la explicación. **A: siete filas; B: diez** (las tres últimas son solo de B). Las filas con `negative` (barra negra a la izquierda) son las que quitan una vida.

| Icono | Nombre | Puntos | Efecto |
| --- | --- | --- | --- |
| `coche` | COCHE | −1 VIDA | 2 casillas · 48 y 72 px/s · te atropella |
| `camion` | CAMIÓN | −1 VIDA | 3 casillas · 36 y 56 px/s · remolque hueco |
| `moto` | MOTO | −1 VIDA | 1 casilla · 110 px/s · la más rápida |
| `tronco` | TRONCO | APOYO | 4 casillas · te lleva; fuera del campo, te ahogas |
| `balsa` | BALSA | APOYO | 3 casillas · te lleva; fuera del campo, te ahogas |
| `losa` | LOSA | APOYO | 3 casillas · se hunde cada 5,4 s (aviso 0,8 s) |
| `refugio` | REFUGIO | +50 + TIEMPO | uno lleno no vale otra vez · 5 llenos: +200 |
| `zorro` **(solo B)** | ZORRO | −1 VIDA | pasea por la mediana desde el nivel 2 |
| `cepo` **(solo B)** | CEPO | −1 VIDA | trampa en un refugio libre; avisa 0,8 s |
| `bellota` **(solo B)** | BELLOTA | +200 | bonus en un refugio libre · dura 6 s |

Las cifras de velocidad salen de `OBJETOS` y de la tabla de carriles del mapa 1, no se escriben a mano. Tres notas: «Cada fila nueva suma 10; cada refugio, 50 más 10 por segundo que sobra. El tiempo por intento baja con el nivel.», «Saltas de casilla en casilla con las flechas o WASD: una pulsación, un salto. El nivel sube al llenar los cinco refugios.» y «Cada nivel aumenta un 15 % la velocidad del tráfico y del río, hasta el nivel 9.» (**solo B:** se le añade «Vida extra a 5.000 y cada 10.000.»). Ver `cruce-propuesta-ayuda.png`, que dibuja las diez filas con las de B marcadas.

---

## Imágenes de propuesta (`assets/`, fuente: `propuesta.html`)

| Archivo | Muestra |
| --- | --- |
| `cruce-propuesta-sprites.png` | Fichas del ERIZO (quieto y en salto), COCHE, CAMIÓN, MOTO, TRONCO, BALSA, LOSA (firme, aviso y hundida), REFUGIO (libre y ocupado) y TIEMPO, y, con borde discontinuo y rótulo «B», ZORRO, CEPO y BELLOTA; cada una grande y a tamaño real; el campo completo a escala 0,75 con el HUD (mapa 1, nivel 2), la leyenda de las filas y los puntos |
| `cruce-propuesta-portada-hud.png` | La portada ×4 y a tamaño real, el HUD de A (3 vidas) y de B (5 vidas) con la barra de tiempo, las animaciones en fotogramas (salto, losa, atropello, agua, refugio lleno, carteles) y, rotulado «SOLO VARIANTE B», el zorro, el cepo en aviso y cerrado, la bellota, el cartel `VIDA EXTRA` y el mapa 2 con los extras |
| `cruce-propuesta-ayuda.png` | El diálogo `CRUCE: QUÉ HAY EN EL CAMINO` con las diez filas (las tres de B marcadas con «B») y sus notas |

`propuesta.html` enseña una imagen según `?img=N` (1, 2 o 3) y se renderiza con Chrome headless a 1280 px de ancho (alturas 1040, 1240 y 860). Los canvas llevan su altura en `data-alto`.
