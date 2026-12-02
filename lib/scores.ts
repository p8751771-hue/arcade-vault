import type { Difficulty, GameId, ModeId } from "@/lib/games";

// Tipos y formatos de las puntuaciones (specs 11 y 19). Las consultas a la tabla
// `scores` están en `lib/scores-data.ts` (solo servidor) y `lib/scores-client.ts`
// (navegador); este archivo lo usan también componentes de cliente.

export interface ScoreEntry {
  id: string;
  name: string; // player_name, p. ej. "ANA"
  score: number; // 12000
  date: string; // created_at, ISO 8601, p. ej. "2026-11-19T00:00:00.000Z"
  gameId: GameId;
  gameTitle: string; // para la columna "JUEGO" del ranking global
  /** Modalidad en la que se jugó (spec 19). */
  modeId: ModeId;
  modeName: string; // "3D PRIMERA"
  difficulty: Difficulty;
}

/** Columnas de `scores` con su juego y su modalidad (misma consulta en servidor y navegador). */
export const SCORE_COLUMNS =
  "id, game_id, mode_id, player_name, score, created_at, games(title), game_modes(difficulty, modes(name))";

export interface ScoreRow {
  id: string;
  game_id: string;
  mode_id: string;
  player_name: string;
  score: number;
  created_at: string;
  games: { title: string } | null;
  game_modes: { difficulty: number; modes: { name: string } | null } | null;
}

export function toScoreEntry(row: ScoreRow): ScoreEntry {
  return {
    id: row.id,
    name: row.player_name,
    score: row.score,
    date: row.created_at,
    gameId: row.game_id,
    gameTitle: row.games?.title ?? row.game_id,
    modeId: row.mode_id as ModeId, // clave foránea a `game_modes`
    modeName: row.game_modes?.modes?.name ?? row.mode_id,
    difficulty: (row.game_modes?.difficulty ?? 1) as Difficulty, // CHECK 1–4
  };
}

const scoreFormat = new Intl.NumberFormat("de-DE");

/** 12000 -> "12.000" */
export function formatScore(n: number): string {
  return scoreFormat.format(n);
}

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-11-19T00:00:00.000Z" -> "19/11/2026" */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** Top 3 (ranking y salón). Spec 05: sin color de medalla; los tres primeros se marcan
 *  en negro (borde o barra más gruesos) y el resto en crt-line. Antes (spec 04):
 *  tonos de medalla oro, plata y bronce, que se leían como colores ajenos a la paleta. */
export const MEDALS = [
  { color: "var(--color-crt-ink)", rgb: "0,0,0" },
  { color: "var(--color-crt-ink)", rgb: "0,0,0" },
  { color: "var(--color-crt-ink)", rgb: "0,0,0" },
] as const;
