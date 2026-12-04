# SPEC 17 — Skin 3D: menú radial de herramientas y modo libre

> **Estado:** Implementado
> **Depende de:** SPEC 10 (imán), SPEC 14 (ayuda "?"), SPEC 16 (skin 3D base)
> **Fecha:** 2026-12-02
> **Objetivo:** Añadir a la vista 3D un menú radial transparente, abierto con una tecla configurable, para cambiar al vuelo entre modo juego y modo libre (vuelo con WASD con el juego en pausa), elegir cámara y activar el imán solo cuando se quiera.
> **Nota (spec 19, 2026-12-02):** la pregunta abierta de la órbita LIBRE se resolvió retirándola; el modo libre (vuelo) queda como la forma de recorrer el mundo. Los sectores de cámara y VISTA 2D muestran la dificultad de su modalidad y, con la partida contando, piden confirmación y reinician.

## Por qué existe este spec

La persona probó la base (spec 16) y detectó un impedimento: **el imán captura el clic izquierdo** en las cámaras GENERAL, TERCERA y PRIMERA (validado con Playwright el 2026-12-01: un clic sobre la escena abre el halo del imán, `.mcp-evidencias/validacion-3d/iman-general.png`). En 3D el ratón debería ser para mirar y moverse, no para el imán.

Además pidió un **kit de herramientas rápido** mientras juega: un menú en circunferencia, transparente, con la tecla que elija, y un **modo libre** para recorrer el espacio 3D (WASD, Shift, Espacio, C) con el juego en pausa.

Promovido desde `specs/skin-3d/herramientas/` (spec único); la propuesta sigue allí.

Propuesta en `specs/skin-3d/herramientas/`. Escrito a partir de la conversación con la persona; las decisiones que no dijo van marcadas "(Decisión mía.)".

## Alcance

### Dentro

- **Menú radial** (`components/radial-menu.tsx`), solo en vista 3D:
  - Se abre **manteniendo** la tecla configurada (por defecto **Q**) y se elige soltándola sobre un sector; también con un toque (abrir), flechas o ratón para elegir, Enter o clic para confirmar, Esc para cerrar.
  - Circunferencia de 8 sectores, radio exterior 150 px e interior 56 px, centrada en el canvas 3D. Relleno `#8aa293` al 72 % de opacidad, borde `#2f3b34` de 2 px; sector resaltado invertido (fondo `#000`, texto `#8aa293`), igual que el hover del sitio. Texto en Press Start 2P 9 px, negro sobre placa opaca `#8aa293` para mantener ≥ 4,5:1.
  - Mientras está abierto, la partida está en pausa (`setPaused(… || radialOpen)`), igual que la ayuda "?". P no hace nada.
- **Sectores** (en el sentido de las agujas del reloj, empezando arriba):
  1. **MODO JUEGO**: vuelve a la cámara de juego anterior y reanuda.
  2. **MODO LIBRE**: pausa el juego y activa el vuelo libre.
  3. **TERCERA**, 4. **PRIMERA**, 5. **GENERAL**: eligen cámara de juego (sustituyen el ciclo con C).
  6. **IMÁN**: activa o desactiva el imán (desactivado por defecto en 3D).
  7. **VISTA 2D**: vuelve a 2D (como V).
  8. **TECLA**: pide pulsar la nueva tecla del menú.
- **Modo libre** (cámara `vuelo`, nueva en el rig):
  - El juego queda **en pausa** (lógica 2D congelada, como con P); la escena se sigue dibujando.
  - **W / A / S / D**: avanzar, izquierda, retroceder, derecha en el plano de la mirada. **Shift**: velocidad ×3. **Espacio**: subir. **C**: bajar. Velocidad base 240 unidades/s, aceleración 0,15 s.
  - **Mirar**: arrastrando con el botón izquierdo (sensibilidad 0,25°/px, cabeceo entre −80° y 80°). Sin `pointerLock` por defecto (Decisión mía: no secuestra el ratón; se puede añadir como sector en un spec futuro).
  - Límites: no baja del suelo (z ≥ 4) y no se aleja más de 1 600 del centro del campo.
  - Salir: sector MODO JUEGO, Esc o la tecla P; la cámara vuelve en 0,6 s (instantánea con movimiento reducido) a la de juego y la partida **sigue en pausa** hasta pulsar P (Decisión mía: nunca se reanuda bajo los pies de la persona).
  - Rótulo fijo en el HUD: "MODO LIBRE · JUEGO EN PAUSA".
- **Teclas en 3D:** en modo libre W A S D, Shift, Espacio y C son del vuelo y **no llegan al juego**. En modo juego, C deja de ciclar cámaras (lo hace el menú) y vuelve a no hacer nada; W A S D siguen siendo del juego como en 2D.
- **Imán:** en vista 3D arranca **desactivado** y solo se activa desde el sector IMÁN; en 2D no cambia nada (spec 10). Con el imán activado se comporta como en el spec 16.
- **Tecla configurable:** `av_radial_key` en `localStorage` (con `try/catch` como `lib/player-name.ts`). Se rechazan P, F, H, V, Esc, Enter, las flechas, W A S D, Shift, Espacio y C, y cualquier tecla que use el juego; aviso "TECLA OCUPADA".

### Fuera de alcance

- Cambiar reglas, puntuación o teclas de ningún juego en modo juego.
- Mando, táctil o `pointerLock`.
- Guardar posiciones de cámara o "fotos".
- El menú radial en vista 2D.
- Cambios en la base de datos.

## Modelo de datos

```ts
type RadialAction =
  | "modo-juego" | "modo-libre" | "tercera" | "primera" | "general"
  | "iman" | "vista-2d" | "tecla";

interface RadialItem { action: RadialAction; label: string; active?: boolean; disabled?: boolean }

// lib/arcade/3d/kit: nueva cámara del rig
type CameraKind = "general" | "tercera" | "primera" | "libre" | "vuelo";
interface FlyInput { forward: number; right: number; up: number; fast: boolean; lookDx: number; lookDy: number }
rig.setFly(input: FlyInput, realDt: number): void;

// lib/view-preference.ts
readRadialKey(): string;          // por defecto "KeyQ"
writeRadialKey(code: string): void;
```

## Plan de implementación

1. **Imán desactivado en 3D.** `use-view-3d.ts` expone `magnetEnabled` (falso al entrar en 3D); la capa del imán no se monta en 3D si es falso. Verificación: un clic en GENERAL no abre el halo; en 2D sí.
2. **Cámara `vuelo` en el rig** con `setFly`, límites y transición de salida. Verificación con la escena de prueba: W avanza, Shift triplica, Espacio sube, C baja, no atraviesa el suelo.
3. **Modo libre en la cabina:** pausa al entrar, teclas del vuelo que no llegan al motor, rótulo, salida a la cámara de juego con la partida en pausa.
4. **Menú radial** (`components/radial-menu.tsx`, hecho con `/frontend-design`): mantener y soltar, toque y elegir, flechas, ratón, Esc; pausa mientras está abierto.
5. **Sectores** conectados a acciones; C deja de ciclar cámaras.
6. **Tecla configurable** con `av_radial_key` y lista de teclas reservadas.
7. **Documentación:** `.claude/rules/juegos.md` (teclas de la cabina en 3D) y `specs/skin-3d/auditoria.md`.

Cada paso deja el sistema funcionando y cabe en un commit.

## Criterios de aceptación

- [x] En vista 3D, un clic izquierdo sobre la escena no activa el imán hasta elegir el sector IMÁN; en 2D el imán funciona igual que antes. Verificado: clic en GENERAL sin cursor ni halo del imán (`.mcp-evidencias/spec17/01-3d-clic-sin-iman.png`); en 2D el halo aparece (`10-asteroides-2d.png`); tras el sector IMÁN, cursor y halo en 3D (`08-iman-encendido-desde-menu.png`).
- [x] Mantener Q abre el menú radial centrado en el canvas; soltarla sobre un sector ejecuta su acción; Esc lo cierra sin hacer nada. Verificado: mantener Q abre el dial centrado, soltar sobre GENERAL cambia la cámara (`02-menu-abierto.png`, `03-menu-general-resaltado.png`); un toque lo deja abierto; Esc lo cierra sin cambios.
- [x] Con el menú abierto la puntuación, las vidas y el nivel no cambian (partida en pausa). Verificado: HUD `0|1|1` igual tras 1,5 s con el menú abierto y el cuadro 3D idéntico.
- [x] MODO LIBRE congela la partida (puntuación y posiciones iguales tras 5 s volando) y W A S D, Shift, Espacio y C mueven la cámara sin llegar al juego. Verificado: HUD igual tras ~5 s volando con W, Shift, Espacio, A, C, D y arrastre (`05-volando.png`); las teclas se capturan en fase de captura y no llegan al motor.
- [x] La cámara de vuelo no baja de z = 4 ni se aleja más de 1 600 del centro. Verificado con el rig real en Node (tsx): C 10 s → z = 4,00; vuelo de 20 s → distancia al centro 1 600; W 1 s ≈ 206 u (aceleración 0,15 s), Shift+W ≈ 633 u.
- [x] Al salir del modo libre la cámara vuelve a la de juego y la partida sigue en pausa hasta pulsar P. Verificado: P sale del vuelo, aparece la tarjeta PAUSA y el botón REANUDAR (`06-salir-vuelo-en-pausa.png`); la vuelta de cámara viaja aunque la partida esté en pausa.
- [x] La tecla del menú se puede cambiar desde el sector TECLA, se recuerda al recargar y rechaza las teclas reservadas con "TECLA OCUPADA". Verificado: TECLA → P responde "TECLA OCUPADA" (`07-tecla-ocupada.png`), E se guarda en `av_radial_key`, tras recargar el botón dice "· E", E abre y Q no.
- [x] El menú solo usa los tonos de la paleta y su texto tiene contraste ≥ 4,5:1. Verificado: el SVG solo usa `#000000`, `#8aa293`, `#2f3b34` (y `#748c7d` / `#0e1511` en sectores desactivados); captura del dial: 37,5 % tonos exactos, 62,5 % mezclas entre tonos (opacidad 72 % y scanlines), 0 % fuera (`09-menu-paleta.png`). Contraste: negro sobre `#8aa293` 7,67:1; `#8aa293` sobre negro 7,67:1; `#0e1511` sobre `#748c7d` 5,1:1.
- [x] Con `prefers-reduced-motion` el menú aparece sin animación y las transiciones de cámara son instantáneas. Verificado: con `reducedMotion: reduce` el dial no tiene animaciones (0, frente a la escala de 120 ms sin la preferencia), la cámara inicial es GENERAL y el cambio a TERCERA es inmediato.
- [x] Los cuatro juegos siguen igual en 2D; `npx tsc --noEmit` y `npx eslint` limpios. Verificado: los cuatro en 2D puntúan, pausan, sin errores, sin botón 3D ni menú con Q / C (`10-*-2d.png`); `npx tsc --noEmit` y `npx eslint` limpios.
- [x] Verificado con Playwright, evidencias en `.mcp-evidencias/`. Evidencias en `.mcp-evidencias/spec17/` (MCP de Playwright, `next dev`, escena `?skin3d=prueba` en ASTEROIDES y LADRILLOS, también en pantalla completa: `11-ladrillos-menu-pantalla-completa.png`).

## Decisiones tomadas y descartadas

- **Q por defecto** (Decisión mía): está junto a WASD y no la usa la cabina ni ningún juego. Descartado Tab: mueve el foco y rompe la navegación con teclado.
- **Mantener y soltar + toque y elegir**: rápido para quien juega y accesible para quien no puede mantener una tecla.
- **C baja en modo libre** (lo pidió la persona): por eso el ciclo de cámaras con C pasa al menú.
- **Imán apagado por defecto en 3D**: el impedimento detectado; sigue disponible como herramienta.
- **La partida no se reanuda sola al salir del modo libre**: evita perder una vida al volver.
- **Sin `pointerLock`**: no secuestra el ratón ni choca con el modal de fin; queda para un spec futuro.

## Riesgos

- **Información extra en pausa:** volando en pausa se puede estudiar el campo. En 2D la pausa ya deja ver todo el campo, así que no da ventaja nueva relevante.
- **Mareo** con el vuelo: velocidad moderada, aceleración suave y salida a una tecla.
- **Conflicto de teclas** con juegos futuros: la lista de teclas reservadas se amplía en el spec de cada juego.

## Preguntas abiertas

Respondidas por la persona el 2026-12-02 (acepta los valores por defecto):

- ¿Prefieres otra tecla por defecto para el menú (por ejemplo E, Tab o el botón central del ratón)? **Respuesta: Q.**
- ¿El modo libre debe poder activarse también sin el menú, con una tecla directa? **Respuesta: no; solo desde el menú.**
- ¿Añadimos más herramientas al menú (captura de pantalla, ocultar HUD, velocidad de cámara)? **Respuesta: no; solo los 8 sectores de este spec.**

## Notas de implementación (2026-12-02)

- **Botón "MENÚ 3D".** El antiguo botón "CÁMARA" (que ciclaba con C) abre ahora el menú radial con un clic (`aria-haspopup="menu"`, atajo = la tecla del menú) y muestra la cámara actual y la tecla, p. ej. "GENERAL · Q". Así el menú tiene una entrada visible para quien no puede mantener una tecla. (Decisión mía.)
- **MODO JUEGO.** Desde el modo libre vuelve a la cámara de juego y la partida **sigue en pausa** (criterio de aceptación); desde el modo juego cierra el menú y reanuda si la partida estaba en pausa. Elegir TERCERA / PRIMERA / GENERAL o VISTA 2D estando en vuelo también deja la partida en pausa. (Decisión mía: el criterio manda sobre la frase "y reanuda" del sector.)
- **Contrato.** `CameraKind` incluye `"vuelo"` pero `CAMERA_KINDS` (cámaras de juego, `av_camera`) no; `Scene3DContext.fly: FlyInput` es el objeto vivo que rellena la cabina y lee el rig (`rig.update` llama a `rig.setFly(ctx.fly, realDt)`), así que una escena de juego no tiene que hacer nada para el modo libre; solo su `setCamera` debe aceptar `"vuelo"` aunque no esté en `cameras`.
- **Teclas reservadas** además de las del spec: Tab, Ctrl, Alt, Meta, Bloq Mayús y Menú contextual (mueven el foco o son modificadores). (Decisión mía.)
- **Con el menú abierto en vuelo**, el vuelo se detiene y sus teclas no mueven la cámara (`holdFly`).
- **Esc en pantalla completa** lo consume el navegador para salir de ella; para salir del vuelo en pantalla completa sirve P o el menú.
- **Cámara libre en órbita** (`libre`, spec 16): con C fuera del ciclo y sin sector propio en el menú, solo se llega a ella si `av_camera` ya la recordaba. Ver "Preguntas abiertas tras implementar".
- **Fast Refresh** en `next dev`: editar un archivo de la cabina con la vista 3D puesta deja "3D NO DISPONIBLE" (el efecto vuelve a usar el canvas cuyo contexto se liberó). Pasaba igual con el spec 16; solo afecta al desarrollo.

## Preguntas abiertas tras implementar

- La cámara **LIBRE en órbita** del spec 16 ya no se puede elegir (C no cicla y el menú no tiene sector para ella). Recomendación: un spec pequeño que la sustituya por el modo libre en todos los juegos (quitar `libre` de `scene.cameras`) o que cambie un sector (p. ej. GENERAL ↔ LIBRE con dos líneas). Mientras tanto, la dirección de diseño de "cámara libre con ratón" la cubre el modo libre, con la partida en pausa.

## Lo que **no** entra en este spec

- Ningún cambio de reglas, puntuación o base de datos.
- Menú radial en 2D, mando, táctil o `pointerLock`.
