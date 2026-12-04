// Lectura del catálogo de juegos desde Supabase (specs 11 y 19). Solo servidor:
// usa el cliente de `lib/supabase/server.ts` (cookies), así que desde una página
// hay que llamarlo dentro de <Suspense> (cacheComponents). Lanza un Error si
// Supabase falla; la página lo captura y muestra un mensaje, nunca datos falsos.
// La categoría sale de `game_categories` (la principal es la raíz con
// `is_primary`); `games.category` / `category_old` no se leen (spec 19).
import type {
  Category,
  Difficulty,
  Game,
  GameCategory,
  GameMode,
  ModeId,
} from "@/lib/games";
import { createClient } from "@/lib/supabase/server";

const COLUMNS = `id, title, description, long_description, controls,
  game_categories(is_primary, categories(id, name, parent_id, sort)),
  game_modes(difficulty, modes(id, name, sort))`;

interface Row {
  id: string;
  title: string;
  description: string;
  long_description: string;
  controls: string;
  game_categories: {
    is_primary: boolean;
    categories: {
      id: string;
      name: string;
      parent_id: string | null;
      sort: number;
    } | null;
  }[];
  game_modes: {
    difficulty: number;
    modes: { id: string; name: string; sort: number } | null;
  }[];
}

function toGame(row: Row): Game {
  const links = row.game_categories.flatMap((link) =>
    link.categories ? [{ ...link.categories, primary: link.is_primary }] : [],
  );
  const primary = links.find((c) => c.primary);
  if (!primary)
    throw new Error(`El juego ${row.id} no tiene categoría principal.`);
  const subcategories: GameCategory[] = links
    .filter((c) => !c.primary && c.parent_id !== null)
    .sort((a, b) => a.sort - b.sort)
    .map((c) => ({ id: c.id, name: c.name, parentId: c.parent_id }));
  const modes: GameMode[] = row.game_modes
    .flatMap((link) =>
      link.modes
        ? [
            {
              id: link.modes.id as ModeId, // ids del catálogo `modes`
              name: link.modes.name,
              difficulty: link.difficulty as Difficulty, // CHECK 1–4 de la base
              sort: link.modes.sort,
            },
          ]
        : [],
    )
    .sort((a, b) => a.sort - b.sort)
    .map(({ id, name, difficulty }) => ({ id, name, difficulty }));
  return {
    id: row.id,
    title: row.title,
    category: primary.name as Category, // raíz del catálogo
    subcategories,
    modes,
    description: row.description,
    longDescription: row.long_description,
    controls: row.controls,
  };
}

/** Todos los juegos, en orden de alta. */
export async function getGames(): Promise<Game[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .select(COLUMNS)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .overrideTypes<Row[], { merge: false }>();
  if (error)
    throw new Error(`No se pudieron leer los juegos: ${error.message}`);
  return data.map(toGame);
}

/** Un juego por id, o `null` si no existe. */
export async function getGame(id: string): Promise<Game | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<Row | null, { merge: false }>();
  if (error) throw new Error(`No se pudo leer el juego: ${error.message}`);
  return data ? toGame(data) : null;
}
