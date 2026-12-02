// Renderizador WebGL común (spec 16). Si el navegador no da WebGL, el
// constructor lanza y la cabina aplica el fallback.
import { Color, NoToneMapping, SRGBColorSpace, WebGLRenderer } from "three";
import { PALETTE_3D } from "./palette";

/** Tope de `devicePixelRatio` (rendimiento). */
export const MAX_PIXEL_RATIO = 2;

export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    // El halo del imán (spec 10) copia el canvas visible.
    preserveDrawingBuffer: true,
    powerPreference: "default",
  });
  renderer.setClearColor(new Color(PALETTE_3D.surf), 1);
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.localClippingEnabled = true;
  renderer.setPixelRatio(
    Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1),
  );
  return renderer;
}
