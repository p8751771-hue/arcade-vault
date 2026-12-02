# LADRILLOS 3D · diseño

> **Estado:** Borrador
> **Juego:** `ladrillos` · **Fecha:** 2026-12-01
> **Objetivo:** Fijar el aspecto del patio amurallado low-poly de LADRILLOS en 3D (modelos, escenario, cámaras, ayudas, HUD, monumento y animaciones) que comparten las variantes A y B.

> **Nota (2026-12-02):** los specs de esta carpeta tienen un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)": firmas reales del kit, menú radial con Q en lugar del ciclo con C, modo libre y el imán apagado en 3D. El estado no cambia.

Specs: [`spec-a.md`](spec-a.md) (núcleo inmersivo) y [`spec-b.md`](spec-b.md) (inmersión completa). Imágenes: `assets/ladrillos-3d-camaras.png`, `assets/ladrillos-3d-modelos.png` y `assets/ladrillos-3d-ranking.png`. Lo marcado **(solo B)** no existe en la variante A.

---

## Paleta usada

Solo los seis tonos de la marca (spec 04), los de `PALETTE_3D` del kit:

| Tono | En LADRILLOS 3D |
| --- | --- |
| `#6e8677` | suelo del patio; placas del HUD |
| `#748c7d` | suelo exterior; cara media "claro" (biselados, marcos, bola, muralla) |
| `#8aa293` | cielo; cara iluminada "claro"; trazo exterior del ARO; placa del monumento |
| `#2f3b34` | rejilla exterior; cara en sombra "claro"; cara iluminada "oscuro" (sillares, pala, tejados); sombra de la bola; fondo del foso |
| `#0e1511` | cara media "oscuro"; paredes del foso |
| `#000000` | aristas de todo; cara en sombra "oscuro"; HUD; ARO; indicadores; REGLETA; onda del sonar (solo B) |

Sin luces de three.js, niebla, `emissive`, bloom, brillos ni transparencias de color.

## Aspecto 3D

| Figura | Forma | Tamaño (planta × alto) | Tono por cara | Contorno | Cómo se distingue sin color |
| --- | --- | --- | --- | --- | --- |
| Sillar (filas 0–1) | caja | 42 × 16 × 22 / 20 | "oscuro" | aristas negras 2 px | macizo y negro (2D: relleno negro) |
| Biselado (filas 2–3) | prisma octogonal, chaflán 4 | 42 × 16 × 18 / 16 | "claro" | ídem | claro, esquinas cortadas (2D: relleno gris) |
| Marco (filas 4–5) | 4 barras de 4 | 42 × 16 × 14 / 12 | "claro" | ídem | hueco, se ve el suelo (2D: contorno) |
| Pala "trineo" | hexágono extruido + cabina piramidal | 84 × 12 × 12 (+ 24 × 8 × 8) | cuerpo "oscuro", cabina "claro" | ídem | alargada y negra, con la cabina en el centro |
| Bola | icosaedro | r 6, centro a z 8 | "claro" | ídem | gema clara con aristas negras |
| Sombra de la bola | octógono plano | r 6 | `#2f3b34` | — | — |
| Esquirla (A) / fragmento (B) | tetraedro | r 5 / r 6 | tono del ladrillo | aristas | — |
| Muralla | 9 prismas | 504 × 40 × 96 | "claro" | aristas | — |
| Almenas | 16 cajas | 16 × 40 × 16, cada 32 | "claro" | aristas | — |
| Torres | prisma octogonal + tejado | r 30 × 150 (+ 46) | cuerpo "claro", tejado "oscuro" | aristas | — |
| Muros laterales | 6 prismas por lado | 12 × 480 × 28 | "claro" | aristas | — |
| Pilastras | caja + remate | 20 × 20 × 48 (+ 12) | caja "claro", remate "oscuro" | aristas | — |
| Foso | zanja | 504 × 48, 24 de hondo | fondo `#2f3b34`, paredes `#0e1511` | aristas | — |
| Escombros **(solo B)** | tetraedros apilados | r 6 | tono del ladrillo | aristas | — |
| Palas de repuesto **(solo B)** | cuerpo de la pala a 0,5 | 42 × 6 × 6 | "oscuro" | aristas | — |
| Anillos de nivel **(solo B)** | prisma octogonal | r 34 × 6 | "oscuro" | aristas | — |

Las filas suben hacia el fondo (22, 20, 18, 16, 14, 12): desde la pala, el muro es una fachada escalonada delante de la muralla.

## Escenario (planta, sin escala)

```
              torre ─┐   MURALLA + almenas (y −40..0, 96 de alto)   ┌─ torre      MONUMENTO
                     ███████████████████████████████████████████████         (700, −120) ▱
          pilastra ▪ │  ▓▓ ▓▓ ▓▓ ▓▓ ▓▓ ▓▓ ▓▓ ▓▓ ▓▓ ▓▓  sillares (22, 20)  │ ▪      mira 140°
                     │  ▒▒ ▒▒ ▒▒ ▒▒ ▒▒ ▒▒ ▒▒ ▒▒ ▒▒ ▒▒  biselados (18, 16) │
          pilastra ▪ │  ▢▢ ▢▢ ▢▢ ▢▢ ▢▢ ▢▢ ▢▢ ▢▢ ▢▢ ▢▢  marcos (14, 12)    │ ▪
                     │                                                    │
       (escombros B) │                  PATIO 480 × 480                   │ (escombros B)
          pilastra ▪ │                       ◇ bola                       │ ▪
                     │                    ▬▬▲▬▬ pala (y = 446)            │
   (palas de        ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒ FOSO (24 de hondo) ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
    repuesto B)
```

## Cámaras

```
  Corte de perfil (eje y lógico, la pala a la izquierda del muro):

  TERCERA ●  (190 detrás, 190 arriba, FOV 70°)
            ╲  mira a 200 por delante
             ╲
  PRIMERA     ●───────────────▶  (z 16, 6° hacia abajo, FOV 75°)
  foso ▁▁▁▁ ▬▬▬ pala ............ bola ............ ▓▒▢ muro ▐█ muralla

  GENERAL: 30° desde la vertical, FOV 40°, sobre el lado de la pala, todo el patio.
  LIBRE:   órbita con el botón derecho, rueda 150–1 600.
  RANKING: 560 delante de la placa, 200 a su derecha, z 250 → monumento (FOV 45°).
```

| Cámara | Sigue a | Ratón (`unproject`, plano z = 6) |
| --- | --- | --- |
| GENERAL | nada (quieta) | rayo de la cámara: pala bajo el puntero |
| TERCERA | la pala, en `x = 240 + 0,4 × (px − 240)` | pose de reposo, `px = 240 + u / 0,6`: pala bajo el puntero con la cámara asentada |
| PRIMERA | la pala, en su `x` exacta | lineal `x = nx × W`, como en 2D; la REGLETA enseña dónde está |
| LIBRE | nada (la persona) | rayo de la pose actual: pala bajo el puntero |

El campo es cuadrado en ventana y en pantalla completa (LADRILLOS no es panorámico, spec 09).

## Ayudas de visión

- **Sombra** de la bola en el suelo (las cuatro cámaras).
- **ARO** encima de todo: octógono de radio proyectado + 3, trazo `#8aa293` de 4 px y `#000` de 2 px (las cuatro).
- **Indicador en el borde** del kit para la bola (TERCERA y PRIMERA).
- **REGLETA** en PRIMERA: 240 × 14 en (120, 40), pala y bola a escala ½.
- **Sonar (solo B):** onda octogonal negra que crece de r 6 a 30 en 0,4 s bajo la bola cuando baja a menos de 160 de la pala (TERCERA y PRIMERA).

## HUD

Igual que el 2D (spec 13) con placa `#6e8677`: puntuación en (12, 22), `NIVEL n` en (W − 12, 22), vidas de 24 × 6 en `y = 32` cada 32, aviso de lanzar en (W / 2, 410) a 10 px; rótulo de cámara del kit abajo. Texto negro sobre `#6e8677` (5,34:1).

## Monumento del ranking

Kit del spec base en (700, −120), mirando 140° al patio, más allá de la torre noreste. Placa "LADRILLOS" con el top 10. Al terminar, la cámara viaja (1,2 s) desde la elegida, pasa por encima del muro y la muralla y queda de frente a la placa. **(Solo B)** si la puntuación guardada entra en el top 10, caen 8 tetraedros claros alrededor.

## Animaciones

| Evento | A | B | Movimiento reducido |
| --- | --- | --- | --- |
| Ladrillo roto | 4 esquirlas, 0,3 s | 6 fragmentos en parábola al montón, 0,8 s | nada (B: el escombro aparece) |
| Muro nuevo | aparece | se levanta fila a fila, 0,6 s | aparece |
| Golpe de pala | — | aplastamiento, 0,12 s | nada |
| Lanzamiento | — | la cabina salta 4, 0,15 s | nada |
| Vida perdida | — | bola fantasma al foso 0,5 s, pala de repuesto se hunde 0,4 s, sacudida 4 u 0,25 s | nada |
| Nivel nuevo | — | anillo nuevo baja 0,5 s; la TERCERA sube 40, 1,0 s | el anillo aparece |
| Cambio de cámara | 0,6 s | 0,6 s | instantáneo |
| Viaje al monumento | 1,2 s | 1,2 s + confeti 1,5 s | instantáneo |

## Lo que solo existe en B

Montón de escombros, palas de repuesto, anillos de nivel, fragmentos en parábola, muro que se levanta, golpe de pala, salto de la cabina, bola fantasma, sacudida, subida de la TERCERA, sonar y confeti del récord.

## Imágenes de propuesta

- `assets/ladrillos-3d-camaras.png`: la misma jugada en 2D y desde las cuatro cámaras, con el ratón de cada una.
- `assets/ladrillos-3d-modelos.png`: cada modelo desde tres ángulos con su ficha; los de B, rotulados "SOLO VARIANTE B".
- `assets/ladrillos-3d-ranking.png`: el monumento en el escenario, el viaje de cámara en cuatro cuadros, la pose final con el modal y la planta.
