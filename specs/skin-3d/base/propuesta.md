# Skin 3D base · propuesta de skin

> **Estado:** Promovida (spec único) → specs/16-skin-3d-base.md
> **Juego:** ninguno (mecanismo común) · **Fecha:** 2026-12-01 · **Coste:** L

## La idea

"VISTA 3D" (tecla V) convierte el juego en un mundo 3D low-poly que se recorre: el campo queda dentro de un escenario (pared baja, suelo exterior con rejilla, montañas facetadas en el horizonte) y cada figura es un modelo de caras planas con aristas negras. Cuatro cámaras se alternan con C (general, tercera persona, primera persona y libre con el ratón), y el ranking del juego está en el mundo como un monolito con el top 10 real, al que la cámara viaja al terminar la partida. Este spec deja el mecanismo y el kit común; cada juego pone después sus modelos, su escenario y dónde va su monumento.

## Criterios

| Criterio | Estado | Cómo lo resuelve |
| --- | --- | --- |
| A1 Existe renderizador registrado | ~ | Crea `ARCADE_SKINS_3D` (vacío); cada juego entra con su spec. |
| A2 Se puede cambiar desde la cabina | ✔ | Botón "VISTA 3D" con `aria-pressed` y tecla V (no P, F ni H). |
| A3 La elección se recuerda | ✔ | `av_view` y `av_camera` en `localStorage` con `try/catch`; por defecto 2D. |
| A4 Fallback sin WebGL | ✔ | `import()` fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE". |
| A5 Carga diferida | ✔ | three.js y addons solo con `import()`; tope 240 kB gzip. |
| A6 Misma partida | ✔ | `setView` solo sustituye `draw`; cambiar de vista o de cámara no toca `update`, fase ni HUD. `unproject` por rayo para el ratón. |
| A7 Cámaras | ✔ | General, tercera, primera y libre con C y botón "CÁMARA"; general obligatoria; indicadores en el borde para lo que no se ve. |
| A8 Ranking en el mundo | ✔ | Monolito low-poly con el top 10 de `scores` leído sin caché, "NO SE PUDO CARGAR" si falla, fila nueva invertida tras guardar. |
| A9 Ciclo de vida | ✔ | Pausa, ayuda, imán y pantalla completa iguales; imán apagado solo en la cámara libre; `dispose()` + `forceContextLoss()`. |
| A10 Rendimiento | ✔ | `devicePixelRatio` ≤ 2, nada por cuadro, presupuesto de polígonos y rebaja en cuatro escalones bajo 30 fps. |
| B1 Paleta cerrada | ✔ | `PALETTE_3D` con los seis tonos; grep de prohibidos en los criterios. |
| B2 Sin neón | ✔ | Sin luces: cada cara toma uno de tres tonos de la paleta según su orientación (cuantizado en el shader), aristas negras. |
| B3 Lectura en negro | ✔ | Aristas negras de 2 px en todas las figuras; sin color por juego. |
| B4 HUD | ✔ | Press Start 2P negro sobre placa `#6e8677` (5,34:1) + rótulo de cámara. |
| B5 Capa de televisor | ✔ | Scanlines y viñeta de pantalla y del sitio encima del canvas 3D. |
| B6 Movimiento reducido | ✔ | Cámara inicial general, transiciones y viaje al monumento instantáneos, sin amortiguado ni sacudidas. |
| B7 Juego original | ✔ | No copia ningún juego; solo el mecanismo. |
| B8 Portada y textos | ✔ | No cambian; anunciar la 3D en la ficha queda fuera. |

## Recomendación

Aprobar `spec.md` antes que cualquier juego: los specs 3D de cada juego usan su contrato (cámaras, kit low-poly, monumento). No tiene variantes porque el mecanismo es uno. Es coste L (antes M) porque ahora incluye el sistema de cámaras, el material por caras, el escenario y el monumento del ranking.

## Imágenes de propuesta

- [`assets/base-3d-cabina.png`](assets/base-3d-cabina.png): la barra de la cabina con "VISTA 3D" y "CÁMARA", sus estados (normal, activo, foco, no disponible) y el modal de fin de partida en 3D delante del monumento.
- [`assets/base-3d-camaras.png`](assets/base-3d-camaras.png): la escena de prueba vista desde las cuatro cámaras, con el rótulo de cámara, los indicadores en el borde y un esquema de la posición de cada cámara.
- [`assets/base-3d-flujo.png`](assets/base-3d-flujo.png): el contrato juego → `snapshot()` → motor → escena 3D, la carga diferida, el fallback, el flujo del ranking en el mundo y el kit low-poly.

## Riesgos

- El chunk de three.js + `OrbitControls` + aristas pesa más de 240 kB gzip: se mide en el paso 2 y se para si se supera.
- El material por caras depende de `onBeforeCompile`; si cambió en 0.187, alternativa con `ShaderMaterial` propio.
- Mareo en tercera o primera persona: la general está a una tecla y es la inicial con movimiento reducido.
- Equidad del ranking 2D / 3D: pregunta abierta, recomendación de columna `view` en `scores` (no se aplica).
- Contexto WebGL perdido y móviles con poca GPU: vuelta a 2D y rebaja automática.

## Cómo aprobar

Abre `spec.md`, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/skin-3d`: lo promueve a `specs/NN-…` y lo implementa.

## Archivos

- `propuesta.md`: esta ficha.
- `spec.md`: spec completo del mecanismo (Borrador).
- `diseno.md`: aspecto común (botones, kit low-poly, escenario, cámaras, monumento, HUD).
- `assets/propuesta.html`: fuente de las imágenes (`?img=1`, `?img=2`, `?img=3`).
- `assets/base-3d-cabina.png`, `assets/base-3d-camaras.png`, `assets/base-3d-flujo.png`.
