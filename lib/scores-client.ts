// Lectura del top de un juego desde el navegador (spec 16), para el monumento
// del ranking de la vista 3D. Misma consulta y orden que `getTopScores` de
// `lib/scores-data.ts` (mayor puntuación primero; en empate, quien llegó
// antes), con la clave pública: la política `scores_select` ya permite leer a
// `anon`. Sin caché: cada llamada va a Supabase. Spec 19: el top es el de la
// modalidad que se está jugando.
import type { GameId, ModeId } from "@/lib/games";
import {
  SCORE_COLUMNS,
  toScoreEntry,
  type ScoreEntry,
  type ScoreRow,
} from "@/lib/scores";
import { createClient } from "@/lib/supabase/client";

/** Top de un juego en una modalidad. Lanza un Error si Supabase falla. */
export async function fetchTopScoresClient(
  gameId: GameId,
  modeId: ModeId,
  limit = 10,
): Promise<ScoreEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("scores")
    .select(SCORE_COLUMNS)
    .eq("game_id", gameId)
    .eq("mode_id", modeId)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit)
    // Sin reintento automático (spec 16): si falla, la placa lo dice ya.
    .retry(false)
    .overrideTypes<ScoreRow[], { merge: false }>();
  if (error)
    throw new Error(`No se pudieron leer las puntuaciones: ${error.message}`);
  return data.map(toScoreEntry);
}
