# ASTEROIDES 3D · propuesta de skin

> **Estado:** Propuesta (sin elegir)
> **Juego:** `asteroides` · **Fecha:** 2026-12-01 · **Coste:** A = L, B = L

> **Nota (2026-12-02):** los specs de esta carpeta tienen un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)": firmas reales del kit, menú radial con Q en lugar del ciclo con C, modo libre y el imán apagado en 3D. El estado no cambia.

## La idea

El campo de ASTEROIDES se convierte en un espacio que se recorre: la nave (un dardo low-poly) y las rocas (poliedros facetados de tres tamaños) flotan a 48 sobre el suelo, con su contorno 2D como sombra. Se juega detrás de la nave o desde su cabina, y los bordes que envuelven se ven: alrededor del campo, una franja rayada enseña lo que hay al otro lado, y la cámara cruza el borde con la nave sin barrer el campo. Un radar de 8 sectores avisa de las rocas que llegan por la espalda, y el ranking es un monumento al fondo del escenario al que la cámara viaja al terminar.

## Criterios

| Criterio | A | B | Cómo |
| --- | --- | --- | --- |
| A1 Renderizador registrado | ✔ | ✔ | `asteroides` en `ARCADE_SKINS_3D` |
| A2–A5 Botón, preferencia, fallback, carga diferida | ✔ | ✔ | los del spec base, sin cambios |
| A6 Misma partida | ✔ | ✔ | `snapshot()` de solo lectura; ninguna regla, tecla ni punto cambia; la altura es decorativa |
| A7 Cámaras | ✔ | ✔ | GENERAL, TERCERA (detrás de la nave), PRIMERA (cabina), LIBRE; ayudas: silueta, rocas solo aristas, indicadores, radar, franja |
| A8 Ranking en el mundo | ✔ | ✔ | monumento del kit en `y = -600`, viaje de cámara al terminar |
| A9 Ciclo de vida | ✔ | ✔ | pausa, F con cambio de ancho, imán y reinicio como en el spec base |
| A10 Rendimiento | ✔ | ~ | rocas en una geometría dinámica (≈ 10 600 triángulos con 160 rocas); B añade cinturón y esquirlas (rebaja automática) |
| B1–B3 Paleta, sin neón, lectura en negro | ✔ | ✔ | material por caras del kit; nave "oscuro", rocas "claro", aristas negras; efectos de B en la paleta, sin brillo |
| B4 HUD | ✔ | ✔ | mismos valores y posiciones que el 2D, placa `#6e8677` |
| B5 Capa de televisor | ✔ | ✔ | la del sitio encima; sin CRT propio |
| B6 Movimiento reducido | ✔ | ✔ | GENERAL inicial, sin alabeo; en B sin giro, esquirlas, temblor ni entrada de oleada |
| B7 Juego original | ✔ | ✔ | modelos propios derivados del 2D del proyecto |
| B8 Portada y textos | ✔ | ✔ | no cambian |

## Variante A vs variante B

| | A · núcleo inmersivo | B · inmersión completa |
| --- | --- | --- |
| Cámaras | las 4, con franja de envoltura y cruce sin barrido | igual + temblor de 0,25 s al perder una vida (TERCERA y PRIMERA) |
| Volumen | nave, rocas, balas, llama, sombras | igual + esquirlas, piezas de la nave, estela de balas |
| Escenario | el del kit + franja de envoltura + monumento | igual + cinturón de 20 rocas de escombros girando alrededor |
| Animaciones | llama, alabeo, parpadeo | igual + rocas que giran, entrada de oleada desde arriba |
| Ayudas | silueta, rocas solo aristas, indicadores, radar, mira | igual + anillo de proximidad en el suelo + marco de cabina en PRIMERA |
| Riesgo de rendimiento | bajo–medio (geometría dinámica única) | medio (pools de esquirlas, 20 decorados; rebaja automática) |
| Coste | L | L (≈ +40 % sobre A) |

## Recomendación

**Variante A.** Resuelve todo lo difícil de ASTEROIDES en 3D (envoltura visible, cámara que cruza los bordes, rocas por la espalda, nave tapada por una roca) y cumple todos los criterios. B es decorado y efectos encima del mismo código: se puede añadir después sin rehacer nada.

## Imágenes de propuesta

- [`assets/asteroides-3d-camaras.png`](assets/asteroides-3d-camaras.png): la misma jugada desde GENERAL, TERCERA, PRIMERA y LIBRE, con la 2D de referencia, el radar y los indicadores.
- [`assets/asteroides-3d-modelos.png`](assets/asteroides-3d-modelos.png): los modelos low-poly desde varios ángulos, sombras y franja, el arreglo del fallo anterior (nave invulnerable dentro de una roca) y lo de "SOLO VARIANTE B".
- [`assets/asteroides-3d-ranking.png`](assets/asteroides-3d-ranking.png): el escenario panorámico (853) con el monumento, la pose de ranking con el modal, la planta del viaje de cámara y los estados de la placa.

## Riesgos

- **Depende de un añadido al spec base:** `rig.shift(dx, dy)` para mover la cámara sin transición al envolver. Conviene añadirlo al base antes de aprobarlo (ver "Preguntas abiertas" de los specs).
- Marea en TERCERA y PRIMERA (la nave gira rápido): amortiguado del kit y GENERAL a una tecla.
- Al envolver, las montañas y el monumento saltan (lo cercano no): aceptado en A.
- Más difícil en 3D y mismo ranking: pregunta abierta del spec base.

## Cómo aprobar

Abre `spec-a.md` o `spec-b.md`, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/skin-3d`: lo promueve a `specs/NN-…` y lo implementa.

## Archivos

- `propuesta.md` (esta ficha)
- `spec-a.md` (variante A, recomendada)
- `spec-b.md` (variante B)
- `diseno.md`
- `assets/propuesta.html`, `assets/asteroides-3d-camaras.png`, `assets/asteroides-3d-modelos.png`, `assets/asteroides-3d-ranking.png`
