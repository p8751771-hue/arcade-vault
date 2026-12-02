// Modelos low-poly de CULEBRA 3D (spec 18), construidos en código: sin
// archivos externos. Origen de cada modelo: centro de su casilla, en el suelo;
// "frente" = +x local; z hacia arriba; 1 unidad = 1 px lógico. Las geometrías
// solo llevan posiciones: el material por caras del kit calcula la normal de
// cada cara con derivadas.
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  EdgesGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Shape,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Solo posiciones y sin índice, para poder fusionar geometrías distintas. */
export function clean(geometry: BufferGeometry): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  for (const name of Object.keys(flat.attributes))
    if (name !== "position") flat.deleteAttribute(name);
  flat.clearGroups();
  return flat;
}

/** Fusiona geometrías (las libera) en una sola de solo posiciones. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts.map(clean), false);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error("No se pudieron fusionar las geometrías.");
  return merged;
}

/** Prisma de `sides` lados con el eje en z, de z = 0 a `height`. */
export function prism(
  radius: number,
  height: number,
  sides: number,
  topRadius = radius,
): BufferGeometry {
  const g = new CylinderGeometry(topRadius, radius, height, sides, 1);
  g.rotateX(Math.PI / 2); // eje y → z
  g.translate(0, 0, height / 2);
  return g;
}

/** Caja con su base en z = `z0`. */
export function box(
  w: number,
  d: number,
  h: number,
  x = 0,
  y = 0,
  z0 = 0,
): BufferGeometry {
  const g = new BoxGeometry(w, d, h);
  g.translate(x, y, z0 + h / 2);
  return g;
}

/** Perfil (x, z) extruido `depth` a lo ancho (y), centrado en y = 0. */
export function extrudeProfile(
  points: readonly (readonly [number, number])[],
  depth: number,
): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++)
    shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // (sx, sy, d) → (sx, −d, sy)
  g.translate(0, depth / 2, 0);
  return g;
}

/**
 * Tubo facetado que pasa por `points` con un radio por punto y `sides` lados;
 * tapa los extremos con radio > 0. Para rabitos, plátano y chile.
 */
export function tube(
  points: readonly Vector3[],
  radii: readonly number[],
  sides: number,
): BufferGeometry {
  const rings: Vector3[][] = [];
  const t = new Vector3();
  const b1 = new Vector3();
  const b2 = new Vector3();
  const axis = new Vector3();
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    t.subVectors(b, a).normalize();
    axis.set(Math.abs(t.x) < 0.9 ? 1 : 0, Math.abs(t.x) < 0.9 ? 0 : 1, 0);
    b1.crossVectors(t, axis).normalize();
    b2.crossVectors(t, b1).normalize();
    const ring: Vector3[] = [];
    for (let k = 0; k < sides; k++) {
      const angle = (k / sides) * Math.PI * 2;
      ring.push(
        new Vector3()
          .copy(points[i])
          .addScaledVector(b1, Math.cos(angle) * radii[i])
          .addScaledVector(b2, Math.sin(angle) * radii[i]),
      );
    }
    rings.push(ring);
  }
  const out: number[] = [];
  const tri = (p: Vector3, q: Vector3, r: Vector3) =>
    out.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides;
      tri(rings[i][k], rings[i + 1][k], rings[i + 1][k2]);
      tri(rings[i][k], rings[i + 1][k2], rings[i][k2]);
    }
  const cap = (index: number) => {
    if (radii[index] <= 0) return;
    for (let k = 1; k < sides - 1; k++)
      tri(rings[index][0], rings[index][k], rings[index][k + 1]);
  };
  cap(0);
  cap(rings.length - 1);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(out, 3));
  return g;
}

// ---------------------------------------------------------------- culebra

/** Cuña de la cabeza: perfil de 5 lados (atrás 20, hocico 10), 22 × 22 × 20. */
export function headGeometry(): BufferGeometry {
  return extrudeProfile(
    [
      [-11, 0],
      [11, 0],
      [11, 10],
      [0, 20],
      [-11, 20],
    ],
    22,
  );
}

/** Los dos ojos (cajas 4 × 4 × 3) sobre la parte plana de la cabeza. */
export function eyesGeometry(): BufferGeometry {
  return merge([box(4, 4, 3, -5, 5, 20), box(4, 4, 3, -5, -5, 20)]);
}

/** Bloque del cuerpo: prisma de 8 lados de 20 entre caras planas y 14 de alto. */
export const BODY_HEIGHT = 14;
export function bodyGeometry(): BufferGeometry {
  const g = prism(10 / Math.cos(Math.PI / 8), BODY_HEIGHT, 8);
  g.rotateZ(Math.PI / 8); // caras planas alineadas con los ejes
  return clean(g);
}

/** Aristas del bloque del cuerpo (24 segmentos) para el búfer dinámico. */
export function bodyEdgeTemplate(body: BufferGeometry): Float32Array {
  const edges = new EdgesGeometry(body, 20);
  const array = Float32Array.from(edges.getAttribute("position").array);
  edges.dispose();
  return array;
}

/** Cola: cuña baja de 12 junto al cuerpo a 4 en la punta (+x), 20 × 18 × 12. */
export function tailGeometry(): BufferGeometry {
  return extrudeProfile(
    [
      [-10, 0],
      [10, 0],
      [10, 4],
      [-10, 12],
    ],
    18,
  );
}
