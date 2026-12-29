// Spec 33: cómo termina cada juego una partida tocando solo el gamepad táctil
// (spec 20). No busca ganar: busca llegar pronto a «FIN DEL JUEGO», sumando
// algún punto por el camino cuando el juego lo pone fácil.
import type { Locator, Page } from "@playwright/test";
import type { GameId } from "@/lib/games";
import { TOUCH_PADS } from "@/lib/arcade";
import type { TouchDir } from "@/lib/arcade/touch-pad";

// Igual que `DIR_NAME` de `components/touch-pad.tsx` (no se exporta).
const NOMBRE_DIR: Record<TouchDir, string> = {
  ArrowUp: "Arriba",
  ArrowDown: "Abajo",
  ArrowLeft: "Izquierda",
  ArrowRight: "Derecha",
};

/** Los `aria-label` que debe tener el gamepad de `id`, sacados de `TOUCH_PADS`. */
export function botonesEsperados(id: GameId): RegExp[] {
  const pad = TOUCH_PADS[id];
  if (!pad) return [];
  const dirs = Object.entries(pad.dirs).map(([dir, texto]) => {
    const nombre = NOMBRE_DIR[dir as TouchDir];
    return new RegExp(`^${texto ? `${nombre}: ${texto}` : nombre}$`);
  });
  const acciones = pad.actions.map(
    ({ label }) => new RegExp(`^[A-Z]: ${label}$`),
  );
  return [...dirs, ...acciones];
}

function boton(page: Page, nombre: RegExp | string): Locator {
  return page
    .getByRole("button", {
      name: typeof nombre === "string" ? new RegExp(`^${nombre}`) : nombre,
    })
    .filter({ visible: true })
    .first();
}

async function tocar(page: Page, nombre: RegExp | string): Promise<void> {
  await boton(page, nombre).tap({ timeout: 5000 });
}

/** Un turno de juego: unos toques y una espera corta. Se repite hasta el fin. */
export const TURNO: Record<
  GameId,
  (page: Page, turno: number) => Promise<void>
> = {
  // Dispara mucho (puntos) y empuja girando: la nave acaba chocando. Pasados
  // unos 150 turnos deja de disparar, porque en Pixel Fold la partida pasaba
  // de 9 min: sin disparos las rocas la alcanzan antes.
  asteroides: async (page, turno) => {
    if (turno < 150) await tocar(page, /^[A-Z]: DISPARA$/);
    await tocar(page, turno % 3 === 0 ? "Izquierda" : "Arriba");
  },
  // Dejar caer cada pieza al momento llena el pozo en pocos segundos.
  bloques: async (page) => {
    await tocar(page, /^[A-Z]: CAER$/);
    await page.waitForTimeout(250);
  },
  // Lanza la bola y no mueve la pala: rompe algún ladrillo y pierde las vidas.
  ladrillos: async (page) => {
    await tocar(page, /^[A-Z]: LANZAR$/);
    await page.waitForTimeout(1500);
  },
  // Sin tocar nada la culebra sigue recta y choca con la pared.
  culebra: async (page) => {
    await page.waitForTimeout(1000);
  },
  // Unos saltos al empezar cada vida (puntos) y luego quieta: el reloj de la
  // vida (`tiempoMax`, 30 s) o el tráfico la terminan. Saltar siempre hacia
  // arriba resultó demasiado seguro: la partida pasaba de 10 min.
  cruce: async (page, turno) => {
    if (turno % 40 < 3) await tocar(page, "Arriba");
    await page.waitForTimeout(1000);
  },
} as Record<GameId, (page: Page, turno: number) => Promise<void>>;
