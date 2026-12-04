# SPEC 19 — Modalidades de juego con dificultad y catálogo de categorías

> **Estado:** Implementado
> **Depende de:** SPEC 11 (games y scores), SPEC 16 (vista 3D), SPEC 17 (menú radial), SPEC 18 (CULEBRA 3D, para sus modalidades 3D; PR #27)
> **Fecha:** 2026-12-02
> **Objetivo:** Que cada puntuación guarde en qué **modalidad** se jugó (2D, 3D GENERAL, 3D TERCERA, 3D PRIMERA), con su **dificultad** visible al jugar, al cambiar de vista y en los rankings; que cada modalidad tenga su propio ranking; pasar la categoría de los juegos a un catálogo con categorías y subcategorías; y retirar la cámara LIBRE en órbita.

---

## Por qué existe este spec

La persona encontró un error de categoría en la arquitectura de datos: **la dificultad de un juego cambia con la vista**. Jugar CULEBRA en primera persona no es lo mismo que en 2D, pero hoy `scores` no guarda la vista y los specs 16–18 dejaron un ranking compartido entre 2D y 3D (pregunta abierta del SPEC 16, que este spec cierra). Además, `games.category` es un solo texto fijado por un `CHECK` (ARCADE, PUZLE, DISPAROS, LABERINTO), sin sitio para subcategorías ni para que un juego tenga varias.

Todas las decisiones de este spec las revisó la persona punto por punto el 2026-12-02 (34 puntos: los "ok", los cambios y las respuestas están integrados en el texto).

---

## Alcance

**Dentro:**

- Migración `supabase/migrations/20261202000000_modalidades_y_categorias.sql` (tablas, datos, políticas, `mode_id` en `scores`, `games.category` → `games.category_old`) y `lib/supabase/database.types.ts` regenerado.
- Lectura del catálogo (`lib/games-data.ts`, `lib/games.ts`) y de los rankings por modalidad (`lib/scores-data.ts`, `lib/scores-client.ts`), y escritura con modalidad (`lib/api.ts`).
- Cabina (`components/play-screen.tsx`, `components/use-view-3d.ts`, `components/radial-menu.tsx`): modalidad fijada por partida, aviso de cambio con reinicio, placa MODALIDAD en el HUD de React, modalidad en el modal de fin.
- Monumento 3D: top de la modalidad que se está jugando.
- Rankings con modalidad: ficha del juego (`app/(site)/juegos/[id]/page.tsx`) y Salón de la Fama (`app/(site)/salon-de-la-fama/page.tsx`, `components/hall-of-fame.tsx`).
- Tarjetas y filtros de la biblioteca con la categoría principal desde el catálogo (sin cambio visual); la ficha del juego muestra además la subcategoría.
- **Retirar la cámara LIBRE en órbita** (pregunta abierta del SPEC 17): sale de las cámaras de las escenas y del kit; el modo libre (vuelo) queda como la única forma de recorrer el mundo.
- **Partidas completas de Claude**, guardadas con el nombre `CLAUDE` (ver "Partidas completas de Claude": se jugaron 2D y parte de 3D GENERAL; la persona decidió no jugar el resto).
- Diseño de la placa, el aviso y las pestañas con `/frontend-design`, en la paleta del spec 04.

**Fuera de alcance:**

- Cambiar reglas, velocidades o puntos de ningún juego. La dificultad es una **etiqueta** de la modalidad, no un ajuste del juego.
- Rankings por pantalla completa o ventana (spec 11 los mezcla; sigue igual).
- **Editar el catálogo desde la web** (decidido por la persona: "no incluir por ahora"). El catálogo cambia solo por migración hasta que haya autenticación real.
- Auth real.

---

## Modelo de datos

```sql
-- Catálogo de categorías; una subcategoría tiene parent_id.
create table public.categories (
  id text primary key,                 -- 'arcade', 'arcade-clasico'…
  name text not null,                  -- 'ARCADE', 'CLÁSICO'… (lo que se muestra)
  parent_id text references public.categories (id),
  sort smallint not null default 0
);

-- Un juego puede tener varias categorías; una es la principal (la de la tarjeta).
create table public.game_categories (
  game_id text not null references public.games (id),
  category_id text not null references public.categories (id),
  is_primary boolean not null default false,
  primary key (game_id, category_id)
);
create unique index game_categories_one_primary
  on public.game_categories (game_id) where is_primary;

-- Modalidades posibles (catálogo fijo).
create table public.modes (
  id text primary key,                 -- '2d', '3d-general', '3d-tercera', '3d-primera'
  name text not null,                  -- '2D', '3D GENERAL', '3D TERCERA', '3D PRIMERA'
  default_difficulty smallint not null check (default_difficulty between 1 and 4),
  sort smallint not null
);

-- Modalidades que tiene cada juego, con su dificultad.
create table public.game_modes (
  game_id text not null references public.games (id),
  mode_id text not null references public.modes (id),
  difficulty smallint not null check (difficulty between 1 and 4), -- 1 FÁCIL, 2 NORMAL, 3 DIFÍCIL, 4 MUY DIFÍCIL
  primary key (game_id, mode_id)
);

-- Cada puntuación guarda su modalidad; la pareja debe existir en game_modes.
alter table public.scores add column mode_id text;
-- (relleno de las puntuaciones existentes: ver "Puntuaciones existentes")
alter table public.scores alter column mode_id set not null;
alter table public.scores
  add constraint scores_game_mode_fk
  foreign key (game_id, mode_id) references public.game_modes (game_id, mode_id);
create index scores_game_mode_score_idx
  on public.scores (game_id, mode_id, score desc, created_at);

-- La categoría antigua queda como historial, sin relación con ninguna tabla.
alter table public.games add column category_old text;  -- copia de category
```

**En dos migraciones** (decidido por la persona el 2026-12-02, para que la web publicada no falle mientras el spec 19 está en su rama; la base es la misma en desarrollo y producción):

1. `20261202000000_modalidades_y_categorias.sql`, **antes de implementar**: solo añade. Tablas, datos, políticas, `scores.mode_id` con valor por defecto `'2d'` (la web anterior no lo envía y sus puntuaciones entran como 2D) y `games.category_old` como copia de `category`, sin tocar `category`.
2. `20261202100000_modalidades_parte_2.sql`, **después del merge**: quita el valor por defecto de `scores.mode_id` y retira `games.category` con su `CHECK`. Queda solo `category_old`.

### Dificultad según la vista seleccionada

Decidido por la persona; niveles asignados con la prueba de dificultad:

| Modalidad | Dificultad |
| --- | --- |
| 2D | FÁCIL (1) |
| 3D GENERAL | NORMAL (2) |
| 3D TERCERA | DIFÍCIL (3) |
| 3D PRIMERA | MUY DIFÍCIL (4) |

Es el valor por defecto de cada modalidad (`modes.default_difficulty`). `game_modes.difficulty` lo copia y solo cambia si el spec de un juego lo justifica.

### Prueba de dificultad

Claude jugó CULEBRA con el MCP de Playwright el 2026-12-02 (nivel 1): una partida por vista con reloj simulado y el **mismo presupuesto de 7 miradas** (captura → decisión → varios pasos), decidiendo solo con lo que enseña cada cámara. Capturas en `.mcp-evidencias/spec19-juego/`.

| Vista | Puntos | Comidas | Vidas perdidas | Qué la hizo difícil |
| --- | --- | --- | --- | --- |
| 2D | 70 | 5 (subió a nivel 2) | 0 | Nada: tablero entero y casillas exactas. |
| 3D GENERAL | 30 | 2 | 0 | La perspectiva: dos veces conté mal la fila (las del fondo se juntan) y una comida que suma parecía oscura (que resta). |
| 3D TERCERA | 25 | 2 | 1 | La comida sale de cámara a menudo (solo el indicador); al dar media vuelta no se ve el cuerpo y choqué con él. |
| 3D PRIMERA | 10 | 1 | 0 | La distancia de lo que está delante se adivina por la sombra; lo de los lados y detrás no se ve; acabé de cara al muro sin ver la comida. |

Una sola partida corta por vista, jugada por una IA: el orden es claro, pero las distancias entre niveles no son una medida. Esas cuatro puntuaciones parciales **no se guardan**.

La persona pidió después partidas completas, hasta perder, guardadas con el nombre **`CLAUDE`** y su `mode_id`. Es una excepción, pedida por la persona, a la regla de CLAUDE.md de que las filas de prueba usan solo `USUARIO-TEST`: las partidas de `CLAUDE` son partidas reales y se quedan en el ranking. Las comprobaciones técnicas siguen usando `USUARIO-TEST`.

### Partidas completas de Claude (ejemplo de la experiencia)

Jugadas con el spec ya implementado (2026-12-02), con reloj simulado: Claude mira una captura, decide una ruta de varios pasos, el reloj avanza solo lo que dura esa ruta y vuelve a mirar. Solo usa lo que enseña la cámara de esa modalidad (y la ayuda "?", como haría una persona).

| Modalidad | Resultado | Guardada |
| --- | --- | --- |
| 2D · FÁCIL | **11.640** puntos, nivel 16, partida completa (3 vidas perdidas) | Sí, `CLAUDE` · `2d` |
| 3D GENERAL · NORMAL | **755** puntos, nivel 4, 1 vida restante, **interrumpida** (la sesión se cortó) | No |
| 3D TERCERA · DIFÍCIL | No se jugó | — |
| 3D PRIMERA · MUY DIFÍCIL | No se jugó | — |

La persona decidió el 2026-12-04 no jugar las restantes: estas dos partidas bastan como ejemplo para leer.

Qué enseñaron:

- **2D:** con el tablero entero a la vista, el límite fue la planificación, no la vista. Las tres vidas se perdieron por quedarse encerrado en el propio cuerpo con la culebra larga y por una calavera que apareció en mitad de una ruta larga sin mirar (desde entonces, rutas más cortas entre mirada y mirada). En 2D también cuesta distinguir las comidas que restan: la ayuda "?" resolvió la duda.
- **3D GENERAL:** el fallo constante fue la **profundidad**. La perspectiva junta las filas del fondo y Claude giró una casilla antes o después varias veces; dos de las vidas se perdieron contra el muro norte por creer que quedaba una fila más. Al nivel 4, en 2D llevaba unos 580 puntos y ninguna vida perdida; en GENERAL, 755 pero con 2 vidas perdidas.
- **Conclusión:** la diferencia de dificultad entre 2D y la vista 3D GENERAL se nota incluso con la cámara que ve todo el campo, lo que respalda tener rankings separados y la escala FÁCIL → MUY DIFÍCIL.

**Guardado verificado** (2026-12-04): el navegador del MCP de Playwright bloquea `supabase.co` (`ERR_BLOCKED_BY_CLIENT`, limitación conocida), así que el modal decía "No se pudo guardar". Con `supabase-js` desde Node y la clave pública, la misma inserción que hace `submitScore` guarda una fila de `USUARIO-TEST` en `3d-primera` y la base rechaza `asteroides` + `3d-primera` (`23503`, clave foránea).

### Datos iniciales

- **Categorías raíz:** las 4 actuales, con `sort` en el orden de los filtros: ARCADE, PUZLE, DISPAROS, LABERINTO.
- **Subcategorías** (aprobadas por la persona; nombres genéricos, sin nombres comerciales):

  | Categoría | Subcategoría | Juego |
  | --- | --- | --- |
  | ARCADE | CLÁSICO | CULEBRA |
  | ARCADE | HABILIDAD | LADRILLOS |
  | PUZLE | ENCAJE | BLOQUES |
  | DISPAROS | ESPACIO | ASTEROIDES |
  | LABERINTO | PERSECUCIÓN | ninguno todavía (para PASILLOS, spec 15) |

- **`game_categories`:** cada juego tiene su categoría actual como principal (`is_primary`) y su subcategoría como segunda fila.
- **Modalidades:** las 4, con su dificultad por defecto.
- **`game_modes`:** `2d` para los cuatro juegos; CULEBRA además `3d-general`, `3d-tercera` y `3d-primera`.

### Puntuaciones existentes

La base no sabe en qué vista se jugaron. Se rellenan según el juego (decidido por la persona):

- **ASTEROIDES, BLOQUES y LADRILLOS** no tienen vista 3D en producción → `2d`.
- **CULEBRA:** las guardadas desde el `2026-12-01 00:00` (cuando las ramas 3D se probaron contra esta base) → `3d-general`; las anteriores → `2d`.

Es una aproximación y queda anotada en la migración.

### Otras reglas del modelo

- **Políticas:** `categories`, `game_categories`, `modes` y `game_modes` con lectura pública y sin escritura (igual que `games`). `scores_insert` no cambia: la clave foránea compuesta ya rechaza una modalidad que el juego no tiene.
- **`games.category_old`:** se queda como historial, sin `CHECK`, sin relación con otra tabla y sin que el código la lea. Los juegos nuevos la dejan vacía.

### Tipos en el código

```ts
// lib/games.ts
type ModeId = "2d" | "3d-general" | "3d-tercera" | "3d-primera";
type Difficulty = 1 | 2 | 3 | 4; // FÁCIL, NORMAL, DIFÍCIL, MUY DIFÍCIL
interface GameMode { id: ModeId; name: string; difficulty: Difficulty }
interface GameCategory { id: string; name: string; parentId: string | null }
interface Game {
  /* … */
  category: Category; // la principal
  subcategories: GameCategory[];
  modes: GameMode[];
}

// lib/scores.ts
interface ScoreEntry { /* … */ modeId: ModeId; modeName: string; difficulty: Difficulty }
```

### Modalidad de la cabina

- **Vista 2D:** `2d`.
- **Vista 3D:** `3d-` + la cámara de juego (`general`, `tercera`, `primera`).
- **No son modalidades:** el vuelo del modo libre, y no se puede empezar una partida en él.

---

## Cabina: modalidad fijada por partida

- **Al empezar** (cargar la cabina, "JUGAR DE NUEVO"), la partida toma la modalidad de la vista y la cámara de juego elegidas (`av_view` / `av_camera`). Si `av_camera` guarda la antigua `libre`, empieza en GENERAL.
- **Durante la partida** (en marcha o en pausa), cambiar de vista (V, VISTA 3D, sector VISTA 2D) o de cámara de juego (sectores TERCERA / PRIMERA / GENERAL) abre un **aviso**: "CAMBIAR A 3D PRIMERA · MUY DIFÍCIL — LA PARTIDA SE REINICIA", con "CAMBIAR Y REINICIAR" (Enter) y "SEGUIR JUGANDO" (Esc).
  - Aceptar reinicia la partida en la nueva modalidad.
  - Rechazar no cambia nada.
  - La partida queda en pausa mientras el aviso está abierto.
- **Sin aviso** si la partida todavía no ha empezado a contar: puntuación 0 y menos de 3 s jugados desde el inicio o el reinicio. Elegir modalidad nada más entrar no pide confirmación.
- **El modo libre** (vuelo, spec 17) sigue disponible. La partida ya está en pausa y al salir vuelve a la cámara de juego de la partida, así que no cambia la modalidad.
- **Teclas relativas (spec 18)** van con la cámara, así que no cambian durante una partida.
- **Placa MODALIDAD** en el HUD de React, junto a JUGADOR: "3D TERCERA" y debajo la dificultad ("DIFÍCIL"), con el mismo estilo que PUNTUACIÓN / VIDAS / NIVEL. La dificultad lleva además una marca de 1 a 4 cuadrados negros (como las vidas del HUD de CULEBRA), para que no dependa del color.
- **Menú radial:** los sectores de cámara y VISTA 2D muestran la dificultad de su modalidad ("PRIMERA · MUY DIF", "TERCERA · DIF"). Mientras la partida cuenta, los que la reiniciarían llevan borde discontinuo.
- **Modal de fin:** bajo "PUNTUACIÓN FINAL" van la modalidad y la dificultad ("3D PRIMERA · MUY DIFÍCIL"); la puntuación se guarda con `mode_id`.
- **Monumento 3D:** muestra el top de la modalidad de la partida; su título es "CULEBRA · 3D PRIMERA".

## Cámara LIBRE en órbita: se retira

- **Escenas:** `libre` sale de `CAMERA_KINDS` y de las cámaras de las escenas (CULEBRA y la escena de prueba). `CameraKind` queda `"general" | "tercera" | "primera" | "vuelo"`.
- **Kit:** el rig deja de crear `OrbitControls`. Si ya nada importa `three/addons/controls/OrbitControls.js`, sale del chunk 3D.
- **Preferencia:** un `av_camera` con `libre` se lee como `general`.
- **Specs:** los criterios del spec 16 y del spec 18 que nombran la LIBRE llevan una nota que remite a este spec, en vez de reescribirse.

---

## Rankings

- **Ficha del juego:** una pestaña por modalidad del juego, en el orden de `modes.sort`, cada una con su dificultad ("2D · FÁCIL", "3D PRIMERA · MUY DIFÍCIL"). Por defecto, 2D. Un juego con una sola modalidad no muestra pestañas, solo la etiqueta.
- **Salón de la Fama:** el ranking de cada juego lleva las mismas pestañas. El ranking **global** (todos los juegos) mezcla modalidades y muestra en cada fila la modalidad y la dificultad junto al juego.
- **Mejor puntuación** de la ficha (`getBestScore`): la de la modalidad de la pestaña elegida.
- **Pestaña vacía:** dice "SIN PUNTUACIONES TODAVÍA", que no es un error.
- Sin caché y sin datos de respaldo, como hasta ahora ("NO SE PUDO CARGAR").

---

## Plan de implementación

1. **Migración y tipos.** Tablas, datos (con las subcategorías), políticas, `scores.mode_id` con el relleno por juego y fecha, y la copia `games.category_old` (parte 1). Se aplica con el MCP de Supabase y se regenera `database.types.ts`. La parte 2 se aplica después del merge.
   - Verificación: un `select` de cada tabla, y cuántas puntuaciones quedan por modalidad.
   - Un `insert` de `USUARIO-TEST` con una modalidad que el juego no tiene debe fallar.
2. **Catálogo en el código.** `lib/games-data.ts` lee la categoría principal, las subcategorías y las modalidades. La biblioteca y las tarjetas se ven igual que antes; la ficha muestra la subcategoría.
3. **Puntuaciones por modalidad.** `getTopScores`, `getBestScore`, `fetchTopScoresClient` y `submitScore` reciben `modeId`.
4. **Retirar la órbita LIBRE.** Cámaras de las escenas, kit y preferencia.
5. **Modalidad fijada en la cabina.** Estado de la modalidad de la partida, aviso de cambio con reinicio, regla de los 3 s, placa MODALIDAD y modal de fin (diseño con `/frontend-design`).
6. **Menú radial y monumento** con la dificultad y el top de la modalidad.
7. **Rankings con pestañas** en la ficha y el Salón de la Fama.
8. **Partidas de Claude.** Partidas completas hasta perder, guardadas como `CLAUDE`, con tabla de resultados en este spec. *(Reducido por la persona el 2026-12-04: 2D completa y 3D GENERAL interrumpida bastan como ejemplo.)*
9. **Documentación.** `.claude/rules/supabase.md`, `.claude/rules/juegos.md`, `CLAUDE.md` (la excepción de `CLAUDE` en la regla de puntuaciones de prueba), y notas en los specs 16, 17 y 18.

Cada paso deja el sistema funcionando y cabe en un commit.

---

## Criterios de aceptación

- [x] Las tablas `categories` (con las 5 subcategorías), `game_categories`, `modes` y `game_modes` existen, con lectura pública y sin escritura; cada juego tiene una categoría principal y su subcategoría.
- [x] `games.category_old` conserva los valores anteriores, sin `CHECK` ni relación, y el código no lee ni `category` ni `category_old`.
- [x] Tras la parte 2 de la migración (después del merge), `games.category` ya no existe y `scores.mode_id` no tiene valor por defecto. Aplicada el 2026-12-04 tras el merge del PR #28; `database.types.ts` actualizado (`games` sin `category`, `scores.mode_id` obligatorio al insertar).
- [x] Las puntuaciones anteriores tienen su `mode_id` según la regla por juego y fecha.
- [x] Insertar una puntuación con una modalidad que el juego no tiene falla. Verificado: `23503` con SQL y con `supabase-js`.
- [x] La biblioteca, las tarjetas y los filtros muestran la misma categoría que antes, y la ficha muestra la subcategoría.
- [x] La placa MODALIDAD de la cabina dice la modalidad y la dificultad de la partida, en 2D y en cada cámara 3D.
- [x] Con la partida contando, cambiar de vista o de cámara de juego abre el aviso.
  - Aceptar reinicia en la nueva modalidad: puntuación 0 y placa nueva.
  - Rechazar no cambia nada.
  - Con puntuación 0 y menos de 3 s no hay aviso.
- [x] El modo libre no cambia la modalidad de la partida.
- [x] La cámara LIBRE en órbita ya no existe; un `av_camera = libre` guardado empieza en GENERAL.
- [x] Una partida en 3D PRIMERA:
  - se guarda con `mode_id = '3d-primera'`;
  - sale en la pestaña "3D PRIMERA" de la ficha y del Salón de la Fama;
  - **no** sale en la pestaña 2D.
- [x] El modal de fin y el monumento 3D muestran la modalidad, y el monumento enseña el top de esa modalidad.
- [x] El ranking global muestra la modalidad y la dificultad en cada fila.
- [x] La dificultad se entiende sin color (texto y marca de cuadrados) y todo el texto nuevo cumple el contraste del spec 04. Todo el texto nuevo usa `crt-ink` / `crt-ink-2`, los dos colores de texto aprobados por el spec 04.
- [x] Hay partidas de `CLAUDE` con sus resultados en este spec: 2D completa y guardada (11.640) y 3D GENERAL interrumpida. *(Criterio reducido por la persona el 2026-12-04: no se juegan TERCERA ni PRIMERA.)*
- [x] Las demás puntuaciones de prueba usan solo `USUARIO-TEST`.
- [x] `npx tsc --noEmit`, `npx eslint` y `next build` salen limpios.
- [x] Verificado con Playwright, con evidencias en `.mcp-evidencias/spec19/` (aviso, placa, menú, monumento, pestañas, Salón de la Fama) y `.mcp-evidencias/spec19-partidas/`.

---

## Decisiones tomadas y descartadas

- **Sí:** modalidad por cámara, fijada al empezar, catálogo en tablas con subcategorías (decididas por la persona).
- **Sí:** dificultad según la vista seleccionada, con cuatro niveles asignados por la prueba de dificultad (decidido por la persona). **No:** tres niveles con GENERAL igual que 2D, porque en la prueba la perspectiva de la general ya costó más de la mitad de los puntos.
- **Sí:** la dificultad se guarda por defecto en `modes` y se copia a `game_modes`, para que un juego concreto pueda justificar otra.
- **Sí:** clave foránea compuesta `(game_id, mode_id)`, para que la base rechace modalidades inexistentes sin lógica en la política. *(Decisión mía.)*
- **Sí:** aviso con reinicio en lugar de bloquear los botones: se sigue pudiendo cambiar, pero nunca a mitad de una puntuación. *(Decisión mía.)*
- **Sí:** `games.category` pasa a `category_old` como historial (decidido por la persona). **No:** borrarla.
- **Sí:** puntuaciones antiguas rellenadas según el juego y la fecha (decidido por la persona). **No:** una modalidad "SIN DATO". **No:** duplicarlas en 2D y 3D.
- **Sí:** retirar la órbita LIBRE (decidido por la persona). El modo libre (vuelo) ya cubre recorrer el mundo.
- **No:** editar el catálogo desde la web por ahora (decidido por la persona).
- **No:** contar la partida en la modalidad más fácil usada o en la de más tiempo (descartadas por la persona).
- **No:** una dificultad que cambie reglas o velocidades: sería otro juego, no otra vista.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La web publicada (anterior al spec 19) lee `games.category` y no envía `mode_id` | Migración en dos partes: la 1 solo añade (y `mode_id` tiene valor por defecto `'2d'`); la 2, que retira `category` y el valor por defecto, se aplica después del merge. |
| El relleno por fecha de CULEBRA etiqueta mal alguna puntuación | Está anotado en la migración y en este spec; son puntuaciones de las sesiones de prueba de los specs 16–18. |
| Reiniciar por un cambio de cámara se siente como castigo | Regla de los 3 s y aviso explícito antes de reiniciar. |
| Rankings vacíos en las modalidades nuevas | Cada pestaña vacía dice "SIN PUNTUACIONES TODAVÍA" (no es un error); las partidas de `CLAUDE` ponen una primera marca en cada modalidad de CULEBRA. |
| Más consultas en el Salón de la Fama | Índice `(game_id, mode_id, score desc, created_at)`; una consulta por juego y modalidad visible. |

## Verificación

- La base de datos es la misma para `next dev` y producción. El orden es:
  1. aplicar la parte 1 de la migración con el MCP de Supabase (solo añade);
  2. implementar y probar en la rama;
  3. mergear;
  4. aplicar la parte 2 (retira `games.category` y el valor por defecto de `mode_id`).

  En ningún momento la web publicada deja de funcionar.
- Capturas de la cabina en las cuatro modalidades, del aviso, de las pestañas y del monumento en `.mcp-evidencias/spec19/`.

## Preguntas abiertas

- Ninguna. La persona respondió los 34 puntos el 2026-12-02.
