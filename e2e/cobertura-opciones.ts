// Spec 29: cobertura del humo en el navegador, solo para el panel de estado del
// README (no va a SonarCloud). Solo con `E2E_COBERTURA=1`: entonces la imagen
// `web` se construye con source maps y cada prueba del humo recoge la cobertura
// V8 de Chromium. Sin la variable, nada de esto hace nada.
import { writeFileSync } from "node:fs";
import type { CoverageReportOptions } from "monocart-coverage-reports";

export const COBERTURA = process.env.E2E_COBERTURA === "1";

export const CARPETA_COBERTURA = "e2e/resultados/cobertura";

/** Carpetas propias que cuentan; el resto (Next, React, three.js) no. */
const CARPETAS = ["app/", "components/", "lib/"];
const EXCLUIDOS = ["lib/supabase/database.types.ts"];

/** `turbopack:///[project]/components/x.tsx` → `components/x.tsx`. */
function rutaPropia(ruta: string): string {
  return ruta
    .replace(/^.*\[project\]\//, "")
    .replace(/^webpack:\/\/[^/]*\//, "")
    .replace(/^\.\//, "");
}

function esPropia(ruta: string): boolean {
  const propia = rutaPropia(ruta);
  return (
    !propia.includes("node_modules") &&
    CARPETAS.some((c) => propia.startsWith(c)) &&
    !EXCLUIDOS.includes(propia)
  );
}

type Metrica = { total: number; cubiertas: number; pct: number };

function metrica(m?: { total: number; covered: number }): Metrica | null {
  if (!m) return null;
  const pct = m.total > 0 ? Math.round((m.covered / m.total) * 1000) / 10 : 0;
  return { total: m.total, cubiertas: m.covered, pct };
}

export const OPCIONES_COBERTURA: CoverageReportOptions = {
  name: "Cobertura del humo (navegador)",
  outputDir: CARPETA_COBERTURA,
  reports: ["v8", "lcovonly"],
  lcov: true,
  // Solo los chunks de la app (no extensiones ni scripts en línea).
  entryFilter: (entry) => entry.url.includes("/_next/static/"),
  sourceFilter: esPropia,
  sourcePath: (ruta) => rutaPropia(ruta),
  onEnd: (resultado) => {
    if (!resultado) return;
    const s = resultado.summary;
    const resumen = {
      lineas: metrica(s.lines),
      funciones: metrica(s.functions),
      ramas: metrica(s.branches),
      sentencias: metrica(s.statements),
      archivos: resultado.files.length,
    };
    writeFileSync(
      `${CARPETA_COBERTURA}/resumen.json`,
      `${JSON.stringify(resumen, null, 2)}\n`,
    );
  },
};
