// Registro de los juegos jugables (spec 07). Es el único lugar que une un id de
// `lib/games.ts` con la lógica de su juego: `/juegos/[id]/jugar` y el motor no
// conocen ningún juego, y los juegos no se importan entre sí. Un id que no está
// aquí conserva el placeholder de la cabina.
import type { GameId } from "@/lib/games";
import { asteroides } from "./asteroides";
import { bloques } from "./bloques";
import { culebra } from "./culebra";
import { culebraHelp } from "./culebra-comidas";
import type { GameFactory } from "./engine";
import type { GameHelp } from "./help";
import { ladrillos } from "./ladrillos";

export const ARCADE_GAMES: Partial<Record<GameId, GameFactory>> = {
  asteroides,
  bloques,
  ladrillos,
  culebra,
};

// Ayuda "?" de la cabina (spec 14). Un id sin entrada no tiene botón ni tecla H.
export const GAME_HELP: Partial<Record<GameId, GameHelp>> = {
  culebra: culebraHelp,
};
