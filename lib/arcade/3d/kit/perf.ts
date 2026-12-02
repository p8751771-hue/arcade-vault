// Medición de fps y rebajas (spec 16). Cada 2 s calcula la media de fps; si
// baja de 30, sube un escalón de rebaja y no vuelve a bajar en esa partida:
// (1) pixelRatio 1; (2) aristas de 1 px; (3) sin horizonte ni decorado;
// (4) sin animaciones decorativas. Las figuras jugables, el monumento y el HUD
// nunca se quitan.
export const PERF_WINDOW_S = 2;
export const PERF_MIN_FPS = 30;
export const PERF_MAX_LEVEL = 4;
/** Un cuadro más largo que esto (pestaña oculta, depurador) invalida la ventana. */
const GAP_S = 0.25;

export interface PerfMonitor {
  readonly level: number;
  /** Media de la última ventana completa (0 si aún no hay). */
  readonly fps: number;
  /** Una vez por cuadro con el `dt` real; devuelve true si el escalón subió. */
  sample(realDt: number): boolean;
}

export function createPerfMonitor(): PerfMonitor {
  let level = 0;
  let fps = 0;
  let time = 0;
  let frames = 0;
  return {
    get level() {
      return level;
    },
    get fps() {
      return fps;
    },
    sample(realDt) {
      if (realDt > GAP_S) {
        time = 0;
        frames = 0;
        return false;
      }
      time += realDt;
      frames += 1;
      if (time < PERF_WINDOW_S) return false;
      fps = frames / time;
      time = 0;
      frames = 0;
      if (fps < PERF_MIN_FPS && level < PERF_MAX_LEVEL) {
        level += 1;
        return true;
      }
      return false;
    },
  };
}
