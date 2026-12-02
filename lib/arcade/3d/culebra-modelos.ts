// Modelos low-poly de CULEBRA 3D (spec 18), construidos en código: sin
// archivos externos. Origen de cada modelo: centro de su casilla, en el suelo;
// "frente" = +x local; z hacia arriba; 1 unidad = 1 px lógico. Las geometrías
// solo llevan posiciones: el material por caras del kit calcula la normal de
// cada cara con derivadas.
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  EdgesGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  OctahedronGeometry,
  Shape,
  SphereGeometry,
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

// ---------------------------------------------------------------- comidas

/** "partida": caras planas en "claro" y laterales en "oscuro" (la sandía). */
export type FoodTone = "claro" | "oscuro" | "partida";

export interface FoodPart {
  geometry: BufferGeometry;
  tone: FoodTone;
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

function sphere(
  radius: number,
  sides: number,
  rings: number,
  squash: number,
  x: number,
  y: number,
  zCenter: number,
): BufferGeometry {
  const g = new SphereGeometry(radius, sides, rings);
  g.rotateX(Math.PI / 2);
  g.scale(1, 1, squash);
  g.translate(x, y, zCenter);
  return g;
}

/** Hoja u hojita: cono de 4 lados que apunta hacia `angle` y sube `tilt`. */
function leaf(
  radius: number,
  length: number,
  angle: number,
  tilt: number,
  x: number,
  y: number,
  z: number,
): BufferGeometry {
  const g = new ConeGeometry(radius, length, 4, 1);
  g.translate(0, length / 2, 0); // la base en el origen
  g.rotateZ(-Math.PI / 2); // la punta hacia +x
  g.rotateY(-tilt);
  g.rotateZ(angle);
  g.translate(x, y, z);
  return g;
}

function arc(
  count: number,
  from: number,
  to: number,
  radius: number,
  cz: number,
): Vector3[] {
  const points: Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * i) / (count - 1);
    points.push(v(0, Math.cos(a) * radius, cz + Math.sin(a) * radius));
  }
  return points;
}

function star(): BufferGeometry {
  const ring: Vector3[] = [];
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 4.5 : 10;
    ring.push(v(0, Math.cos(a) * r, 10 + Math.sin(a) * r));
  }
  const front = v(3, 0, 10);
  const back = v(-3, 0, 10);
  const out: number[] = [];
  const tri = (p: Vector3, q: Vector3, r: Vector3) =>
    out.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  for (let k = 0; k < 10; k++) {
    const a = ring[k];
    const b = ring[(k + 1) % 10];
    tri(front, a, b);
    tri(back, b, a);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(out, 3));
  return g;
}

/** Gajo de sandía de pie: semicírculo de 7 tramos extruido 6 a lo largo de x. */
function watermelon(): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(10, 0);
  for (let i = 1; i <= 7; i++) {
    const a = (i * Math.PI) / 7;
    shape.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
  }
  shape.closePath();
  const g = new ExtrudeGeometry(shape, { depth: 6, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // (sx, sy, d) → (sx, −d, sy)
  g.rotateZ(Math.PI / 2); // → (d, sx, sy)
  g.translate(-3, 0, 0);
  g.scale(1, 1, 1.2);
  return g; // conserva los grupos: 0 = caras, 1 = laterales
}

/** Modelos de las 10 comidas, por `FoodType.id`. Alto desde z = 0. */
export const FOOD_MODELS: Readonly<Record<string, () => FoodPart[]>> = {
  manzana: () => [
    {
      geometry: merge([
        sphere(9, 8, 6, 0.85, 0, 0, 7.65),
        tube([v(0, 0, 14), v(0.6, 0, 17.5)], [1, 1], 4),
        leaf(2.2, 6, 0, 0.6, 0.8, 0, 15.5),
      ]),
      tone: "claro",
    },
  ],
  cereza: () => [
    {
      geometry: merge([
        sphere(5, 6, 4, 1, 0, -5, 5),
        sphere(5, 6, 4, 1, 0, 5, 5),
        tube([v(0, -5, 9.5), v(0, 0, 19)], [0.8, 0.8], 4),
        tube([v(0, 5, 9.5), v(0, 0, 19)], [0.8, 0.8], 4),
      ]),
      tone: "claro",
    },
  ],
  uvas: () => {
    const grapes: BufferGeometry[] = [];
    for (const [y, z] of [
      [-5, 15],
      [0, 15],
      [5, 15],
      [-2.5, 9.5],
      [2.5, 9.5],
      [0, 4],
    ]) {
      const g = new OctahedronGeometry(4, 0);
      g.translate(0, y, z);
      grapes.push(g);
    }
    grapes.push(tube([v(0, 0, 18.5), v(0, 0.6, 21)], [0.8, 0.8], 4));
    return [{ geometry: merge(grapes), tone: "claro" }];
  },
  platano: () => [
    {
      geometry: tube(
        arc(7, (200 * Math.PI) / 180, (340 * Math.PI) / 180, 11.7, 15.7),
        [0.6, 2.5, 3.6, 4, 3.6, 2.5, 0.6],
        5,
      ),
      tone: "claro",
    },
  ],
  fresa: () => {
    const body = new ConeGeometry(9, 13, 8, 1);
    body.rotateX(-Math.PI / 2); // la punta hacia −z
    body.translate(0, 0, 6.5);
    const parts: BufferGeometry[] = [body];
    for (let k = 0; k < 5; k++) {
      const a = (k * 2 * Math.PI) / 5;
      parts.push(leaf(2.2, 5, a, 0.5, Math.cos(a) * 3, Math.sin(a) * 3, 13.2));
    }
    return [{ geometry: merge(parts), tone: "claro" }];
  },
  sandia: () => [
    { geometry: watermelon(), tone: "partida" },
    {
      geometry: merge([
        box(7, 1.5, 2, 0, -4, 3.5),
        box(7, 1.5, 2, 0, 0, 5),
        box(7, 1.5, 2, 0, 4, 3.5),
      ]),
      tone: "oscuro",
    },
  ],
  estrella: () => [{ geometry: star(), tone: "claro" }],
  hongo: () => {
    const cap = new SphereGeometry(10, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2);
    cap.rotateX(Math.PI / 2);
    cap.scale(1, 1, 0.7);
    cap.translate(0, 0, 8);
    return [
      { geometry: clean(cap), tone: "oscuro" },
      { geometry: clean(prism(4, 8, 8)), tone: "claro" },
    ];
  },
  chile: () => [
    {
      geometry: tube(
        [v(0, -9, 4.5), v(0, -4, 4), v(0, 1, 4.5), v(0, 6, 6.5), v(0, 9.5, 11)],
        [4, 3.4, 2.5, 1.4, 0.4],
        5,
      ),
      tone: "oscuro",
    },
    {
      geometry: tube([v(0, -9, 4.5), v(0, -11.5, 7)], [1, 1], 4),
      tone: "claro",
    },
  ],
  calavera: () => [
    {
      geometry: merge([sphere(8, 8, 6, 0.78, 0, 0, 9), box(8, 10, 4, 3, 0, 0)]),
      tone: "oscuro",
    },
    {
      geometry: merge([box(2, 4, 4, 7.2, -3, 8), box(2, 4, 4, 7.2, 3, 8)]),
      tone: "claro",
    },
  ],
};

/** Peana de las comidas que restan: caja 18 × 18 × 3. */
export function pedestalGeometry(): BufferGeometry {
  return clean(box(18, 18, 3));
}

/** Sombra de las que suman: octógono plano de radio 9. */
export function shadowGeometry(): BufferGeometry {
  const g = new CircleGeometry(9, 8);
  g.rotateZ(Math.PI / 8);
  return clean(g);
}

// ---------------------------------------------------------------- escenario
// Coordenadas de la escena (y hacia arriba, campo de 480 × 480): el norte del
// recinto es y = 480. Todo es decorado: la rebaja (3) lo quita.

export const TOWER = { radius: 22, height: 72 };
/** Centros de las torres en la escena: NO, NE, SO, SE. */
export const TOWER_CENTERS: readonly (readonly [number, number])[] = [
  [-24, 504],
  [504, 504],
  [-24, -24],
  [504, -24],
];

export function towersGeometry(): BufferGeometry {
  return merge(
    TOWER_CENTERS.map(([x, y]) => {
      const g = prism(TOWER.radius, TOWER.height, 8);
      g.rotateZ(Math.PI / 8);
      g.translate(x, y, 0);
      return g;
    }),
  );
}

/** Remates distintos para orientarse: pirámide, cono, escalones y almenas. */
export function towerCapsGeometry(): BufferGeometry {
  const top = TOWER.height;
  const [no, ne, so, se] = TOWER_CENTERS;
  const pyramid = prism(30, 40, 4, 0);
  pyramid.rotateZ(Math.PI / 4);
  pyramid.translate(no[0], no[1], top);
  const cone = prism(28, 48, 8, 0);
  cone.translate(ne[0], ne[1], top);
  const step1 = prism(26, 10, 8);
  step1.translate(so[0], so[1], top);
  const step2 = prism(16, 14, 8);
  step2.translate(so[0], so[1], top + 10);
  const parts = [pyramid, cone, step1, step2];
  for (const [dx, dy] of [
    [-12, -12],
    [12, -12],
    [-12, 12],
    [12, 12],
  ])
    parts.push(box(10, 10, 12, se[0] + dx, se[1] + dy, top));
  return merge(parts);
}

/** Almenas de 24 × 12 × 8 sobre el muro (z 32–40), una cada 48. */
export function battlementsGeometry(W: number, H: number): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const t = 12;
  for (let i = 0; i < 10; i++) {
    const c = 24 + i * 48;
    parts.push(
      box(24, t, 8, c, H + t / 2, 32),
      box(24, t, 8, c, -t / 2, 32),
      box(t, 24, 8, -t / 2, c, 32),
      box(t, 24, 8, W + t / 2, c, 32),
    );
  }
  return merge(parts);
}

/** Plaza del monumento: octógono plano de radio 200 (cara plana al sur). */
export function plazaGeometry(): BufferGeometry {
  const g = new CircleGeometry(200, 8);
  g.rotateZ(Math.PI / 8);
  return clean(g);
}

/**
 * 20 árboles (tronco de 4 lados + copa de 6) a 420–700 del centro del campo,
 * fuera del sector norte ±30° (el del monumento), en posiciones fijas.
 */
export function treesGeometry(cx: number, cy: number): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 20; i++) {
    const angle = ((120 + (i + 0.5) * 15) * Math.PI) / 180;
    const radius = 420 + ((i * 137) % 281);
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const trunk = prism(4, 16, 4);
    trunk.translate(x, y, 0);
    const crown = prism(16, 40, 6, 0);
    crown.rotateZ(i * 0.7);
    crown.translate(x, y, 16);
    parts.push(trunk, crown);
  }
  return merge(parts);
}
