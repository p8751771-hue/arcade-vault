# CULEBRA 3D · propuesta de skin

> **Estado:** Promovida (variante B) → specs/18-skin-3d-culebra.md
> **Juego:** `culebra` · **Fecha:** 2026-12-01 · **Coste:** A = M, B = L

> **Nota (2026-12-02):** los specs de esta carpeta tienen un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)": firmas reales del kit, menú radial con Q en lugar del ciclo con C, modo libre y el imán apagado en 3D. El estado no cambia.

## La idea

El tablero de 20 × 20 se convierte en un **recinto amurallado** que se recorre: la culebra es una cabeza en cuña con ojos, un cuerpo de bloques achaflanados y una cola en rampa, y las 10 comidas son objetos low-poly reconocibles (manzana, cerezas, racimo, estrella…). Se juega desde detrás de la cabeza, desde dentro de ella o con la vista general de siempre, y al terminar la cámara viaja al **monumento del ranking**, que se alza al norte del recinto y sirve de brújula. Las teclas siguen siendo absolutas, como en 2D; una **rosa de teclas** dice en cada momento dónde cae cada tecla en la pantalla y qué casillas vecinas están ocupadas.

## Criterios

| Criterio | Estado | Frase |
| --- | --- | --- |
| A1 Renderizador registrado | ✔ | Entrada `culebra` en `ARCADE_SKINS_3D` con `import()`. |
| A2 Cambio de vista | ✔ | Botón y tecla V del spec base, sin nada propio. |
| A3 Elección recordada | ✔ | `av_view` y `av_camera` del spec base. |
| A4 Fallback | ✔ | El del spec base; criterio propio con WebGL desactivado. |
| A5 Carga diferida | ✔ | three.js no se descarga en 2D (criterio propio). |
| A6 Misma partida | ✔ | `snapshot()` de solo lectura; teclas absolutas; los modelos saltan de casilla como en 2D. |
| A7 Cámaras | ✔ | Las cuatro sin sustituir; general desde el sur; indicadores, rosa de teclas y sombras como ayudas. |
| A8 Ranking en el mundo | ✔ | Monumento del kit al norte, `rankingPose` que deja la placa libre del modal. |
| A9 Ciclo de vida | ✔ | Pausa, ayuda, imán, pantalla completa (campo siempre cuadrado) y reinicio como en 2D. |
| A10 Rendimiento | ✔ | Cuerpo instanciado (≤ 11 200 triángulos) y aristas reescritas solo en cada paso; B añade instancias y `pool`. |
| B1 Paleta cerrada | ✔ | Solo `PALETTE_3D`; criterio de píxeles en las cuatro cámaras. |
| B2 Sin neón | ✔ | Material por caras del kit, sin luces ni `emissive`; sombras planas de un tono. |
| B3 Lectura en negro | ✔ | Por forma y aristas; lo que suma es claro y flota, lo que resta es oscuro y está sobre peana. |
| B4 HUD | ✔ | Mismos valores y posiciones que en 2D, placa `#6e8677`. |
| B5 Capa de televisor | ✔ | La del sitio encima, sin efecto CRT propio. |
| B6 Movimiento reducido | ✔ | General inicial, cámaras instantáneas, comidas quietas; en B, sin eventos animados. |
| B7 Juego original | ✔ | Recinto, modelos y rosa propios de CULEBRA; ningún modelo de un juego comercial. |
| B8 Portada y textos | ✔ | No cambian. |

## Variante A vs variante B

| | A, núcleo inmersivo | B, inmersión completa |
| --- | --- | --- |
| Mundo | recinto con muro de 32, puntos de la rejilla, escenario del kit, monumento al norte | además torres de esquina con remates distintos, almenas, plaza del monumento y 20 árboles |
| Volumen de las figuras | cabeza, cuerpo, cola y 10 comidas low-poly | igual |
| Cámaras | las cuatro (tercera inicial) | igual, más sacudida de 0,25 s al chocar |
| Ayudas | indicadores del kit, rosa de teclas, sombras | además indicador hueco para lo que resta y "sonar" al aparecer la extra |
| Animaciones | flotación y parpadeo de 2D, giro de las comidas, transiciones | además bocado, comida que resta, vida perdida (fantasmas), ola de nivel, caída de la extra |
| Cambios en el juego | `snapshot()` | el mismo `snapshot()` (los eventos se deducen en la escena) |
| Riesgo de rendimiento | bajo | medio (escenario y partículas; se quitan en la rebaja) |
| Coste | M | L |

## Recomendación

**Variante A.** Ya cumple todo lo que pidió la persona (mundo que se recorre, modelos con volumen, cuatro cámaras, ranking en el mundo) y lo que más arriesga en CULEBRA, la primera persona con teclas absolutas, se puede probar antes de invertir en decorado. Si la rosa de teclas funciona y la vista 3D gusta, B se añade encima sin cambiar nada de A (el mismo `snapshot()`), empezando por las torres (que también orientan) y el bocado.

## Imágenes de propuesta

- [`assets/culebra-3d-camaras.png`](assets/culebra-3d-camaras.png): la misma jugada en 2D y desde GENERAL, TERCERA, PRIMERA y LIBRE, con la rosa de teclas, los indicadores y la explicación de las teclas absolutas.
- [`assets/culebra-3d-modelos.png`](assets/culebra-3d-modelos.png): cabeza, cuerpo, cola y las 10 comidas desde dos ángulos con su ficha; muro y sombra; rosa de teclas; "SOLO VARIANTE B": torre y árbol.
- [`assets/culebra-3d-ranking.png`](assets/culebra-3d-ranking.png): el monumento desde la pose de ranking con el modal de fin, la planta del recinto, el viaje de cámara en tres cuadros y "SOLO VARIANTE B": el escenario rico y los eventos.

## Riesgos

- Depende del spec base, todavía en `Borrador`: si su contrato cambia, el spec elegido se ajusta antes de implementarse.
- La primera persona con giros de 90° puede marear y las teclas absolutas pueden confundir; mitigado con el giro amortiguado, la rosa de teclas, el monumento como norte y la general a una tecla.
- Reescribir en sitio el búfer de aristas del cuerpo depende de la API de `LineSegmentsGeometry` en 0.187; hay alternativa de 1 px.
- B pide al kit una opción `hollow` en los indicadores (si no, la dibuja la escena).
- Jugar en primera persona es más difícil y comparte ranking con 2D: pregunta abierta del spec base.

## Cómo aprobar

Abre `spec-a.md` o `spec-b.md`, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/skin-3d`: lo promueve a `specs/NN-…` y lo implementa (después del spec base).

## Archivos

- `propuesta.md`: esta ficha.
- `spec-a.md`: variante A, núcleo inmersivo.
- `spec-b.md`: variante B, inmersión completa.
- `diseno.md`: aspecto 3D compartido (lo de B marcado).
- `assets/propuesta.html`: fuente de las imágenes (Canvas 2D con proyección en perspectiva hecha a mano).
- `assets/culebra-3d-camaras.png`, `assets/culebra-3d-modelos.png`, `assets/culebra-3d-ranking.png`: imágenes de propuesta.
