# LADRILLOS 3D · propuesta de skin

> **Estado:** Propuesta (sin elegir)
> **Juego:** `ladrillos` · **Fecha:** 2026-12-01 · **Coste:** A = M, B = L

> **Nota (2026-12-02):** los specs de esta carpeta tienen un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)": firmas reales del kit, menú radial con Q en lugar del ciclo con C, modo libre y el imán apagado en 3D. El estado no cambia.

## La idea

El campo de LADRILLOS es el patio de una fortaleza low-poly: el muro de ladrillos es una fachada escalonada (sillares negros, biselados y marcos huecos) contra una muralla con almenas y torres, los muros laterales tienen pilastras y la pala, un trineo negro con cabina, defiende la entrada sobre un foso. Se recorre desde detrás de la pala (tercera persona), desde su cabina (primera persona), con una cámara libre o con la general, y el ranking es un monolito junto a la torre noreste al que la cámara vuela al terminar. La pala sigue al ratón en las cuatro cámaras y las reglas, la puntuación y los controles son los del 2D.

## Criterios

| Criterio | A | B | Nota |
| --- | --- | --- | --- |
| A1 Escena registrada | ✔ | ✔ | Entrada `ladrillos` en `ARCADE_SKINS_3D` con `import()`. |
| A2–A5 Botón y tecla V, `av_view`, fallback, carga diferida | ✔ | ✔ | Del spec base. |
| A6 Misma partida | ✔ | ✔ | `snapshot()` de solo lectura; `unproject` por cámara deja la pala bajo el puntero (salvo en primera persona: regla lineal del 2D). |
| A7 Cámaras y ayudas | ✔ | ✔ | Las cuatro sin sustituir; sombra, ARO, indicador y REGLETA. B añade el sonar. |
| A8 Ranking en el mundo | ✔ | ✔ | Monumento en (700, −120); B suma confeti al entrar en el top. |
| A9 Ciclo de vida | ✔ | ✔ | Del spec base; las animaciones se congelan en pausa. |
| A10 Rendimiento | ✔ | ~ | A ≈ 190 llamadas y 6 000 triángulos; B suma fragmentos y escombros (rebajables). |
| B1–B3 Paleta, sin neón, lectura en negro | ✔ | ✔ | Material por caras del kit; tres formas de ladrillo que repiten la lectura del 2D. |
| B4 HUD | ✔ | ✔ | Mismos valores y posiciones que el 2D, con placas `#6e8677`. |
| B5 Capa de televisor | ✔ | ✔ | Sin efecto CRT propio. |
| B6 Movimiento reducido | ✔ | ✔ | General al empezar; sin esquirlas, fragmentos ni sacudidas. |
| B7–B8 Juego original, portada y ficha | ✔ | ✔ | Fortaleza propia; portada y ficha sin cambios. |

## Variante A vs variante B

| | A · núcleo inmersivo | B · inmersión completa |
| --- | --- | --- |
| Mundo | patio, muralla, torres, muros con pilastras, foso, monumento | igual + montón de escombros, palas de repuesto, anillos de nivel |
| Figuras | sillar, biselado, marco, pala trineo, bola facetada | igual |
| Cámaras | general, tercera (40 % de la pala), primera, libre | igual + sacudida al perder vida y subida de la tercera al cambiar de nivel |
| Ratón | `unproject` por cámara | igual; los efectos se suman después de `unproject` |
| Ayudas | sombra, ARO, indicador, REGLETA | igual + sonar de proximidad |
| Animaciones | esquirlas 0,3 s | fragmentos 0,8 s, muro que se levanta, golpe de pala, lanzamiento, bola fantasma, confeti |
| Riesgo de rendimiento | bajo | medio (rebajable en dos escalones) |
| Coste | M | L |

## Recomendación

**Variante A.** LADRILLOS es el único juego con ratón y lo que más importa es que en 3D la pala siga bajo el puntero en cada cámara; A lo resuelve y lo mide con un criterio concreto, con el mundo, las cuatro cámaras y el monumento completos. Todo lo de B es decorado y animación encima del mismo núcleo: puede llegar después sin rehacer nada (vive en un archivo aparte, `ladrillos-fx.ts`).

## Imágenes de propuesta

- [ladrillos-3d-camaras.png](assets/ladrillos-3d-camaras.png): la misma jugada en 2D y desde GENERAL, TERCERA, PRIMERA (con REGLETA e indicador) y LIBRE, y cómo cae el ratón en cada una.
- [ladrillos-3d-modelos.png](assets/ladrillos-3d-modelos.png): sillar, biselado, marco, pala, bola con sombra y ARO, esquirlas, muralla con torre y pilastra, foso; y, rotulados "SOLO VARIANTE B", fragmentos con montón, palas de repuesto y anillos de nivel.
- [ladrillos-3d-ranking.png](assets/ladrillos-3d-ranking.png): el monumento en el escenario, el viaje de cámara en cuatro cuadros (0 → 1,2 s), la pose final con el modal y la planta con las posiciones.

## Riesgos

- La pala separada del puntero mientras la tercera persona se asienta (0,15 s): el criterio se mide con la cámara quieta; el factor 0,4 se puede ajustar.
- Primera persona mucho más difícil que el 2D con el mismo ranking: general a una tecla, REGLETA e indicador; la separación del ranking es pregunta abierta del spec base.
- 60 ladrillos con aristas propias pueden pasar de 250 llamadas de dibujo: se mide y, si hace falta, se pasa a `InstancedMesh`.
- B: fragmentos y efectos en equipos lentos, mareo con la sacudida (solo al perder vida, amplitud 4, nada con movimiento reducido).

## Cómo aprobar

Abre `spec-a.md` o `spec-b.md`, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/skin-3d`: lo promueve a `specs/NN-…` y lo implementa (después del spec base). Aprueba solo uno de los dos.

## Archivos

- `propuesta.md`: esta ficha.
- `spec-a.md`: variante A, núcleo inmersivo (recomendada).
- `spec-b.md`: variante B, inmersión completa.
- `diseno.md`: aspecto 3D compartido; lo de B, marcado.
- `assets/propuesta.html`: fuente de las imágenes (Canvas 2D, `?img=1..3`).
- `assets/ladrillos-3d-camaras.png`, `assets/ladrillos-3d-modelos.png`, `assets/ladrillos-3d-ranking.png`.
