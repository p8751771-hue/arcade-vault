// LADRILLOS (spec 13). Lógica portada de `arkanoid(G)` en `references/games.js`;
// el dibujo no: usa la paleta de televisor antiguo (spec 04) en lugar del neón.
// Se juega con teclado y con ratón: el motor lee el ratón sobre el canvas
// (`usesPointer`) y el juego solo consulta `g.pointer`.
import type { GameFactory } from "./engine";

const INK = "#000000"; // pala, bola, ladrillos de arriba, texto del HUD
const SCREEN = "#6e8677"; // crt-well: igual que la pantalla de la cabina

// Muro: 6 filas × 10 columnas (reglas de la referencia).
const ROWS = 6;
const COLS = 10;
const BRICK_W = 44;
const BRICK_H = 18;
const BRICK_X0 = 20;
const BRICK_Y0 = 56;
const BRICK_GAP_Y = 4;

// Pala: 84 × 12, a 34 del borde inferior.
const PADDLE_W = 84;
const PADDLE_H = 12;
const PADDLE_SPEED = 420; // px/s con el teclado

const BALL_R = 6;
const SUBSTEPS = 3;
const START_LIVES = 3;

interface Brick {
  x: number;
  y: number;
  row: number; // 0 = arriba
  points: number;
}
interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const ladrillos: GameFactory = (g) => {
  // `g.W` y `g.H` se leen siempre de `g` (contrato del motor).
  const { ctx, handlers } = g;
  const paddleY = () => g.H - 34;

  let px = g.W / 2; // centro de la pala
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let stuck = true; // bola pegada a la pala
  let bricks: Brick[] = [];
  const ball: Ball = { x: 0, y: 0, vx: 0, vy: 0 };

  const buildWall = () => {
    bricks = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        bricks.push({
          x: BRICK_X0 + c * BRICK_W,
          y: BRICK_Y0 + r * (BRICK_H + BRICK_GAP_Y),
          row: r,
          points: (ROWS - r) * 10,
        });
  };
  const speed = () => 240 + level * 30;
  const launch = () => {
    if (!stuck) return;
    stuck = false;
    const a = rnd(-0.4, 0.4);
    ball.vx = speed() * Math.sin(a);
    ball.vy = -speed() * Math.cos(a);
  };

  buildWall();
  handlers.score(score);
  handlers.lives(lives);
  handlers.level(level);

  return {
    usesPointer: true,

    update(dt) {
      const half = PADDLE_W / 2;
      const py = paddleY();

      // Ratón y teclado: se aplican los dos, el teclado después.
      if (g.pointer.moved) px = g.pointer.x;
      if (g.keys.ArrowLeft) px -= PADDLE_SPEED * dt;
      if (g.keys.ArrowRight) px += PADDLE_SPEED * dt;
      px = cl(px, half, g.W - half);

      if (g.hit("Space") || g.hit("ArrowUp") || g.pointer.pressed) launch();
      if (stuck) {
        ball.x = px;
        ball.y = py - 10;
        return;
      }

      for (let s = 0; s < SUBSTEPS; s++) {
        ball.x += (ball.vx * dt) / SUBSTEPS;
        ball.y += (ball.vy * dt) / SUBSTEPS;

        // Paredes izquierda, derecha y de arriba.
        if (ball.x < BALL_R) {
          ball.x = BALL_R;
          ball.vx = Math.abs(ball.vx);
        }
        if (ball.x > g.W - BALL_R) {
          ball.x = g.W - BALL_R;
          ball.vx = -Math.abs(ball.vx);
        }
        if (ball.y < BALL_R) {
          ball.y = BALL_R;
          ball.vy = Math.abs(ball.vy);
        }

        // Pala: el ángulo depende de dónde la toca la bola.
        if (
          ball.vy > 0 &&
          ball.y > py - 6 &&
          ball.y < py + 8 &&
          Math.abs(ball.x - px) < half + 4
        ) {
          const a = cl((ball.x - px) / half, -1, 1) * 1.05;
          const v = speed();
          ball.vx = v * Math.sin(a);
          ball.vy = -v * Math.cos(a);
          ball.y = py - 6;
        }

        // Ladrillos: como mucho uno por subpaso.
        for (let i = 0; i < bricks.length; i++) {
          const br = bricks[i];
          if (
            ball.x > br.x - BALL_R &&
            ball.x < br.x + BRICK_W + BALL_R &&
            ball.y > br.y - BALL_R &&
            ball.y < br.y + BRICK_H + BALL_R
          ) {
            const ox = Math.min(
              ball.x - br.x + BALL_R,
              br.x + BRICK_W + BALL_R - ball.x,
            );
            const oy = Math.min(
              ball.y - br.y + BALL_R,
              br.y + BRICK_H + BALL_R - ball.y,
            );
            if (ox < oy) ball.vx = -ball.vx;
            else ball.vy = -ball.vy;
            bricks.splice(i, 1);
            score += br.points;
            handlers.score(score);
            break;
          }
        }
      }

      // Muro vacío: siguiente nivel con el mismo muro y la bola en la pala.
      if (bricks.length === 0) {
        level++;
        handlers.level(level);
        buildWall();
        stuck = true;
        return;
      }

      // Bola perdida.
      if (ball.y > g.H + 10) {
        lives--;
        handlers.lives(lives);
        if (lives <= 0) {
          g.end(score);
          return;
        }
        stuck = true;
      }
    },

    draw() {
      ctx.fillStyle = SCREEN;
      ctx.fillRect(0, 0, g.W, g.H);
      ctx.fillStyle = INK;
      for (const br of bricks)
        ctx.fillRect(br.x + 1, br.y + 1, BRICK_W - 2, BRICK_H - 2);
      ctx.fillRect(px - PADDLE_W / 2, paddleY(), PADDLE_W, PADDLE_H);
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
    },
  };
};
