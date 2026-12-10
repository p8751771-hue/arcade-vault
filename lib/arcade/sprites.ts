// Spec 28: sprites de filas de caracteres precalculados, para Cruce y Culebra.
// Cada sprite, a cada escala, se pinta una sola vez (un `fillRect` por píxel)
// en un canvas aparte, y en cada cuadro se copia con un único `drawImage` en
// coordenadas enteras y sin escalar: el resultado es idéntico al píxel (lo
// comprueba el proyecto Playwright `pixel`), con muchas menos llamadas de
// canvas por cuadro.

export type Lienzo = OffscreenCanvas | HTMLCanvasElement;
export type Contexto2D =
  CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Canvas fuera del DOM: `OffscreenCanvas`, o un `<canvas>` sin montar. */
export function crearLienzo(ancho: number, alto: number): Lienzo {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(ancho, alto);
  }
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  return lienzo;
}

export function contextoDe(lienzo: Lienzo): Contexto2D | null {
  return lienzo.getContext("2d") as Contexto2D | null;
}

/**
 * Pinta un sprite píxel a píxel: cada carácter con color en `colores` es un
 * cuadrado de `k × k` con su esquina en (`ox + i·k`, `oy + j·k`).
 */
export function pintarSprite(
  ctx: Contexto2D,
  filas: readonly string[],
  colores: Readonly<Record<string, string>>,
  ox: number,
  oy: number,
  k: number,
): void {
  for (let j = 0; j < filas.length; j++) {
    const row = filas[j];
    for (let i = 0; i < row.length; i++) {
      const color = colores[row[i]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + i * k, oy + j * k, k, k);
    }
  }
}

const listos = new WeakMap<readonly string[], Map<number, Lienzo>>();

function spriteListo(
  filas: readonly string[],
  colores: Readonly<Record<string, string>>,
  k: number,
): Lienzo | null {
  let escalas = listos.get(filas);
  if (!escalas) {
    escalas = new Map();
    listos.set(filas, escalas);
  }
  const hecho = escalas.get(k);
  if (hecho) return hecho;
  const ancho = Math.max(...filas.map((f) => f.length)) * k;
  const lienzo = crearLienzo(ancho, filas.length * k);
  const ctx = contextoDe(lienzo);
  if (!ctx) return null;
  pintarSprite(ctx, filas, colores, 0, 0, k);
  escalas.set(k, lienzo);
  return lienzo;
}

/**
 * Dibuja un sprite con su esquina superior izquierda en (`ox`, `oy`), que
 * deben ser enteros. Cada array de filas tiene siempre los mismos colores.
 */
export function dibujarSpriteListo(
  ctx: CanvasRenderingContext2D,
  filas: readonly string[],
  colores: Readonly<Record<string, string>>,
  ox: number,
  oy: number,
  k: number,
): void {
  const lienzo = spriteListo(filas, colores, k);
  if (!lienzo) {
    pintarSprite(ctx, filas, colores, ox, oy, k);
    return;
  }
  // Sin escalar no interpola, pero así queda garantizado aunque cambie.
  if (ctx.imageSmoothingEnabled) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(lienzo, ox, oy);
}
