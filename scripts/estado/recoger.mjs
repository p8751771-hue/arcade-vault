// Spec 29: lee los bloques del panel de estado (el sexto, errores, es del spec 30). Cada lector devuelve los
// datos del bloque o lanza un error; `main.mjs` decide qué hacer si falla.
// Sin dependencias: `fetch` nativo de Node y `unzip` del sistema.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Rutas absolutas: nada se busca en el PATH.
const PLAYWRIGHT = createRequire(import.meta.url).resolve(
  "@playwright/test/cli",
);
const UNZIP = "/usr/bin/unzip";

// Repositorio y servicios fijos: el panel es de este proyecto.
const REPO = "p8751771-hue/arcade-vault";
const GITHUB_API = "https://api.github.com";
const SONAR_URL = "https://sonarcloud.io";
// Con `ESTADO_SIN_SONAR=1`, SonarCloud «no responde»: prueba el sello
// «SIN CONEXIÓN» en local.
const SIN_SONAR = process.env.ESTADO_SIN_SONAR === "1";
const SONAR_PROYECTO = "p8751771-hue_arcade-vault";

async function github(ruta, { crudo = false } = {}) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("falta GITHUB_TOKEN");
  // Solo la API de GitHub (las descargas de artefactos también empiezan ahí).
  const url = new URL(ruta, GITHUB_API);
  if (url.origin !== GITHUB_API)
    throw new Error(`URL fuera de la API: ${url.origin}`);
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "arcade-vault-panel-estado",
    },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status} en ${ruta}`);
  return crudo ? Buffer.from(await res.arrayBuffer()) : res.json();
}

async function sonar(ruta) {
  if (SIN_SONAR) throw new Error("SonarCloud desactivado (ESTADO_SIN_SONAR=1)");
  const res = await fetch(`${SONAR_URL}${ruta}`, {
    headers: { "User-Agent": "arcade-vault-panel-estado" },
  });
  if (!res.ok) throw new Error(`SonarCloud ${res.status} en ${ruta}`);
  return res.json();
}

/** Tipo de un issue según sus etiquetas, con precedencia (spec 29). */
export function tipoDeIssue(etiquetas) {
  if (etiquetas.includes("sonarqube")) return "sonar";
  if (etiquetas.includes("bug")) return "defectos";
  if (etiquetas.includes("enhancement")) return "mejoras";
  return "otros";
}

export async function leerIssues() {
  const cuenta = { defectos: 0, mejoras: 0, sonar: 0, otros: 0 };
  for (let pagina = 1; pagina <= 10; pagina++) {
    const lote = await github(
      `/repos/${REPO}/issues?state=open&per_page=100&page=${pagina}`,
    );
    for (const issue of lote) {
      if (issue.pull_request) continue; // la API mezcla los PR
      cuenta[tipoDeIssue(issue.labels.map((l) => l.name))]++;
    }
    if (lote.length < 100) break;
  }
  return cuenta;
}

export async function leerSonar() {
  const estado = await sonar(
    `/api/qualitygates/project_status?projectKey=${SONAR_PROYECTO}`,
  );
  const medidas = await sonar(
    `/api/measures/component?component=${SONAR_PROYECTO}&metricKeys=bugs,vulnerabilities,code_smells,security_hotspots,duplicated_lines_density`,
  );
  const valor = (clave) =>
    Number(
      medidas.component.measures.find((m) => m.metric === clave)?.value ?? 0,
    );
  return {
    gate: estado.projectStatus.status,
    bugs: valor("bugs"),
    vulnerabilidades: valor("vulnerabilities"),
    codeSmells: valor("code_smells"),
    hotspots: valor("security_hotspots"),
    duplicacion: valor("duplicated_lines_density"),
  };
}

/** Pruebas que lista Playwright para un proyecto, sin ejecutarlas. */
function contarPruebas(proyecto) {
  try {
    const salida = execFileSync(
      process.execPath,
      [PLAYWRIGHT, "test", "--list", `--project=${proyecto}`],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
    const total = /Total: (\d+) tests?/.exec(salida);
    return total ? Number(total[1]) : null;
  } catch {
    return null;
  }
}

/** Último PR hacia `base` y la conclusión de sus checks `e2e` y `SonarCloud`. */
async function ultimoPr(base) {
  const [pr] = await github(
    `/repos/${REPO}/pulls?state=all&base=${base}&sort=updated&direction=desc&per_page=1`,
  );
  if (!pr) return null;
  const { check_runs: checks } = await github(
    `/repos/${REPO}/commits/${pr.head.sha}/check-runs?per_page=100`,
  );
  const conclusion = (nombre) => {
    const check = checks.find((c) => c.name === nombre);
    if (!check) return null;
    return check.conclusion ?? check.status; // en curso: queued / in_progress
  };
  return {
    pr: pr.number,
    e2e: conclusion("e2e"),
    sonar: conclusion("SonarCloud"),
    fecha: pr.updated_at,
  };
}

/** `resumen.json` del último `e2e` correcto de un PR a `base`, o null. */
/**
 * Rama destino del PR de una ejecución de `e2e`. GitHub vacía `pull_requests`
 * cuando el PR ya se mergeó, así que entonces se deduce del flujo del spec 27:
 * desde `qa` solo se abren PR a `main`; el resto va a `qa`.
 */
function baseDe(ejecucion) {
  return (
    ejecucion.pull_requests?.[0]?.base?.ref ??
    (ejecucion.head_branch === "qa" ? "main" : "qa")
  );
}

/** Número del PR de una ejecución, aunque el PR ya esté mergeado. */
async function prDe(ejecucion, base) {
  if (ejecucion.pull_requests?.[0]) return ejecucion.pull_requests[0].number;
  const dueno = REPO.split("/")[0];
  const cabeza = encodeURIComponent(`${dueno}:${ejecucion.head_branch}`);
  const prs = await github(
    `/repos/${REPO}/pulls?state=all&base=${base}&head=${cabeza}&per_page=20`,
  );
  return (
    prs.find((p) => p.head.sha === ejecucion.head_sha)?.number ??
    prs[0]?.number ??
    null
  );
}

async function coberturaDe(base, ejecuciones) {
  const ejecucion = ejecuciones.find((e) => baseDe(e) === base);
  if (!ejecucion) return null;
  const { artifacts } = await github(
    `/repos/${REPO}/actions/runs/${ejecucion.id}/artifacts`,
  );
  const artefacto = artifacts.find(
    (a) => a.name === "e2e-cobertura" && !a.expired,
  );
  if (!artefacto) return null;
  const zip = await github(artefacto.archive_download_url, { crudo: true });
  const carpeta = mkdtempSync(join(tmpdir(), "estado-cobertura-"));
  try {
    writeFileSync(join(carpeta, "c.zip"), zip);
    const resumen = JSON.parse(
      execFileSync(UNZIP, ["-p", join(carpeta, "c.zip"), "resumen.json"], {
        encoding: "utf8",
      }),
    );
    return {
      pr: await prDe(ejecucion, base),
      fecha: ejecucion.updated_at,
      lineas: resumen.lineas?.pct ?? null,
      funciones: resumen.funciones?.pct ?? null,
      ramas: resumen.ramas?.pct ?? null,
    };
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

export async function leerPruebas() {
  const { workflow_runs: ejecuciones } = await github(
    `/repos/${REPO}/actions/workflows/e2e.yml/runs?status=success&event=pull_request&per_page=50`,
  );
  return {
    cobertura: {
      main: await coberturaDe("main", ejecuciones),
      qa: await coberturaDe("qa", ejecuciones),
    },
    escenariosHumo: contarPruebas("humo"),
    juegosPixel: contarPruebas("pixel"),
    ci: { qa: await ultimoPr("qa"), main: await ultimoPr("main") },
  };
}

const ESTADOS = ["Implementado", "Aprobado", "Borrador"];

export function leerSpecs() {
  const cuenta = { Implementado: 0, Aprobado: 0, Borrador: 0, otros: 0 };
  const pendientes = [];
  const archivos = readdirSync("specs")
    .filter((f) => /^\d{2}-.+\.md$/.test(f))
    .sort();
  for (const archivo of archivos) {
    const texto = readFileSync(join("specs", archivo), "utf8");
    const estado = /^> \*\*Estado:\*\*\s*([^\s.(]+)/m.exec(texto)?.[1] ?? "";
    cuenta[ESTADOS.includes(estado) ? estado : "otros"]++;
    if (estado !== "Implementado")
      pendientes.push(archivo.replace(/\.md$/, ""));
  }
  return { ...cuenta, pendientes };
}

export function leerRendimiento() {
  const carpeta = "specs/perf/informes";
  const informes = readdirSync(carpeta)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .map((f) => {
      const datos = JSON.parse(readFileSync(join(carpeta, f), "utf8"));
      if (
        !datos.fecha ||
        !datos.medicion ||
        typeof datos.contenedor !== "object"
      )
        throw new Error(`${f}: formato no válido`);
      return datos;
    });
  return { informes };
}

/**
 * Spec 30: errores de rendimiento por juego, de los registros versionados
 * `specs/perf/juegos/<id>/<fecha>.json` que deja cada `@perf-juego`. Por juego,
 * el último registro (cuadros largos y LoAF sumados en todas sus variantes, el
 * peor segundo de las variantes 2D y el número de errores) y la evolución de
 * los cuadros largos por fecha.
 */
/** Orden por texto explícito (fechas ISO e ids), no el implícito de `sort()`. */
const porTexto = (a, b) => a.localeCompare(b);

export function leerErrores() {
  const carpeta = "specs/perf/juegos";
  if (!existsSync(carpeta)) return { juegos: {}, evolucion: [] };
  const porFecha = new Map();
  const juegos = {};
  for (const id of readdirSync(carpeta).sort(porTexto)) {
    if (!/^[a-z0-9-]+$/.test(id)) continue;
    const registros = readdirSync(join(carpeta, id))
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .sort(porTexto)
      .map((f) => resumirRegistro(id, f, join(carpeta, id, f)));
    for (const r of registros) {
      if (!porFecha.has(r.fecha)) porFecha.set(r.fecha, {});
      porFecha.get(r.fecha)[id] = r.cuadrosLargos;
    }
    if (registros.length) juegos[id] = registros.at(-1);
  }
  const evolucion = [...porFecha.keys()]
    .sort(porTexto)
    .map((fecha) => ({ fecha, juegos: porFecha.get(fecha) }));
  return { juegos, evolucion };
}

function resumirRegistro(id, archivo, ruta) {
  const r = JSON.parse(readFileSync(ruta, "utf8"));
  if (r.juego !== id || !r.fecha || !Array.isArray(r.errores))
    throw new Error(`${id}/${archivo}: formato no válido`);
  const variantes = Object.entries(r.variantes ?? {});
  const suma = (valor) =>
    variantes.reduce((total, [, v]) => total + (valor(v) ?? 0), 0);
  const peores = variantes
    .filter(
      ([nombre, v]) => nombre !== "3d" && typeof v?.peorSegundo === "number",
    )
    .map(([, v]) => v.peorSegundo);
  return {
    fecha: r.fecha,
    cuadrosLargos: suma((v) => v?.cuadrosLargos),
    loafMs: Math.round(suma((v) => v?.loaf?.ms)),
    peorSegundo: peores.length ? Math.min(...peores) : null,
    errores: r.errores.length,
  };
}
