// Lectura del top de un juego desde el navegador (spec 16), para el monumento
// del ranking de la vista 3D. Misma consulta y orden que `getTopScores` de
// `lib/scores-data.ts` (mayor puntuación primero; en empate, quien llegó
// antes), con la clave pública: la política `scores_select` ya permite leer a
// `anon`. Sin caché: cada llamada va a Supabase.
import type { GameId } from "@/lib/games";
import type { ScoreEntry } from "@/lib/scores";
import { createClient } from "@/lib/supabase/client";

/** Top de un juego. Lanza un Error si Supabase falla. */
export async function fetchTopScoresClient(
  gameId: GameId,
  limit = 10,
): Promise<ScoreEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("scores")
    .select("id, game_id, player_name, score, created_at, games(title)")
    .eq("game_id", gameId)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit)
    // Sin reintento automático (spec 16): si falla, la placa lo dice ya.
    .retry(false);
  if (error)
    throw new Error(`No se pudieron leer las puntuaciones: ${error.message}`);

  return data.map((row) => ({
    id: row.id,
    name: row.player_name,
    score: row.score,
    date: row.created_at,
    gameId: row.game_id,
    gameTitle: row.games?.title ?? row.game_id,
  }));
}
