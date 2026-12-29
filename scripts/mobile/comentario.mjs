// Spec 33: junta los `puntuaciones.json` de los jobs de `mobile-android.yml` y
// escribe en stdout el Markdown del comentario del issue «Partidas Android
// (spec 33)». Node sin dependencias.
//
// Uso: node scripts/mobile/comentario.mjs <carpeta-artefactos> <url-run> <inicio-iso>
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const [carpeta = ".", urlRun = "", inicio = ""] = process.argv.slice(2);

const NOMBRES = {
  small_phone: "Small Phone",
  medium_phone: "Medium Phone",
  pixel_fold: "Pixel Fold",
  medium_tablet: "Medium Tablet",
};

/** Todos los `puntuaciones.json` bajo `dir`, a cualquier profundidad. */
function buscar(dir) {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return buscar(ruta);
    return nombre === "puntuaciones.json" ? [ruta] : [];
  });
}

function duracion(desdeIso) {
  const ms = Date.now() - Date.parse(desdeIso);
  if (!Number.isFinite(ms) || ms < 0) return "";
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
}

// Con `retries: 1` un escenario puede anotarse dos veces (intento fallido y
// reintento): en el archivo de cada job vale el último intento.
const porEscenario = new Map();
for (const ruta of buscar(carpeta)) {
  for (const p of JSON.parse(readFileSync(ruta, "utf8"))) {
    porEscenario.set(
      [p.perfil, p.orientacion, p.juego, p.modalidad].join("|"),
      p,
    );
  }
}
const partidas = [...porEscenario.values()];
partidas.sort(
  (a, b) =>
    a.perfil.localeCompare(b.perfil) ||
    a.orientacion.localeCompare(b.orientacion) ||
    a.juego.localeCompare(b.juego) ||
    a.modalidad.localeCompare(b.modalidad),
);

const fecha = new Date().toLocaleDateString("es-CL", {
  timeZone: "America/Santiago",
});
const tiempo = duracion(inicio);
const lineas = [
  `### Run ${fecha}${urlRun ? ` · [ver run](${urlRun})` : ""}`,
  "",
  ...(tiempo
    ? [`Tiempo del run hasta este comentario: **${tiempo}**.`, ""]
    : []),
];

if (partidas.length === 0) {
  lineas.push("- Ninguna partida llegó a anotarse (revisa el run).");
}
for (const p of partidas) {
  const juego = `${p.juego.toUpperCase()} ${p.modalidad === "2d" ? "2D" : "3D"}`;
  const donde = `${NOMBRES[p.perfil] ?? p.perfil} ${p.orientacion}`;
  lineas.push(
    p.guardada
      ? `- ${juego} · ${donde}: ¡logré ${p.puntos} puntos!`
      : `- ${juego} · ${donde}: sin puntuación (falló)`,
  );
}

process.stdout.write(`${lineas.join("\n")}\n`);
