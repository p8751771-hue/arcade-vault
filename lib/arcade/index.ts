// Registro de los juegos jugables (spec 07). Es el único lugar que une un id de
// `lib/games.ts` con la lógica de su juego: `/juegos/[id]/jugar` y el motor no
// conocen ningún juego, y los juegos no se importan entre sí. Un id que no está
// aquí conserva el placeholder de la cabina.
import type { GameId } from "@/lib/games";
import type { Scene3DLoader } from "./3d/types";
import { asteroides } from "./asteroides";
import { bloques } from "./bloques";
import { cruce } from "./cruce";
import { cruceHelp } from "./cruce-datos";
import { culebra } from "./culebra";
import { culebraHelp } from "./culebra-comidas";
import type { GameFactory } from "./engine";
import type { GameHelp } from "./help";
import { ladrillos } from "./ladrillos";
import type { TouchPad } from "./touch-pad";

export const ARCADE_GAMES: Partial<Record<GameId, GameFactory>> = {
  asteroides,
  bloques,
  ladrillos,
  culebra,
  cruce,
};

// Ayuda "?" de la cabina (spec 14). Un id sin entrada no tiene botón ni tecla H.
export const GAME_HELP: Partial<Record<GameId, GameHelp>> = {
  culebra: culebraHelp,
  cruce: cruceHelp,
};

// Gamepad táctil de cada juego (spec 20): las teclas que lee su `update`. Un id
// sin entrada no muestra gamepad.
export const TOUCH_PADS: Partial<Record<GameId, TouchPad>> = {
  asteroides: {
    dirs: { ArrowUp: "EMPUJE", ArrowLeft: "GIRAR", ArrowRight: "GIRAR" },
    actions: [{ code: "Space", label: "DISPARA" }],
  },
  // `wasdAsArrows: false`: KeyA llega como KeyA (gira antihorario). ↓ mantenida
  // es la bajada rápida (spec 12); sin etiqueta para no alargar la cruceta (spec 21).
  bloques: {
    dirs: { ArrowLeft: "MOVER", ArrowRight: "MOVER", ArrowDown: "" },
    actions: [
      { code: "ArrowUp", label: "ROTAR" },
      { code: "KeyA", label: "ROTAR IZQ" },
      { code: "Space", label: "CAER" },
    ],
  },
  ladrillos: {
    dirs: { ArrowLeft: "MOVER", ArrowRight: "MOVER" },
    actions: [{ code: "Space", label: "LANZAR" }],
  },
  culebra: {
    dirs: { ArrowUp: "", ArrowLeft: "", ArrowRight: "", ArrowDown: "" },
    actions: [],
  },
  // Un toque, un salto (mantener no repite, spec 23).
  cruce: {
    dirs: { ArrowUp: "", ArrowLeft: "", ArrowRight: "", ArrowDown: "" },
    actions: [],
  },
};

// Vista 3D de cada juego (spec 16). Solo `import()` dinámicos: three.js no entra
// en el chunk de la cabina. Un id sin entrada no tiene botones ni teclas V / C.
export const ARCADE_SKINS_3D: Partial<Record<GameId, Scene3DLoader>> = {
  culebra: () => import("./3d/culebra").then((m) => m.culebra3d),
};

// Escena de prueba del spec 16: la cabina solo la usa fuera de producción y con
// `?skin3d=prueba`, para cualquier juego de `ARCADE_GAMES`.
export const PRUEBA_SKIN_3D: Scene3DLoader = () =>
  import("./3d/prueba").then((m) => m.prueba3d);
