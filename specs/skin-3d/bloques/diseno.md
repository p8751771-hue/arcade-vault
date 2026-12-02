# BLOQUES 3D · diseño

> **Estado:** Borrador
> **Juego:** `bloques` · **Fecha:** 2026-12-01
> **Objetivo:** Fijar el aspecto 3D de BLOQUES (la torre en la plaza, las celdas low-poly, las cuatro cámaras, las ayudas, el HUD y el monumento) que comparten las variantes A y B; lo que solo existe en B va marcado **(B)**.

> **Nota (2026-12-02):** los specs de esta carpeta tienen un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)": firmas reales del kit, menú radial con Q en lugar del ciclo con C, modo libre y el imán apagado en 3D. El estado no cambia.

Specs: [`spec-a.md`](spec-a.md) y [`spec-b.md`](spec-b.md). Mecanismo común: `specs/skin-3d/base/`. Imágenes: `assets/bloques-3d-camaras.png`, `assets/bloques-3d-modelos.png`, `assets/bloques-3d-ranking.png`.

---

## Paleta usada

Solo los seis tonos de la marca (spec 04):

| Tono | En BLOQUES 3D |
| --- | --- |
| `#6e8677` | fondo del pozo (plano, como el fondo 2D); placas del HUD; fondo del PLANO |
| `#748c7d` | suelo de la plaza; lados izquierdos y caras traseras de celdas y torre |
| `#8aa293` | cielo; tapas de celdas, zócalo y jambas; placa del monumento |
| `#2f3b34` | frente de las celdas y de su botón; lados derechos; puntos de la rejilla; rejilla del suelo |
| `#0e1511` | caras medias del material "oscuro" (horizonte, peana, ruinas **(B)**, pila apagada **(B)**) |
| `#000000` | aristas de todo; muescas; indicador; texto del HUD y del monumento; estela **(B)** |

Sin luces de three.js, sin `emissive`, sin niebla, sin bloom, sin sombras de color.

## La torre y la plaza

Ejes de la escena: x a la derecha, y hacia el fondo, z arriba; 1 unidad = 1 px lógico. Columna `i` → `x = -120 + 24i + 12`; fila `j` → `z = 492 - 24j`.

```
              remates ▲         ▲            (B: dintel 304×32×16 entre ellos)
                     ┃█  fondo  █┃  ← jambas: 5 sillares de 16×32×96 (junta cada 4 filas)
        480 de alto  ┃█ #6e8677 █┃
        (20 filas)   ┃█  · · ·  █┃     pieza que cae ↓ (la gravedad del juego)
                     ┃█ ▣▣  ▣▣▣ █┃     celdas: cubos 22 con botón 12×12×3
           zócalo ═══╧═══▲▲▲═══╧═══   304×72×24, muescas en la tapa
   plaza #748c7d con rejilla cada 48 ·············· monumento en (430, 220), -20°
```

## Aspecto de cada figura

| Figura | Forma | Tamaño | Tono por cara ("claro" salvo que se diga) | Contorno | Cómo se distingue sin color |
| --- | --- | --- | --- | --- | --- |
| Celda (pieza que cae y asentadas) | cubo + botón (el filete 2D) | 22 × 22 × 22; botón 12 × 12 × 3 a 5 del borde | frente `#2f3b34`, tapa `#8aa293`, izq. `#748c7d`, der. `#2f3b34` | negro 2 px | cubo oscuro sobre fondo `#6e8677`, cuadrado del botón |
| Pieza (7 formas) | 4 celdas | según `SHAPES` | como la celda | negro | por la forma, como en 2D |
| Zócalo | caja | 304 × 72 × 24 | tapa `#8aa293`, frente `#2f3b34` | negro | base clara de la torre |
| Jambas | 2 × 5 sillares | 16 × 32 × 96 | como la celda | negro | columnas con juntas cada 4 filas |
| Remates | pirámides | base 16 × 32, alto 24 | por caras | negro | puntas sobre las jambas |
| Fondo del pozo | plano + 171 puntos 2 × 2 | 240 × 480 | `#6e8677` plano; puntos `#2f3b34` | — | igual que el fondo 2D |
| Muescas | triángulo | 14 × 14 | `#000000` | — | triángulo negro sobre tapa clara |
| Monumento | peana octogonal + monolito con placa (kit) | 300 × 80 × 24; 240 × 340 × 40 | "oscuro" / "claro"; placa `#8aa293` | negro | placa con texto negro |
| **(B)** Dintel | caja | 304 × 32 × 16 | por caras | negro | arco sobre la boca |
| **(B)** Lanzadera | poste hexagonal r 8 × 528 + plataforma 96 × 56 × 8 + pieza siguiente a 0,75 | — | por caras | negro | poste con la pieza encima |
| **(B)** Columna de niveles | piedras octogonales r 20 × 18 + remate | 1 piedra por nivel (≤ 12) | por caras | negro | pila de piedras |
| **(B)** Ruinas | 5 montones de 4 cubos de 46 | a 520–820 detrás | "oscuro" | negro | siluetas oscuras con forma de pieza |
| **(B)** Esquirla | tetraedro | arista ~16 | por caras | negro | no es cúbica |

## Cámaras

```
  vista de planta (y hacia arriba = hacia el fondo)

                      ┌───────── monumento (430, 220)
       torre ▐████▌   │
             ─────── y = 0         ● RANKING (238, -306, z 230)
        ● TERCERA (x ±60, y -300, z pieza+90)
       ● PRIMERA (x pieza, y -90, z tapa+40)
  ● GENERAL (18° a la izq., 10° arriba, distancia que encaja la torre)
  LIBRE: órbita alrededor de (0, 12, 264), 150–1 600, polar 5°–85°
```

| Cámara | Rótulo | FOV | Pose | Movimiento | Movimiento reducido |
| --- | --- | --- | --- | --- | --- |
| General | GENERAL | 30° | 18° a la izquierda, 10° arriba; torre encajada en el hueco del tablero 2D (`boardX - 32 … boardX + 272` en ventana, `boardX - 72 … boardX + 312` en ancho) con desplazamiento óptico | quieta | igual; es la inicial |
| Tercera (grúa) | TERCERA | 60° | ojo `(clamp(cx,±60), -300, cz + 90)`, mira `(…, 0, cz - 110)` | sigue 0,15 s | se pega a la pose |
| Primera (desde la pieza) | PRIMERA | 75° | ojo `(cx, -90, top + 40)`, mira `(cx, 0, bottom - 40)`; la pieza **no** se oculta | 0,1 s | sin amortiguado |
| Libre | LIBRE | 50° | órbita del kit con centro `(0, 12, 264)` | ratón | sin inercia |
| Ranking | — | 45° | ojo `(238, -306, 230)`, mira `(423, 201, 194)` | viaje 1,2 s | instantáneo |

Ancho panorámico (spec 09): FOV vertical fijo, se gana plaza a los lados; solo la general cambia su hueco según `layout`.

## Ayudas de visión (no en la general)

- **PLANO** en el HUD: tablero a 5 px por celda (50 × 100, borde negro 2 px, fondo `#6e8677`) con la pieza, etiqueta "PLANO" 10 px. Ventana: arriba a la izquierda (x 10–62, y 30–130). Ancho: panel izquierdo, y 272–372.
- **Muescas** en la tapa del zócalo bajo las columnas de la pieza.
- **Indicador** del kit hacia la pieza si sale del encuadre (sobre todo en la libre).

## HUD

El de 2D, en las mismas posiciones (ventana: todo en el panel derecho, centro 370; ancho: PUNTUACIÓN / NIVEL / VIDAS a la izquierda, SIGUIENTE / LÍNEAS a la derecha), Press Start 2P 10 / 14 px en negro, cada texto sobre placa `#6e8677` con 4 px de margen. Rótulo de cámara abajo, centrado en el hueco del tablero, 1,5 s.

## Animaciones

| Animación | Variante | Normal | Movimiento reducido |
| --- | --- | --- | --- |
| Cambio de cámara | A y B | 0,6 s | instantáneo |
| Seguimiento | A y B | 0,15 s / 0,1 s | sin amortiguado |
| Viaje al monumento | A y B | 1,2 s | instantáneo |
| Golpe al asentar | **B** | 0,9 → 1 de alto en 0,10 s | ninguno |
| Estela de caída instantánea | **B** | 3 líneas negras, 0,15 s | ninguna |
| Sacudida (caída instantánea / 4 líneas) | **B** | 3 u, 0,12 s / 6 u, 0,25 s; solo tercera y primera | ninguna |
| Esquirlas al borrar | **B** | 10 por fila, 0,7 s, gravedad 600 u/s² | ninguna |
| Piedra de nivel | **B** | sube en 0,4 s | aparece |
| Pieza siguiente en la lanzadera | **B** | cae 40 u en 0,2 s | aparece |
| Apagado de la pila al terminar | **B** | 30 ms por fila, 0,6 s, antes del viaje | ninguno |

## Qué solo existe en B

Dintel, lanzadera con la pieza siguiente en 3D, columna de niveles, ruinas, esquirlas, estela, sacudidas, golpe al asentar, apagado y los contadores `events` del snapshot.

## Imágenes de propuesta

- `assets/bloques-3d-camaras.png`: la misma jugada en 2D, en la general 16:9 y en las cuatro cámaras con HUD, PLANO y rótulo; ayudas de visión.
- `assets/bloques-3d-modelos.png`: la celda desde 3 ángulos y su equivalente 2D, las 7 piezas, la torre con sus fichas y el decorado y la esquirla de B.
- `assets/bloques-3d-ranking.png`: la plaza con el monumento y el recorrido del viaje, tres momentos del viaje con el modal de fin, estados de la placa y el apagado de B.

Fuente: `assets/propuesta.html` (`?img=1`, `?img=2`, `?img=3`).
