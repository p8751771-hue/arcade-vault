// Tipos y constantes de interfaz de los juegos (spec 11). El catálogo vive en la
// tabla `games` de Supabase: se lee con `lib/games-data.ts` (solo servidor). Este
// archivo no importa nada de servidor porque lo usan componentes de cliente.

export type Category = "ARCADE" | "PUZLE" | "DISPAROS" | "LABERINTO"; // categorías raíz de `categories` (spec 19)

export type GameId = string; // `games.id`: el mismo id que `ARCADE_GAMES` y la URL

/** Modalidad de una partida (spec 19): la vista y, en 3D, la cámara de juego. */
export type ModeId = "2d" | "3d-general" | "3d-tercera" | "3d-primera";
/** 1 FÁCIL, 2 NORMAL, 3 DIFÍCIL, 4 MUY DIFÍCIL. Solo una etiqueta: no cambia reglas. */
export type Difficulty = 1 | 2 | 3 | 4;

export const DIFFICULTY_LABEL: Readonly<Record<Difficulty, string>> = {
  1: "FÁCIL",
  2: "NORMAL",
  3: "DIFÍCIL",
  4: "MUY DIFÍCIL",
};
/** Abreviatura para los sectores del menú radial. */
export const DIFFICULTY_SHORT: Readonly<Record<Difficulty, string>> = {
  1: "FÁC",
  2: "NOR",
  3: "DIF",
  4: "MUY DIF",
};

export interface GameMode {
  id: ModeId;
  name: string; // "3D TERCERA"
  difficulty: Difficulty;
}

export interface GameCategory {
  id: string;
  name: string; // "ESPACIO"
  parentId: string | null;
}

export interface Game {
  id: GameId;
  title: string; // "ASTEROIDES"
  /** Categoría principal (la de la tarjeta y los filtros). */
  category: Category;
  /** Subcategorías del juego (spec 19), en el orden del catálogo. */
  subcategories: GameCategory[];
  /** Modalidades del juego, en orden de dificultad; siempre incluye "2d". */
  modes: GameMode[];
  description: string; // texto corto de la tarjeta
  longDescription: string;
  controls: string;
}

/**
 * Las cuatro modalidades con su dificultad por defecto (copia de `modes` de la
 * base). Solo para nombrar una modalidad que el juego no tiene (la escena de
 * prueba `?skin3d=prueba`): una partida así no tiene ranking.
 */
export const MODE_DEFAULTS: Readonly<Record<ModeId, GameMode>> = {
  "2d": { id: "2d", name: "2D", difficulty: 1 },
  "3d-general": { id: "3d-general", name: "3D GENERAL", difficulty: 2 },
  "3d-tercera": { id: "3d-tercera", name: "3D TERCERA", difficulty: 3 },
  "3d-primera": { id: "3d-primera", name: "3D PRIMERA", difficulty: 4 },
};

/** La modalidad tal como la tiene el juego, o la de catálogo (`ranked: false`). */
export function gameModeOf(
  game: Pick<Game, "modes">,
  id: ModeId,
): GameMode & { ranked: boolean } {
  const own = game.modes.find((m) => m.id === id);
  return own
    ? { ...own, ranked: true }
    : { ...MODE_DEFAULTS[id], ranked: false };
}

/** Modalidad de la cabina: vista 2D, o vista 3D con su cámara de juego. */
export function modeIdFor(view3d: boolean, camera: string): ModeId {
  if (!view3d) return "2d";
  if (camera === "tercera") return "3d-tercera";
  if (camera === "primera") return "3d-primera";
  return "3d-general";
}

/** "3D TERCERA · DIFÍCIL" */
export function modeLabel(mode: Pick<GameMode, "name" | "difficulty">): string {
  return `${mode.name} · ${DIFFICULTY_LABEL[mode.difficulty]}`;
}

export const CATEGORY_FILTERS = [
  "TODOS",
  "ARCADE",
  "PUZLE",
  "DISPAROS",
  "LABERINTO",
] as const satisfies readonly ["TODOS", ...Category[]];
