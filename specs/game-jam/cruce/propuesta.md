# CRUCE · propuesta de game jam

> **Tema:** cruzar carriles de tráfico y un río saltando de casilla en casilla hasta los refugios · **Ángulo:** ARCADE · **Fecha:** 2026-12-06
> **Estado:** Elegida (variante A) → specs/23-juego-cruce.md
> **id:** `cruce` · **Categoría:** ARCADE (subcategoría HABILIDAD) · **Coste:** A = M, B = L

## La idea

Un erizo sale de la casilla central de abajo y salta, una casilla por pulsación, a través de cinco carriles de tráfico y cinco de río hasta uno de los cinco refugios del muro de arriba. En la carretera, tocar un vehículo cuesta una vida; en el río hay que posarse en un tronco, una balsa o una losa (que se hunde cada 5,4 s) y dejarse llevar sin salir del campo. Puntúas por cada fila nueva, por cada refugio y por el tiempo que sobra; un refugio ocupado no vale otra vez, y llenar los cinco sube de nivel (+15 % de velocidad). La partida acaba al perder las 3 vidas. Es un juego de cruce "estilo Frogger" como referencia de género.

**Material de partida.** `frogger.md` era un spec escrito para otro proyecto (retirado del repo al crear esta propuesta); solo se ha usado como material de mecánica (rejilla discreta, vehículos de varias longitudes, plataformas que se hunden, cinco refugios, tiempo por intento, puntos por fila, refugio y tiempo, +15 % por nivel, tres vidas). Se ha descartado su componente React, su ruta, su modal, su SQL, sus colores, su canvas de 640 × 560 y su nombre. Personaje, plataformas, refugios y cifras son propios.

## Cómo encaja con el tema

El tema es literalmente el juego: carriles de tráfico, un río, saltar de casilla en casilla (rejilla de 15 × 15 casillas de 32 px, un salto de 0,12 s por pulsación) y refugios al final (cinco aberturas en un muro). El personaje, el erizo, y las plataformas (tronco, balsa, losa) son propios, sin rana ni tortugas: el erizo se lee por sus púas, las plataformas por su silueta y relleno, y las zonas (río, carretera, hierba) por su patrón, no por color.

## Criterios

| Criterio (`game-planner`) | Valoración | Por qué |
| --- | --- | --- |
| Diversidad de categorías | ~ | ARCADE ya tiene a LADRILLOS y CULEBRA, pero este es un cruce de reflejos y planificación en rejilla con tiempo, distinto de una pala, un tablero que crece o un disparo. |
| Factibilidad en Canvas 2D con el motor actual | ✔ | Ninguna de las dos variantes necesita extender el motor: usa `g.pressed`, `pauseOnScreenChange`, `GAME_HELP` y `TOUCH_PADS`, todo existente. |
| Reconocimiento clásico de la mecánica | ✔ | "Cruza la carretera y el río saltando hasta la meta" se entiende en segundos; la losa que se hunde se aprende con la primera. |
| Estética solo con `#000` y `#2f3b34` sobre `#6e8677` | ✔ | Vehículos, plataformas y refugios se distinguen por forma, relleno y patrón (macizo, hueco, tablones, piedras); la mecánica no depende del color. |
| Puntuación entera 0–99 999 999 comparable entre partidas | ✔ | Puntos enteros (10 por fila, `50 + 10 × s` por refugio, +200 por ronda), sin multiplicador por nivel; unos 1.000–2.500 por ronda. |
| Novedad | ✔ | No repite un juego implementado ni un id usado; `cruce` es una entrada del TO DO. |
| Desempate: partida de pocos minutos, coste | ✔ | 3 vidas y hasta 30 s por intento (menos en niveles altos): unos 3–6 minutos. Coste A = M, B = L. |

## Variante A vs variante B

| | **A — base** | **B — ambiciosa** |
| --- | --- | --- |
| Campo | 15 × 15 casillas de 32 px, 10 carriles (5 de río, 5 de carretera), un mapa | Igual, con dos mapas que se alternan por nivel |
| Objetos | COCHE, CAMIÓN, MOTO, TRONCO, BALSA, LOSA (se hunde) | + ZORRO (patrulla la mediana desde el nivel 2), CEPO (cierra un refugio libre) y BELLOTA (+200) |
| Refugios | 5; uno ocupado mata, un muro no | Igual, más cepo y bellota |
| Vidas | 3 | 3, con vida extra a 5.000 y cada 10.000 (máx. 5) |
| Ayuda "?" | 7 filas | 10 filas |
| Controles | `← ↑ ↓ →` / `W A S D` saltar, cruceta táctil | Los mismos |
| Huecos del motor | ninguno | ninguno (usa `GAME_HELP` y `TOUCH_PADS`, ya existentes) |
| Coste | M | L |
| Riesgo | Equilibrar huecos y velocidades de los carriles (solo cifras y topes) | Dos mapas y tres extras que equilibrar a la vez; se puede parar tras el paso 3 con la A jugable |

## Recomendación

**Implementar la variante A primero.** Ya es un juego completo, no pide cambios en el motor y deja el equilibrio de los carriles, que es lo difícil, en un sistema pequeño (un mapa, un peligro fijo por zona). El zorro, el cepo, la bellota, las vidas extra y el segundo mapa de la B se pueden añadir después como un segundo spec sobre el mismo `lib/arcade/cruce.ts`; la ayuda "?" ya existe en A con siete filas y gana tres en B. Mientras se implementa A conviene dejar `snapshot()` legible (ya está en el spec) para la skin 3D posterior.

## Imágenes de propuesta

- `assets/cruce-propuesta-sprites.png`: fichas de cada figura (erizo, coche, camión, moto, tronco, balsa, losa, refugio, tiempo y, con borde discontinuo, zorro, cepo y bellota de la B), grandes y a tamaño real, el campo completo a escala 0,75 con el HUD, las filas y los puntos.
- `assets/cruce-propuesta-portada-hud.png`: la portada 96×56 (×4 y real), el HUD de A y de B, las animaciones en fotogramas y, en "SOLO VARIANTE B", el zorro, el cepo, la bellota, el cartel de vida extra y el mapa 2.
- `assets/cruce-propuesta-ayuda.png`: el diálogo `CRUCE: QUÉ HAY EN EL CAMINO` con sus diez filas (las tres últimas, de la B, marcadas).

## Riesgos

- **Apoyo y colisión justos:** el apoyo usa exactamente la anchura dibujada de cada objeto; un criterio comprueba arrastre y apoyo, y la losa avisa 0,8 s antes de hundirse.
- **Equilibrio de los carriles:** huecos de 2 a 5 casillas y velocidades de 36 a 110 px/s en el nivel 1, con topes en los niveles 7 (tiempo) y 9 (velocidad ×2,2); el paso de verificación comprueba las reglas con un script de Node y a mano.
- **Salto en el gamepad táctil:** un salto por toque y una pulsación guardada; sin repetición al mantener (pregunta abierta). La revisión móvil lo comprobará.
- **Distinguir el erizo y los objetos a 24 px:** silueta y relleno distintos, y la ayuda los enseña a ×3.
- **Parecido con un juego comercial:** nombre, personaje, plataformas y refugios propios; solo el género es la referencia.
- **Columna `games.category`:** si la parte 2 del spec 19 no estuviera aplicada en esa base, el `insert` necesita el valor `'ARCADE'`; el paso de migración lo comprueba.

## Archivos

- `specs/game-jam/cruce/propuesta.md` (este archivo)
- `specs/game-jam/cruce/spec-a.md`
- `specs/game-jam/cruce/spec-b.md`
- `specs/game-jam/cruce/diseno.md`
- `specs/game-jam/cruce/assets/propuesta.html`
- `specs/game-jam/cruce/assets/cruce-propuesta-sprites.png`
- `specs/game-jam/cruce/assets/cruce-propuesta-portada-hud.png`
- `specs/game-jam/cruce/assets/cruce-propuesta-ayuda.png`
