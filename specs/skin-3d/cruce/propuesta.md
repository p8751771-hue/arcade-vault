# CRUCE 3D · propuesta de skin

> **Estado:** Propuesta (sin elegir)
> **Juego:** `cruce` · **Fecha:** 2026-12-07 · **Coste:** A = M, B = L

## La idea

El campo de 15 × 15 casillas se convierte en un **cruce que se recorre**: un muro de refugios con cinco puertas, un río con troncos, balsas y losas que se hunden, y una carretera con coches, camiones y motos low-poly. Se juega desde detrás del erizo o desde sus ojos, siempre mirando a los refugios (así ↑ es "adelante" en todas las cámaras y las teclas no cambian), con un **radar de carriles** que enseña el tráfico que cruza de lado. Al terminar, la cámara sube por encima del muro hasta el **monumento del ranking**, que espera detrás de los refugios.

## Criterios

| Criterio | Estado | Frase |
| --- | --- | --- |
| A1 Renderizador registrado | ✔ | Entrada `cruce` en `ARCADE_SKINS_3D` con `import()`. |
| A2 Cambio de vista | ✔ | Botón y tecla V del SPEC 16 y sector VISTA 2D del menú radial, sin nada propio. |
| A3 Elección recordada | ✔ | `av_view` y `av_camera` del SPEC 16. |
| A4 Fallback | ✔ | El del SPEC 16; criterio propio con WebGL desactivado. |
| A5 Carga diferida | ✔ | three.js y la escena no se descargan en 2D (criterio propio). |
| A6 Misma partida | ✔ | `snapshot()` ampliado solo con getters; teclas absolutas sin traducir; las figuras están donde dice el estado del mismo cuadro. |
| A7 Cámaras | ✔ | GENERAL, TERCERA y PRIMERA (sin sustituir) y el vuelo del SPEC 17; TERCERA y PRIMERA fijas al norte; radar, indicadores huecos y sombra del salto como ayudas. |
| A8 Ranking en el mundo | ✔ | Monumento del kit detrás del muro de refugios, pose propia que deja la placa libre del modal; migración de las tres modalidades 3D (SPEC 19). |
| A9 Ciclo de vida | ✔ | Pausa, ayuda, imán, pantalla completa (campo siempre cuadrado), gamepad táctil y reinicio como en 2D. |
| A10 Rendimiento | ✔ | ≈ 6 300 triángulos y ≤ 160 llamadas; radar que solo redibuja si cambia; rebaja en cuatro escalones. |
| B1 Paleta cerrada | ✔ | Solo `PALETTE_3D`; criterio de píxeles en cada cámara. |
| B2 Sin neón | ✔ | Material por caras del kit, sin luces ni `emissive`; sombras y anillos planos de un tono. |
| B3 Lectura en negro | ✔ | Por forma y aristas: lo oscuro mata (vehículos), lo claro sostiene (plataformas), el erizo es el único redondo con púas. |
| B4 HUD | ✔ | Mismos valores y posiciones que en 2D (puntuación, nivel, vidas, barra de tiempo), placas `#6e8677`. |
| B5 Capa de televisor | ✔ | La de la cabina encima, sin efecto CRT propio. |
| B6 Movimiento reducido | ✔ | GENERAL inicial, cámaras instantáneas; lo que es información del juego (salto, losa, muertes) se mantiene como en 2D; en B, sin eventos animados. |
| B7 Juego original | ✔ | Cruce, erizo, vehículos y plataformas propios; ninguna rana, tortuga ni modelo de un juego comercial. |
| B8 Portada y textos | ✔ | `game-cover.tsx` y la ficha no cambian. |

## Variante A vs variante B

| | A, núcleo inmersivo | B, inmersión completa |
| --- | --- | --- |
| Mundo | muro de refugios con 5 puertas, río con agua y orillas, carretera con bordillos y rayas, matas, acera, escenario del kit, monumento detrás del muro | además túneles y esclusas en las bocas de los carriles, 4 farolas, 24 cañas, 16 árboles, plaza del monumento y banderines en los refugios llenos |
| Volumen de las figuras | erizo, coche, camión, moto, tronco, balsa y losa low-poly | igual, con ruedas que giran y troncos que cabecean |
| Cámaras | GENERAL, TERCERA (inicial) y PRIMERA, fijas al norte; vuelo | igual, más sacudida de 0,25 s al ser atropellado |
| Ayudas | radar de carriles, indicadores huecos, sombra del salto, barra de tiempo | además sombra de aviso delante del tráfico que se acerca |
| Animaciones | salto con arco, losa, muertes y refugio como en 2D, transiciones | además aplastado del salto, púas, salpicadura, salto en el refugio, ola de la ronda, burbujas |
| Cambios en el juego | getters nuevos en `snapshot()` | los mismos (los eventos se deducen en la escena) |
| Base de datos | migración de datos: 3 filas en `game_modes` | la misma |
| Riesgo de rendimiento | bajo | medio (escenario y partículas; se quitan en la rebaja) |
| Coste | M | L |

## Recomendación

**Variante A.** Ya da todo lo que pidió la persona (mundo que se recorre, modelos con volumen, tres cámaras y vuelo, ranking en el mundo) y deja probar lo que más arriesga en CRUCE: si la PRIMERA, que no ve su propia fila, se puede jugar con el radar. B se añade encima sin tocar A (el mismo `snapshot()`), empezando por la sombra de aviso (que también ayuda) y los túneles. Por dificultad de paso a 3D, CRUCE va justo después de CULEBRA: rejilla fija, campo cuadrado, sin ratón y sin teclas que traducir.

## Imágenes de propuesta

- [`assets/cruce-3d-camaras.png`](assets/cruce-3d-camaras.png): el mismo instante en 2D, GENERAL, TERCERA, PRIMERA y vuelo, con el radar, los indicadores huecos y la leyenda de teclas y ayudas.
- [`assets/cruce-3d-modelos.png`](assets/cruce-3d-modelos.png): erizo, coche, camión, moto, tronco y balsa desde dos ángulos con su ficha; la losa firme, en aviso y hundida; el muro con un refugio libre y otro ocupado; "SOLO VARIANTE B": túnel, esclusa, farola y banderín.
- [`assets/cruce-3d-ranking.png`](assets/cruce-3d-ranking.png): el monumento desde la pose de ranking con el modal de fin, la planta del mundo con las cámaras, el viaje de cámara en tres cuadros y "SOLO VARIANTE B": el escenario rico y la lista de eventos.

## Riesgos

- La PRIMERA mira al norte y no ve el tráfico de su fila: el radar y los indicadores lo compensan; si no basta, cada modalidad tiene su propio ranking (SPEC 19).
- Los vehículos altos tapan filas en PRIMERA (parte de la inmersión; el radar enseña lo tapado).
- El radar redibuja la textura del HUD a menudo con las motos rápidas: solo cuando cambia algo, a lo sumo una vez por cuadro.
- Hace falta una migración de datos (3 filas en `game_modes`) para poder guardar en 3D; no cambia el esquema.
- B añade escenario y partículas (riesgo medio de rendimiento, cubierto por la rebaja).

## Cómo aprobar

Abre `spec-a.md` o `spec-b.md`, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/skin-3d`: lo promueve a `specs/NN-…` y lo implementa.

## Archivos

- `propuesta.md`: esta ficha.
- `spec-a.md`: variante A, núcleo inmersivo.
- `spec-b.md`: variante B, inmersión completa.
- `diseno.md`: aspecto 3D compartido (lo de B marcado).
- `assets/propuesta.html`: fuente de las imágenes (Canvas 2D con proyección en perspectiva hecha a mano).
- `assets/cruce-3d-camaras.png`, `assets/cruce-3d-modelos.png`, `assets/cruce-3d-ranking.png`: imágenes de propuesta.
