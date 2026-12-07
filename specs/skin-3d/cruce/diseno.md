# CRUCE 3D · diseño

> **Estado:** Borrador
> **Juego:** `cruce` · **Fecha:** 2026-12-07
> **Objetivo:** Fijar el aspecto del cruce 3D low-poly de CRUCE (zonas, modelos, cámaras, ayudas, HUD, monumento y animaciones) que comparten las variantes A y B; lo que solo existe en B está marcado **(solo B)**.

Specs: [`spec-a.md`](spec-a.md) y [`spec-b.md`](spec-b.md). Mecanismo común: `specs/16-skin-3d-base.md` (kit), `specs/17-skin-3d-herramientas.md` (menú radial y modo libre) y `specs/19-modalidades-y-categorias.md` (un ranking por modalidad). Juego: `specs/23-juego-cruce.md` y su diseño 2D `specs/game-jam/cruce/diseno.md`. Imágenes: `assets/cruce-3d-camaras.png`, `assets/cruce-3d-modelos.png` y `assets/cruce-3d-ranking.png` (fuente: `assets/propuesta.html`).

---

## Paleta usada

Solo los seis tonos de la marca (spec 04), los de `PALETTE_3D`:

| Tono | En CRUCE 3D |
| --- | --- |
| `#6e8677` | suelo del campo (tierra, mediana, carretera, acera); placas del HUD, del radar y de las vidas; relleno de los indicadores huecos |
| `#748c7d` | agua del río; suelo exterior; cara media del material "claro"; bandas de río del radar |
| `#8aa293` | cielo; caras iluminadas "claro" (muro, dinteles, plataformas, matas, hocico del erizo); placa del monumento; borde del rombo del erizo en el radar; plaza del monumento **(solo B)** |
| `#2f3b34` | rayitas del río, rayas de carril, juntas de la acera, sombra del salto, anillo de la losa hundida; caras en sombra "claro"; caras iluminadas "oscuro"; sombra de aviso **(solo B)** |
| `#0e1511` | cara media "oscuro" |
| `#000000` | aristas de todo; caras en sombra "oscuro"; HUD; radar; indicadores; bordillos de la carretera |

Sin luces de three.js, sin niebla, sin `emissive`, sin bloom, sin transparencias, sin sombras difuminadas. La sombra del salto y el anillo de la losa hundida son polígonos planos de un solo tono.

**Regla de lectura (sin color):** lo **oscuro mata** (coche, camión, moto, como lo negro macizo de 2D) y lo **claro sostiene** (tronco, balsa, losa). El erizo es oscuro pero se distingue por forma: el único redondo, con púas y hocico claro.

## El campo hecho mundo

Campo cuadrado de 480 × 480 (CRUCE no implementa `resize`), rejilla de 15 × 15 casillas de 32. Unidades del kit: 1 = 1 px lógico, `z` hacia arriba, `sceneY(y) = H − y`. El norte (fila 0) queda al fondo en la cámara general, como arriba en 2D.

```
             monumento (240, −300), mira al sur
                         ▲ N
   ┌────────────────────────────────────────────┐ y 0
   │ fila 0  jardín (suelo del campo)            │
   │ fila 1  MURO: 6 tramos, 5 puertas de 48     │ alto 40
   │ filas 2–6  RÍO: agua #748c7d en z 0,3       │ troncos, balsas, losas
   │ fila 7  mediana (matas)                     │
   │ filas 8–12  CARRETERA (bordillos negros)    │ coches, camiones, motos
   │ fila 13  salida (matas)                     │
   │ fila 14  acera (losetas)                    │
   └────────────────────────────────────────────┘ y 480
            ▼  cámara GENERAL desde el sur
```

| Fila | Zona 3D | Piezas (lógico: `x`, `y` hacia abajo; `z` arriba) |
| --- | --- | --- |
| 0 | Jardín | El suelo del campo del kit. En 2D es la banda del HUD; en 3D el HUD va en su capa. |
| 1 | Muro de refugios | 6 tramos en `x` ∈ [0, 24], [72, 120], [168, 216], [264, 312], [360, 408], [456, 480], de `y` 32 a 64: 3 hiladas "claro" de 12 (z 0–36) y una albardilla "oscuro" de 4 (z 36–40, 2 más ancha). Sobre cada abertura (centros `x = 48 + 96 k`), un dintel "claro" de 48 × 32 × 8 (z 32–40) y al fondo una pared "oscuro" de 48 × 4 × 32 (`y` 32–36): 5 puertas de 48 de ancho y 32 de alto. |
| 2–6 | Río | Plano de agua `#748c7d` de 480 × 160 (`y` 64–224) a z 0,3. Rayitas `#2f3b34` de 14 × 3 a z 0,4 en las posiciones y con el desplazamiento de 12 px/s de `dibujarZonas` (2D). Orillas: bordillos "claro" de 480 × 4 × 4 centrados en `y` 64 y 224. |
| 7 y 13 | Mediana y salida | Suelo del campo con matas: tetraedros "claro" de radio 3 y alto 5 en las posiciones de la hierba de 2D (`(16 k + 6, 32 f + 8)` y `(16 k + 14, 32 f + 20)`): 60 por fila, 120 en una sola geometría fusionada. |
| 8–12 | Carretera | Suelo del campo; bordillos "oscuro" de 480 × 4 × 3 centrados en `y` 256 y 416 (los bordes negros de 2D); rayas de carril planas `#2f3b34` de 16 × 3 a z 0,3 en `(32 k + 8, 32 f − 1)` para `f` = 9…12 (60). |
| 14 | Acera | 15 losetas planas `#6e8677` de 30 × 30 a z 0,3 con contorno `#2f3b34` de 1 px. En 2D es la banda del tiempo. |
| alrededor | Escenario del kit | `createStage`: pared baja (16), suelo exterior con rejilla, horizonte. |
| norte | Monumento | `createRankingBoard` con ancla `(240, −300)` lógicos, `facingDeg` 90 (mira al sur), detrás del muro de refugios: llenar los refugios es llegar al monumento. |

## Aspecto 3D (modelos)

Origen de cada modelo: centro de su huella, en el suelo. "Frente" = `+x` local, que se gira hacia `dir` (vehículos y plataformas) o hacia el último salto (erizo). Material por caras del kit: "claro" (`#8aa293` / `#748c7d` / `#2f3b34`) y "oscuro" (`#2f3b34` / `#0e1511` / `#000000`); aristas negras de 2 px. Tamaños: largo (`x`) × ancho (`y`) × alto (`z`).

| Figura | Forma | Triángulos | Tamaño | Tono por cara | Cómo se distingue sin color |
| --- | --- | --- | --- | --- | --- |
| ERIZO (tú) | cuerpo: dos troncos de cono de 8 lados (r 11 → 9, z 0–5; r 9 → 4, z 5–12); 7 púas (conos de 3 caras, r 2,4, largo 6) en el lomo, inclinadas hacia atrás; hocico cono de 4 caras (r 3,5, largo 8) al frente a z 4; 2 ojos cajas 2 × 2 × 2 | ≈ 110 | 26 × 22 × 15 | cuerpo y púas "oscuro"; hocico y ojos "claro" | el único redondo, con púas; el hocico dice hacia dónde saltó |
| COCHE | carrocería caja 60 × 22 × 10 (z 4–14); cabina tronco de pirámide de 4 lados (base 32 × 20, techo 24 × 16, alto 8, z 14–22) 6 hacia atrás; 4 ruedas prisma de 8 lados (r 5, ancho 4) en `x` ± 18; 2 faros cajas 2 × 5 × 3 | ≈ 170 | 60 × 22 × 22 | carrocería, ruedas, frente y techo de la cabina "oscuro"; laterales de la cabina (ventanas) y faros "claro" | macizo con cabina de ventanas claras |
| CAMIÓN | remolque abierto: suelo 64 × 24 × 2 (z 4–6) y 4 paredes de 2 de grueso (alto 20, z 6–26); cabina caja 26 × 22 × 18 (z 4–22) delante, con parabrisas caja 1 × 18 × 8; 6 ruedas (r 5) | ≈ 260 | 92 × 24 × 26 | paredes, cabina y ruedas "oscuro"; suelo del remolque y parabrisas "claro" | el más largo y alto; remolque hueco por arriba (el hueco de 2D) |
| MOTO | 2 ruedas (r 6, ancho 3) en `x` ± 9; chasis 16 × 4 × 4 (z 6–10); asiento 8 × 6 × 3; piloto: torso 6 × 6 × 10 (z 13–23) y casco octaedro r 4 a z 27; visera caja 1 × 5 × 2; manillar 2 × 12 × 2 | ≈ 120 | 30 × 12 × 31 | todo "oscuro"; visera "claro" | la más estrecha y la más alta para su largo |
| TRONCO | prisma de 8 lados tumbado a lo largo de `x` (r 11, largo 124, eje en z −2: asoma 8 sobre el agua); 3 nudos troncos de pirámide de 6 lados (r 3 → 2, alto 3) | ≈ 90 | 124 × 22 × 10 | costado "claro", testas "oscuro" | la plataforma larga y redonda |
| BALSA | 4 tablones cajas 20 × 22 × 6 (z 0–6) cada 24; 2 largueros 92 × 3 × 3 debajo (z −1–2, en `y` ± 7) | ≈ 72 | 92 × 22 × 6 | tablones "claro", largueros "oscuro" | cuatro tablones con huecos |
| LOSA | 3 piedras: tronco de pirámide de 6 lados (r 15 → 12, alto 10) en `x` = 16, 48 y 80 desde `izq` | 3 × 24 | 96 × 30 × 6 | firme: "claro", techo a z 6; aviso: techo a z 4 y tono alterno "claro" / "oscuro" cada 0,1 s (`floor(reloj × 10)` par / impar, como el relleno de 2D); hundida: bajo el agua (techo a z −4) y un anillo plano `#2f3b34` de r 13 y 2,6 de grueso a z 0,4 en su sitio | piedras sueltas; aviso = baja y parpadea; hundida = anillo (las esquinas de 2D) |
| SOMBRA del salto | octógono plano r 8, 0,4 sobre el apoyo | 6 | — | `#2f3b34` | marca dónde caerá |
| REFUGIO ocupado | el mismo ERIZO mirando al sur, en `(48 + 96 k, 46)`, z 0 | ≈ 110 | — | el del erizo | la puerta tiene a alguien dentro |

- **Altura del apoyo** (`z` del erizo quieto): tierra 0; tronco 8; balsa 6; losa firme 6, en aviso 4.
- Las figuras jugables (vehículos, plataformas y el erizo) llevan los planos de recorte del kit (`stage.clip`): se cortan en `x` = 0 y 480, igual que en 2D no se dibuja lo que está fuera del campo.
- Presupuesto: 37 objetos de carril (8 coches, 6 camiones, 5 motos, 6 troncos, 8 balsas, 4 losas, el máximo de `CARRILES`) + 6 erizos ≈ 6 300 triángulos. Cada objeto es un `Group` creado una vez (un `pool` por tipo) con a lo sumo dos mallas fusionadas (una "claro" y otra "oscuro") y una arista.

## Cámaras

```
  GENERAL (sur, 30°, FOV 40)          TERCERA (fija al norte)            PRIMERA (fija al norte)
                                       ojo: 96 detrás, 150 arriba        ojo: 10 sobre el apoyo
   N ┌──────────┐                            ·  ojo                        ·─────────► mira al N
     │  campo   │                             ╲                            FOV 80, mirada horizontal
     └──────────┘                              ╲  FOV 65                   (el erizo se oculta)
          ▲                                     ●───────► 128 delante
          ·  ojo (encuadre del kit)            erizo
```

| Cámara | Qué ve | Valores (opciones de `createCameraRig`) |
| --- | --- | --- |
| GENERAL | todo el campo, quieta, desde el sur | `pitchDeg` 30, `fovDeg` 40, `maxHeight` 40 (el muro) |
| TERCERA (inicial) | detrás y encima del erizo, mirando **siempre al norte** (a los refugios) | `back` 96 (3 casillas), `up` 150, `ahead` 128 (4 casillas), `fovDeg` 65 |
| PRIMERA | desde el erizo, mirada horizontal al norte; el erizo se oculta | `eye` 10, `fovDeg` 80 |
| *(vuelo, spec 17)* | modo libre con la partida en pausa | la del kit; el erizo se ve |
| *(ranking)* | el monumento con la placa a la derecha del encuadre, libre del modal | ojo `(380, 200, 240)`, mira a `(130, −300, 190)` lógicos, FOV 45° |

`CameraTarget`: `x` / `y` = la posición interpolada del salto (`x0 + (x − x0) · salto`, fila igual), `z` = la altura del apoyo **sin** el arco del salto (la cámara no bota), `heading` = −π/2 fijo (norte), `alive` = `estado` es `viva` o `salto`.

**Teclas:** absolutas en todas las cámaras. Como TERCERA y PRIMERA miran siempre al norte, ↑ es "hacia delante" en pantalla en las tres; no hace falta `mapKey` ni rosa de teclas (al revés que CULEBRA).

## Ayudas de visión

| Ayuda | Cámaras | Aspecto |
| --- | --- | --- |
| Radar de carriles | TERCERA, PRIMERA y vuelo (no GENERAL, ni con la partida terminada) | placa `#6e8677` de 128 × 68 con borde negro de 2 px en `(12, 384)` lógicos; 5 bandas de 12 (filas `fila − 2` … `fila + 2`) a escala 1/4 (120 de ancho = el campo entero); la central con contorno negro de 1 px. Río: banda `#748c7d`; mediana y salida: puntos `#2f3b34`; fila 1: tramos de muro negros y una marca negra de 4 × 6 en cada refugio ocupado; fuera del campo: rayado `#2f3b34`. Vehículo: barra negra maciza de alto 6. Tronco y balsa: contorno negro de 1,5. Losa: tres cuadros de contorno (discontinuo en aviso; dos puntos negros si está hundida). Erizo: rombo negro de 10 con borde `#8aa293`. |
| Indicadores del borde (kit) | TERCERA, PRIMERA y vuelo | Hasta 2 **huecos** (relleno `#6e8677`, contorno negro, para leerse sobre lo oscuro): el vehículo más cercano que se acerca al erizo por su fila y por la de delante, a ≤ 192 (6 casillas); contorno de 3 px si está a < 64. Hasta 1 **macizo**: el río lleva al erizo a < 64 del borde (`x` < 64 o > 416), apuntando a ese borde. |
| Sombra del salto | todas | octógono `#2f3b34` bajo el erizo mientras salta |
| Barra de tiempo | todas | la del HUD (abajo) |
| Sombra de aviso **(solo B)** | todas | franja plana `#2f3b34` de 48 × 20 a z 0,35 delante de cada vehículo que se acerca por la fila del erizo o la de delante a ≤ 192 |

Ninguna ayuda enseña algo que no se vea en 2D: el radar es el campo 2D de esas cinco filas.

## HUD

Mismos valores y posiciones que el HUD 2D de `cruce.ts`, sobre placas `#6e8677` (negro 5,34:1):

| Elemento | Posición y estilo |
| --- | --- |
| Puntuación | `(12, 22)`, Press Start 2P 12 px, `toLocaleString("de-DE")` |
| Nivel | `NIVEL n` alineado a `W − 12`, `y` 22 |
| Vidas | `erizo1` a ×1 en `(164 + 18 i, 10)`, cada uno sobre una placa de 16 × 15 |
| Tiempo | `TIEMPO` 8 px en `(12, 472)`; barra de 280 × 14 en `(68, 460)` con contorno negro de 2, interior `#6e8677` y relleno negro de `276 × tiempo / tiempoMax`; con ≤ 5 s parpadea (`floor(reloj × 4)`) |
| Textos flotantes | `+150`, `+350`… 8 px en placa, en la proyección del punto `(x, 48)` lógico a `z = 44 + (48 − y_texto)` (suben 20 por segundo como en 2D); solo si el punto está delante de la cámara |
| Cartel | `NIVEL n` o `+200`, 16 px en placa, centrado en `(W/2, 250)` |
| Rótulo de cámara (kit) | centrado abajo, de `y` 442 a 460: queda justo encima de la barra de tiempo, sin taparla |
| Radar | `(12, 384)`, 128 × 68 (ver "Ayudas") |

## Animaciones

Las del juego avanzan con el `dt` del juego (0 en pausa). "Igual" = es información que 2D también enseña, así que se mantiene con movimiento reducido.

| Animación | Normal | Con movimiento reducido |
| --- | --- | --- |
| Salto (0,12 s) | interpolación de `(x0, fila0)` a `(x, fila)`, `z` del apoyo de salida al de llegada más `12 · sen(π · salto)`; sombra en el suelo; el erizo gira hacia el salto | igual (es el movimiento del juego) |
| Rayitas del río | 12 px/s en la dirección del carril | igual (como en 2D) |
| Losa | aviso: techo a 4 y tono alterno cada 0,1 s; hundida: bajo el agua con anillo | igual |
| Atropello (0,9 s) | el erizo aplastado (escala `z` 0,25 y `x` / `y` 1,3), visible en los fotogramas 0, 2 y 4 de 0,15 s | igual |
| Agua (0,9 s) | el erizo se hunde de su apoyo a z −14 en 0,3 s; tres cuadrados planos de contorno negro (lados 15, 27 y 39) aparecen a 0, 0,3 y 0,6 s sobre el agua | sin hundirse (desaparece); los cuadrados igual |
| Tiempo y golpe (0,9 s) | el erizo parpadea (`floor(t × 8)` par) | igual |
| Refugio lleno (0,6 s) | el erizo del campo se oculta y aparece el del refugio; texto flotante | igual |
| Cambio de cámara | 0,6 s (kit) | instantáneo |
| Viaje al monumento | 1,2 s (kit) | instantáneo |
| Aplastado del salto **(solo B)** | escala 1,15 × 1,15 × 0,85 en los 0,06 s del despegue y del aterrizaje | ninguno |
| Púas del atropello **(solo B)** | 4 tetraedros "oscuro" (r 3) salen 24 y caen en 0,5 s; sacudida de cámara de 0,25 s y 4 unidades (TERCERA y PRIMERA) | ninguna |
| Salpicadura **(solo B)** | 6 tetraedros "claro" (r 3) suben 20 y caen al agua en 0,4 s | ninguna |
| Refugio lleno **(solo B)** | el erizo del nicho da un salto de 10 en 0,3 s | ninguno |
| Ronda completa **(solo B)** | las 6 albardillas suben 4 y vuelven, en ola de oeste a este, en 0,6 s | ninguna |
| Burbujas **(solo B)** | 3 octaedros "claro" (r 2) suben del anillo de cada losa hundida, ciclo de 1 s | ninguna |
| Ruedas y troncos **(solo B)** | las ruedas giran con la distancia recorrida (`ángulo = recorrido / r`); los troncos cabecean ± 2° con periodo de 2 s | quietos |

## Lo que solo existe en B

- **Escenario rico** (todo decorado, lo quita el escalón 3 de la rebaja): túneles a cada lado de la carretera (cajas "claro" de 64 × 176 × 56 en `x` −64…0 y 480…544, `y` 248–424, con 5 bocas planas `#2f3b34` de 26 × 22 en la cara del campo), esclusas a cada lado del río (2 pilares "oscuro" de 14 × 14 × 44 en `y` 64 y 224, viga de 14 × 174 × 8 a z 40 y 5 compuertas "claro" de 6 × 28 × 22), 4 farolas sin luz fuera del campo junto a la mediana y la salida (poste 4 × 4 × 60 y cabeza 16 × 8 × 6, "oscuro"), 24 cañas (conos de 4 caras, r 2, alto 22–36) en las orillas fuera del campo, 16 árboles como los de CULEBRA a 430–670 del centro al este y al oeste, plaza del monumento (octógono `#8aa293` de r 200) y un banderín "claro" (mástil 2 × 2 × 20 y triángulo de 12 × 8) sobre el dintel de cada refugio ocupado.
- **Eventos animados** (tabla de arriba) y la **sombra de aviso**.

## Imágenes de propuesta

| Archivo | Muestra |
| --- | --- |
| `assets/cruce-3d-camaras.png` | El mismo instante en 2D, GENERAL, TERCERA, PRIMERA y vuelo, con el radar, los indicadores huecos y la leyenda de teclas y ayudas |
| `assets/cruce-3d-modelos.png` | Erizo, coche, camión, moto, tronco y balsa desde dos ángulos con su ficha; la losa en sus tres estados; el muro con un refugio libre y otro ocupado; "SOLO VARIANTE B": túnel, esclusa, farola y banderín |
| `assets/cruce-3d-ranking.png` | El monumento desde la pose de ranking con el modal de fin, la planta del mundo con las cámaras, el viaje de cámara en tres cuadros y "SOLO VARIANTE B": el escenario rico y la lista de eventos |

`assets/propuesta.html` enseña una imagen según `?img=N` (1, 2 o 3; alturas 1150, 1060 y 1500) y se renderiza con Chrome headless a 1280 px de ancho.
