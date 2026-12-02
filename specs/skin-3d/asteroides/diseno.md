# ASTEROIDES 3D · diseño

> **Estado:** Borrador
> **Juego:** `asteroides` · **Fecha:** 2026-12-01
> **Objetivo:** Fijar el aspecto del campo espacial low-poly de ASTEROIDES (modelos, plano de vuelo, franja de envoltura, cámaras, ayudas, monumento y HUD) que comparten `spec-a.md` y `spec-b.md`.

> **Nota (2026-12-02):** los specs de esta carpeta tienen un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)": firmas reales del kit, menú radial con Q en lugar del ciclo con C, modo libre y el imán apagado en 3D. El estado no cambia.

Lo que solo existe en la variante B va marcado **(B)**. Base común: `specs/skin-3d/base/diseno.md` (material por caras, aristas, escenario, cámaras, monumento y HUD del kit).

---

## Paleta usada

Solo los seis tonos de la marca (spec 04):

| Tono | Uso en ASTEROIDES 3D |
| --- | --- |
| `#6e8677` | suelo del campo y de la franja de envoltura; placas del HUD y del radar |
| `#748c7d` | suelo exterior; cara media de las rocas; **(B)** cara media de las esquirlas |
| `#8aa293` | cielo; cara iluminada de las rocas; placa del monumento |
| `#2f3b34` | sombras de las rocas; rayado de la franja; cara de arriba de la nave, la llama y las balas; cara en sombra de las rocas; **(B)** tramos apagados del anillo |
| `#0e1511` | caras medias de la nave, la llama, las balas y **(B)** el cinturón y el marco de cabina |
| `#000000` | aristas de todo; silueta y sombra de la nave; caras en sombra del material "oscuro"; HUD, radar, mira, indicadores; borde de la franja |

Sin luces de three.js, sin `emissive`, sin brillos, sin transparencias de color, sin niebla.

## Aspecto 3D

Unidades = px lógicos. Plano de vuelo: `z = 48` (centro de nave, rocas y balas).

| Figura | Forma | Tamaño | Tono por cara | Contorno | Cómo se distingue sin color |
| --- | --- | --- | --- | --- | --- |
| Nave | dardo de 8 triángulos: ecuador = contorno 2D (nariz 14, alas −10/±9, muesca −6), lomo +6, quilla −3 | 24 × 18 × 9 | "oscuro": arriba `#2f3b34`, lados `#0e1511` / `#000` | aristas 2 px + silueta 2 px siempre encima | forma de flecha, la única figura oscura con punta |
| Llama | pirámide de 4 triángulos detrás de la muesca | largo 8–14 (11 fijo con movimiento reducido) | "oscuro" | 2 px | sale de la cola solo al acelerar |
| Roca grande | bipirámide facetada sobre sus 8–11 puntos | ancho 60–92, alto 48 (z 24–72) | "claro": `#8aa293` / `#748c7d` / `#2f3b34` | 2 px | poliedro irregular grande |
| Roca mediana | ídem | ancho 30–46, alto 24 | "claro" | 2 px | mismo poliedro a la mitad |
| Roca pequeña | ídem | ancho 15–23, alto 12 | "claro" | 2 px | mismo poliedro a un cuarto |
| Bala | octaedro, siempre encima | radio 3 | "oscuro" | 2 px | punto oscuro de 8 caras |
| Sombras | contorno 2D en el suelo (`z = 1`) | el del 2D | rocas `#2f3b34`, nave `#000` | — | la vista 2D de siempre, desde cualquier ángulo |
| Franja de envoltura | suelo alrededor del campo (TERCERA y PRIMERA) | 160 de ancho | `#6e8677` con diagonales `#2f3b34` cada 24 | borde exterior `#000` discontinuo 8/6 | rayado: "esto es el otro lado" |
| Roca que tapa la nave | la roca, sin caras | — | — | aristas discontinuas 1,5 px (5/4) | malla de alambre |
| **(B)** Esquirla | tetraedro | lado r/4 | "claro" | 2 px | 4 caras, sin sombra, 0,5 s |
| **(B)** Pieza de nave | triángulo suelto | el de la nave | "oscuro" | 2 px | trozo de la flecha |
| **(B)** Estela | 2 octaedros sin aristas | radio 2 y 1,2 | "oscuro" | — | puntos que se achican detrás de la bala |
| **(B)** Cinturón | 20 icosaedros achatados | radio 18–58, a 700–950 del centro | "oscuro" | 2 px | rocas oscuras, lejos y fuera del campo |
| **(B)** Marco de cabina | 2 montantes en V + salpicadero | ≤ 18 % de abajo de la pantalla | "oscuro" | 2 px | solo en PRIMERA |
| **(B)** Anillo de proximidad | octógono en el suelo alrededor de la sombra de la nave | radio 120 | tramo cerca `#000` 3 px, lejos `#2f3b34` 1 px | — | el radar en el suelo |

## Cámaras

```
  GENERAL (quieta)                   TERCERA (sigue la nariz)             PRIMERA (cabina)
     ●  30° desde la vertical             ●  z 118 (70 sobre el vuelo)          ●→ 4 delante, z 53, 6° abajo
      \  FOV 40°, 4 esquinas a z 72        \                                    FOV 80°, nave oculta
       \                                    \ 110 atrás        mira 120 →       mira en el centro
  ──────●──────── campo (recorte)    ────────▲──────────────●──── z 48      ──── ▲ ───────────────
                                           nave                              nave

  LIBRE: órbita del kit alrededor del centro del campo (recorte en los bordes)
  RANKING: ojo (W/2 + 60, y 0, z 210) → monumento en (W/2, y -600); viaje 1,2 s

  Planta (y lógica hacia abajo):
          [MONUMENTO]  y -600
               ↑ (mira)
      ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  franja 160 (solo TERCERA y PRIMERA)
      ┊   ● RANKING  y 0   ┊
      ┊  ┌────────────┐    ┊
      ┊  │  CAMPO     │    ┊
      ┊  │   ▲ nave   │    ┊
      ┊  └────────────┘    ┊
      └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
               ● GENERAL (mira desde abajo)
```

| Cámara | FOV | Recorte | Franja y copias | Ayudas |
| --- | --- | --- | --- | --- |
| GENERAL | 40° | bordes del campo | no | silueta |
| TERCERA | 65° | borde de la franja | sí | silueta, rocas solo aristas, indicadores, radar; **(B)** anillo, temblor |
| PRIMERA | 80° | borde de la franja | sí | mira, indicadores, radar; **(B)** marco de cabina, temblor |
| LIBRE | 50° | bordes del campo | no | silueta, rocas solo aristas, radar; **(B)** anillo |

Al envolver, TERCERA y PRIMERA se desplazan con la nave en el mismo cuadro (sin barrido). Con el campo panorámico (spec 09) el FOV vertical no cambia: se ve más a los lados.

## HUD

Mismos valores y posiciones que el 2D, Press Start 2P 12 px, negro sobre placa `#6e8677`:

- Puntuación arriba a la izquierda (12, 22); "NIVEL n" arriba a la derecha (W − 12, 22); una nave de 0,6 por vida en y 44, cada 18.
- Rótulo de cámara del kit, centrado abajo, 1,5 s.
- Radar (TERCERA, PRIMERA, LIBRE): octógono de 56 px a 12 del borde, abajo a la izquierda (la esquina derecha es del botón "VENTANA" en pantalla completa); 8 sectores, arriba = nariz; sector negro = roca a menos de 120.
- Mira (PRIMERA): cruz de 4 trazos de 8 px con hueco de 4.

## Animaciones

| Animación | Duración / cifra | Con movimiento reducido |
| --- | --- | --- |
| Parpadeo invulnerable | regla del 2D | igual |
| Llama | largo 8–14 por cuadro | 11 fijo |
| Alabeo de la nave | 18°, 0,12 s | sin alabeo |
| Cambio de cámara / viaje al monumento | 0,6 s / 1,2 s (kit) | instantáneo |
| **(B)** Giro de las rocas | 0,3–0,9 rad/s | quietas |
| **(B)** Esquirlas | 6 por roca, 80–140 u/s, 0,5 s | ninguna |
| **(B)** Nave perdida | 4 piezas, 60 u/s, 0,8 s | ninguna |
| **(B)** Temblor (TERCERA y PRIMERA) | amplitud 4, 0,25 s | ninguno |
| **(B)** Entrada de oleada | de z 208 a 48 en 0,6 s | aparecen en su sitio |
| **(B)** Estela de bala | 2 octaedros | sin estela |
| **(B)** Cinturón | una vuelta cada 240 s | quieto |

## Qué solo existe en B

Cinturón de escombros, giro de las rocas, esquirlas, piezas de la nave, temblor de cámara, entrada de oleada, estela de las balas, marco de cabina en PRIMERA y anillo de proximidad en el suelo.

## Imágenes de propuesta

- [`assets/asteroides-3d-camaras.png`](assets/asteroides-3d-camaras.png): la misma jugada en GENERAL, TERCERA, PRIMERA y LIBRE y en 2D, con radar, indicadores y franja de envoltura.
- [`assets/asteroides-3d-modelos.png`](assets/asteroides-3d-modelos.png): nave, rocas, bala, sombras y franja; el caso de la nave invulnerable dentro de una roca con y sin ayuda; lo de B.
- [`assets/asteroides-3d-ranking.png`](assets/asteroides-3d-ranking.png): escenario panorámico con el monumento, pose de ranking con el modal, planta del viaje y estados de la placa.

Fuente: [`assets/propuesta.html`](assets/propuesta.html) (`?img=1`, `?img=2`, `?img=3`).
