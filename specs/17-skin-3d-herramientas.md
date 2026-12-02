# SPEC 17 — Skin 3D: menú radial de herramientas y modo libre

> **Estado:** Aprobado
> **Depende de:** SPEC 10 (imán), SPEC 14 (ayuda "?"), SPEC 16 (skin 3D base)
> **Fecha:** 2026-12-02
> **Objetivo:** Añadir a la vista 3D un menú radial transparente, abierto con una tecla configurable, para cambiar al vuelo entre modo juego y modo libre (vuelo con WASD con el juego en pausa), elegir cámara y activar el imán solo cuando se quiera.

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

- [ ] En vista 3D, un clic izquierdo sobre la escena no activa el imán hasta elegir el sector IMÁN; en 2D el imán funciona igual que antes.
- [ ] Mantener Q abre el menú radial centrado en el canvas; soltarla sobre un sector ejecuta su acción; Esc lo cierra sin hacer nada.
- [ ] Con el menú abierto la puntuación, las vidas y el nivel no cambian (partida en pausa).
- [ ] MODO LIBRE congela la partida (puntuación y posiciones iguales tras 5 s volando) y W A S D, Shift, Espacio y C mueven la cámara sin llegar al juego.
- [ ] La cámara de vuelo no baja de z = 4 ni se aleja más de 1 600 del centro.
- [ ] Al salir del modo libre la cámara vuelve a la de juego y la partida sigue en pausa hasta pulsar P.
- [ ] La tecla del menú se puede cambiar desde el sector TECLA, se recuerda al recargar y rechaza las teclas reservadas con "TECLA OCUPADA".
- [ ] El menú solo usa los tonos de la paleta y su texto tiene contraste ≥ 4,5:1.
- [ ] Con `prefers-reduced-motion` el menú aparece sin animación y las transiciones de cámara son instantáneas.
- [ ] Los cuatro juegos siguen igual en 2D; `npx tsc --noEmit` y `npx eslint` limpios.
- [ ] Verificado con Playwright, evidencias en `.mcp-evidencias/`.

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

## Lo que **no** entra en este spec

- Ningún cambio de reglas, puntuación o base de datos.
- Menú radial en 2D, mando, táctil o `pointerLock`.
