// Capa de HUD (spec 16): un canvas 2D fuera del DOM como `CanvasTexture` sobre
// un plano con cámara ortográfica, encima de la escena. Se dibuja en
// coordenadas lógicas del campo (W × H, las mismas que el HUD 2D del juego),
// Press Start 2P en negro con placa `#6e8677` detrás de cada texto. La textura
// solo se redibuja cuando cambia algo (`invalidate`). Añade el rótulo de cámara
// (1,5 s centrado abajo) y la escena ortográfica de los indicadores del borde.
import {
  CanvasTexture,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  type WebGLRenderer,
} from "three";
import { css } from "./palette";

/** Margen de la placa alrededor del texto, en px lógicos. */
export const HUD_PLATE_MARGIN = 4;
/** Cuánto se ve el rótulo de cámara, en segundos. */
export const CAMERA_LABEL_S = 1.5;
const LABEL_SIZE = 10;

export type HudPainter = (
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  font: string,
) => void;

/**
 * Texto negro sobre placa `#6e8677` (5,34:1). `x` / `y` como en `fillText` con
 * `textBaseline = "top"`; `align` igual que `textAlign`.
 */
export function drawPlatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  font: string,
  align: CanvasTextAlign = "left",
): void {
  ctx.font = `${size}px ${font}`;
  ctx.textBaseline = "top";
  ctx.textAlign = align;
  const width = ctx.measureText(text).width;
  const left =
    align === "center" ? x - width / 2 : align === "right" ? x - width : x;
  const m = HUD_PLATE_MARGIN;
  ctx.fillStyle = css("screen");
  ctx.fillRect(left - m, y - m, width + 2 * m, size + 2 * m);
  ctx.fillStyle = css("ink");
  ctx.fillText(text, x, y);
}

export interface Hud {
  /** Escena ortográfica en unidades lógicas (y hacia arriba): indicadores. */
  readonly overlay: Scene;
  readonly field: { readonly W: number; readonly H: number };
  readonly cssWidth: number;
  readonly cssHeight: number;
  /** HUD del juego. Se llama solo al invalidar. */
  setPainter(paint: HudPainter | null): void;
  /** Un valor del HUD cambió: se redibuja en el próximo cuadro. */
  invalidate(): void;
  showCameraLabel(label: string): void;
  resize(cssWidth: number, cssHeight: number, pixelRatio: number): void;
  fieldResize(W: number, H: number): void;
  /** Dibuja la capa encima de lo que ya hay en el renderizador. */
  render(renderer: WebGLRenderer, realDt: number): void;
  dispose(): void;
}

export function createHud(
  font: string,
  field: { readonly W: number; readonly H: number },
): Hud {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el contexto 2D del HUD.");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;

  const overlay = new Scene();
  const camera = new OrthographicCamera(0, field.W, field.H, 0, -10, 10);
  const planeGeometry = new PlaneGeometry(1, 1);
  const plane = new Mesh(
    planeGeometry,
    new MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  plane.renderOrder = 10;
  overlay.add(plane);

  const size = { W: field.W, H: field.H };
  let cssWidth = 1;
  let cssHeight = 1;
  let painter: HudPainter | null = null;
  let dirty = true;
  let label = "";
  let labelLeft = 0;

  const layout = () => {
    camera.left = 0;
    camera.right = size.W;
    camera.top = size.H;
    camera.bottom = 0;
    camera.updateProjectionMatrix();
    plane.scale.set(size.W, size.H, 1);
    plane.position.set(size.W / 2, size.H / 2, 0);
    dirty = true;
  };
  layout();

  const redraw = () => {
    dirty = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(canvas.width / size.W, 0, 0, canvas.height / size.H, 0, 0);
    painter?.(ctx, size.W, size.H, font);
    if (label)
      drawPlatedText(
        ctx,
        label,
        size.W / 2,
        size.H - 24 - LABEL_SIZE,
        LABEL_SIZE,
        font,
        "center",
      );
    texture.needsUpdate = true;
  };

  return {
    overlay,
    field: size,
    get cssWidth() {
      return cssWidth;
    },
    get cssHeight() {
      return cssHeight;
    },
    setPainter(paint) {
      painter = paint;
      dirty = true;
    },
    invalidate() {
      dirty = true;
    },
    showCameraLabel(text) {
      label = text;
      labelLeft = CAMERA_LABEL_S;
      dirty = true;
    },
    resize(width, height, pixelRatio) {
      cssWidth = Math.max(1, width);
      cssHeight = Math.max(1, height);
      const w = Math.max(2, Math.round(cssWidth * pixelRatio));
      const h = Math.max(2, Math.round(cssHeight * pixelRatio));
      if (w !== canvas.width || h !== canvas.height) {
        canvas.width = w;
        canvas.height = h;
        // Un canvas con otro tamaño necesita una textura nueva en la GPU.
        texture.dispose();
      }
      dirty = true;
    },
    fieldResize(W, H) {
      size.W = W;
      size.H = H;
      layout();
    },
    render(renderer, realDt) {
      if (label) {
        labelLeft -= realDt;
        if (labelLeft <= 0) {
          label = "";
          dirty = true;
        }
      }
      if (dirty) redraw();
      renderer.clearDepth();
      renderer.render(overlay, camera);
    },
    dispose() {
      texture.dispose();
      planeGeometry.dispose();
      (plane.material as MeshBasicMaterial).dispose();
    },
  };
}
