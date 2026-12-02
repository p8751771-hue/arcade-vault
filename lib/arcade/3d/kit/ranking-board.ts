// Monumento del ranking (spec 16): peana octogonal de dos escalones, monolito
// con la cara frontal plana y remate en punta facetada, y una placa con el top
// del juego en Press Start 2P. Cada juego lo coloca fuera del campo. La placa
// solo se redibuja al llamar a `setRanking`; nunca muestra datos de reserva.
import {
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Shape,
  type WebGLRenderer,
} from "three";
import { formatScore } from "@/lib/scores";
import type { RankingState } from "../types";
import type { RankingPose } from "./cameras";
import type { EdgeKit } from "./edges";
import { createFacetMaterial } from "./facet-material";
import { css } from "./palette";

export interface RankingAnchor {
  /** Posición lógica (y hacia abajo); fuera del campo. */
  x: number;
  y: number;
  /** Hacia dónde mira la placa, en grados lógicos (0 = derecha, 90 = abajo). */
  facingDeg: number;
}

export const BASE_SIZE = { w: 300, d: 80, h: 24 };
export const MONOLITH_SIZE = { w: 240, h: 340, d: 40 };
export const PLATE_SIZE = { w: 216, h: 288 };
const TEXTURE = { w: 480, h: 640 };
const RECT_HEIGHT = 300; // parte recta del monolito; el resto es la punta
const PLATE_CENTER_Z = BASE_SIZE.h + RECT_HEIGHT / 2;
const POSE_DISTANCE = 440;

export interface RankingBoard {
  readonly root: Group;
  setRanking(state: RankingState): void;
  /** Pose de frente a la placa, en coordenadas de la escena (para `rankingPose`). */
  pose(): RankingPose;
  /** El campo lógico cambió: la `y` lógica se mide desde el borde de arriba. */
  fieldResize(H: number): void;
  dispose(): void;
}

export function createRankingBoard(
  ctx: { font: string; gameTitle: string; field: { readonly H: number } },
  anchor: RankingAnchor,
  edges: EdgeKit,
  renderer: WebGLRenderer,
): RankingBoard {
  const root = new Group();

  // Peana: dos prismas octogonales, el de arriba más pequeño.
  const dark = createFacetMaterial("oscuro");
  const steps = [
    { w: BASE_SIZE.w, d: BASE_SIZE.d, z: 0 },
    { w: BASE_SIZE.w - 40, d: BASE_SIZE.d - 16, z: BASE_SIZE.h / 2 },
  ];
  for (const step of steps) {
    const geometry = new CylinderGeometry(0.5, 0.5, BASE_SIZE.h / 2, 8, 1);
    geometry.rotateX(Math.PI / 2);
    geometry.rotateZ(Math.PI / 8); // una cara plana de frente
    geometry.scale(step.w, step.d, 1);
    geometry.translate(0, 0, step.z + BASE_SIZE.h / 4);
    const mesh = new Mesh(geometry, dark);
    mesh.add(edges.create(geometry));
    root.add(mesh);
  }

  // Monolito: perfil de la cara frontal (rectángulo con punta) extruido.
  const { w, h, d } = MONOLITH_SIZE;
  const shape = new Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, RECT_HEIGHT);
  shape.lineTo(0, h);
  shape.lineTo(-w / 2, RECT_HEIGHT);
  shape.closePath();
  const monolithGeometry = new ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: false,
  });
  monolithGeometry.rotateX(Math.PI / 2); // altura → z; fondo → -y
  monolithGeometry.translate(0, d / 2, BASE_SIZE.h);
  const monolith = new Mesh(monolithGeometry, createFacetMaterial("claro"));
  monolith.add(edges.create(monolithGeometry));
  root.add(monolith);

  // Placa frontal (mira hacia +y local) con la textura del top.
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE.w;
  canvas.height = TEXTURE.h;
  const paint = canvas.getContext("2d");
  if (!paint) throw new Error("No se pudo crear el contexto 2D de la placa.");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const plateGeometry = new PlaneGeometry(PLATE_SIZE.w, PLATE_SIZE.h);
  plateGeometry.rotateX(Math.PI / 2);
  plateGeometry.rotateZ(Math.PI);
  plateGeometry.translate(0, d / 2 + 0.6, PLATE_CENTER_Z);
  const plate = new Mesh(
    plateGeometry,
    new MeshBasicMaterial({ map: texture }),
  );
  plate.add(edges.create(plateGeometry));
  root.add(plate);

  // Orientación: la +y local apunta hacia `facingDeg` (en sentido lógico).
  const f = (anchor.facingDeg * Math.PI) / 180;
  const fx = Math.cos(f);
  const fy = -Math.sin(f); // en la escena la y va hacia arriba
  root.rotation.z = Math.atan2(-fx, fy);
  let fieldH = ctx.field.H;
  const place = () => root.position.set(anchor.x, fieldH - anchor.y, 0);
  place();

  const draw = (state: RankingState) => {
    const g = paint;
    g.fillStyle = css("surf");
    g.fillRect(0, 0, TEXTURE.w, TEXTURE.h);
    g.fillStyle = css("ink");
    g.textBaseline = "top";
    g.textAlign = "center";
    g.font = `22px ${ctx.font}`;
    if (state.subtitle) {
      // Spec 19: el título y, debajo, la modalidad del top.
      g.fillText(ctx.gameTitle.toUpperCase().slice(0, 18), TEXTURE.w / 2, 14);
      g.font = `13px ${ctx.font}`;
      g.fillText(state.subtitle.toUpperCase().slice(0, 30), TEXTURE.w / 2, 46);
    } else
      g.fillText(ctx.gameTitle.toUpperCase().slice(0, 18), TEXTURE.w / 2, 28);
    g.fillRect(24, 70, TEXTURE.w - 48, 4);
    if (state.status !== "ok" || state.rows.length === 0) {
      const text =
        state.status === "loading"
          ? "CARGANDO"
          : state.status === "error"
            ? "NO SE PUDO CARGAR"
            : "SIN PUNTUACIONES";
      g.font = `18px ${ctx.font}`;
      g.fillText(text, TEXTURE.w / 2, TEXTURE.h / 2 - 9);
    } else {
      g.font = `16px ${ctx.font}`;
      const rowH = 46;
      state.rows.slice(0, 11).forEach((row, i) => {
        // La fila 11 ("TU PUNTUACIÓN") va separada del top.
        const y = 96 + i * rowH + (row.pos === 0 ? 10 : 0);
        if (row.highlight) {
          g.fillStyle = css("ink");
          g.fillRect(16, y - 12, TEXTURE.w - 32, 40);
          g.fillStyle = css("surf");
        } else g.fillStyle = css("ink");
        g.textAlign = "left";
        const label =
          row.pos === 0
            ? "TU PUNTUACIÓN"
            : `${String(row.pos).padStart(2, " ")} ${row.name}`;
        g.fillText(label, 28, y);
        g.textAlign = "right";
        g.fillText(formatScore(row.score), TEXTURE.w - 28, y);
      });
    }
    texture.needsUpdate = true;
  };
  draw({ status: "loading" });

  return {
    root,
    setRanking: draw,
    pose() {
      const cx = root.position.x;
      const cy = root.position.y;
      return {
        x: cx + fx * POSE_DISTANCE,
        y: cy + fy * POSE_DISTANCE,
        z: PLATE_CENTER_Z,
        lookX: cx,
        lookY: cy,
        lookZ: PLATE_CENTER_Z,
      };
    },
    fieldResize(H) {
      fieldH = H;
      place();
    },
    dispose() {
      texture.dispose();
    },
  };
}
