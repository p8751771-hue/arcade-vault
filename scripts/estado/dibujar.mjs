// Spec 29: dibuja los cinco SVG del panel de estado con la paleta del spec 04.
// La paleta no tiene tonos de color (verde apagado y negro), así que cada serie
// se distingue además por la trama o el trazo y la forma del marcador, y
// siempre hay leyenda o etiqueta directa: la identidad nunca va solo en el tono.
// Fondo opaco, para verse igual con el tema claro y el oscuro de GitHub.

const BG = "#748c7d"; // crt-bg
const SUPERFICIE = "#8aa293"; // crt-surface
const POZO = "#6e8677"; // crt-well
const LINEA = "#2f3b34"; // crt-line
const TINTA = "#000000"; // crt-ink
const TINTA_2 = "#0e1511"; // crt-ink-2
const FUENTE = `'Courier Prime', 'Courier New', monospace`;

const ANCHO = 840;

// ── utilidades ──────────────────────────────────────────────────────────────

function esc(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Número en español: coma decimal, como mucho un decimal. */
export function num(n, decimales = 1) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return Number(n).toLocaleString("es-ES", {
    maximumFractionDigits: decimales,
    useGrouping: Math.abs(n) >= 10000,
  });
}

/** `2026-12-10T09:12:40Z` → `10/12/2026 09:12 UTC`. */
export function fecha(iso, { hora = true } = {}) {
  if (!iso) return "—";
  const d = new Date(iso);
  const dos = (n) => String(n).padStart(2, "0");
  const dia = `${dos(d.getUTCDate())}/${dos(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  return hora
    ? `${dia} ${dos(d.getUTCHours())}:${dos(d.getUTCMinutes())} UTC`
    : dia;
}

function texto(
  x,
  y,
  contenido,
  { tam = 13, peso = "normal", ancla = "start", color = TINTA } = {},
) {
  return `<text x="${x}" y="${y}" font-family="${FUENTE}" font-size="${tam}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}">${esc(contenido)}</text>`;
}

// Tramas: rayado a 45°, punteado y rayado a 135°, siempre en tinta.
const DEFS = `<defs>
  <pattern id="rayado" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${SUPERFICIE}"/><rect width="2" height="6" fill="${TINTA}"/></pattern>
  <pattern id="punteado" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${SUPERFICIE}"/><rect x="1" y="1" width="2" height="2" fill="${TINTA}"/></pattern>
  <pattern id="rayado2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(135)"><rect width="6" height="6" fill="${POZO}"/><rect width="2" height="6" fill="${LINEA}"/></pattern>
</defs>`;

/** Relleno de barras por serie: negro liso, rayado, punteado, gris rayado. */
const RELLENOS = [TINTA, "url(#rayado)", "url(#punteado)", "url(#rayado2)"];

/** Trazo de líneas por serie: liso, discontinuo, punteado, línea y otra vez. */
const TRAZOS = [
  { color: TINTA, guiones: "" },
  { color: TINTA, guiones: "7 4" },
  { color: TINTA, guiones: "2 3" },
  { color: LINEA, guiones: "" },
  { color: LINEA, guiones: "7 4" },
];

function marcador(forma, x, y) {
  const anillo = `stroke="${SUPERFICIE}" stroke-width="2"`;
  switch (forma % 5) {
    case 0:
      return `<circle cx="${x}" cy="${y}" r="4.5" fill="${TINTA}" ${anillo}/>`;
    case 1:
      return `<rect x="${x - 4.5}" y="${y - 4.5}" width="9" height="9" fill="${TINTA}" ${anillo}/>`;
    case 2:
      return `<path d="M${x} ${y - 5.5}L${x + 5.5} ${y + 4.5}H${x - 5.5}Z" fill="${TINTA}" ${anillo}/>`;
    case 3:
      return `<path d="M${x} ${y - 5.5}L${x + 5.5} ${y}L${x} ${y + 5.5}L${x - 5.5} ${y}Z" fill="${SUPERFICIE}" stroke="${TINTA}" stroke-width="2"/>`;
    default:
      return `<circle cx="${x}" cy="${y}" r="4.5" fill="${SUPERFICIE}" stroke="${TINTA}" stroke-width="2"/>`;
  }
}

/** Panel con su título, el sello de estado y el pie con la fecha. */
function panel({ titulo, alto, bloque, cuerpo, resumen, pie }) {
  let sello = "";
  if (!bloque || bloque.leido === null || bloque.leido === undefined) {
    sello = "SIN DATOS";
  } else if (bloque.error) {
    sello = `SIN CONEXIÓN · DATO DEL ${fecha(bloque.leido, { hora: false })}`;
  }
  const anchoSello = sello.length * 7.8 + 20;
  const selloSvg = sello
    ? `<rect x="${ANCHO - 16 - anchoSello}" y="14" width="${anchoSello}" height="24" fill="${TINTA}"/>${texto(ANCHO - 26, 31, sello, { tam: 12, peso: "bold", ancla: "end", color: SUPERFICIE })}`
    : "";
  const vacio =
    sello === "SIN DATOS"
      ? texto(ANCHO / 2, alto / 2 + 10, "SIN DATOS", {
          tam: 20,
          peso: "bold",
          ancla: "middle",
          color: TINTA_2,
        })
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${alto}" viewBox="0 0 ${ANCHO} ${alto}" role="img" aria-labelledby="t d">
<title id="t">${esc(titulo)}</title>
<desc id="d">${esc(resumen)}</desc>
${DEFS}
<rect width="${ANCHO}" height="${alto}" fill="${BG}"/>
<rect x="4" y="4" width="${ANCHO - 8}" height="${alto - 8}" fill="${SUPERFICIE}" stroke="${LINEA}" stroke-width="2"/>
${texto(20, 32, titulo.toUpperCase(), { tam: 16, peso: "bold" })}
${selloSvg}
<line x1="16" y1="46" x2="${ANCHO - 16}" y2="46" stroke="${LINEA}" stroke-width="2"/>
${vacio || cuerpo}
${pie ? texto(20, alto - 16, pie, { tam: 11, color: TINTA_2 }) : ""}
</svg>
`;
}

/** Barras horizontales con el valor en la punta. */
function barras({ x, y, ancho, filas, max, unidad = "" }) {
  const etiqueta = 120;
  const largo = ancho - etiqueta - 70;
  const tope = Math.max(max ?? Math.max(...filas.map((f) => f.valor ?? 0)), 1);
  return filas
    .map((f, i) => {
      const fy = y + i * 34;
      const w = Math.max(((f.valor ?? 0) / tope) * largo, f.valor ? 3 : 0);
      const relleno = f.relleno ?? RELLENOS[i % RELLENOS.length];
      const borde =
        relleno === TINTA ? "" : `stroke="${TINTA}" stroke-width="1.5"`;
      return `${texto(x, fy + 16, f.nombre, { tam: 13 })}
<rect x="${x + etiqueta}" y="${fy + 2}" width="${largo}" height="20" fill="${POZO}"/>
${w > 0 ? `<rect x="${x + etiqueta}" y="${fy + 2}" width="${w}" height="20" fill="${relleno}" ${borde}/>` : ""}
${texto(x + etiqueta + w + 8, fy + 17, f.valor === null || f.valor === undefined ? "—" : `${num(f.valor)}${unidad}`, { tam: 14, peso: "bold" })}`;
    })
    .join("\n");
}

/** Cifra grande en una baldosa. */
function baldosa({ x, y, ancho, rotulo, valor, invertida = false }) {
  const fondo = invertida ? TINTA : POZO;
  const color = invertida ? SUPERFICIE : TINTA;
  return `<rect x="${x}" y="${y}" width="${ancho}" height="62" fill="${fondo}" stroke="${LINEA}" stroke-width="2"/>
${texto(x + 10, y + 20, rotulo, { tam: 11, color })}
${texto(x + 10, y + 49, valor, { tam: 22, peso: "bold", color })}`;
}

/**
 * Líneas por índice de x (días o informes), un solo eje y. `cortes` dibuja una
 * línea vertical con la etiqueta «CAMBIO DE MEDICIÓN» antes de esos índices.
 */
function lineas({
  x,
  y,
  ancho,
  alto,
  n,
  series,
  etiquetasX,
  yMax,
  unidad = "",
  cortes = [],
  leyenda = true,
}) {
  const izq = 44;
  const ax = x + izq;
  const aw = ancho - izq - 10;
  const tope = Math.max(
    yMax ?? 0,
    ...series.flatMap((s) => s.puntos.map((p) => p.v ?? 0)),
    1,
  );
  // Recuentos y porcentajes: nunca un paso menor que 1 (no hay «0,5 issues»).
  const paso = Math.max(niceStep(tope / 3), 1);
  const techo = Math.ceil(tope / paso) * paso;
  const px = (i) => (n <= 1 ? ax + aw / 2 : ax + (i / (n - 1)) * aw);
  const py = (v) => y + alto - (v / techo) * alto;
  const partes = [];
  for (let v = 0; v <= techo + 1e-9; v += paso) {
    partes.push(
      `<line x1="${ax}" y1="${py(v)}" x2="${ax + aw}" y2="${py(v)}" stroke="${POZO}" stroke-width="1"/>`,
    );
    partes.push(
      texto(ax - 6, py(v) + 4, `${num(v, 0)}${unidad}`, {
        tam: 11,
        ancla: "end",
        color: TINTA_2,
      }),
    );
  }
  partes.push(
    `<line x1="${ax}" y1="${y + alto}" x2="${ax + aw}" y2="${y + alto}" stroke="${LINEA}" stroke-width="1"/>`,
  );
  for (const i of cortes) {
    const cx = (px(i - 1) + px(i)) / 2;
    partes.push(
      `<line x1="${cx}" y1="${y - 4}" x2="${cx}" y2="${y + alto}" stroke="${TINTA}" stroke-width="1" stroke-dasharray="3 3"/>`,
    );
    partes.push(
      texto(cx + 4, y + 8, "CAMBIO DE MEDICIÓN", { tam: 10, color: TINTA_2 }),
    );
  }
  (etiquetasX ?? []).forEach((et, i) => {
    if (et)
      partes.push(
        texto(px(i), y + alto + 16, et, {
          tam: 11,
          ancla: "middle",
          color: TINTA_2,
        }),
      );
  });
  series.forEach((s, k) => {
    const trazo = TRAZOS[k % TRAZOS.length];
    const pts = s.puntos.filter((p) => p.v !== null && p.v !== undefined);
    if (pts.length > 1) {
      partes.push(
        `<polyline points="${pts.map((p) => `${px(p.i)},${py(p.v)}`).join(" ")}" fill="none" stroke="${trazo.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${trazo.guiones ? `stroke-dasharray="${trazo.guiones}"` : ""}/>`,
      );
    }
    // Con muchos puntos, solo el marcador del último (el dato actual).
    const conMarca = pts.length > 12 ? pts.slice(-1) : pts;
    for (const p of conMarca) partes.push(marcador(k, px(p.i), py(p.v)));
  });
  if (leyenda && series.length > 1) {
    // Leyenda debajo del eje x; pasa a otra fila si no cabe en el ancho.
    let lx = x;
    let ly = y + alto + 36;
    series.forEach((s, k) => {
      const trazo = TRAZOS[k % TRAZOS.length];
      const w = 40 + s.nombre.length * 6.8;
      if (lx > x && lx + w > x + ancho) {
        lx = x;
        ly += 18;
      }
      partes.push(
        `<line x1="${lx}" y1="${ly}" x2="${lx + 22}" y2="${ly}" stroke="${trazo.color}" stroke-width="2" ${trazo.guiones ? `stroke-dasharray="${trazo.guiones}"` : ""}/>`,
      );
      partes.push(marcador(k, lx + 11, ly));
      partes.push(texto(lx + 28, ly + 4, s.nombre, { tam: 11 }));
      lx += w;
    });
  }
  return partes.join("\n");
}

function niceStep(bruto) {
  const pot = 10 ** Math.floor(Math.log10(Math.max(bruto, 1e-9)));
  const f = bruto / pot;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pot;
}

/** Etiquetas del eje x de la historia: primer y último día, y el medio. */
function etiquetasDias(dias) {
  return dias.map((d, i) =>
    i === 0 || i === dias.length - 1 || i === Math.floor((dias.length - 1) / 2)
      ? `${d.dia.slice(8, 10)}/${d.dia.slice(5, 7)}`
      : "",
  );
}

const pieActualizado = (datos) =>
  `ACTUALIZADO ${fecha(datos.generado)} · CADA HORA Y EN CADA MERGE`;

// ── los cinco paneles ───────────────────────────────────────────────────────

export function svgIssues(datos, historia) {
  const b = datos.issues;
  const filas = [
    { nombre: "DEFECTOS", valor: b.defectos },
    { nombre: "MEJORAS", valor: b.mejoras },
    { nombre: "SONAR", valor: b.sonar },
    { nombre: "OTROS", valor: b.otros },
  ];
  const dias = historia.dias.filter((d) => d.issues);
  const clave = ["defectos", "mejoras", "sonar", "otros"];
  const total = filas.reduce((s, f) => s + (f.valor ?? 0), 0);
  const cuerpo = `${texto(20, 74, `ABIERTOS AHORA: ${num(total)}`, { tam: 13, peso: "bold" })}
${barras({ x: 20, y: 88, ancho: 380, filas })}
${texto(440, 74, `EVOLUCIÓN (${dias.length} ${dias.length === 1 ? "DÍA" : "DÍAS"}, MÁX. 180)`, { tam: 13, peso: "bold" })}
${lineas({
  x: 430,
  y: 96,
  ancho: 390,
  alto: 100,
  n: dias.length,
  series: clave.map((c, k) => ({
    nombre: filas[k].nombre,
    puntos: dias.map((d, i) => ({ i, v: d.issues[c] })),
  })),
  etiquetasX: etiquetasDias(dias),
})}`;
  return panel({
    titulo: "Issues abiertos",
    alto: 270,
    bloque: b,
    cuerpo,
    pie: pieActualizado(datos),
    resumen: `Issues abiertos: ${num(b.defectos)} defectos (bug), ${num(b.mejoras)} mejoras (enhancement), ${num(b.sonar)} de SonarCloud y ${num(b.otros)} otros. Actualizado ${fecha(datos.generado)}.`,
  });
}

export function svgSonar(datos, historia) {
  const b = datos.sonar;
  const gate =
    b.gate === "OK"
      ? "APROBADA"
      : b.gate === "ERROR"
        ? "SUSPENDIDA"
        : (b.gate ?? "—");
  const dias = historia.dias.filter((d) => d.sonar);
  const metricas = [
    ["BUGS", "bugs"],
    ["VULNERAB.", "vulnerabilidades"],
    ["CODE SMELLS", "codeSmells"],
    ["HOTSPOTS", "hotspots"],
  ];
  const cuerpo = `${baldosa({ x: 20, y: 62, ancho: 220, rotulo: "QUALITY GATE (main)", valor: gate, invertida: b.gate !== "OK" })}
${metricas.map(([r, c], i) => baldosa({ x: 256 + i * 116, y: 62, ancho: 106, rotulo: r, valor: num(b[c], 0) })).join("\n")}
${baldosa({ x: 720, y: 62, ancho: 100, rotulo: "DUPLIC.", valor: `${num(b.duplicacion)} %` })}
${texto(20, 158, `HALLAZGOS ABIERTOS (${dias.length} ${dias.length === 1 ? "DÍA" : "DÍAS"})`, { tam: 13, peso: "bold" })}
${lineas({
  x: 20,
  y: 180,
  ancho: 800,
  alto: 80,
  n: dias.length,
  series: metricas.map(([r, c]) => ({
    nombre: r,
    puntos: dias.map((d, i) => ({ i, v: d.sonar[c] })),
  })),
  etiquetasX: etiquetasDias(dias),
})}`;
  return panel({
    titulo: "SonarCloud",
    alto: 345,
    bloque: b,
    cuerpo,
    pie: `PROYECTO p8751771-hue_arcade-vault · ${pieActualizado(datos)}`,
    resumen: `SonarCloud en main: quality gate ${gate}; ${num(b.bugs, 0)} bugs, ${num(b.vulnerabilidades, 0)} vulnerabilidades, ${num(b.codeSmells, 0)} code smells, ${num(b.hotspots, 0)} hotspots y ${num(b.duplicacion)} % de duplicación.`,
  });
}

function estadoCheck(c) {
  if (c === "success") return "✓ OK";
  if (c === "failure") return "✗ FALLA";
  if (c === null || c === undefined) return "—";
  return c.toUpperCase();
}

export function svgPruebas(datos, historia) {
  const b = datos.pruebas;
  const cob = b.cobertura ?? {};
  const diasCob = historia.dias.filter((d) => d.cobertura);
  const fila = (base, k) => (cob[base] ? cob[base][k] : null);
  const filas = [
    { nombre: "LÍNEAS main", valor: fila("main", "lineas"), relleno: TINTA },
    {
      nombre: "LÍNEAS qa",
      valor: fila("qa", "lineas"),
      relleno: "url(#rayado)",
    },
    { nombre: "FUNC. main", valor: fila("main", "funciones"), relleno: TINTA },
    {
      nombre: "FUNC. qa",
      valor: fila("qa", "funciones"),
      relleno: "url(#rayado)",
    },
    { nombre: "RAMAS main", valor: fila("main", "ramas"), relleno: TINTA },
    { nombre: "RAMAS qa", valor: fila("qa", "ramas"), relleno: "url(#rayado)" },
  ];
  const origen = ["main", "qa"]
    .map((base) =>
      cob[base]
        ? `${base}: PR #${cob[base].pr}, ${fecha(cob[base].fecha, { hora: false })}`
        : `${base}: SIN DATOS`,
    )
    .join(" · ");
  const ci = b.ci ?? {};
  const filaCi = (base, y) => {
    const c = ci[base];
    return `${texto(450, y, base, { tam: 13, peso: "bold" })}
${texto(510, y, c ? `#${c.pr}` : "—", { tam: 13 })}
${texto(575, y, c ? estadoCheck(c.e2e) : "—", { tam: 13, peso: "bold" })}
${texto(670, y, c ? estadoCheck(c.sonar) : "—", { tam: 13, peso: "bold" })}
${texto(450, y + 16, c ? fecha(c.fecha) : "", { tam: 11, color: TINTA_2 })}`;
  };
  const cuerpo = `${texto(20, 74, "COBERTURA DEL HUMO (NAVEGADOR)", { tam: 13, peso: "bold" })}
${barras({ x: 20, y: 86, ancho: 410, filas, max: 100, unidad: " %" })}
${texto(20, 304, origen, { tam: 11, color: TINTA_2 })}
${texto(20, 320, "SOLO JS DEL NAVEGADOR DURANTE EL HUMO: NO ES COBERTURA DE TESTS", { tam: 11, color: TINTA_2 })}
${baldosa({ x: 450, y: 62, ancho: 175, rotulo: "ESCENARIOS HUMO", valor: num(b.escenariosHumo, 0) })}
${baldosa({ x: 640, y: 62, ancho: 180, rotulo: "JUEGOS EN PIXEL", valor: num(b.juegosPixel, 0) })}
${texto(450, 156, "ÚLTIMO PR", { tam: 13, peso: "bold" })}
${texto(510, 176, "PR", { tam: 11, color: TINTA_2 })}
${texto(575, 176, "E2E", { tam: 11, color: TINTA_2 })}
${texto(670, 176, "SONARCLOUD", { tam: 11, color: TINTA_2 })}
<line x1="450" y1="182" x2="820" y2="182" stroke="${POZO}" stroke-width="1"/>
${filaCi("qa", 202)}
${filaCi("main", 246)}
${texto(450, 284, `EVOLUCIÓN, LÍNEAS % (${diasCob.length} ${diasCob.length === 1 ? "DÍA" : "DÍAS"})`, { tam: 13, peso: "bold" })}
${lineas({
  x: 450,
  y: 300,
  ancho: 370,
  alto: 50,
  n: diasCob.length,
  yMax: 100,
  series: ["main", "qa"].map((base) => ({
    nombre: base,
    puntos: diasCob.map((d, i) => ({
      i,
      v: d.cobertura[base]?.lineas ?? null,
    })),
  })),
  etiquetasX: etiquetasDias(diasCob),
})}`;
  const pct = (base) =>
    cob[base] ? `${num(cob[base].lineas)} % de líneas` : "sin datos";
  return panel({
    titulo: "Pruebas y CI",
    alto: 420,
    bloque: b,
    cuerpo,
    pie: pieActualizado(datos),
    resumen: `Cobertura del humo en el navegador: main ${pct("main")}, qa ${pct("qa")}. ${num(b.escenariosHumo, 0)} escenarios de humo y ${num(b.juegosPixel, 0)} juegos en la prueba de píxel. Último PR a qa: e2e ${estadoCheck(ci.qa?.e2e)}, SonarCloud ${estadoCheck(ci.qa?.sonar)}; a main: e2e ${estadoCheck(ci.main?.e2e)}, SonarCloud ${estadoCheck(ci.main?.sonar)}.`,
  });
}

export function svgSpecs(datos) {
  const b = datos.specs;
  const filas = [
    { nombre: "IMPLEMENTADO", valor: b.Implementado },
    { nombre: "APROBADO", valor: b.Aprobado },
    { nombre: "BORRADOR", valor: b.Borrador },
    { nombre: "OTROS", valor: b.otros },
  ];
  const pendientes = b.pendientes ?? [];
  const lista = pendientes
    .slice(0, 7)
    .map((p, i) => texto(470, 96 + i * 20, `· ${p}`, { tam: 12 }));
  if (pendientes.length > 7)
    lista.push(
      texto(470, 96 + 7 * 20, `… y ${pendientes.length - 7} más`, {
        tam: 12,
        color: TINTA_2,
      }),
    );
  const cuerpo = `${texto(
    20,
    74,
    `SPECS EN main: ${num(
      filas.reduce((s, f) => s + (f.valor ?? 0), 0),
      0,
    )}`,
    { tam: 13, peso: "bold" },
  )}
${barras({ x: 20, y: 88, ancho: 420, filas })}
${texto(470, 74, "SIN IMPLEMENTAR", { tam: 13, peso: "bold" })}
${lista.join("\n") || texto(470, 96, "NINGUNO", { tam: 12 })}`;
  return panel({
    titulo: "Estado del proyecto: specs",
    alto: 270,
    bloque: b,
    cuerpo,
    pie: pieActualizado(datos),
    resumen: `Specs en main: ${num(b.Implementado, 0)} implementados, ${num(b.Aprobado, 0)} aprobados, ${num(b.Borrador, 0)} en borrador y ${num(b.otros, 0)} otros. Sin implementar: ${pendientes.join(", ") || "ninguno"}.`,
  });
}

export function svgRendimiento(datos) {
  const b = datos.rendimiento;
  const informes = b.informes ?? [];
  const n = informes.length;
  const etiquetas = informes.map(
    (r) => `${r.fecha.slice(8, 10)}/${r.fecha.slice(5, 7)}`,
  );
  const cortes = [];
  informes.forEach((r, i) => {
    if (
      i > 0 &&
      JSON.stringify(r.medicion) !== JSON.stringify(informes[i - 1].medicion)
    )
      cortes.push(i);
  });
  const juegos = ["asteroides", "bloques", "ladrillos", "culebra", "cruce"];
  const serie = (nombre, valor) => ({
    nombre,
    puntos: informes.map((r, i) => ({ i, v: valor(r) })),
  });
  const ultimo = informes.at(-1);
  const cuerpo = `${texto(20, 74, "FPS 2D EN EL CONTENEDOR (CPU ×4)", { tam: 13, peso: "bold" })}
${lineas({
  x: 20,
  y: 96,
  ancho: 420,
  alto: 130,
  n,
  yMax: 60,
  cortes,
  etiquetasX: etiquetas,
  series: juegos.map((j) =>
    serie(j.toUpperCase(), (r) => r.contenedor?.[j]?.fps ?? null),
  ),
})}
${texto(470, 74, "FPS EN EL EMULADOR", { tam: 13, peso: "bold" })}
${lineas({
  x: 460,
  y: 96,
  ancho: 200,
  alto: 130,
  n,
  yMax: 60,
  cortes: [],
  etiquetasX: etiquetas,
  series: [
    serie("CRUCE", (r) => r.emulador?.cruce ?? null),
    serie("CULEBRA", (r) => r.emulador?.culebra ?? null),
  ],
})}
${texto(680, 74, "HTTP p95 (MS)", { tam: 13, peso: "bold" })}
${lineas({
  x: 670,
  y: 96,
  ancho: 150,
  alto: 130,
  n,
  cortes: [],
  etiquetasX: etiquetas,
  unidad: "",
  series: [serie("p95 ms", (r) => r.http?.p95 ?? null)],
})}
${ultimo ? texto(20, 306, `ÚLTIMO /perf ${fecha(`${ultimo.fecha}T00:00:00Z`, { hora: false })}: ${ultimo.medicion.viewport} DPR ${ultimo.medicion.dpr} · PÍXEL ${ultimo.pixel ? (ultimo.pixel.coinciden ? "IGUAL" : "DISTINTO") : "—"} · TRIVY ${ultimo.trivy ? `${ultimo.trivy.critical} CRIT / ${ultimo.trivy.high} HIGH` : "—"}`, { tam: 12 }) : ""}`;
  const resumenUltimo = ultimo
    ? `Último /perf del ${ultimo.fecha}: ${juegos.map((j) => `${j} ${num(ultimo.contenedor?.[j]?.fps)} FPS`).join(", ")} en el contenedor; emulador ${
        ultimo.emulador
          ? Object.entries(ultimo.emulador)
              .map(([j, v]) => `${j} ${num(v)} FPS`)
              .join(", ")
          : "no medido"
      }; HTTP p95 ${num(ultimo.http?.p95)} ms.`
    : "Sin mediciones de /perf.";
  return panel({
    titulo: "Rendimiento (/perf)",
    alto: 345,
    bloque: n ? b : { leido: null },
    cuerpo,
    pie: `${n} ${n === 1 ? "MEDICIÓN" : "MEDICIONES"} EN specs/perf/informes/ · ${pieActualizado(datos)}`,
    resumen: resumenUltimo,
  });
}

/**
 * Spec 30: errores de rendimiento por juego, del último registro de cada
 * `@perf-juego`, y la evolución de los cuadros largos por fecha.
 */
export function svgErrores(datos) {
  const b = datos.errores ?? { leido: null };
  const juegos = Object.keys(b.juegos ?? {});
  const evolucion = b.evolucion ?? [];
  const cols = [
    { x: 20, rotulo: "JUEGO" },
    { x: 150, rotulo: "C. LARGOS" },
    { x: 240, rotulo: "LOAF MS" },
    { x: 320, rotulo: "PEOR SEG." },
    { x: 410, rotulo: "ERRORES" },
  ];
  const filas = juegos
    .map((id, i) => {
      const j = b.juegos[id];
      const y = 112 + i * 28;
      const fondo =
        i % 2 === 0
          ? `<rect x="16" y="${y - 18}" width="460" height="26" fill="${POZO}"/>`
          : "";
      const peor = j.peorSegundo === null ? "—" : `${num(j.peorSegundo)} FPS`;
      return `${fondo}
${texto(cols[0].x, y, id.toUpperCase(), { tam: 13, peso: "bold" })}
${texto(cols[1].x, y, num(j.cuadrosLargos, 0), { tam: 13 })}
${texto(cols[2].x, y, num(j.loafMs, 0), { tam: 13 })}
${texto(cols[3].x, y, peor, { tam: 13 })}
${texto(cols[4].x, y, num(j.errores, 0), { tam: 13, peso: "bold" })}`;
    })
    .join("\n");
  const cabecera = cols
    .map((c) => texto(c.x, 84, c.rotulo, { tam: 11, color: TINTA_2 }))
    .join("\n");
  const n = evolucion.length;
  const cuerpo = `${texto(20, 64, "ÚLTIMO /perf POR JUEGO", { tam: 13, peso: "bold" })}
${cabecera}
${filas}
${texto(500, 64, "CUADROS LARGOS (> 50 MS)", { tam: 13, peso: "bold" })}
${lineas({
  x: 490,
  y: 84,
  ancho: 330,
  alto: 140,
  n,
  etiquetasX: evolucion.map(
    (e) => `${e.fecha.slice(8, 10)}/${e.fecha.slice(5, 7)}`,
  ),
  series: juegos.map((id) => ({
    nombre: id.toUpperCase(),
    puntos: evolucion.map((e, i) => ({ i, v: e.juegos[id] ?? null })),
  })),
})}
${texto(20, 256, "C. LARGOS Y LOAF: SUMA DE TODAS LAS VARIANTES.", { tam: 11, color: TINTA_2 })}
${texto(20, 272, "PEOR SEG.: SOLO VARIANTES 2D (EL 3D VA SIN GPU).", { tam: 11, color: TINTA_2 })}`;
  const resumen = juegos.length
    ? `Errores de rendimiento del último /perf por juego: ${juegos
        .map((id) => {
          const j = b.juegos[id];
          return `${id} (${j.fecha}) ${j.cuadrosLargos} cuadros largos, LoAF ${j.loafMs} ms, peor segundo ${j.peorSegundo === null ? "sin dato" : `${num(j.peorSegundo)} FPS`}, ${j.errores} errores`;
        })
        .join("; ")}.`
    : "Sin registros de rendimiento por juego.";
  return panel({
    titulo: "Errores de rendimiento por juego",
    alto: 330,
    bloque: juegos.length ? b : { leido: null },
    cuerpo,
    pie: `REGISTROS EN specs/perf/juegos/ · ${pieActualizado(datos)}`,
    resumen,
  });
}

/** Los SVG del panel, por nombre de archivo. */
export function dibujarTodo(datos, historia) {
  return {
    "issues.svg": svgIssues(datos, historia),
    "sonar.svg": svgSonar(datos, historia),
    "pruebas.svg": svgPruebas(datos, historia),
    "specs.svg": svgSpecs(datos),
    "rendimiento.svg": svgRendimiento(datos),
    "errores.svg": svgErrores(datos),
  };
}
