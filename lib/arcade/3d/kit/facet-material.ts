// Material por caras (spec 16): un `MeshBasicMaterial` cuyo fragmento calcula
// la normal de la cara con derivadas (cara plana siempre, sin normales en la
// geometría) y la compara con una luz fija. El color sale ya cuantizado a uno
// de tres tonos de la paleta, así ninguna cara sale de ella aunque el objeto
// gire. Sin luces de three.js, sin `emissive` y sin niebla.
import {
  Color,
  DoubleSide,
  MeshBasicMaterial,
  Vector3,
  type Plane,
} from "three";
import { PALETTE_3D } from "./palette";

export type FacetTone = "claro" | "oscuro";

/** Luz fija en el mundo (eje z hacia arriba). */
const LIGHT = new Vector3(-0.35, 0.45, 0.82).normalize();

/** Umbrales de `dot(n, L)` y tonos de cada banda, de la más iluminada a la menos. */
const BANDS: Record<FacetTone, readonly [number, number, number]> = {
  claro: [PALETTE_3D.surf, PALETTE_3D.bg, PALETTE_3D.line],
  oscuro: [PALETTE_3D.line, PALETTE_3D.ink2, PALETTE_3D.ink],
};
export const FACET_HIGH = 0.75;
export const FACET_MID = 0.35;

export function createFacetMaterial(
  tone: FacetTone,
  clip?: Plane[],
): MeshBasicMaterial {
  const [hi, mid, lo] = BANDS[tone];
  const material = new MeshBasicMaterial({ color: PALETTE_3D.ink });
  // Las figuras pueden verse por dentro (primera persona): ambas caras.
  material.side = DoubleSide;
  if (clip) material.clippingPlanes = clip;
  const uniforms = {
    uFacetHi: { value: new Color(hi) },
    uFacetMid: { value: new Color(mid) },
    uFacetLo: { value: new Color(lo) },
    uFacetLight: { value: LIGHT },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vFacetView;\nvoid main() {")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n\tvFacetView = mvPosition.xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "uniform vec3 diffuse;",
        [
          "uniform vec3 diffuse;",
          "uniform vec3 uFacetHi;",
          "uniform vec3 uFacetMid;",
          "uniform vec3 uFacetLo;",
          "uniform vec3 uFacetLight;",
          "varying vec3 vFacetView;",
        ].join("\n"),
      )
      .replace(
        "vec4 diffuseColor = vec4( diffuse, opacity );",
        [
          // Normal de la cara en el espacio de la vista, hacia la cámara.
          "vec3 facetN = normalize( cross( dFdx( vFacetView ), dFdy( vFacetView ) ) );",
          // A espacio del mundo: la vista es ortonormal, su inversa es la traspuesta.
          "vec3 facetW = normalize( ( vec4( facetN, 0.0 ) * viewMatrix ).xyz );",
          "float facetD = dot( facetW, uFacetLight );",
          `vec3 facetC = facetD >= ${FACET_HIGH.toFixed(2)} ? uFacetHi : ( facetD >= ${FACET_MID.toFixed(2)} ? uFacetMid : uFacetLo );`,
          "vec4 diffuseColor = vec4( facetC, opacity );",
        ].join("\n\t"),
      );
  };
  // Mismo programa para todos los materiales por caras (los tonos son uniformes).
  material.customProgramCacheKey = () => "facet-v1";
  return material;
}
