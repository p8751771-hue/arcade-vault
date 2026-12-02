// Lectura de las puntuaciones desde Supabase (specs 11 y 19). Solo servidor, igual
// que `lib/games-data.ts`: llamar dentro de <Suspense> y capturar el Error que
// lanza si Supabase falla. Orden: mayor puntuación primero; en empate gana quien
// llegó antes. Cada modalidad tiene su ranking; `modeId = null` las mezcla (el
// ranking global y la mejor puntuación de la biblioteca).
import type { GameId, ModeId } from "@/lib/games";
import {
  SCORE_COLUMNS,
  toScoreEntry,
  type ScoreEntry,
  type ScoreRow,
} from "@/lib/scores";
import { createClient } from "@/lib/supabase/server";

export const TOP_LIMIT = 10;

/** Top de puntuaciones de un juego (o de todos si `gameId` es `null`) en una modalidad (o en todas). */
export async function getTopScores(
  gameId: GameId | null,
  modeId: ModeId | null = null,
  limit: number = TOP_LIMIT,
): Promise<ScoreEntry[]> {
  const supabase = await createClient();
  let query = supabase
    .from("scores")
    .select(SCORE_COLUMNS)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit);
  if (gameId !== null) query = query.eq("game_id", gameId);
  if (modeId !== null) query = query.eq("mode_id", modeId);

  const { data, error } = await query.overrideTypes<
    ScoreRow[],
    { merge: false }
  >();
  if (error)
    throw new Error(`No se pudieron leer las puntuaciones: ${error.message}`);
  return data.map(toScoreEntry);
}

/** Mejor puntuación de un juego (en una modalidad o en todas), o `null` si no hay ninguna. */
export async function getBestScore(
  gameId: GameId,
  modeId: ModeId | null = null,
): Promise<number | null> {
  const supabase = await createClient();
  let query = supabase
    .from("scores")
    .select("score")
    .eq("game_id", gameId)
    .order("score", { ascending: false })
    .limit(1);
  if (modeId !== null) query = query.eq("mode_id", modeId);
  const { data, error } = await query.maybeSingle();
  if (error)
    throw new Error(`No se pudo leer la mejor puntuación: ${error.message}`);
  return data?.score ?? null;
}
