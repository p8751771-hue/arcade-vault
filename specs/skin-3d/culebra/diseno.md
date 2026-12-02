# CULEBRA 3D · diseño

> **Estado:** Borrador
> **Juego:** `culebra` · **Fecha:** 2026-12-01
> **Objetivo:** Fijar el aspecto del recinto 3D low-poly de CULEBRA (modelos, cámaras, ayudas, HUD, monumento y animaciones) que comparten las variantes A y B; lo que solo existe en B está marcado.

> **Nota (2026-12-02):** los specs de esta carpeta tienen un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)": firmas reales del kit, menú radial con Q en lugar del ciclo con C, modo libre y el imán apagado en 3D. El estado no cambia.

Specs: [`spec-a.md`](spec-a.md) y [`spec-b.md`](spec-b.md). Kit común: [`../base/spec.md`](../base/spec.md). Imágenes: `assets/culebra-3d-camaras.png`, `assets/culebra-3d-modelos.png` y `assets/culebra-3d-ranking.png` (fuente: `assets/propuesta.html`).

---

## Paleta usada

Solo los seis tonos de la marca (spec 04), los de `PALETTE_3D`:

| Tono | En CULEBRA 3D |
| --- | --- |
| `#6e8677` | suelo del recinto; placas del HUD y de la rosa de teclas; relleno del indicador hueco (B) |
| `#748c7d` | suelo exterior; cara media del material "claro" |
| `#8aa293` | cielo; caras iluminadas "claro" (cuerpo, comidas que suman, muro); placa del monumento; flecha de "seguir recto" en la rosa; plaza del monumento (B) |
| `#2f3b34` | puntos de la rejilla; sombras planas; caras en sombra "claro"; caras iluminadas "oscuro" (cabeza, comidas que restan); tecla "atrás" de la rosa; anillo de la extra (B) |
| `#0e1511` | cara media "oscuro" |
| `#000000` | aristas de todo; caras en sombra "oscuro"; HUD; indicadores; tecla "recto" de la rosa; cruces de casilla ocupada |

Sin luces de three.js, sin niebla, sin `emissive`, sin bloom, sin transparencias de color, sin sombras difuminadas. Las sombras de las comidas son octógonos planos de un solo tono.

## El recinto

```
                 N (fila 0)            monumento (240, −300)
                    ▲                  peana r 150 · monolito 240 × 340
          ┌──────────────────────┐     mira al sur
          │ muro 32 (16 + 16)    │
   O ◄    │  suelo 480 × 480     │    ► E
          │  361 puntos 4 × 4    │
          └──────────────────────┘
                    ▼
                 S (fila 19)       ← la cámara general mira desde aquí
```

- El norte del recinto es "arriba" en 2D. La cámara general mira desde el sur, así que ↑ mueve la culebra hacia el fondo de la pantalla.
- El muro es la pared baja del kit (16) más una hilada de 16: 32 de alto, 12 de grueso, en tramos de 48. Es la pared que mata.
- El monumento queda fuera del campo, al norte, y asoma por encima del muro desde cualquier punto: sirve de brújula.

## Aspecto 3D (modelos)

Origen en el centro de la casilla; "frente" = hacia donde mira. Aristas negras de 2 px en todo.

| Figura | Forma | Tamaño (an × fo × al) | Tono por cara | Cómo se distingue sin color |
| --- | --- | --- | --- | --- |
| Cabeza | cuña de perfil de 5 lados + 2 ojos de 4 × 4 × 3 | 22 × 22 × 20 (hocico 10) | "oscuro"; ojos "claro" | la más alta y oscura; el hocico apunta a `dir` |
| Cuerpo | prisma de 8 lados (cubo achaflanado) | 20 × 20 × 14 | "claro" | bloques con 4 de hueco |
| Cola | cuña baja | 20 × 18, de 12 a 4 | "claro" | rampa hacia fuera |
| MANZANA +10 | esfera 8 × 6 aplastada + rabito + hoja | 18 × 18 × 17 | "claro" | redonda con rabito y hoja |
| CEREZA +15 | 2 esferas 6 × 4 + 2 rabitos unidos | 10 × 20 × 19 | "claro" | dos bolas colgadas |
| UVAS +20 | 6 octaedros en racimo 3-2-1 + rabito | 8 × 18 × 21 | "claro" | racimo |
| PLÁTANO +25 | arco de 6 tramos de prisma de 5 lados | 8 × 22 × 13 | "claro" | media luna |
| FRESA +40 | pirámide de 8 caras punta abajo + 5 hojas | 18 × 18 × 16 | "claro" | cono con corona |
| SANDÍA +60 | gajo de pie de 7 tramos + 3 pepitas | 20 × 6 × 12 | pulpa "claro", corteza y pepitas "oscuro" | media rodaja |
| ESTRELLA +100 | estrella de 5 puntas bipiramidal | 20 × 6 × 19 | "claro" | cinco puntas |
| HONGO −20 | cúpula 8 × 2 + pie de 8 lados, sobre peana | 20 × 20 × 15 | sombrero "oscuro", pie "claro" | seta oscura sobre peana |
| CHILE −40 | cuerno de 4 tramos que se afila + rabito, sobre peana | 8 × 22 × 13 | "oscuro", rabito "claro" | cuerno oscuro sobre peana |
| CALAVERA −80 | cráneo 8 × 6 + mandíbula + 2 cuencas, sobre peana | 16 × 16 × 15 | "oscuro", cuencas "claro" | cráneo oscuro sobre peana |
| Peana | caja | 18 × 18 × 3 | "oscuro" | solo bajo las que restan |
| Sombra | octógono plano | radio 9, `z = 0,4` | `#2f3b34` | solo bajo las que suman (flotan a `z = 4`) |
| Muro | prismas en tramos de 48 | 32 × 12 | "claro" | — |
| **B:** torre de esquina | prisma de 8 lados + remate distinto | radio 22, alto 72 | torre "claro", remate "oscuro" | NO pirámide, NE cono, SO escalones, SE almenas |
| **B:** almena | caja | 24 × 12 × 8, una cada 48 | "claro" | — |
| **B:** árbol | prisma de 4 + cono de 6 | tronco 16, copa radio 16 alto 40 | "oscuro" | 20 a 420–700 del centro |
| **B:** plaza | octógono plano | radio 200 | `#8aa293`, borde negro | bajo el monumento |

Regla de lectura: lo que **suma** es claro y flota con su sombra; lo que **resta** es oscuro y está sobre una peana negra. La forma dice cuál es.

## Cámaras

Orden de C: GENERAL → TERCERA → PRIMERA → LIBRE.

```
  GENERAL (quieta)              TERCERA (sigue)                PRIMERA (en la cabeza)
       ojo                          ojo  (130 arriba)              ojo 16 ─────► mirada horizontal
        \  30° desde la vertical     \                             [cabeza oculta]  FOV 75°
         \  FOV 40°                   \  FOV 60°
  S ──────\────────── N         ●──120──[cabeza]──96──► mira
          recinto entero         detrás               delante
```

| Cámara | Posición | FOV | Sigue a | Ayudas |
| --- | --- | --- | --- | --- |
| General | desde el sur, 30° desde la vertical, distancia mínima que encuadra las 4 esquinas a 24 de alto | 40° | nada | ninguna |
| Tercera | 120 detrás de la cabeza, 130 arriba, mira 96 por delante | 60° | la cabeza (0,15 s) | indicadores, rosa |
| Primera | en el hocico (8 por delante), a 16 de alto, mirada horizontal | 75° | la cabeza (ojo suavizado 0,08 s, giro 0,1 s) | indicadores, rosa |
| Libre | órbita del kit alrededor del centro del recinto | 50° | el ratón | indicadores, rosa |
| Ranking | ojo (330, 140, 230), mira a (190, −280, 180) | 45° | — | — |

El campo de CULEBRA es siempre cuadrado (sin `resize`): en pantalla completa el contenedor es cuadrado y ninguna cámara cambia.

## Teclas absolutas y rosa de teclas

Las flechas (y W A S D) son norte, sur, oeste y este, en todas las cámaras, como en 2D. La **rosa de teclas** (80 × 80 lógicos, abajo a la izquierda, solo en tercera, primera y libre) pone cada tecla donde cae su dirección en la pantalla:

| Tecla | Aspecto |
| --- | --- |
| Seguir recto | tecla de 22 × 22 rellena de negro, flecha `#8aa293` |
| Atrás (se ignora) | borde `#2f3b34` discontinuo, flecha `#2f3b34` |
| Casilla ocupada (muro, cuerpo o cola) | cruz negra de 2,5 px encima |
| Otra | fondo `#8aa293`, borde y flecha negros |

En el centro, la cabeza: cuadrado negro de 10 con hocico triangular. La rosa gira con la cámara real (también en las transiciones).

## HUD

Mismos valores y posiciones que el HUD 2D: puntuación en (12, 22), `NIVEL n` a `W − 12`, vidas de 10 × 10 en `y = 36` cada 18. Press Start 2P 12 px negro sobre placa `#6e8677` (5,34:1). Rótulo de cámara del kit abajo en el centro; rosa abajo a la izquierda.

## Monumento del ranking

El del kit, con ancla (240, −300) lógicos mirando al sur: fuera del campo, al norte, a 138 del muro. Placa con "CULEBRA" y el top 10 (fila guardada invertida). Al terminar, viaje de 1,2 s a la pose de ranking; el modal de fin queda abajo a la izquierda sin taparla. Con la cámara libre se visita durante la partida.

## Animaciones

| Animación | Duración | Con movimiento reducido |
| --- | --- | --- |
| Comida de siempre flota (como en 2D) | `0, +2, 0, −2` cada 0,25 s | igual |
| Extra parpadea (como en 2D) | últimos 2 s, 0,2 / 0,2 s | igual |
| Comidas giran | 1 vuelta cada 4 s | quietas, mirando al sur |
| Cambio de cámara / viaje al monumento | 0,6 s / 1,2 s | instantáneos |
| **B:** bocado que suma | cabeza 1 → 1,15 → 1 en 0,12 s + 6 tetraedros claros 0,4 s | nada |
| **B:** comida que resta | cabeza se hunde 4 en 0,2 s + 6 tetraedros oscuros | nada |
| **B:** vida perdida | 40 fantasmas caen 0,6 s + sacudida 0,25 s de 4 unidades | nada |
| **B:** subida de nivel | ola en la rejilla, 600 unidades/s, 0,8 s | nada |
| **B:** aparece la extra | cae de 120 en 0,3 s + anillo de radio 12 a 72 en 0,6 s | aparece sin más |

## Qué solo existe en B

Torres de esquina con remates distintos, almenas, plaza del monumento, 20 árboles, las cinco animaciones de eventos con sus partículas, la sacudida de cámara, el anillo "sonar" de la extra y el indicador hueco de las comidas que restan.

## Imágenes de propuesta

- `assets/culebra-3d-camaras.png`: la misma jugada en 2D y desde GENERAL, TERCERA, PRIMERA y LIBRE, con la rosa de teclas, los indicadores y la explicación de las teclas absolutas.
- `assets/culebra-3d-modelos.png`: los 13 modelos de juego desde dos ángulos, el muro y la sombra, la rosa de teclas y la ficha "SOLO VARIANTE B" (torre y árbol).
- `assets/culebra-3d-ranking.png`: el monumento desde la pose de ranking con el modal, la planta del recinto, tres cuadros del viaje de cámara y el recuadro "SOLO VARIANTE B" con el escenario rico.
