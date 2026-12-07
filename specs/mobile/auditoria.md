# Versión mobile: estado por página y juego

> Última auditoría: 2026-12-07 (mobile-porter) · Alcance: `cruce` (`/juegos/cruce` y `/juegos/cruce/jugar`), modalidad 2D · next dev: sí (ya estaba en marcha) · Emulador: `emulator-5554` (Medium_Phone_API_37.0), 720 × 1600 a densidad 280 → 411 × 914 CSS (en horizontal 914 × 411 menos las barras de Chrome), GPU NVIDIA opción A (`-gpu host`, PRIME), animaciones a 0 (ya estaban así en el AVD: Chrome corre con movimiento reducido, sin vibración) · Evidencias: `.mcp-evidencias/2026-12-07_01-25-55/`

> **Nota:** la auditoría completa del sitio del 2026-12-05 y las propuestas abiertas H3–H5 (`aviso-pantalla-completa-tapa-campo`, `landing-actividad-desborda-360`, `ladrillos-aviso-lanzar-tactil`) están en la rama `mobile-propuestas-pendientes`, todavía sin mergear. Esta rama (`spec-23-juego-cruce`) no las tiene; aquí solo se audita CRUCE. Al mergear las dos ramas, este archivo entra en conflicto con el de esa rama: conservar las filas de los dos.

## Resumen

| Página / juego | 360×800 | 390×844 | 844×390 | 914×307 | 700×840 | 800×1280 | 1280×800 táctil | Ratón | Emulador | Propuesta |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/juegos/cruce` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ (390 y 1280) | ✔ vertical | — |
| `/juegos/cruce/jugar` | ✔ | ✔ | ~ aviso TOCA | ~ aviso TOCA | sin probar | sin probar | ~ aviso TOCA (leve) | ✔ (ver pregunta abierta 1) | ✔ vertical · ~ horizontal (aviso TOCA) | H3 (rama `mobile-propuestas-pendientes`) |

La ficha también se probó a 411 × 810 y 914 × 411 táctil: ✔.

## Criterios

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| M1.1 Sin scroll horizontal | ✔ | `scrollWidth = innerWidth` en la ficha (11 tamaños, arriba y al final de la página) y en la pantalla de juego (7 tamaños). `resultados-ficha.json`, `resultados-jugar.json`. |
| M1.2 Cabecera | ✔ | Ficha: hamburguesa visible con táctil de 360 a 914 px y en 800 × 1280; escritorio a 1280 táctil y ratón; hamburguesa a 390 con ratón. Ningún hijo del header pasa de `innerWidth`. `ficha-360x800-tactil.webm @ 0:03`. |
| M1.3 Panel del menú | sin probar (compartido) | Cabecera común a todo el sitio; ✔ en la auditoría del 2026-12-05. CRUCE no la cambia. |
| M1.4 Zoom | sin probar (compartido) | Igual que M1.3; ✔ el 2026-12-05. |
| M1.5 Legibilidad a 360 | ✔ | Ficha a 360: ranking de 320 px (20–340), ningún texto con `scrollWidth > clientWidth`; JUGAR AHORA 252 × 69. `ficha-360x800-tactil.webm @ 0:06`. |
| M2.1 `TOUCH_PADS.cruce` | ✔ | `lib/arcade/index.ts:58-61`: cuatro direcciones sin etiqueta y `actions: []`, como pide el spec 23. En pantalla: Arriba, Abajo, Izquierda, Derecha y ningún botón de acción (`resultados-jugar.json`). |
| M2.2 Botones ≥ 48 px a 360 | ✔ | 360 × 800: brazos 51 × 50 / 50 × 51, "?" 48 × 48, PAUSA y PANTALLA 96 × 48. En horizontal 50 × 49. |
| M2.3 Se juega solo con toques | ✔ | 360 y 390 táctil: la puntuación sube a 20 y la partida acaba en el modal de fin (`jugar-360x800-tactil.webm @ 0:10`). Emulador: 30 puntos y modal (`emu-cruce-vertical.mp4 @ 0:30` jugando, modal poco después). En horizontal el HUD de React está oculto (la puntuación solo se ve en el canvas); el modal llega igual en 844 × 390, 914 × 307 y 1280 × 800. |
| M2.4 Multitáctil / sin teclas pegadas | ✔ | Mantener ARRIBA 700 ms (CDP `touchStart`/`touchEnd`): el brazo se invierte mientras se pulsa y la puntuación sube solo 10 (un salto, mantener no repite). Mantener IZQUIERDA + segundo dedo en PAUSA y soltar: ningún brazo queda invertido. CRUCE no tiene acciones: la combinación EMPUJE + DISPARA no aplica. |
| M2.5 Sin gamepad con ratón | ✔ | 390 × 844 y 1280 × 800 ratón: ningún brazo de cruceta en el DOM visible. |
| M3.1 PAUSA / PANTALLA | ✔ | Emulador vertical: PAUSA → "Toca REANUDAR para seguir" (`emu-cruce-vertical.mp4`); horizontal: PANTALLA entra en pantalla completa y la partida se pausa (`pauseOnScreenChange`), REANUDAR y VENTANA funcionan (`emu-cruce-jugar-horizontal.mp4 @ 0:06–0:12`). |
| M3.2 "TOCA: PANTALLA COMPLETA" | ✔ | Solo en horizontal, en ventana, con táctil (844 × 390, 914 × 307, 1280 × 800 táctil); no en vertical ni con ratón. |
| M3.3 Canvas sin estirar y sin botones encima | ~ | Canvas cuadrado en todos los tamaños (288, 318, 322, 239, 732 px; lógico 480 × 480). **El aviso TOCA está encima del canvas** en horizontal (H6). |
| M3.4 Modal de fin cabe | ✔ | 360: 142–658 de 800; 390: 173–671 de 844; 844 × 390: 25–365; 914 × 307: 25–282; no enfoca "TU NOMBRE" (spec 22). Ayuda "?" (7 filas) cabe y se desplaza: 360: 32–768; 914 × 307: 12–295. |
| M4 3D táctil | fuera de alcance | Modalidad 2D; además CRUCE no tiene vista 3D (spec 23). |
| M5.1 Colores prohibidos | ✔ | `grep` sin resultados; `cruce.ts` y `cruce-datos.ts` solo usan `#000000`, `#2f3b34` y `#6e8677`. |
| M5.2 Texto negro | ✔ | Ficha, HUD, ayuda y modal en `crt-ink`; vistos en fotogramas. |
| M5.3 Imán sin táctil | ✔ | Sin cursor de imán en táctil (regla `(hover: hover) and (pointer: fine)` sin cambios; CRUCE no toca el imán). |
| M6 Sin regresiones de escritorio | ✔ (con pregunta abierta 1) | 1280 × 800 ratón: sin gamepad, botones de escritorio. La barra superior de la cabina se comporta como en ASTEROIDES / BLOQUES / LADRILLOS (no es de mobile). |
| M7 Emulador real | ~ | Recorrido completo (abajo). En horizontal en ventana el aviso TOCA tapa la barra de TIEMPO y parte del erizo en la salida (`emu-cruce-jugar-horizontal.mp4 @ 0:03`). |

### Recorrido en el emulador (modo visible, en orden)

1. `show_touches` a 1; `adb reverse tcp:3000 tcp:3000`.
2. Abrir `/juegos/cruce`; dos desplazamientos hasta el ranking; tocar JUGAR AHORA.
3. Toque en ARRIBA, toque sostenido de 400 ms en ARRIBA, IZQUIERDA, DERECHA, ARRIBA (la puntuación sube a 20–30).
4. Toque en PAUSA: la partida ya había acabado (tres atropellos), modal de fin a la vista, sin teclado.
5. JUGAR DE NUEVO; PAUSA ("Toca REANUDAR para seguir").
6. "?" (ayuda con las 7 filas); SEGUIR JUGANDO; REANUDAR; ARRIBA.
7. Girar a horizontal; ARRIBA; PANTALLA (pantalla completa, partida en pausa); REANUDAR; ARRIBA; VENTANA.
8. Volver a vertical y reponer el giro automático.

Logcat: solo errores de superficie de Chrome (`clearBuffersForDisconnectLocked`) y de Play Store; ningún cierre de Chrome ni fallo de GPU.

## Hallazgos

| Id | Ruta y tamaño | Qué pasa | Causa | Gravedad | Propuesta |
| --- | --- | --- | --- | --- | --- |
| H6 | `/juegos/cruce/jugar`, horizontal en ventana, táctil: 844 × 390, 914 × 307, emulador 914 × 411 (y leve a 1280 × 800) | El aviso "TOCA: PANTALLA COMPLETA" (181 × 19 px, opaco) va sobre el borde de abajo del canvas. En CRUCE ahí están la fila de salida, donde reaparece el erizo en cada vida, y la barra de TIEMPO: a 914 × 307 tapa el 42 % del erizo al reaparecer y la barra entera en alto (11 de 11 px) en el 76 % del ancho; a 844 × 390, la barra entera en alto (15 de 15 px) en el 56 % del ancho; a 1280 × 800 táctil, 8 de 34 px de la barra. `jugar-914x307-tactil.webm @ 0:03`, `jugar-844x390-tactil.webm @ 0:03`, `emu-cruce-jugar-horizontal.mp4 @ 0:03`. | `components/play-screen.tsx:1202` (`absolute inset-x-0 bottom-0 z-10` dentro de la pantalla). Misma causa que H3. | se ve mal (la barra de TIEMPO no se lee en horizontal en ventana) | Cubierto por `specs/mobile/aviso-pantalla-completa-tapa-campo/` (H3, rama `mobile-propuestas-pendientes`, Borrador): saca el aviso del canvas para todos los juegos. Sin carpeta nueva. (Decisión mía.) |

## Pendientes

1. **H3 / H6 (se ve mal):** revisar y aprobar `aviso-pantalla-completa-tapa-campo` en la rama `mobile-propuestas-pendientes`; su arreglo resuelve también CRUCE. Al implementarlo, añadir a su verificación: a 914 × 307 `elementFromPoint` en el centro del erizo de la fila 13 y de la barra de TIEMPO devuelve el canvas.
2. H4 y H5 siguen abiertos en esa rama (no auditados hoy).
3. Sin probar con CRUCE: 700 × 840 y 800 × 1280 en la pantalla de juego (la matriz no lo pide).
4. Revisión manual en emulador por la persona (obligatoria por `CLAUDE.md`).

## Preguntas abiertas

1. **Cabina de escritorio con ratón (no es de mobile).** A 1280 × 800 con ratón, en los juegos sin VISTA 3D la barra superior cabe en una fila: las tarjetas del HUD se apilan y los botones se estiran a todo su alto. En CRUCE (con "?") los botones miden 247 px de alto y el canvas empieza en y = 301 (CULEBRA: 38 px y y = 162); la cabina termina por debajo de los 800 px. ASTEROIDES, BLOQUES y LADRILLOS ya lo hacen (186 px, y = 240). Es diseño de escritorio, fuera del alcance de mobile: si molesta, un spec propio. (Decisión mía.)
2. Textos de teclado vistos con táctil, comunes a todos los juegos: "CONTROLES: ← ↑ ↓ → o WASD" en la ficha (columna `controls` de `games`) y "Esc, H o el botón cierran" en la ayuda. Detalle; no se propone nada por un solo juego. (Decisión mía.)
