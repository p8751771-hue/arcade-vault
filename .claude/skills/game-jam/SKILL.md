---
name: game-jam
description: Game jam de Arcade Vault. Con un tema ("juego sobre café") lanza 3 agentes game-jam en paralelo; cada uno inventa un juego distinto y deja en specs/game-jam/<id>/ su propuesta, dos specs completos (spec-a.md y spec-b.md), un spec de diseño y sus imágenes de propuesta. Después pregunta cuál elegir y promueve automáticamente el elegido a specs/NN-juego-<id>.md (Borrador). Solo specs, nunca código.
disable-model-invocation: true
argument-hint: "<tema> | elegir <id> [a|b]"
allowed-tools: Agent, Read, Glob, Grep, Write, Edit, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*), Bash(grep:*), Bash(pwd), Bash(tr:*), Bash(sort:*), Bash(mkdir:*), Bash(cp:*), Bash(google-chrome:*), Bash(timeout:*)
---

# /game-jam — tres juegos sobre un tema, specs completos y elección

## Contexto de la sesión

Fecha de hoy (nunca la inventes):
!`date +%F`

Ruta absoluta del proyecto:
!`pwd`

Specs que ya existen:
!`ls specs/`

Carpetas de game jam ya existentes:
!`ls specs/game-jam/`

Juegos ya jugables (`ARCADE_GAMES`):
!`grep -A12 "ARCADE_GAMES:" lib/arcade/index.ts`

Ids del TO DO de juegos sugeridos:
!`grep -o '(`[a-z0-9-]*`' references/game-suggestions-todo.md | tr -d '(`' | sort -u | tr '\n' ' '`

---

## Qué hace esta skill

Habla siempre en español. **Solo specs, nunca código:** ni esta skill ni los agentes tocan `app/`, `components/`, `lib/`, `supabase/` ni la base de datos. Nada se marca `Aprobado`: lo hace la persona a mano.

`$ARGUMENTS` decide el modo:

- **`elegir <id> [a|b]`** → salta a "Promoción" (por defecto la variante recomendada en `propuesta.md`).
- **Vacío** → pide el tema en una frase y para.
- **Cualquier otro texto** → es el tema: "Modo jam".

Cada juego deja en `specs/game-jam/<id>/`:

| Archivo                        | Qué es                                                                   |
| ------------------------------ | ------------------------------------------------------------------------ |
| `propuesta.md`                 | Ficha para elegir: idea, encaje con el tema, criterios, A vs B, riesgos. |
| `spec-a.md`                    | Spec completo, variante A (base), formato `/add-game`, `Borrador`.       |
| `spec-b.md`                    | Spec completo, variante B (ambiciosa), mismo formato.                    |
| `diseno.md`                    | Spec de diseño visual: aspecto, sprites, HUD, portada, ayuda.            |
| `assets/propuesta.html`        | Fuente de las imágenes (como `specs/assets/14-juego-culebra/`).          |
| `assets/<id>-propuesta-*.png`  | Al menos 2 imágenes de propuesta renderizadas del HTML.                  |

## Modo jam

### 1. Ángulos

Elige **3 ángulos distintos** para el tema, de modo que salgan tres juegos claramente diferentes. Por defecto, tres categorías distintas del CHECK de `games` (`ARCADE`, `PUZLE`, `DISPAROS`, `LABERINTO`), dando prioridad a las que tienen menos juegos en `ARCADE_GAMES`; si el tema pide otra cosa, usa enfoques ("reflejos", "ratón", "gestión rápida"). No preguntes: dilo en una línea y sigue.

### 2. Lanzar los 3 agentes en paralelo

En **un solo mensaje**, tres llamadas a `Agent` con `subagent_type: "game-jam"`. Cada encargo incluye:

- el tema literal de la persona;
- su ángulo y los otros dos ángulos (para no solaparse);
- los ids ya usados (un `id` no puede repetirse: es la URL, la fila de `games` y la carpeta): los de `ARCADE_GAMES`, los del TO DO y las carpetas de `specs/game-jam/` (contexto de arriba);
- la fecha de hoy y la ruta absoluta del proyecto;
- la frase: "Escribe solo en `specs/game-jam/<id>/`; solo specs, nunca código."

Mientras trabajan no hagas nada más.

### 3. Comprobar

Cuando los tres terminen:

1. **Choques:** si dos usan el mismo id o título, renombra el segundo (carpeta y todas sus menciones con `Edit`) y dilo.
2. **Entregables:** `ls -R specs/game-jam/<id>/` para cada uno: los 4 `.md`, `assets/propuesta.html` y ≥ 2 PNG. Si falta un PNG, renderízalo tú:
   ```bash
   timeout 60 google-chrome --headless=new --disable-gpu --hide-scrollbars \
     --window-size=1280,<alto> --virtual-time-budget=5000 \
     --screenshot=<ruta>/specs/game-jam/<id>/assets/<id>-propuesta-<nombre>.png \
     "file://<ruta>/specs/game-jam/<id>/assets/propuesta.html?img=N"
   ```
3. **Paleta:** `grep -rniE "00f5ff|ff006e|f5ff00|00ff88|39ff88|e6e9ff|8a8fb5|0a0a0f|ffcf3a|ffd24a|ff5f56|shadowBlur|shadowColor" specs/game-jam/<id>/` sale vacío.
4. **Forma:** `grep -c "Estado:\*\* Borrador"` en `spec-a.md`, `spec-b.md` y `diseno.md`; y que los specs tienen los encabezados de `.claude/skills/add-game/plantilla-spec.md`. Corrige lo pequeño con `Edit`; si un spec está incompleto, dilo en el resumen.
5. Mira un PNG de cada juego con `Read` para enseñar en el resumen cómo es.

### 4. Índice y TO DO

- Escribe `specs/game-jam/JAM-<fecha>-<tema-slug>.md` (slug en minúsculas, sin acentos, guiones): tema, fecha, ángulos y una tabla `| id | TÍTULO | Categoría | Coste A / B | Variante recomendada | Carpeta | Estado |` con estado `pendiente`.
- Añade los 3 juegos al final de "Pendientes de decidir" de `references/game-suggestions-todo.md` (solo añadir, con `Edit` anclado en la última línea de la sección), con el formato de `game-planner`: `- [ ] **TÍTULO** (\`id\`, CATEGORÍA, coste A/B) · idea en una frase · game-jam "<tema>" en \`specs/game-jam/<id>/\` · sugerido <fecha>`. Pon "Última actualización" a hoy.

### 5. Elegir

Enseña la tabla comparativa con la idea de cada juego y las rutas de sus PNG, y pregunta con `AskUserQuestion` (una pregunta, 4 opciones): los tres juegos (cada etiqueta "TÍTULO · variante X", la recomendada por su agente, y la descripción con la idea y el coste) y "Ninguno por ahora". La persona puede escribir otra combinación en "Other" (p. ej. "CAFETERA variante B").

- Si elige un juego → **Promoción**, sin más preguntas.
- Si elige "Ninguno" → termina: recuerda que puede promover después con `/game-jam elegir <id> [a|b]`.

## Promoción (automática)

1. **Comprobar:** existe `specs/game-jam/<id>/spec-<v>.md`. Si ya hay un `specs/NN-juego-<id>.md`, no escribas otro: avísalo y para. Si hay otro spec de juego en `Borrador` sin implementar, promueve igual pero avísalo (`game-planner` no escribirá otro mientras siga en borrador).
2. **Número:** `NN` = el mayor prefijo numérico de `specs/` + 1, con dos cifras.
3. **Assets:** `mkdir -p specs/assets/NN-juego-<id>` y `cp specs/game-jam/<id>/assets/* specs/assets/NN-juego-<id>/`.
4. **Spec:** lee `spec-<v>.md` y escribe `specs/NN-juego-<id>.md` con `Write`, igual salvo:
   - `SPEC ??` → `SPEC NN` y sin el sufijo "(variante X)" en el título;
   - `**Estado:** Borrador` y `**Fecha:**` de hoy;
   - rutas `specs/game-jam/<id>/assets/` → `specs/assets/NN-juego-<id>/`;
   - una línea en "Por qué existe este spec": "Elegido en la game jam «<tema>» (variante X); la propuesta, la otra variante y el diseño siguen en `specs/game-jam/<id>/`."
5. **Marcar:** en `propuesta.md` → `**Estado:** Elegida (variante X) → specs/NN-juego-<id>.md`; en el índice `JAM-…md` → `elegido` (y `descartado` en los otros solo si la persona lo dice); en el TO DO, mueve la línea del juego de "Pendientes de decidir" a "Elegidos (spec en curso)" con `· specs/NN-juego-<id>.md (Borrador)`.
6. **Confirma y para:** ruta del spec y de los assets, recordatorio de releerlo y cambiar `**Estado:**` a `Aprobado` a mano, y siguiente paso `/spec-impl NN-juego-<id>`. No implementes nada.

## Reglas duras

- Solo specs: nunca código de la app, migraciones aplicadas ni llamadas a Supabase.
- Nunca `Aprobado`. Nunca sobrescribir un `specs/NN-*.md` existente.
- Nombre y aspecto propios: ningún juego comercial recreado (nombre, personajes, arte, niveles).
- Paleta CRT en todo lo visual; teclas P, F y H reservadas para la cabina.
- No hagas commit salvo que la persona lo pida.
