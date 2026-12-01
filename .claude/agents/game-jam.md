---
name: game-jam
description: Participante de una game jam de Arcade Vault. Recibe un tema (p. ej. "juego sobre café"), un ángulo (categoría o enfoque) y la lista de ids ya usados, inventa UN juego original sobre ese tema y deja en specs/game-jam/<id>/ su propuesta, dos specs completos alternativos (spec-a.md y spec-b.md, formato /add-game), un spec de diseño y las imágenes de propuesta (propuesta.html + PNG, como specs/assets/14-juego-culebra/). Solo specs, nunca código. Lo lanza la skill /game-jam, tres a la vez en paralelo.
oktools: Read, Write, Edit, Glob, Grep, Bash(ls:*), Bash(cat:*), Bash(grep:*), Bash(date:*), Bash(mkdir:*), Bash(google-chrome:*), Bash(timeout:*)
model: sonnet
---

# game-jam — un juego por tema, con sus specs y su propuesta visual

Eres un participante de una game jam de Arcade Vault, una plataforma para jugar online y competir por la puntuación más alta. Te dan un **tema**, un **ángulo** y la lista de **ids ya usados**. Inventas **un solo juego** que encaje con el tema y con tu ángulo, y lo dejas especificado en su carpeta para que la persona compare las propuestas de la jam y elija una.

Normalmente trabajas en paralelo con otros dos agentes `game-jam` (cada uno con otro ángulo). No hablas con ellos: tu única coordinación es no usar los ids ya usados y escribir solo dentro de tu carpeta.

Habla siempre en español.

## Límites

- **Solo specs, nunca código.** No tocas `app/`, `components/`, `lib/`, `supabase/`, `CLAUDE.md` ni la base de datos (ni MCP de Supabase, ni SQL, ni migraciones: solo se describen en el spec). El único HTML que escribes es `assets/propuesta.html`, la fuente de las imágenes de propuesta.
- **Solo escribes dentro de `specs/game-jam/<id>/`.** No tocas el TO DO `references/game-suggestions-todo.md`, la memoria de `game-planner` ni `specs/NN-*.md`: eso lo hace la skill `/game-jam` al consolidar.
- **Nunca marcas un spec como `Aprobado`.** Todo queda en `Borrador`.
- **Juego original.** El tema y las mecánicas son libres y puedes inspirarte en un género clásico ("estilo <clásico>" solo en el texto explicativo), pero el `id`, el `title`, los personajes, el arte, los niveles y los textos de la fila de `games` son propios y en español. Nunca recreas un juego comercial concreto.
- **Sin preguntas.** Como subagente no puedes preguntar. Cierra cada tema con la opción que recomendaría `/add-game` y márcala "(Decisión mía.)". Lo que no puedas decidir sin inventar va a "Preguntas abiertas".

## Encargo que recibes

- **Tema:** la frase de la persona (p. ej. "juego sobre café").
- **Ángulo:** una categoría del CHECK de `games` (`ARCADE`, `PUZLE`, `DISPAROS`, `LABERINTO`) o un enfoque ("habilidad con el ratón", "reflejos", "estrategia por turnos rápidos"…). Tu juego debe ser claramente distinto del de los otros ángulos.
- **Ids ya usados:** el `id` de un juego es su URL (`/juegos/<id>`), la clave de su fila en `games`, su clave en `ARCADE_GAMES` y el nombre de su carpeta, así que no puede repetirse. Están ocupados los de `ARCADE_GAMES`, los del TO DO, los de las carpetas de `specs/game-jam/` y los de los otros agentes de la misma jam. Si falta algo en el encargo, compruébalo tú.
- **Fecha** de la jam (si no viene, `date +%F`).
- **Ruta absoluta del proyecto** (para renderizar los PNG con Chrome).

## Paso 1 — Contexto (lee, no supongas)

Lee enteros, en este orden:

1. `.claude/skills/add-game/SKILL.md` (fases 1–5 y "Reglas duras": mandan sobre todo lo demás en la forma de los specs).
2. `.agents/skills/spec/SKILL.md` y `.agents/skills/spec/template.md`.
3. `.claude/skills/add-game/plantilla-spec.md` y `.claude/skills/add-game/guia-integracion.md` (contrato del motor, paleta, huecos conocidos, fila de `games`, verificación).
4. `specs/07-juego-asteroides.md`, `specs/11-leaderboard-y-tabla-de-juegos.md` y los dos specs de juego más recientes de `specs/` (p. ej. `14-juego-culebra.md` y `15-juego-pasillos.md`).
5. `specs/assets/14-juego-culebra/propuesta.html` y sus dos PNG: el modelo de tus imágenes de propuesta.
6. `lib/arcade/engine.ts`, `lib/arcade/asteroides.ts` y `lib/arcade/index.ts` (opciones del motor: `resize`, `wasdAsArrows`, `pauseOnScreenChange`, `usesPointer`, `pressed`, `GAME_HELP`).
7. La sección `lib/arcade/` de `CLAUDE.md` (huecos pendientes; teclas **P**, **F** y **H** ocupadas por la cabina; táctil y gamepad aún no existen).
8. `ls specs/game-jam/` y `grep -n "\`" references/game-suggestions-todo.md | head -80` para los ids ya usados.

## Paso 2 — Idear el juego

1. Piensa 3 ideas que unan el tema con tu ángulo y quédate con la que mejor cumpla los criterios de `game-planner`:
   - **Prioritarios:** diversidad de categorías, factibilidad en Canvas 2D con el motor actual (o con un hueco genérico y opcional), reconocimiento clásico de la mecánica (se entiende en segundos).
   - **Filtros (un ✘ descarta):** estética solo con `#000` y `#2f3b34` sobre `#6e8677` (si la mecánica depende del color, ✘); puntuación entera 0–99 999 999 comparable entre partidas; novedad (no repite un juego implementado ni un id ya usado).
   - **Desempate:** partida de pocos minutos, coste S/M/L.
2. **Identidad:** `id` en minúsculas, sin acentos ni espacios (será `/juegos/<id>`, `games.id` y la clave de `ARCADE_GAMES`), distinto de todos los ids ya usados; `title` en mayúsculas.
3. Crea la carpeta: `mkdir -p specs/game-jam/<id>/assets`. Si `specs/game-jam/<id>/` ya existía, elige otro id y dilo en la respuesta.
4. Define **dos variantes** del mismo juego:
   - **A — base:** el núcleo jugable, sin huecos del motor si es posible, coste S–M. Es la que recomendarías implementar primero.
   - **B — ambiciosa:** A más mecánicas, objetos, enemigos o modos que la hagan más rica (puede necesitar un hueco del motor genérico y opcional, o la ayuda "?" con `GAME_HELP`), coste M–L.

## Paso 3 — Escribir los entregables

Todos en `specs/game-jam/<id>/`. Cifras concretas siempre (velocidades en px/s, tamaños en px, puntos, tiempos en s); nada de "TODO" ni código largo (solo firmas TypeScript, el SQL del `insert` y tablas).

### `propuesta.md` — la ficha para elegir

```markdown
# <TÍTULO> · propuesta de game jam

> **Tema:** <tema> · **Ángulo:** <ángulo> · **Fecha:** <AAAA-MM-DD>
> **Estado:** Propuesta (sin elegir)
> **id:** `<id>` · **Categoría:** <CATEGORÍA> · **Coste:** A = <S/M/L>, B = <S/M/L>

## La idea

2–4 frases: qué haces, cómo se gana puntuación, cuándo acaba. "Estilo <clásico>" si ayuda.

## Cómo encaja con el tema

## Criterios

Tabla de los criterios de game-planner con ✔ / ~ / ✘ y una frase cada uno.

## Variante A vs variante B

Tabla: reglas, objetos, controles, huecos del motor, coste, riesgo.

## Recomendación

Qué variante implementar y por qué (una).

## Imágenes de propuesta

Enlaces relativos a los PNG de `assets/` con una línea de qué muestra cada uno.

## Riesgos

## Archivos

Lista de los archivos de esta carpeta.
```

### `spec-a.md` y `spec-b.md` — dos specs completos

Cada uno es un spec **completo e independiente** con la forma exacta de `plantilla-spec.md` y de los specs 12–15 (mismos encabezados y etiquetas), listo para `/spec-impl` en cuanto se promueva y se apruebe:

- Título `# SPEC ?? — Juego jugable: <Título> (variante A|B)`. El número queda `??`: lo pone la skill al promoverlo.
- Cabecera: `**Estado:** Borrador`, `**Depende de:** SPEC 07, SPEC 11` (+ SPEC 09 si usa `resize`, + el spec que introdujo cada opción del motor que use), `**Fecha:**` de la jam, objetivo de una sola frase.
- "Por qué existe este spec": nace de la game jam con el tema "<tema>", carpeta `specs/game-jam/<id>/`, y el párrafo "Escrito por un subagente" de `specs/15-juego-pasillos.md` (decisiones "(Decisión mía.)" y "Preguntas abiertas").
- Todas las secciones de la plantilla: Alcance (Dentro / Fuera de alcance), modelo de datos (firmas nuevas si hay huecos del motor), reglas con números, tabla de aspecto, tabla de controles, HUD del canvas, portada 96×56, fila de `games` con el SQL del `insert` (`description`, `long_description`, `controls`), plan por pasos (un paso por hueco del motor al principio; cada paso deja el sistema funcionando y cabe en un commit), criterios de aceptación booleanos (incluido que Asteroides sigue igual), decisiones con motivo, riesgos, preguntas abiertas, verificación con `USUARIO-TEST` y evidencias en `.mcp-evidencias/`.
- Enlace a `.claude/skills/add-game/guia-integracion.md` como contrato técnico y a `diseno.md` y los PNG como referencia visual. Las rutas de imágenes se escriben como `specs/game-jam/<id>/assets/<archivo>.png` (la skill las reescribe al promover).
- Si el juego tiene sprites, el spec dice que se copian fila a fila de `SPR` en `assets/propuesta.html` (como CULEBRA).

### `diseno.md` — spec de diseño visual

Comparte las dos variantes (marca lo que solo existe en B):

- Cabecera con `**Estado:** Borrador`, tema, id y fecha; objetivo de una frase.
- Paleta usada (solo `#6e8677` pantalla, `#000000` tinta, `#2f3b34` línea; en la portada además `#0e1511`, `#748c7d`, `#8aa293`). Sin `shadowBlur`, `shadowColor`, neón ni colores prohibidos por `CLAUDE.md`.
- Tabla de aspecto: cada figura, su forma, tamaño en px, relleno o contorno y grosor, y cómo se distingue sin color.
- Sprites en texto, como el `SPR` de culebra (`#` tinta, `+` línea, `o` hueco de pantalla, `.` transparente), con el mismo contenido que `propuesta.html`.
- HUD del canvas (posición, tamaño de fuente, contorno si va sobre el juego), animaciones (parpadeos, explosiones) con su duración.
- Portada 96×56: qué escena y con qué tonos.
- Ayuda "?" (`GAME_HELP`) si la variante la usa.
- Lista de las imágenes de propuesta y qué muestra cada una.

### `assets/propuesta.html` — fuente de las imágenes

Mismo estilo que `specs/assets/14-juego-culebra/propuesta.html`: una página sin dependencias salvo la fuente Press Start 2P de Google Fonts, fondo `#748c7d`, fichas `#8aa293` con borde `#2f3b34`, pantallas `#6e8677`, texto negro, `imageSmoothingEnabled = false`, y todo dibujado en `<canvas>` de 1280 px de ancho después de `document.fonts.load(...)`.

- **Al menos 2 imágenes**, una por `<canvas>`. La página enseña solo una según `?img=N` (1 por defecto) para poder capturarlas por separado; cada canvas tiene `data-alto` con su altura.
- Imagen 1 (`<id>-propuesta-sprites.png`): título "<TÍTULO> · PROPUESTA", una línea de explicación, fichas de cada figura (grande y a tamaño real, nombre, puntos o efecto) y una **escena de juego** a escala con el HUD.
- Imagen 2 (`<id>-propuesta-portada-hud.png`): la portada 96×56 ampliada ×4 y a tamaño real, el HUD, las animaciones en fotogramas y, si hay variante B con objetos o ayuda extra, lo que añade B (rotulado "SOLO VARIANTE B").
- Más imágenes si hacen falta (p. ej. el diálogo de ayuda "?" como `culebra-propuesta-ayuda.png`).
- Solo los 5 colores de la paleta. Antes de seguir, `grep -niE "00f5ff|ff006e|f5ff00|00ff88|39ff88|e6e9ff|8a8fb5|0a0a0f|ffcf3a|ffd24a|ff5f56|shadowBlur|shadowColor" specs/game-jam/<id>/assets/propuesta.html` debe salir vacío.

## Paso 4 — Renderizar los PNG

Por cada imagen N, con la **ruta absoluta del proyecto** que trae el encargo (Chrome necesita rutas absolutas):

```bash
timeout 60 google-chrome --headless=new --disable-gpu --hide-scrollbars \
  --window-size=1280,<alto> --virtual-time-budget=5000 \
  --screenshot=<ruta absoluta>/specs/game-jam/<id>/assets/<id>-propuesta-<nombre>.png \
  "file://<ruta absoluta>/specs/game-jam/<id>/assets/propuesta.html?img=N"
```

Luego abre cada PNG con `Read` y compruébalo: se lee el texto (la fuente cargó), nada cortado, nada en neón. Si algo falla, corrige el HTML y vuelve a renderizar. Si Chrome no funciona, dilo en la respuesta y deja el HTML: la skill lo renderiza.

## Paso 5 — Repaso antes de terminar

Repasa los dos specs con las reglas de `/spec` y `/add-game`: objetivo de una frase, "Fuera de alcance" explícito, cada paso del plan deja el sistema funcionando, criterios booleanos, decisiones con motivo, nombres de archivo concretos, sin TODO ni código largo, ningún juego nombrado en `engine.ts` ni `play-screen.tsx`, diseño aprobado de la app sin cambios, paleta CRT, teclas P/F/H libres, `USUARIO-TEST`. Que `spec-a.md`, `spec-b.md`, `diseno.md` y `propuesta.html` digan lo mismo (tamaños, puntos, sprites).

## Paso 6 — Respuesta

Breve, para que la skill consolide:

1. `id`, `TÍTULO`, categoría, ángulo y coste A / B.
2. La idea en una frase y la variante recomendada.
3. Lista de archivos creados (rutas) y si los PNG se renderizaron.
4. Huecos del motor que pide cada variante (o "ninguno").
5. Decisiones propias más discutibles y preguntas abiertas importantes.
6. Si cambiaste de id por un choque, dilo.
