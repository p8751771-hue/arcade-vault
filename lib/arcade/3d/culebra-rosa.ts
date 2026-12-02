// Rosa de teclas de CULEBRA 3D (spec 18). Las teclas de CULEBRA son absolutas
// (↑ = norte del tablero) salvo en TERCERA y PRIMERA, donde ← / → giran
// respecto a la cabeza y cada tecla lleva la flecha que la produce. La rosa coloca
// cada tecla donde cae su dirección en la pantalla con la cámara activa, marca
// la de seguir recto, la de atrás (que el juego ignora) y las casillas vecinas
// ocupadas. Se dibuja en la capa de HUD del kit; no cambia ninguna regla.
import type { PerspectiveCamera } from "three";
import { css } from "./kit/palette";

/** Direcciones lógicas de ↑ ↓ ← → (las de `DIRS` en `culebra.ts`). */
export const ROSE_DIRS: readonly (readonly [number, number])[] = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];
/** Ángulo de la flecha impresa en cada tecla, en el canvas (0 = derecha). */
const GLYPH = [-Math.PI / 2, Math.PI / 2, Math.PI, 0];

const PLATE = 80;
const MARGIN = 12;
const KEY = 22;
const KEY_RADIUS = 27;
const TURN_EPS = Math.PI / 180; // la textura solo se redibuja si gira > 1°

export interface KeyRose {
  /**
   * Una vez por cuadro, después de `rig.update`. `occupied`: bit k = la casilla
   * vecina en `ROSE_DIRS[k]` es muro o culebra. Devuelve true si hay que
   * redibujar el HUD.
   */
  update(
    camera: PerspectiveCamera,
    dir: readonly [number, number],
    occupied: number,
    visible: boolean,
    /** Teclas relativas a la cabeza (TERCERA y PRIMERA): cada tecla lleva la
     *  flecha que la produce (↑ recto, ← izquierda, → derecha, ↓ atrás). */
    relative: boolean,
  ): boolean;
  /** Dibuja la rosa (si es visible) en el canvas del HUD, en lógico. */
  paint(g: CanvasRenderingContext2D, H: number): void;
}

export function createKeyRose(): KeyRose {
  // Dirección en pantalla de cada tecla (x a la derecha, y hacia arriba).
  const sx = new Float32Array(4);
  const sy = new Float32Array(4);
  let yaw = 0;
  let drawnYaw = Number.NaN;
  let dirX = 1;
  let dirY = 0;
  let mask = 0;
  let shown = false;
  let rel = false;

  const arrow = (
    g: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    angle: number,
    color: string,
  ) => {
    g.save();
    g.translate(cx, cy);
    g.rotate(angle);
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-6, 0);
    g.lineTo(2, 0);
    g.stroke();
    g.beginPath();
    g.moveTo(7, 0);
    g.lineTo(1, -5);
    g.lineTo(1, 5);
    g.closePath();
    g.fill();
    g.restore();
  };

  return {
    update(camera, dir, occupied, visible, relative) {
      camera.updateMatrixWorld();
      const e = camera.matrixWorld.elements;
      // Derecha = columna x; delante en el suelo = −columna z, o la columna y
      // si la cámara mira casi en vertical.
      let gx = -e[8];
      let gy = -e[9];
      if (Math.hypot(gx, gy) < 0.2) {
        gx = e[4];
        gy = e[5];
      }
      const gl = Math.hypot(gx, gy) || 1;
      gx /= gl;
      gy /= gl;
      const rx = gy;
      const ry = -gx;
      yaw = Math.atan2(gy, gx);
      for (let k = 0; k < 4; k++) {
        // Lógico → escena: la y se invierte.
        const dx = ROSE_DIRS[k][0];
        const dy = -ROSE_DIRS[k][1];
        sx[k] = dx * rx + dy * ry;
        sy[k] = dx * gx + dy * gy;
      }
      let turned = Number.isNaN(drawnYaw);
      if (!turned) {
        const d = Math.atan2(
          Math.sin(yaw - drawnYaw),
          Math.cos(yaw - drawnYaw),
        );
        turned = Math.abs(d) > TURN_EPS;
      }
      const changed =
        visible !== shown ||
        (visible &&
          (turned ||
            dir[0] !== dirX ||
            dir[1] !== dirY ||
            occupied !== mask ||
            relative !== rel));
      rel = relative;
      dirX = dir[0];
      dirY = dir[1];
      mask = occupied;
      shown = visible;
      if (changed) drawnYaw = yaw;
      return changed;
    },
    paint(g, H) {
      if (!shown) return;
      const left = MARGIN;
      const top = H - MARGIN - PLATE;
      const cx = left + PLATE / 2;
      const cy = top + PLATE / 2;
      g.fillStyle = css("screen");
      g.fillRect(left, top, PLATE, PLATE);
      g.strokeStyle = css("ink");
      g.lineWidth = 2;
      g.setLineDash([]);
      g.strokeRect(left + 1, top + 1, PLATE - 2, PLATE - 2);

      // Marca de la cabeza: cuadrado de 10 y hocico hacia donde avanza.
      let fwd = 0;
      for (let k = 0; k < 4; k++)
        if (ROSE_DIRS[k][0] === dirX && ROSE_DIRS[k][1] === dirY) fwd = k;
      const snout = Math.atan2(-sy[fwd], sx[fwd]);
      g.save();
      g.translate(cx, cy);
      g.rotate(snout);
      g.fillStyle = css("ink");
      g.fillRect(-5, -5, 10, 10);
      g.beginPath();
      g.moveTo(5, -5);
      g.lineTo(10, 0);
      g.lineTo(5, 5);
      g.closePath();
      g.fill();
      g.restore();

      for (let k = 0; k < 4; k++) {
        const [kx, ky] = ROSE_DIRS[k];
        const straight = kx === dirX && ky === dirY;
        const back = kx === -dirX && ky === -dirY;
        // Flecha impresa: la de la tecla absoluta o, con teclas relativas, la
        // del giro que lleva a esta casilla (izquierda de (dx, dy) = (dy, −dx)).
        const glyph = !rel
          ? GLYPH[k]
          : straight
            ? GLYPH[0]
            : back
              ? GLYPH[1]
              : kx === dirY && ky === -dirX
                ? GLYPH[2]
                : GLYPH[3];
        const x = cx + sx[k] * KEY_RADIUS;
        const y = cy - sy[k] * KEY_RADIUS;
        const l = x - KEY / 2;
        const t = y - KEY / 2;
        if (back) {
          g.fillStyle = css("screen");
          g.fillRect(l, t, KEY, KEY);
          g.strokeStyle = css("line");
          g.lineWidth = 2;
          g.setLineDash([3, 3]);
          g.strokeRect(l + 1, t + 1, KEY - 2, KEY - 2);
          g.setLineDash([]);
          arrow(g, x, y, glyph, css("line"));
          continue;
        }
        g.fillStyle = straight ? css("ink") : css("surf");
        g.fillRect(l, t, KEY, KEY);
        g.strokeStyle = css("ink");
        g.lineWidth = 2;
        g.strokeRect(l + 1, t + 1, KEY - 2, KEY - 2);
        arrow(g, x, y, glyph, straight ? css("surf") : css("ink"));
        if (mask & (1 << k)) {
          // Cruz de 2,5 px: negra; sobre la tecla negra, en el tono claro.
          g.strokeStyle = straight ? css("surf") : css("ink");
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(l + 3, t + 3);
          g.lineTo(l + KEY - 3, t + KEY - 3);
          g.moveTo(l + KEY - 3, t + 3);
          g.lineTo(l + 3, t + KEY - 3);
          g.stroke();
        }
      }
    },
  };
}
