# SPEC ?? — Juego jugable: Cruce (variante B)

> **Estado:** Borrador
> **Depende de:** SPEC 07, SPEC 11, SPEC 12, SPEC 14, SPEC 16, SPEC 19, SPEC 20
> **Fecha:** 2026-12-06
> **Objetivo:** Añadir el juego `cruce` (CRUCE) a Arcade Vault, diseñado desde una descripción (un erizo que salta de casilla en casilla por cinco carriles de tráfico y cinco de río hasta llenar cinco refugios, con un zorro en la mediana, trampas y bellotas en los refugios, dos mapas y vidas extra), jugable en `/juegos/cruce/jugar` con el aspecto de la pantalla de Asteroides, con su fila en la tabla `games`, su categoría, su modalidad `2d` y su puntuación guardada en `scores` y visible en los rankings.

---

## Por qué existe este spec

Nace de la game jam con el tema "cruzar carriles de tráfico y un río saltando de casilla en casilla hasta los refugios" y el ángulo ARCADE; la propuesta completa está en `specs/game-jam/cruce/` (`propuesta.md`, `spec-a.md`, `spec-b.md`, `diseno.md` y las imágenes de `assets/`). El juego sale de la entrada **CRUCE** de `references/game-suggestions-todo.md` (ARCADE, coste M, descripción libre, sin referencia que portar). Es un juego de cruce "estilo Frogger" solo como referencia de género: una rejilla discreta, un salto de una casilla por pulsación, carriles de carretera con vehículos, carriles de río con plataformas flotantes y cinco refugios arriba.

**Material de mecánica, no fuente.** Un spec externo (`frogger.md`, escrito para **otro proyecto** y retirado del repo al crear esta propuesta). De él solo se toman las ideas de mecánica (salto de una casilla, vehículos de varias longitudes y velocidades, plataformas que se hunden de forma periódica, cinco refugios donde uno ocupado no vale otra vez, tiempo por intento, puntos por fila nueva y por refugio, bonus de tiempo, +15 % de velocidad por nivel y tres vidas). Todo lo demás está descartado: su componente React, su ruta `app/games/...`, su modal, su SQL (columnas que aquí no existen), sus colores, su canvas de 640 × 560 y su nombre comercial. Las cifras de este spec son propias.

Esta es la **variante B**, la ambiciosa: todo lo de la variante A (un erizo, tres vehículos, tres plataformas con una que se hunde, cinco refugios, tiempo y vidas) más un **zorro** que patrulla la mediana desde el nivel 2, un **cepo** que cierra de vez en cuando un refugio libre, una **bellota** que da puntos extra en otro, **dos mapas** de carriles que se alternan por nivel, **vidas extra** y una ayuda "?" con diez filas. No necesita ninguna extensión del motor: la ayuda usa `GAME_HELP`, que ya existe. La variante A (`spec-a.md`) es la base y la que se recomienda implementar primero; son alternativas y se promueve una sola. Si se implementa A y luego se quiere B, los pasos 4 y 5 de este plan son lo que B añade sobre `lib/arcade/cruce.ts`.

**Solo se define lógica propia, con aspecto propio.** El título, el erizo, los vehículos y las plataformas son originales en español (la paleta de Asteroides, sin neón; no hay rana, tortugas ni bocas con silueta de rana). El patrón es el de los specs 07 (motor y Asteroides) y 11 (tablas `games` / `scores`): un juego es jugable cuando tiene **su fila en `games` y su entrada en `ARCADE_GAMES`**; desde el spec 19 además su categoría en `game_categories` y su modalidad `2d` en `game_modes`, y desde el spec 20 su entrada en `TOUCH_PADS`.

**Contrato técnico.** La implementación sigue `.claude/skills/add-game/guia-integracion.md` (motor, portada, migración, paleta y verificación). Si la guía y el código no coinciden, manda el código, y la guía se corrige en este mismo spec. **Referencia visual:** `specs/game-jam/cruce/diseno.md` y las imágenes `specs/game-jam/cruce/assets/cruce-propuesta-sprites.png`, `specs/game-jam/cruce/assets/cruce-propuesta-portada-hud.png` y `specs/game-jam/cruce/assets/cruce-propuesta-ayuda.png`, cuya fuente es `specs/game-jam/cruce/assets/propuesta.html`. Los sprites del objeto `SPR` de ese archivo son los que se copian al juego, fila a fila (como CULEBRA); en esta variante, `erizo1`, `erizo2`, `coche`, `camion`, `moto`, `tronco`, `balsa`, `losa`, `refugio`, `zorro`, `cepo` y `bellota`. Los vehículos y las plataformas del campo no son sprites: se dibujan con las recetas de rectángulos de `diseno.md`, que `propuesta.html` repite número a número.

**Escrito por un subagente.** Este spec lo redactó un agente de la game jam sin poder preguntar a la persona. Cada decisión que no viene de un spec anterior ni de la entrada del TO DO está marcada "(Decisión mía.)", y lo que no se pudo decidir sin inventar está en "Preguntas abiertas". Hay que resolverlas antes de aprobarlo.

---

## Alcance

**Dentro:**

- `lib/arcade/cruce-datos.ts`: los sprites (`SPR`), la tabla de objetos (`OBJETOS`: nombre, casillas, si mata, si se hunde, icono), la tabla de los dos mapas de carriles (`MAPAS`), las constantes de los extras (`EXTRAS`) y la ayuda (`cruceHelp`, construida desde esas tablas).
- `lib/arcade/cruce.ts`: `GameFactory` con las reglas de "Reglas" (incluido el zorro, el cepo, la bellota, los dos mapas y las vidas extra), el dibujo de "Aspecto", su HUD dentro del canvas y `snapshot()`.
- `lib/arcade/index.ts`: añadir `cruce` a `ARCADE_GAMES`, `cruceHelp` a `GAME_HELP` y su cruceta a `TOUCH_PADS`.
- `components/game-cover.tsx`: rama `id === "cruce"` con la portada de 96×56.
- `supabase/migrations/20261206120000_juego_cruce.sql`: la fila de `games`, sus filas de `game_categories` y su fila de `game_modes` para `2d`, aplicada con el MCP de Supabase.
- Actualizar `CLAUDE.md`.

Sin extensiones del motor ni de la cabina: el juego usa `g.keys` / `g.pressed`, `g.handlers`, `g.end`, `pauseOnScreenChange` (spec 12), `snapshot` (spec 16, solo como dato de lectura), `GAME_HELP` (spec 14) y `TOUCH_PADS` (spec 20), todo ya existente.

**Fuera de alcance (para specs futuros):**

- Más enemigos o plataformas (cocodrilos, nutrias, serpientes, tortugas), más de dos mapas, un mapa de bonus y cualquier mecánica que no esté en "Reglas".
- La vista 3D (`/skin-3d cruce`): este spec solo deja `snapshot()` legible, sin escena, sin `ARCADE_SKINS_3D` y sin modalidades 3D en `game_modes`.
- Campo panorámico (`resize`): el campo es cuadrado de 480 × 480 (15 × 15 casillas); un campo más ancho no añade nada a un cruce vertical.
- Ratón (`usesPointer`): el juego no lo usa, así que el imán (spec 10) funciona como en Asteroides.
- Repetición de salto al mantener una tecla, saltos en diagonal, saltar dos casillas y cualquier mecánica que no esté en "Reglas".
- Mando (Gamepad API) y modo televisor con Raspberry Pi.
- Sonido, música y vibración.
- Un componente genérico `CanvasGame`.
- Cambios en la cabina, el HUD de React, el modal de fin, las páginas, el header o los estilos.
- Cambios en el esquema de `scores` o en sus políticas; anti-trampas; guardar el modo ventana / pantalla completa.
- Normalizar puntuaciones entre juegos en el ranking GLOBAL.
- Tests automatizados.

---

## Modelo de datos

### Base de datos

No cambia el esquema. Una fila nueva en `games` (desde el spec 19 la categoría ya no es una columna de `games`), dos en `game_categories` (la raíz `arcade` como principal y la subcategoría `arcade-habilidad`) y una en `game_modes` con la dificultad por defecto de `2d`:

```sql
-- supabase/migrations/20261206120000_juego_cruce.sql
insert into public.games (id, title, description, long_description, controls)
values (
  'cruce',
  'CRUCE',
  'Salta entre coches, troncos y balsas, esquiva al zorro y llena los cinco refugios.',
  'Guía a un erizo por cinco carriles de tráfico y cinco de río, saltando de casilla en casilla. Sube a troncos y balsas, cuidado con las losas que se hunden y con el zorro de la mediana, y llena los cinco refugios antes de que se acabe el tiempo: una bellota da puntos extra y un cepo cierra la entrada. Cada nivel acelera el tráfico y la corriente y cambia el mapa. Empiezas con tres vidas y ganas una más a los 5.000 puntos y cada 10.000.',
  '← ↑ ↓ → o WASD: saltar una casilla'
);

insert into public.game_categories (game_id, category_id, is_primary) values
  ('cruce', 'arcade', true),
  ('cruce', 'arcade-habilidad', false);

insert into public.game_modes (game_id, mode_id, difficulty)
select 'cruce', id, default_difficulty from public.modes where id = '2d';
```

`lib/supabase/database.types.ts` no se regenera, porque el esquema no cambia. Antes de aplicar la migración se comprueba con `list_tables` que `games` ya no tiene la columna `category` (parte 2 del spec 19 aplicada); si todavía la tiene, el `insert` lleva además `category` con el valor `'ARCADE'`.

### Código

```ts
// lib/arcade/cruce-datos.ts — datos puros; solo importa el tipo GameHelp de ./help
export const CELDA = 32; // px por casilla
export const COLUMNAS = 15; // 15 × 32 = 480
export const SPR: Readonly<Record<string, readonly string[]>>; // erizo1, erizo2 (12 de ancho × 11 de alto) y los iconos de 10 × 10: coche, camion, moto, tronco, balsa, losa, refugio, zorro, cepo, bellota
export type ObjetoId = "coche" | "camion" | "moto" | "tronco" | "balsa" | "losa";
export interface Objeto {
  id: ObjetoId;
  nombre: string; // "COCHE"
  celdas: number; // largo en casillas (1 a 4)
  mata: boolean; // vehículo: tocarlo quita una vida
  hunde: boolean; // solo la losa: se hunde cada CICLO_LOSA segundos
  icono: readonly string[]; // 10 filas de 10: la fila de la ayuda "?"
}
export const OBJETOS: Readonly<Record<ObjetoId, Objeto>>;
export interface Carril {
  fila: number; // 2..6 río, 8..12 carretera
  dir: 1 | -1; // 1 = hacia la derecha
  objeto: ObjetoId;
  periodo: number; // px entre el borde izquierdo de un objeto y el del siguiente
  velocidad: number; // px/s en el nivel 1
  fase: number; // px de desfase inicial
}
export const MAPAS: readonly [readonly Carril[], readonly Carril[]]; // mapa 1 (niveles impares) y mapa 2 (pares), 10 carriles cada uno
// Constantes de los extras (solo B): los números de "Zorro", "Cepo", "Bellota" y "Vidas extra"
export const EXTRAS: {
  zorroDesde: 2; zorroVelocidad: 60; // nivel desde el que aparece y px/s base
  cepoAviso: 0.8; cepoDura: 4.0; // s
  bellotaDura: 6.0; bellotaPuntos: 200;
  vidaExtra: readonly [5000, 10000]; // primer umbral y paso
  vidasMax: 5;
};
export const cruceHelp: GameHelp; // título, una fila por objeto, refugio, zorro, cepo y bellota, y tres notas

// lib/arcade/cruce.ts — estado interno (solo en memoria durante la partida)
type Causa = "atropello" | "agua" | "tiempo" | "golpe";
interface CarrilVivo {
  def: Carril;
  pos: number; // px recorridos (con signo de dir); se integra, nunca salta
  n: number; // objetos: ceil(640 / periodo)
  largo: number; // n × periodo (el bucle)
  izq: number[]; // borde izquierdo de cada objeto, en px (se recalcula en cada update)
  estado: number[]; // solo la losa: 0 firme, 1 aviso, 2 hundida
}
// jugadora: x (px, centro), fila (la de destino si salta), x0 y fila0 (origen del salto),
//   salto: segundos desde que empezó o null, pendiente: KeyCode | null (1 pulsación guardada),
//   maxFila (la fila más alta pisada en este intento), tiempo (s que quedan),
//   muerte: { causa, t } | null, refugioT: s | null (animación al entrar en un refugio)
// refugios: boolean[5], reloj (s, avanza solo en update), score, lives, level,
// cartel (s), rondaT (s | null), textos flotantes: { s, x, y, t }[]
// extras (solo B): zorro { x, dir } | null, cepo { k, t } | null, bellota { k, t } | null,
//   cepoEspera y bellotaEspera (s hasta el siguiente), siguienteVida (puntos), mapa (1 | 2)
export const cruce: GameFactory; // devuelve pauseOnScreenChange: true y snapshot

// Estado de solo lectura para una futura vista 3D (spec 16): el mismo objeto siempre,
// con getters sobre el estado interno y arrays reutilizados; no copia nada por cuadro.
export interface CruceSnapshot {
  readonly jugadora: {
    readonly x: number; readonly fila: number;
    readonly x0: number; readonly fila0: number;
    readonly salto: number; // 0..1 (progreso del salto); 0 si no salta
    readonly estado: "viva" | "salto" | "muerta" | "refugio";
    readonly causa: Causa | null;
  };
  readonly carriles: readonly {
    readonly fila: number; readonly dir: 1 | -1; readonly objeto: ObjetoId;
    readonly celdas: number; readonly izq: readonly number[]; readonly estado: readonly number[];
  }[];
  readonly refugios: readonly boolean[];
  readonly zorro: { readonly x: number; readonly dir: 1 | -1 } | null;
  readonly cepo: { readonly k: number; readonly cerrado: boolean } | null;
  readonly bellota: { readonly k: number } | null;
  readonly tiempo: number; readonly tiempoMax: number;
  readonly nivel: number; readonly reloj: number;
}

// lib/arcade/index.ts
export const ARCADE_GAMES = { asteroides, bloques, ladrillos, culebra, cruce };
export const GAME_HELP = { culebra: culebraHelp, cruce: cruceHelp }; // diez filas en esta variante
// TOUCH_PADS.cruce: { dirs: { ArrowUp: "", ArrowLeft: "", ArrowRight: "", ArrowDown: "" }, actions: [] }
```

No hay extensiones del motor: `GameContext`, `GameHandlers`, `ArcadeGame` y `RunningGame` no cambian. `W` vale siempre 480 (sin `resize`) y el juego lee `g.W` para alinear el HUD; el campo usa las constantes de la rejilla.

### Reglas

Campo cuadrado de 480 × 480 (sin `resize`), una rejilla de **15 columnas × 15 filas de 32 px**. Coordenadas en px con el origen arriba a la izquierda; la jugadora y los objetos se tratan por su **centro** o por su **borde izquierdo** según se indique. Todos los tiempos avanzan solo en `update`, así que en pausa se congela todo.

**Las 15 filas** (índice de arriba abajo):

| Fila | Zona | Qué es |
| --- | --- | --- |
| 0 | HUD | banda vacía con la puntuación, las vidas y el nivel; no se juega |
| 1 | Refugios | 5 aberturas de 48 px entre muros |
| 2–6 | Río | 5 carriles con plataformas; el agua mata |
| 7 | Mediana | casillas seguras (desde el nivel 2, patrulla el zorro) |
| 8–12 | Carretera | 5 carriles con vehículos; tocarlos mata |
| 13 | Salida | casillas seguras; aquí empieza cada intento |
| 14 | Tiempo | banda con la barra de tiempo; no se juega |

**Jugadora (el erizo)**

- Empieza cada intento en `x = 240` (columna 7) y `fila = 13`. Su hitbox es de 16 × 16 centrada en `(x, fila × 32 + 16)`; el sprite es de 24 × 22.
- **Salto:** cada pulsación de `← ↑ ↓ →` o `W A S D` (alias del motor) hace un salto de **una casilla** en esa dirección, que dura **0,12 s**. Mantener la tecla no repite el salto. Una pulsación que llega durante un salto se guarda (`pendiente`, solo una: la última) y se ejecuta al aterrizar. `Espacio` no hace nada.
- **Límites:** nunca sube de la fila 1 ni baja de la 13, y en horizontal `16 ≤ x ≤ 464` (un salto lateral que se saldría no ocurre).
- **Posición lógica del salto:** al empezar, la jugadora ya cuenta en la fila de destino (`fila`) y, para los saltos laterales, en la `x` de destino; el dibujo interpola desde `(x0, fila0)`. Mientras salta no la arrastra ninguna plataforma.
- **Aterrizaje:** en una fila de tierra (7, 8–12, 13) la `x` se ajusta al centro de la columna más cercana (`16 + 32 × k`); en una fila de río conserva la `x` que tenía (puede quedar entre dos columnas).

**Carriles, mapa 1** (niveles impares: 1, 3, 5…; la jugadora ve 5 de río y 5 de carretera; `periodo` y `fase` en px, `velocidad` en px/s en el nivel 1):

| Fila | Dir. | Objeto | Casillas | Periodo | Velocidad | Fase |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | → | BALSA | 3 | 160 | 52 | 0 |
| 3 | ← | TRONCO | 4 | 256 | 60 | 96 |
| 4 | → | LOSA | 3 | 160 | 40 | 32 |
| 5 | ← | BALSA | 3 | 192 | 48 | 48 |
| 6 | → | TRONCO | 4 | 224 | 36 | 0 |
| 8 | → | CAMIÓN | 3 | 224 | 56 | 96 |
| 9 | ← | MOTO | 1 | 128 | 110 | 0 |
| 10 | → | COCHE | 2 | 160 | 72 | 32 |
| 11 | ← | CAMIÓN | 3 | 256 | 36 | 64 |
| 12 | → | COCHE | 2 | 192 | 48 | 0 |

**Carriles, mapa 2** (niveles pares: 2, 4, 6…; mismas reglas, otro orden de objetos y direcciones; la losa pasa a la fila 3):

| Fila | Dir. | Objeto | Casillas | Periodo | Velocidad | Fase |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | ← | TRONCO | 4 | 256 | 40 | 96 |
| 3 | → | LOSA | 3 | 160 | 48 | 32 |
| 4 | ← | BALSA | 3 | 160 | 36 | 0 |
| 5 | → | TRONCO | 4 | 224 | 56 | 64 |
| 6 | ← | BALSA | 3 | 192 | 44 | 0 |
| 8 | ← | CAMIÓN | 3 | 256 | 64 | 32 |
| 9 | → | COCHE | 2 | 192 | 84 | 96 |
| 10 | ← | CAMIÓN | 3 | 224 | 44 | 0 |
| 11 | → | COCHE | 2 | 160 | 60 | 64 |
| 12 | ← | MOTO | 1 | 160 | 120 | 0 |

Al empezar cada nivel, los carriles se rehacen con el mapa que toca (`pos = fase`); dentro de un nivel no cambian. El mapa 1 es el de la variante A.

- **Bucle de un carril:** hay `n = ceil(640 / periodo)` objetos y el bucle mide `largo = n × periodo` (siempre ≥ 640). El borde izquierdo del objeto `i` es `izq[i] = ((fase + i × periodo + pos) mod largo) − 160`, con `pos` que sube `dir × velocidad × factor(nivel) × dt` en cada `update`. Así un objeto entra entero por un lado y sale entero por el otro sin saltos, y la velocidad cambia de nivel sin teletransportar nada.
- **Anchura:** un objeto mide `celdas × 32` px; su caja de colisión y de apoyo es `[izq + 2, izq + celdas × 32 − 2]` (la anchura dibujada).
- **Factor de nivel:** `factor(n) = min(1 + 0,15 × (n − 1), 2,2)`: +15 % de la velocidad del nivel 1 por nivel, con el tope en el nivel 9 (×2,2). Solo cambia las velocidades de los carriles.

**Carretera (filas 8–12)**

- Si el rango `[x − 8, x + 8]` de la jugadora se solapa con la caja de un vehículo de su fila (en cualquier momento, también durante el salto, con la fila de destino), muere por `atropello`. Los vehículos de la fila de origen ya no la tocan.

**Río (filas 2–6)**

- Al aterrizar en una fila de río, y en cada `update` mientras está quieta, hay **apoyo** si existe un objeto del carril con `izq + 2 ≤ x ≤ izq + celdas × 32 − 2` que no esté hundido. Sin apoyo muere por `agua`.
- **Arrastre:** con apoyo y sin saltar, `x` sube `dir × velocidad × factor(nivel) × dt`, igual que el carril. Si `x < 10` o `x > 470` (la mitad del sprite sale del campo), muere por `agua`.
- **LOSA:** cada losa `i` del carril repite un ciclo de `CICLO_LOSA = 5,4 s`: **firme** 3,0 s, **aviso** 0,8 s (sigue dando apoyo, parpadea) y **hundida** 1,6 s (no da apoyo). Con `u = (reloj + i × 5,4 / n) mod 5,4` el estado es 0 si `u < 3,0`, 1 si `u < 3,8` y 2 si no; así las losas de un carril no se hunden a la vez. Si la losa pasa a hundida con la jugadora encima, muere por `agua`.

**Refugios (fila 1)**

- Hay 5 aberturas de **48 px** de ancho con centros en `x = 48, 144, 240, 336, 432` (columnas 1, 4, 7, 10 y 13). Entre ellas hay muros de 48 px y en los bordes de 24 px.
- Un salto hacia la fila 1 se decide así: si la `x` de la jugadora no cae a menos de 24 px del centro de ninguna abertura, el salto **no ocurre** (es un muro; no pierde vida ni tiempo). Si cae en una abertura libre, salta y, al aterrizar, su `x` pasa al centro de la abertura y **entra**. Si cae en una abertura ocupada, o libre pero con un **cepo cerrado**, salta y muere por `golpe`.
- **Entrar:** el refugio queda ocupado, la jugadora suma `50 + 10 × floor(tiempo)` puntos (más 200 si había una bellota; aparece un texto flotante con el total), una animación de 0,6 s la muestra dentro del refugio y después reaparece en la salida con un intento nuevo. Si había un cepo en aviso o una bellota en ese refugio, desaparecen.
- **Ronda completa:** al ocupar el quinto refugio suma además **+200**; tras la animación de 0,6 s hay 1,2 s con el cartel `+200` y entonces empieza el nivel siguiente: se vacían los refugios, `level + 1`, se rehacen los carriles con el mapa que toca, el cartel `NIVEL n` y la jugadora reaparece en la salida.

**Zorro (mediana, fila 7)**

- Existe desde el nivel 2 (`zorroDesde`). Al empezar cada nivel desde el 2 aparece en `x = 16` yendo hacia la derecha y patrulla la fila 7 de pared a pared (`16 ≤ x ≤ 464`), dando la vuelta en los extremos, a `60 × factor(nivel)` px/s (69 px/s en el nivel 2). En el nivel 1 no hay zorro.
- Su hitbox es de 16 × 16 centrada en `(x, 7 × 32 + 16)`. Si la jugadora está en la fila 7 (también en un salto cuyo destino es la fila 7) y los rangos `[x − 8, x + 8]` se solapan, muere por `golpe`. No afecta a ninguna otra fila ni a lo que se hace desde ella.
- No tiene puntos: es un peligro, no un blanco.

**Cepo (refugio libre)**

- Desde el nivel 2. Al empezar cada nivel, `cepoEspera = 6 s`; cuando llega a 0 se elige al azar un refugio libre sin bellota y aparece allí un cepo (`k`). Si no hay refugio posible, se aplaza 1 s.
- **Aviso** 0,8 s (parpadea cada 0,1 s; entrar es seguro), **cerrado** 3,2 s (entrar mata, por `golpe`) y después desaparece y `cepoEspera = rnd(5; 7)` s. Solo hay un cepo a la vez. Si la jugadora llena ese refugio durante el aviso, el cepo desaparece y `cepoEspera` se rearma.

**Bellota (refugio libre)**

- Desde el nivel 1. Al empezar la partida, `bellotaEspera = rnd(8; 12)` s (se rearma al empezar cada nivel); cuando llega a 0 y hay un refugio libre sin cepo, aparece una bellota en uno al azar (`k`), que dura **6 s** (parpadea los últimos 1,5 s). Después `bellotaEspera = rnd(10; 14)` s. Solo hay una a la vez. Si no hay refugio posible, se aplaza 1 s.
- Entrar en ese refugio con la bellota suma **+200** además de los puntos del refugio, y la bellota desaparece. Si caduca o el refugio se llena sin ella, desaparece.

**Vidas extra**

- A **5.000** puntos y después cada **10.000** (15.000, 25.000…) gana una vida, hasta un máximo de **5**; con 5 vidas, el umbral avanza igual y no pasa nada más. Sale el cartel `VIDA EXTRA` 1,2 s y se avisa con `handlers.lives`. Las vidas extra no se ganan con la partida terminada.

**Tiempo, puntos y vidas**

- **Tiempo por intento:** `tiempoMax(n) = max(18, 30 − 2 × (n − 1))` s (30 s en el nivel 1, 18 s desde el nivel 7). Baja mientras la jugadora está viva y en control (también durante un salto) y se rellena en cada reaparición. Con `tiempo ≤ 0` muere por `tiempo`.
- **Fila nueva:** al aterrizar en una fila de la 12 a la 2 más alta que `maxFila` (la más alta pisada en este intento, `13` al reaparecer), suma **10** y `maxFila` pasa a esa fila. Volver atrás y subir otra vez no repite puntos; morir en mitad de un salto no da los de ese salto. Son hasta 110 puntos por intento. La fila 1 no cuenta como fila nueva (da los puntos del refugio).
- **Puntuación:** solo estos puntos (filas, refugio, tiempo, bellota, ronda); sin multiplicador por nivel. Orientativa: un refugio vale entre 160 y unos 450 (hasta 650 con bellota), y una ronda de cinco, entre 1.000 y 3.000.
- **Vidas:** 3 al empezar, hasta 5 con las vidas extra. Al morir (`atropello`, `agua`, `tiempo` o `golpe`, también por el zorro o el cepo) pierde una (`handlers.lives`), se queda 0,9 s la animación de la muerte, se borra el salto pendiente y, si quedan vidas, reaparece en la salida con tiempo completo y `maxFila = 13`. Con 0: `handlers.lives(0)`, la animación de 0,9 s y después `g.end(score)` una sola vez y `return` del `update`. Durante la animación de la muerte el reloj y el tráfico siguen y el tiempo se congela.
- **Nivel:** empieza en 1 y solo sube al completar una ronda. Cambia el mapa (1 en los impares, 2 en los pares), el factor de velocidad y `tiempoMax`; los topes se alcanzan en el nivel 9 (velocidad) y el 7 (tiempo).
- **Avisos:** `score(0)`, `lives(3)` y `level(1)` al empezar; `score` en cada cambio; `lives` al morir y al ganar una vida; `level` al empezar cada nivel.
- **Cartel:** `NIVEL n` durante 1,6 s al empezar la partida y cada nivel; no bloquea nada.
- **Pausa al cambiar de pantalla completa:** `pauseOnScreenChange: true`, como BLOQUES, LADRILLOS y CULEBRA. *(Decisión mía.)*

**Orden del `update(dt)`:** reloj y temporizadores de textos y cartel; avance de los carriles y recálculo de `izq` y `estado`; avance del zorro, del cepo y de la bellota (siguen mientras la jugadora muere o entra en un refugio); cuenta atrás de la ronda (`rondaT`); animaciones de muerte y de refugio y reaparición; con la jugadora viva: tiempo, salto y aterrizaje, pulsaciones (`g.pressed`), apoyo y arrastre, colisión con vehículos y con el zorro; al final, la comprobación de las vidas extra.

### Aspecto (paleta `crt-*`, spec 04)

Detalle completo, recetas, sprites y animaciones en `specs/game-jam/cruce/diseno.md`. Resumen:

| Elemento | Dibujo |
| --- | --- |
| Fondo del lienzo | `#6e8677` (`crt-well`) |
| Zonas (sin color) | río: rayitas horizontales `#2f3b34` que se desplazan; mediana y salida: hierba (marcas verticales `#2f3b34`); carretera: bordes negros de 2 px y rayas de carril discontinuas |
| Erizo (tú) | sprite `erizo1` / `erizo2` 12×11 a ×2 (24×22), negro con hueco de ojos y púas `#2f3b34` |
| COCHE | cuerpo negro macizo con ventanas de hueco, ruedas `#2f3b34` y faros en el frente |
| CAMIÓN | remolque de contorno negro hueco con raya `#2f3b34` y cabina negra maciza delante |
| MOTO | dos ruedas negras con centro hueco, cuerpo fino y un piloto |
| TRONCO | negro macizo con vetas `#2f3b34` y cortes de hueco en los extremos |
| BALSA | contorno negro con cuatro tablones de hueco |
| LOSA | tres piedras de contorno negro y relleno `#2f3b34`; en aviso parpadean entre rellena y hueca; hundida: solo cuatro esquinas por piedra |
| Refugios | muros negros con juntas de hueco; abertura libre: hueco con una línea `#2f3b34` arriba y abajo; ocupada: el erizo dentro |
| ZORRO | sprite `zorro` 10×10 a ×2 (20×20) en la fila 7, negro con cola `#2f3b34`, espejado según su dirección |
| CEPO | sprite `cepo` 10×10 a ×2 (20×20) en la abertura: dos hileras de dientes negras alrededor de un hueco; en aviso parpadea cada 0,1 s |
| BELLOTA | sprite `bellota` 10×10 a ×2 (20×20) en la abertura: sombrerete `#2f3b34` y cuerpo negro; parpadea los últimos 1,5 s |
| Cartel `VIDA EXTRA` | Press Start 2P 12 px, centrado en (W/2, 300), 1,2 s, contorno `#6e8677` de 4 px |
| Textos flotantes | `+150`, `+200`…: Press Start 2P 8 px, negro con contorno `#6e8677` de 4 px, suben 20 px/s durante 0,8 s |
| Cartel | `NIVEL n`, Press Start 2P 16 px, centrado en (W/2, 250), 1,6 s, contorno `#6e8677` de 6 px |
| HUD del canvas: puntuación | arriba a la izquierda (12, 22), Press Start 2P 12 px, `#000000`, `toLocaleString("de-DE")`; sin contorno (la banda 0 está vacía) |
| HUD del canvas: nivel | arriba a la derecha, `NIVEL n`, alineado a `W − 12` |
| HUD del canvas: vidas | un `erizo1` a ×1 (12×11) por vida (hasta 5), desde `x = 164` cada 18 px, en `y = 10` (en la misma banda, no bajo la puntuación) *(Decisión mía.)* |
| HUD del canvas: tiempo | fila 14: `TIEMPO` Press Start 2P 8 px en (12, 472) y una barra de contorno negro de 2 px en (68, 460) de 280 × 14, con relleno negro proporcional; parpadea cada 0,25 s con 5 s o menos |
| Portada 96×56 | el muro con 5 refugios (uno ocupado), el río con troncos y balsas, la mediana, la carretera con coches y camiones y el erizo en la salida, con los cuatro tonos de `game-cover.tsx` |

Las plataformas, los vehículos y la jugadora se distinguen sin color por la **forma** y el **relleno** (macizo, contorno hueco, tablones, piedras); las zonas, por su **patrón**; el zorro (animal con orejas y cola) del erizo (redondo con púas), y el cepo (dientes) de la bellota (redonda con sombrerete). El HUD se dibuja el último. Sin `shadowBlur`, sin `shadowColor`, sin `globalAlpha` y sin los colores neón prohibidos por `CLAUDE.md`. Las scanlines y la viñeta las pone `play-screen.tsx`. Abajo a la derecha no hay HUD (ahí está el botón "VENTANA": la barra de tiempo acaba en `x = 348`).

### Controles

| Entrada | Acción |
| --- | --- |
| `←` `↑` `↓` `→` o `W A S D` | saltar una casilla en esa dirección (una pulsación, un salto; mantener no repite) |
| `Espacio` | nada |
| `P` o botón PAUSA | pausar / reanudar (de la aplicación) |
| `F` | pantalla completa (de la aplicación); al entrar o salir con la partida en marcha, el juego se pausa |
| `H` o botón "?" | abrir / cerrar la ayuda (de la aplicación; pausa la partida) |
| Gamepad táctil (spec 20) | la cruceta de cuatro direcciones, sin etiquetas y sin botones de acción |

El imán (spec 10) funciona como en Asteroides y CULEBRA: CRUCE no usa el ratón. Las teclas P, F, H, V y Q son de la cabina y el juego no las lee.

---

## Plan de implementación

1. **Datos del juego.** Crear `lib/arcade/cruce-datos.ts` con `SPR` copiado fila a fila de `specs/game-jam/cruce/assets/propuesta.html` (los 12 de esta variante), `OBJETOS`, `MAPAS`, `EXTRAS`, `CELDA`, `COLUMNAS` y `cruceHelp` construido desde `OBJETOS` y `EXTRAS`. Pasa `npx tsc --noEmit` y `npm run lint`. Sin cambios visibles.
2. **Lógica base.** Crear `lib/arcade/cruce.ts` con la jugadora (salto de una casilla, pulsación guardada, límites, aterrizaje con ajuste de columna), los carriles que se mueven con su bucle y los dos mapas que se alternan por nivel, los refugios, los puntos de fila nueva y de refugio, el tiempo, la ronda, el nivel, los avisos `score` / `lives` / `level`, `pauseOnScreenChange: true`, `snapshot()` y un dibujo mínimo con la paleta (rectángulos). Todavía no hay muertes: la jugadora no pierde vidas. Añadir `cruce` a `ARCADE_GAMES`. Pasa tsc y lint. Sin cambios visibles (todavía no hay fila en `games`).
3. **Peligros y fin de partida.** Añadir las muertes (`atropello`, `agua`, `tiempo`, `golpe`), el apoyo y el arrastre en el río, la losa que se hunde, el refugio ocupado, las vidas, la reaparición y `g.end(score)`. Pasa tsc y lint.
4. **Extras de la variante B.** Añadir el zorro de la mediana, el cepo y la bellota de los refugios (con sus temporizadores y sus muertes y puntos) y las vidas extra con el máximo de 5. Pasa tsc y lint.
5. **Aspecto y HUD del canvas.** Completar `draw()` según "Aspecto" y `diseno.md`: zonas, recetas de vehículos y plataformas, erizo con su arco de salto, refugios, zorro, cepo y bellota, animaciones, textos flotantes, carteles y el HUD. Pasa tsc y lint.
6. **Ayuda y gamepad táctil.** Añadir `cruce: cruceHelp` (diez filas) a `GAME_HELP` y la entrada `cruce` a `TOUCH_PADS` en `lib/arcade/index.ts`. Pasa tsc y lint. Sin cambios visibles hasta el paso 8.
7. **Portada.** Rama `id === "cruce"` en `components/game-cover.tsx`. Pasa tsc y lint.
8. **Fila en `games`.** Escribir `supabase/migrations/20261206120000_juego_cruce.sql`, comprobar con `execute_sql` que el id `cruce` no existe y que `games` ya no tiene `category`, aplicarla con el MCP (`apply_migration`) y comprobar las filas de `games`, `game_categories` y `game_modes` con `execute_sql` y `get_advisors` (solo se espera el aviso de `public.rls_auto_enable()`). Manual: la tarjeta aparece en `/biblioteca` (también con el filtro ARCADE), `/juegos/cruce/jugar` se juega y el Salón de la Fama tiene la pestaña CRUCE.
9. **Verificación y documentación.** Recorrer los criterios con el navegador (Playwright MCP, o `playwright-core` con el Chrome del sistema como en los specs 13 y 14) a 1280×900 y 390×844 (con `hasTouch` / `isMobile` para el gamepad), y con un script de Node sobre `lib/arcade/cruce.ts` (con `Math.random` controlado y un contexto de canvas simulado) para las reglas difíciles de provocar a mano (apoyo y arrastre, losa hundida con la jugadora encima, fila nueva sin repetir, tiempo, ronda completa, fin de partida, zorro, cepo, bellota, mapa 2 y vidas extra). Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/` y filas de prueba solo como `USUARIO-TEST`. Actualizar `CLAUDE.md` (resumen con el número de spec y CRUCE, `ARCADE_GAMES`, `GAME_HELP`, `TOUCH_PADS`, la numeración de los borradores) y la tabla de `.claude/rules/juegos.md` si menciona los juegos con `pauseOnScreenChange`. `npm run build` sin errores (con `next dev` parado).

---

## Criterios de aceptación

**Integración**

- [ ] Existe `lib/arcade/cruce.ts` y `ARCADE_GAMES` contiene `asteroides`, `bloques`, `ladrillos`, `culebra` y `cruce`; `GAME_HELP` contiene `culebra` y `cruce` (diez filas); `TOUCH_PADS` contiene `cruce` con las cuatro flechas y ninguna acción.
- [ ] Aislamiento: `git grep -n "cruce" -- lib/arcade/engine.ts components/play-screen.tsx` no devuelve nada, y `lib/arcade/cruce.ts` solo importa de `./engine` y `./cruce-datos`.
- [ ] `games` tiene una fila con `id = 'cruce'`, `title = 'CRUCE'` y los tres textos de este spec; `game_categories` tiene `arcade` como principal y `arcade-habilidad`; `game_modes` tiene `2d` con la dificultad por defecto; y existe `supabase/migrations/20261206120000_juego_cruce.sql`.
- [ ] `/juegos/cruce` y `/juegos/cruce/jugar` responden 200.
- [ ] `/biblioteca` muestra la tarjeta CRUCE con su portada, la categoría ARCADE y "—" como mejor puntuación si no hay filas en `scores` para el juego. El filtro ARCADE la muestra.

**Juego**

- [ ] Tras "CARGANDO...", se ven los 5 refugios libres, el río con balsas, troncos y una losa, la mediana, la carretera con coches, camiones y una moto, el erizo en la columna 7 de la salida, el cartel `NIVEL 1` y la barra de tiempo llena.
- [ ] El HUD de React empieza en PUNTUACIÓN 0, VIDAS 3 y NIVEL 1, y el del canvas muestra 0, `NIVEL 1`, tres erizos pequeños y la barra de tiempo.
- [ ] Una pulsación de `↑` mueve al erizo exactamente una casilla (32 px) en 0,12 s; mantener la tecla no repite el salto; `← →` y `A D` lo mueven una casilla sin salir de `16 ≤ x ≤ 464`; `↓` en la salida no hace nada; `Espacio` no hace nada.
- [ ] Una pulsación que llega durante un salto se ejecuta al aterrizar (solo la última).
- [ ] Al aterrizar en una fila de tierra, el erizo queda en el centro de una columna.
- [ ] Los carriles se mueven con las direcciones y velocidades de la tabla del mapa 1 en el nivel 1, y cada objeto sale entero por un lado y entra entero por el otro.
- [ ] Los niveles pares usan la tabla del mapa 2 (p. ej. la fila 12 es una moto hacia la izquierda a 120 px/s × factor y la losa está en la fila 3) y los impares la del mapa 1; dentro de un nivel el mapa no cambia.
- [ ] Tocar un vehículo (también al saltar hacia su fila) quita una vida con la animación de atropello de 0,9 s y el erizo reaparece en la salida con el tiempo completo.
- [ ] Caer al agua (aterrizar en una fila de río sin apoyo) quita una vida con la animación de agua de 0,9 s.
- [ ] Sobre un tronco o una balsa el erizo se desplaza con ellos a su misma velocidad; si la plataforma lo lleva a `x < 10` o `x > 470`, muere por agua.
- [ ] La losa hace su ciclo de 5,4 s (firme 3,0 s, aviso 0,8 s con parpadeo de 0,1 s, hundida 1,6 s); las losas del mismo carril no se hunden a la vez; con el erizo encima al hundirse, muere por agua; en aviso todavía sostiene.
- [ ] Cada fila nueva (de la 12 a la 2) suma 10 una sola vez por intento; volver atrás y subir de nuevo no suma; morir en mitad de un salto no suma ese salto.
- [ ] Saltar hacia un muro de la fila 1 no ocurre y no quita vida; saltar a una abertura libre entra en el refugio, suma `50 + 10 × floor(tiempo)` con un texto flotante, y 0,6 s después el erizo reaparece con tiempo completo.
- [ ] Saltar a un refugio ya ocupado quita una vida (muerte por golpe).
- [ ] Al ocupar el quinto refugio suma además 200, sale el cartel `+200` durante 1,2 s y después NIVEL pasa a 2 con los refugios vacíos y el cartel `NIVEL 2`.
- [ ] El tiempo por intento es 30 s en el nivel 1 y 28 s en el 2; al llegar a 0 muere por tiempo; con 5 s o menos la barra parpadea cada 0,25 s.
- [ ] La velocidad de los carriles sube un 15 % del nivel 1 por nivel (el nivel 2 vale ×1,15) y no pasa de ×2,2 desde el nivel 9.
- [ ] Al perder la tercera vida, VIDAS pasa a 0, tras la animación el juego avisa (`over`) y el modal "FIN DEL JUEGO" muestra la puntuación del HUD.
- [ ] Dentro del canvas se ve el HUD del juego y fuera el de React, y los dos muestran la misma puntuación, las mismas vidas y el mismo nivel en todo momento.
- [ ] "JUGAR DE NUEVO" empieza con los refugios vacíos, 0 puntos, 3 vidas y nivel 1, sin duplicar el bucle (la velocidad no cambia tras reiniciar).
- [ ] PAUSA y la tecla P congelan el juego (carriles, tiempo, animaciones, textos y cartel) y REANUDAR continúa desde el mismo punto. En pausa, las teclas del juego no actúan.
- [ ] Al entrar o salir de pantalla completa con la partida en marcha, el juego se pausa; si ya estaba en pausa, sigue en pausa.
- [ ] Con el modal de fin abierto, `Enter` y `Espacio` activan el botón enfocado.
- [ ] "SALIR" y "VOLVER AL VAULT" dejan la ruta sin errores en la consola y sin listeners colgados: al volver a entrar, una pulsación de `↑` mueve una sola casilla.
- [ ] En el nivel 1 no hay zorro; desde el nivel 2 aparece en `x = 16` yendo a la derecha, va y viene por la fila 7 entre `x = 16` y `x = 464` a `60 × factor` px/s, y tocarlo en la fila 7 (también al saltar hacia ella) quita una vida por golpe; no afecta a otras filas.
- [ ] Desde el nivel 2 aparece un cepo en un refugio libre a los 6 s de empezar el nivel: 0,8 s de aviso con parpadeo (entrar es seguro), 3,2 s cerrado (entrar quita una vida por golpe) y después desaparece; nunca hay más de uno ni en un refugio ocupado.
- [ ] Desde el nivel 1 aparece una bellota en un refugio libre sin cepo, dura 6 s (parpadea los últimos 1,5 s); entrar con ella suma 200 más los puntos del refugio y la quita; al caducar desaparece.
- [ ] Al pasar de 5.000 puntos gana una vida (VIDAS sube en 1, cartel `VIDA EXTRA` 1,2 s), y otra a 15.000 y a 25.000; con 5 vidas no pasa de 5; el HUD del canvas dibuja hasta 5 erizos.
- [ ] `snapshot()` devuelve siempre el mismo objeto y sus getters reflejan la jugadora, los carriles, los refugios, el zorro, el cepo, la bellota, el tiempo y el nivel.

**Ayuda y móvil**

- [ ] La cabina muestra el botón "?" y la tecla H abre y cierra `CRUCE: QUÉ HAY EN EL CAMINO` con 10 filas (coche, camión, moto, tronco, balsa, losa, refugio, zorro, cepo y bellota, con su icono) y tres notas; la partida queda en pausa mientras está abierta y las filas salen de `OBJETOS`, `MAPAS` y `EXTRAS`.
- [ ] Con `pointer: coarse` aparece el gamepad con la cruceta de cuatro direcciones sin etiquetas y sin botones de acción; un toque salta una casilla y mantenerlo no repite.

**Aspecto**

- [ ] En el lienzo solo se usan `#6e8677`, `#000000` y `#2f3b34`, y `git grep -nE "shadowBlur|shadowColor|globalAlpha|#00f5ff|#ff006e|#f5ff00|#39ff88|#00ff88" -- lib/arcade/` no devuelve nada.
- [ ] Los 12 sprites de `lib/arcade/cruce-datos.ts` son, fila a fila, los de `SPR` en `specs/game-jam/cruce/assets/propuesta.html` (`erizo1`, `erizo2`, `coche`, `camion`, `moto`, `tronco`, `balsa`, `losa`, `refugio`, `zorro`, `cepo` y `bellota`).
- [ ] El coche (macizo), el camión (remolque hueco y cabina), la moto (dos ruedas finas), el tronco (macizo con vetas), la balsa (tablones) y la losa (piedras) se distinguen sin color; el río, la carretera y la hierba se distinguen por su patrón; el zorro, el cepo y la bellota se distinguen entre sí y del erizo por su silueta.
- [ ] El HUD del canvas se lee en su banda vacía, la barra de tiempo acaba en `x = 348` y no hay nada del HUD en la esquina inferior derecha.
- [ ] La portada de CRUCE solo usa los cuatro tonos de `game-cover.tsx` y muestra el muro de refugios, el río, la mediana, la carretera y el erizo.
- [ ] La cabina, el HUD de React, el modal y las páginas se ven igual que antes de este spec.

**Leaderboard**

- [ ] El Salón de la Fama tiene las pestañas GLOBAL, ASTEROIDES, BLOQUES, LADRILLOS, CULEBRA y CRUCE. La nueva muestra "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA" mientras no tiene filas.
- [ ] Al guardar con el nombre "Usuario-test", se crea en `scores` una fila con `game_id = 'cruce'`, `mode_id = '2d'`, `player_name = 'USUARIO-TEST'`, la puntuación exacta del modal y `user_id` nulo.
- [ ] Esa fila aparece al recargar en el top 10 de `/juegos/cruce`, en GLOBAL y en la pestaña CRUCE, y como mejor puntuación de la tarjeta.

**Calidad**

- [ ] Asteroides funciona igual: HUD 0 / 3 / 1, el imán, la pausa, el fin y el guardado siguen igual, y no se pausa al cambiar de pantalla completa.
- [ ] BLOQUES, LADRILLOS y CULEBRA funcionan igual (controles, pausa al cambiar de pantalla completa, LADRILLOS sin imán y con ratón, CULEBRA con su ayuda "?" y su gamepad).
- [ ] En `scores` solo quedan filas de prueba con `player_name = 'USUARIO-TEST'` (más las partidas `CLAUDE` que pida el spec de modalidades, si las hubiera).
- [ ] `npx tsc --noEmit`, `npm run lint` y `npm run build` terminan sin errores.
- [ ] `CLAUDE.md` describe CRUCE y el número de spec.

---

## Decisiones tomadas y descartadas

- **Sí:** juego de cruce en rejilla de 15 × 15 casillas de 32 px, con salto discreto de una casilla. *(Decisión mía, de la mecánica del material de partida.)* El movimiento discreto simplifica las colisiones y deja que el río se resuelva con un solo apoyo por fila.
- **Sí:** título CRUCE e id `cruce`. *(Decisión mía; fijados por el encargo y reservados en el TO DO.)*
- **No:** "FROGGER", rana, tortugas y bocas con silueta de rana. Son marca y arte de un juego comercial; "estilo Frogger" solo aparece como referencia de género.
- **Sí:** el personaje es un erizo; las plataformas son tronco, balsa y losa; los refugios son aberturas en un muro. *(Decisión mía.)* Todo propio y dibujable con la paleta: el erizo se distingue por sus púas, y las plataformas por forma y relleno.
- **Sí:** campo cuadrado de 480 × 480 sin `resize`. *(Decisión mía.)* Es un cruce vertical: ensanchar el campo solo alargaría los carriles, que además tendrían que recalcular su bucle, y las puntuaciones en ventana y pantalla completa dejarían de ser comparables.
- **Sí:** las 15 filas son HUD, refugios, 5 de río, mediana, 5 de carretera, salida y tiempo. *(Decisión mía.)* Con casillas de 32 px caben justo en 480 de alto sin dibujar el HUD encima del juego.
- **Sí:** HUD con las vidas en la banda 0 (entre puntuación y nivel) y el tiempo en la fila 14. *(Decisión mía.)* La banda 0 está vacía, así que no hace falta contorno, y la fila 14 deja libre la esquina de "VENTANA".
- **Sí:** 0,12 s por salto, una pulsación por salto, sin repetir al mantener, con una pulsación guardada. *(Decisión mía.)* Es el ritmo del género; no repetir evita lanzarse al tráfico sin querer, y la pulsación guardada hace que un giro rápido no se pierda. El gamepad táctil usa la misma vía que el teclado.
- **Sí:** el salto cuenta ya en la fila de destino para los vehículos. *(Decisión mía.)* Es predecible: un coche de la fila que acabas de dejar no te alcanza mientras saltas.
- **Sí:** un muro de la fila 1 bloquea el salto sin matar; un refugio ocupado mata. *(Decisión mía.)* Equivocarse de columna con el tiempo corriendo no cuesta una vida; entrar en un refugio ocupado es el error que la regla castiga.
- **Sí:** una losa que se hunde con el erizo encima lo ahoga, con 0,8 s de aviso que todavía sostiene. *(Decisión mía, de la mecánica del material de partida.)* Es la única plataforma con riesgo propio.
- **Sí:** tiempo de 30 s por intento, `−2 s` por nivel, mínimo 18 s. *(Decisión mía.)* El recorrido mínimo son 12 saltos (unos 5–8 s con buena lectura); 30 s da margen para esperar a las plataformas sin eternizar un intento.
- **Sí:** puntos enteros sin multiplicador por nivel: 10 por fila nueva, `50 + 10 × s` por refugio y 200 por ronda. *(Decisión mía.)* Hace comparables las partidas entre sí; lo que sube con el nivel es la dificultad.
- **Sí:** factor de velocidad lineal `+0,15` por nivel con tope ×2,2 en el nivel 9. *(Decisión mía.)* El +15 % compuesto del material de partida pasa de ×3 en el nivel 9; lineal y con tope las partidas largas acaban por cansancio, no por un muro.
- **Sí:** el movimiento de los carriles se integra (`pos`) y no se recalcula por reloj. *(Decisión mía.)* Cambiar el factor al subir de nivel no teletransporta ningún objeto bajo los pies de nadie.
- **Sí:** el apoyo y la colisión usan la anchura dibujada de cada objeto (`celdas × 32 − 4`). *(Decisión mía.)* Lo que se ve es lo que se toca.
- **Sí:** ayuda "?" con diez filas, construida desde `OBJETOS` y `EXTRAS`. *(Decisión mía, como `culebraHelp`.)* El juego tiene diez piezas que no se explican solas (la losa, el cepo y la bellota sobre todo); la ayuda sale de los mismos datos y no se desincroniza.
- **Sí:** dos mapas de carriles que se alternan por nivel (impares y pares), con las mismas reglas. *(Decisión mía.)* Rompe la rutina del segundo nivel en adelante sin añadir reglas; cuesta una tabla de datos más.
- **No:** más de dos mapas ni un mapa nuevo por nivel. Cada mapa hay que equilibrarlo a mano.
- **Sí:** el zorro solo existe desde el nivel 2 y patrulla solo la mediana. *(Decisión mía.)* El nivel 1 enseña el juego sin un peligro más; el zorro convierte la zona segura en una que se cruza, sin tocar el río ni la carretera.
- **Sí:** el cepo y la bellota viven en los refugios libres, de uno en uno, con aviso previo y tiempos fijos. *(Decisión mía, de la mecánica del material de partida: un refugio que puede ser trampa.)* Añaden decisión (¿entro ya o espero a que el cepo se vaya?) y riesgo con premio.
- **Sí:** vida extra a 5.000 y cada 10.000, máximo 5. *(Decisión mía.)* Con unos 1.000–3.000 puntos por ronda, la primera llega hacia la tercera ronda; el tope evita partidas eternas.
- **Sí:** la bellota da +200 sobre los puntos del refugio. *(Decisión mía.)* Es lo bastante grande como para tentar y se paga con esperar; sigue siendo entero y comparable.
- **Sí:** gamepad con cuatro direcciones sin etiquetas y sin acciones. *(Decisión mía, como CULEBRA.)* El juego solo lee flechas.
- **Sí:** `snapshot()` incluido ya, sin vista 3D. *(Decisión mía.)* Cuesta unos getters y deja la skin 3D (specs 16 y 18) sin tocar `cruce.ts` más que para exponer lo que ya existe.
- **Sí:** categoría ARCADE con la subcategoría HABILIDAD. *(Decisión mía.)* Es un juego de cronometrar saltos; la subcategoría ya existe y no hay que tocar el catálogo. Ver pregunta abierta 3.
- **Sí:** dificultad de la modalidad `2d` por defecto (`modes.default_difficulty`). *(Decisión mía.)* Solo se cambia si un spec lo justifica con una prueba.
- **Sí:** el reloj de animación avanza solo en `update`. *(Decisión mía, como en los specs 14 y 15.)*
- **Sí:** `pauseOnScreenChange: true`. *(Decisión mía, como BLOQUES, LADRILLOS y CULEBRA.)*
- **Sí:** los sprites viven en `lib/arcade/cruce-datos.ts`, copiados fila a fila del `SPR` de la propuesta. *(Decisión mía, como CULEBRA.)*
- **Sí:** solo la paleta CRT de Asteroides; título, personaje y arte propios. *(Heredado del spec 07.)*
- **Sí:** los dos HUD (el del canvas y el de React), con los mismos valores. *(Spec 07.)*
- **Sí:** la pausa es de la aplicación (PAUSA / P con `setPaused`); el juego no tiene control propio. *(Spec 07.)*
- **Sí:** el juego aislado en sus archivos, y solo `lib/arcade/index.ts` lo conoce. *(Spec 07.)*
- **Sí:** una fila en `games`, su categoría y su modalidad `2d`, y ningún cambio de esquema; el ranking y el guardado salen solos. *(Specs 11 y 19.)*
- **Sí:** la migración se aplica en el último paso de código, porque la base es compartida.
- **Sí:** el ranking GLOBAL mezcla CRUCE con los otros juegos aunque sus escalas de puntos no sean comparables. Normalizarlo es otro spec. *(Spec 11.)*
- **No:** copiar el SQL, el componente, la ruta ni el modal del material de partida; son de otro proyecto.
- **No:** ratón, mando, sonido, `resize` ni `CanvasGame` en este spec.
- **Definición rápida sin aclaraciones detalladas:** el spec lo escribió un agente que no puede preguntar. Las preguntas pendientes están abajo.

---

## Preguntas abiertas

Hay que resolverlas (y corregir el spec si cambia algo) antes de pasarlo a `Aprobado`:

1. **Personaje y plataformas.** ¿Te vale un erizo que cruza sobre troncos, balsas y losas, o prefieres otro animal u objeto (p. ej. un mensajero con un paquete)? Cambia los sprites y la ayuda, no las reglas.
2. **Dificultad.** ¿30 s por intento, el tope ×2,2 en el nivel 9 y 3 casillas de hueco como máximo en los carriles te parecen bien o los quieres más suaves? Se comprueba jugando con el script y a mano en el paso 9.
3. **Subcategoría.** ¿HABILIDAD (como LADRILLOS) o CLÁSICO (como CULEBRA)? Solo cambia una fila de `game_categories`.
4. **Muro y refugio ocupado.** Hoy el muro no mata y el refugio ocupado sí. ¿Prefieres que los dos maten (más fiel al género) o que ninguno mate?
5. **Salto al mantener.** Hoy mantener la tecla no repite el salto. ¿Quieres repetición (p. ej. un salto cada 0,2 s mientras se mantiene), sobre todo para el gamepad táctil?
6. **Dificultad de la modalidad.** `game_modes.difficulty` copia la de `2d` (FÁCIL, 1). ¿Es la correcta para un juego de reflejos con tiempo, o debe ser NORMAL (2)?
7. **Zorro, cepo y bellota.** ¿Te valen un zorro en la mediana, un cepo que cierra un refugio y una bellota de +200, o prefieres otros extras (un bonus de mosca, un cocodrilo, una nutria)? Cambian los sprites y los números de `EXTRAS`, no el resto.
8. **Vidas extra.** ¿5.000 y cada 10.000 con un máximo de 5 te parece bien, o prefieres otra escala o ninguna?
9. **Dos mapas.** ¿Dos mapas que se alternan por nivel te bastan, o prefieres uno solo y más niveles de velocidad?

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| El río sin apoyo cae de forma injusta si el borde de la plataforma se ve distinto de donde apoya. | El apoyo usa exactamente la anchura dibujada (`celdas × 32 − 4`), y un criterio comprueba el arrastre y el apoyo; la losa avisa 0,8 s antes de hundirse. |
| La dificultad de los carriles (huecos de 2 a 5 casillas) es demasiado alta o baja. | Cifras suaves en el nivel 1 y topes en los niveles 7 y 9; el paso 9 las prueba con un script y a mano, y la pregunta abierta 2 las deja a la persona. |
| Con dos mapas y tres extras hay mucho que equilibrar a la vez (zorro, cepo y vidas extra cambian el riesgo de cada intento). | Se puede parar tras el paso 3 con la variante A jugable; los extras se añaden en el paso 4, cada uno con su aviso y su criterio, y las cifras están en `EXTRAS`. |
| El cepo y la bellota tapan la abertura y se confunden con un refugio ocupado. | Siluetas propias (dientes, redonda con sombrerete) distintas del erizo, el aviso parpadea y la ayuda los enseña a ×3. |
| Un salto de 0,12 s con una pulsación guardada se siente brusco en el gamepad táctil. | La pulsación guardada evita perder toques rápidos; la pregunta abierta 5 permite añadir repetición; la revisión móvil (`/mobile-port`) lo comprobará. |
| El erizo de 24 × 22 se confunde con una losa o un vehículo en móvil. | Silueta propia (púas y cabeza), relleno distinto y criterio de que se distinguen sin color; sobre fondo de hueco o de hierba. |
| El estado compartido entre el salto, el apoyo y la muerte tiene muchos casos (morir durante un salto, hundirse la losa a la vez que se salta). | Orden del `update` fijado en "Reglas" y un script de Node con `Math.random` controlado que comprueba los casos en el paso 9. |
| Hay muchos objetos que mover por cuadro (hasta unos 50 entre vehículos y plataformas visibles). | Arrays `izq` y `estado` preasignados por carril, sin asignaciones en el bucle (como `asteroides.ts`). |
| Parecido con un juego comercial. | Sin nombre, arte ni sprites del original: erizo, balsas, losas y refugios en un muro; solo el género es la referencia. |
| La columna `games.category` puede seguir existiendo si la parte 2 del spec 19 no se aplicó en esa base. | El paso 8 lo comprueba con `list_tables` y el spec dice cómo ajustar el `insert`. |
| La fila de `games` hace visible el juego en otros entornos antes del merge. | Se aplica en el último paso; un entorno sin el código muestra el placeholder y no guarda nada. |
| Las puntuaciones de CRUCE (unos 1.000–2.500 por ronda) dominan o desaparecen del ranking GLOBAL. | Aceptado y documentado; la normalización va en otro spec. |

---

## Lo que **no** está en este spec

- Más enemigos o plataformas (cocodrilos, nutrias, serpientes, tortugas), más de dos mapas y un mapa de bonus.
- La vista 3D, el campo panorámico, el ratón, el mando, el sonido y el modo televisor.
- Repetición del salto al mantener, saltos en diagonal y saltos de más de una casilla.
- Un componente genérico `CanvasGame`.
- Cambios en la cabina, las páginas, el header o los estilos.
- Cambios de esquema en `scores`, anti-trampas y normalización del ranking GLOBAL.
- Tests automatizados.

Cada uno de esos puntos, si se hace, va en su propio spec.
