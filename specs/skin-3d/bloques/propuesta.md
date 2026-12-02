# BLOQUES 3D · propuesta de skin

> **Estado:** Propuesta (sin elegir)
> **Juego:** `bloques` · **Fecha:** 2026-12-01 · **Coste:** A = M, B = L

> **Nota (2026-12-02):** los specs de esta carpeta tienen un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)": firmas reales del kit, menú radial con Q en lugar del ciclo con C, modo libre y el imán apagado en 3D. El estado no cambia.

## La idea

El pozo de 10×20 se levanta como una **torre low-poly en el centro de una plaza**: la pieza cae de verdad hacia abajo, cada celda es un cubo con el filete de 2D hecho volumen y alrededor hay suelo, horizonte y el **monumento del ranking**. Se juega desde una grúa que sigue a la pieza (TERCERA), desde la propia pieza mirando dónde va a encajar (PRIMERA), orbitando con el ratón (LIBRE) o con la torre entera encajada donde estaba el tablero 2D (GENERAL). Las reglas, las teclas y la puntuación son las de siempre; un PLANO en el HUD devuelve en las cámaras inmersivas lo mismo que enseña la vista 2D.

## Criterios

| Criterio | A | B | Nota |
| --- | --- | --- | --- |
| A1 Escena registrada | ✔ | ✔ | `ARCADE_SKINS_3D.bloques` con `import()`. |
| A2–A5 Botón, recuerdo, fallback, carga diferida | ✔ | ✔ | Los da el spec base; los specs los comprueban. |
| A6 Misma partida | ✔ | ✔ | Solo `snapshot()`; B añade contadores `events` que ninguna regla lee. Script de Node con semilla. |
| A7 Cámaras y ayudas | ✔ | ✔ | Las cuatro, con tercera y primera adaptadas (no sustituidas); PLANO, muescas e indicador. |
| A8 Ranking en el mundo | ✔ | ✔ | Monumento en (430, 220), viaje de 1,2 s; en B tras el apagado de 0,6 s. |
| A9 Ciclo de vida | ✔ | ✔ | En pausa las animaciones de B se congelan. |
| A10 Rendimiento | ✔ | ~ | A: ~5 000 triángulos, < 60 llamadas. B: + esquirlas instanciadas, < 90 llamadas; hay que medirlo. |
| B1 Paleta cerrada | ✔ | ✔ | Seis tonos; fondo del pozo `#6e8677` plano. |
| B2 Sin neón | ✔ | ✔ | Material por caras cuantizado, sin luces ni `emissive`. |
| B3 Lectura en negro | ✔ | ✔ | Cubos oscuros con aristas negras; las piezas por la forma. |
| B4 HUD | ✔ | ✔ | Mismas posiciones que 2D con placa `#6e8677`; la general deja libre el hueco del HUD. |
| B5 Capa de televisor | ✔ | ✔ | La de la cabina queda encima. |
| B6 Movimiento reducido | ✔ | ✔ | General inicial; en B todas las animaciones tienen versión quieta. |
| B7 Juego original | ✔ | ✔ | Torre y plaza propias, sin colores por pieza. |
| B8 Portada y textos | ✔ | ✔ | No cambian. |

## Variante A vs variante B

| | A · núcleo inmersivo | B · inmersión completa |
| --- | --- | --- |
| Mundo | torre (zócalo, jambas en sillares, remates, fondo con puntos), plaza y horizonte del kit, monumento | lo de A + dintel, lanzadera con la pieza siguiente en 3D, columna de niveles (una piedra por nivel), ruinas al fondo |
| Cámaras | GENERAL, TERCERA (grúa), PRIMERA (desde la pieza), LIBRE | las mismas + sacudidas cortas en tercera y primera |
| Volumen de las figuras | celda: cubo 22 + botón 12×12×3 (22 triángulos) | igual + esquirlas tetraédricas |
| Ayudas | PLANO, muescas, indicador | las mismas |
| Animaciones | solo las del kit (cambio de cámara, viaje) | + golpe al asentar, estela, esquirlas, piedra de nivel, pieza siguiente, apagado al terminar |
| Cambios en `bloques.ts` | `snapshot()` | `snapshot()` + `events` |
| Riesgo de rendimiento | bajo | medio |
| Coste | M | L |

## Recomendación

**Variante A.** Ya cumple toda la dirección de diseño (mundo que se recorre, low-poly, cuatro cámaras, monumento) y es la base de B: B son dos pasos más (decorado y animaciones) que se pueden añadir después sin rehacer nada. Implementar A primero permite jugar la torre y comprobar el mareo de la tercera y la primera antes de añadir sacudidas y partículas. *(Decisión mía.)*

## Imágenes de propuesta

- [`assets/bloques-3d-camaras.png`](assets/bloques-3d-camaras.png): la misma jugada en 2D, en la general a 16:9 y en las cuatro cámaras con HUD, PLANO y rótulo; abajo, las tres ayudas de visión.
- [`assets/bloques-3d-modelos.png`](assets/bloques-3d-modelos.png): la celda desde 3 ángulos junto a la celda 2D, las 7 piezas, la torre con la ficha de cada parte y, rotulado "SOLO VARIANTE B", el decorado y la esquirla.
- [`assets/bloques-3d-ranking.png`](assets/bloques-3d-ranking.png): la plaza con el monumento y el recorrido del viaje, tres momentos del viaje (con el modal de fin abajo a la izquierda), los estados de la placa y el apagado de B.

## Riesgos

- **Desviación del kit:** la torre es vertical, no un campo en el suelo. Necesita cuatro extensiones genéricas del kit (`pose` y `libre` en el rig de cámaras, opciones de `createStage`, `anchor` en unidades de escena). Mejor añadirlas al spec base antes de aprobarlo; si no, el paso 1 de cada spec las añade.
- **Umbral del material del kit:** los lados izquierdos dan `dot = 0,3504`, a 0,0004 del umbral 0,35; pueden parpadear entre dos tonos. Se propone cambiarlo en el spec base.
- La PRIMERA ve la pila en escorzo con la pieza arriba: el PLANO lo compensa.
- B: las esquirlas y sacudidas pueden distraer en niveles altos (duran ≤ 0,7 s y se apagan con movimiento reducido).
- 2D y 3D comparten ranking (pregunta abierta del spec base).

## Cómo aprobar

Abre `spec-a.md` o `spec-b.md`, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/skin-3d`: lo promueve a `specs/NN-…` y lo implementa (después del spec base).

## Archivos

- `propuesta.md` (esta ficha)
- `spec-a.md`: variante A, núcleo inmersivo
- `spec-b.md`: variante B, inmersión completa
- `diseno.md`: aspecto 3D compartido (lo de B marcado)
- `assets/propuesta.html` y `assets/bloques-3d-camaras.png`, `assets/bloques-3d-modelos.png`, `assets/bloques-3d-ranking.png`
