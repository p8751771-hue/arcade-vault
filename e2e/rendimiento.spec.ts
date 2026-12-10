// Spec 26: medición de rendimiento del navegador (proyecto `rendimiento`).
// Para cada juego de ARCADE_GAMES juega 30 s con la CPU ×4 y pulsaciones al
// ritmo de una persona, mide la cadencia de cuadros con un muestreador
// `requestAnimationFrame` propio (no toca el motor ni los juegos) y recoge LCP
// y CLS. Escribe cada segundo en InfluxDB (`INFLUX_URL`, base `arcade`) y el
// resumen en e2e/resultados/rendimiento.json.
//
// Spec 28: a 1920 × 1080 con DPR 2 (e2e/pantalla.ts), con `?fps=1` para leer
// los renders de la cabina, con los fotogramas largos de animación (LoAF) y
// con dos variantes de Cruce: `larga` (3 min, el calentamiento) y `sin-crt`
// (capas CRT ocultas solo en esa página, para separar su coste del juego).
//
// Solo lee: nunca abre el formulario de guardar puntuación. Sin vídeo ni traza
// (playwright.config.ts): una partida real no se graba.
//
//   docker compose --profile e2e run --rm e2e playwright test --project=rendimiento
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium, expect, test, type Page } from "@playwright/test";
import { PANTALLA_REAL } from "./pantalla";
import { ARCADE_GAMES, TOUCH_PADS } from "@/lib/arcade";
import type { GameId } from "@/lib/games";

const JUEGOS = Object.keys(ARCADE_GAMES) as GameId[];
const INFLUX_URL = process.env.INFLUX_URL ?? "http://influxdb:8086";
const SALIDA = "e2e/resultados/rendimiento.json";

const DURACION_MS = 30_000;
/** Spec 28: partida larga de Cruce, para ver el calentamiento. */
const DURACION_LARGA_MS = 180_000;
const CPU_X = 4;
/** Un cuadro de más de 50 ms es un tirón que se nota. */
const CUADRO_LARGO_MS = 50;
/** Ritmo de una persona: una pulsación cada 250–450 ms, de 80–160 ms. */
const PAUSA_MIN_MS = 250;
const PAUSA_MAX_MS = 450;

type Vista = "2d" | "3d";
type Variante = "normal" | "larga" | "sin-crt";

/** Spec 28: oculta las capas CRT del spec 04 solo en la página que se mide. */
const SIN_CRT =
  "html::before, html::after, body::before, body::after { display: none !important; }";

interface MuestraFps {
  juego: GameId;
  vista: Vista;
  variante: Variante;
  fpsMedio: number;
  frameP95Ms: number;
  cuadrosLargos: number;
  lcpMs: number;
  cls: number;
  /** Fotogramas largos de animación; `null` si el navegador no los da. */
  loaf: { cuenta: number; msTotal: number } | null;
  /**
   * Commits de React de la cabina (spec 28), sin contar los segundos de un fin
   * de partida y su reinicio. `null` si la imagen no tiene el contador.
   */
  renders: { porSegundo: number; total: number } | null;
}

/**
 * Añade la muestra a rendimiento.json, sustituyendo la del mismo juego y vista.
 * Se escribe tras cada medición: si un juego falla, Playwright reinicia el
 * worker y las muestras de los demás no se pierden.
 */
function guardarMuestra(muestra: MuestraFps): void {
  let muestras: MuestraFps[] = [];
  if (existsSync(SALIDA)) {
    try {
      muestras = (
        JSON.parse(readFileSync(SALIDA, "utf8")) as {
          muestras: MuestraFps[];
        }
      ).muestras;
    } catch {
      muestras = [];
    }
  }
  muestras = muestras.filter(
    (m) =>
      !(
        m.juego === muestra.juego &&
        m.vista === muestra.vista &&
        m.variante === muestra.variante
      ),
  );
  muestras.push(muestra);
  mkdirSync(dirname(SALIDA), { recursive: true });
  writeFileSync(
    SALIDA,
    JSON.stringify(
      {
        fecha: new Date().toISOString(),
        cpu: CPU_X,
        duracionMs: DURACION_MS,
        duracionLargaMs: DURACION_LARGA_MS,
        pantalla: PANTALLA_REAL.viewport,
        dpr: PANTALLA_REAL.deviceScaleFactor,
        muestras,
      },
      null,
      2,
    ),
  );
}

/** Generador pseudoaleatorio con semilla: la misma partida en cada ejecución. */
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function percentil95(valores: number[]): number {
  if (valores.length === 0) return 0;
  const orden = [...valores].sort((a, b) => a - b);
  return orden[Math.min(orden.length - 1, Math.ceil(orden.length * 0.95) - 1)];
}

function redondear(n: number, decimales = 1): number {
  const f = 10 ** decimales;
  return Math.round(n * f) / f;
}

/** Línea de InfluxDB: `medida,etiquetas campos tiempo`. */
function linea(
  medida: string,
  etiquetas: Record<string, string>,
  campos: Record<string, number>,
  ms: number,
): string {
  const tags = Object.entries(etiquetas)
    .map(([k, v]) => `${k}=${v}`)
    .join(",");
  const fields = Object.entries(campos)
    .map(([k, v]) => `${k}=${v}`)
    .join(",");
  return `${medida},${tags} ${fields} ${Math.round(ms)}`;
}

let avisoInflux = false;

/** Escribe en InfluxDB sin cortar la medición si no responde. */
async function aInflux(lineas: string[]): Promise<void> {
  if (lineas.length === 0) return;
  try {
    const res = await fetch(`${INFLUX_URL}/write?db=arcade&precision=ms`, {
      method: "POST",
      body: lineas.join("\n"),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (error) {
    if (!avisoInflux) {
      avisoInflux = true;
      console.warn(
        `InfluxDB no responde en ${INFLUX_URL} (${String(error)}): solo se escribe ${SALIDA}.`,
      );
    }
  }
}

interface EstadoPagina {
  lcp: number;
  cls: number;
  deltas: number[];
  loaf: boolean;
  loafCuenta: number;
  loafMs: number;
}

/**
 * Antes de que cargue la página: LCP, CLS y LoAF con PerformanceObserver, y un
 * muestreador de cuadros que guarda el tiempo entre cuadros de `rAF`.
 */
async function prepararPagina(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __av: EstadoPagina };
    const loaf = PerformanceObserver.supportedEntryTypes.includes(
      "long-animation-frame",
    );
    w.__av = {
      lcp: 0,
      cls: 0,
      deltas: [],
      loaf,
      loafCuenta: 0,
      loafMs: 0,
    };
    if (loaf) {
      new PerformanceObserver((lista) => {
        for (const e of lista.getEntries()) {
          w.__av.loafCuenta += 1;
          w.__av.loafMs += e.duration;
        }
      }).observe({ type: "long-animation-frame", buffered: true });
    }
    new PerformanceObserver((lista) => {
      for (const e of lista.getEntries()) w.__av.lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((lista) => {
      for (const e of lista.getEntries() as unknown as {
        value: number;
        hadRecentInput: boolean;
      }[]) {
        if (!e.hadRecentInput) w.__av.cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
    let previo = 0;
    const cuadro = (t: number) => {
      if (previo > 0) w.__av.deltas.push(t - previo);
      previo = t;
      requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);
  });
}

interface Lectura {
  deltas: number[];
  loaf: { cuenta: number; ms: number } | null;
  /** Total de commits de la cabina, o `null` sin contador. */
  renders: number | null;
}

/** Tiempos entre cuadros y LoAF desde la última lectura, y renders totales. */
function leer(page: Page): Promise<Lectura> {
  return page.evaluate(() => {
    const w = window as unknown as {
      __av: EstadoPagina;
      __avRenders?: number;
    };
    const av = w.__av;
    const loaf = av.loaf ? { cuenta: av.loafCuenta, ms: av.loafMs } : null;
    av.loafCuenta = 0;
    av.loafMs = 0;
    return {
      deltas: av.deltas.splice(0, av.deltas.length),
      loaf,
      renders: w.__avRenders ?? null,
    };
  });
}

/** Teclas del juego: las de su gamepad táctil (spec 20). */
function teclasDe(id: GameId): string[] {
  const pad = TOUCH_PADS[id];
  if (!pad) return ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"];
  return [...Object.keys(pad.dirs), ...pad.actions.map((a) => a.code)];
}

/**
 * Si la partida acabó, vuelve a empezar sin guardar nada. Devuelve si hubo
 * reinicio: el modal y la carga nueva sí renderizan, y no cuentan.
 */
async function seguirJugando(page: Page): Promise<boolean> {
  const otra = page.getByRole("button", { name: "JUGAR DE NUEVO" });
  if (!(await otra.isVisible())) return false;
  await otra.click();
  return true;
}

/**
 * Tiempo que se descarta de los renders tras un fin de partida: la carga
 * simulada (1,1 s), el arranque del motor y el cierre de la modalidad a los
 * 3 s (spec 19), que cambian el árbol de verdad y no son marcadores.
 */
const MARGEN_REINICIO_MS = 5000;

async function medir(
  page: Page,
  id: GameId,
  vista: Vista,
  variante: Variante = "normal",
): Promise<void> {
  await prepararPagina(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_X });

  await page.goto(`/juegos/${id}/jugar?fps=1`);
  if (variante === "sin-crt") await page.addStyleTag({ content: SIN_CRT });
  const canvas = page.locator('canvas[aria-label^="Pantalla de"]');
  await expect(canvas).toBeVisible();
  // El juego arranca solo tras la pantalla de carga y pinta su campo: el
  // canvas deja de ser de un único color (mismo criterio que el humo).
  await expect
    .poll(
      () =>
        canvas.evaluate((el: HTMLCanvasElement) => {
          const ctx = el.getContext("2d");
          if (!ctx) return 0;
          const { data } = ctx.getImageData(0, 0, el.width, el.height);
          const colores = new Set<number>();
          for (let i = 0; i < data.length; i += 4 * 97) {
            colores.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
          }
          return colores.size;
        }),
      { timeout: 15_000 },
    )
    .toBeGreaterThan(1);
  await page.waitForTimeout(500);

  if (vista === "3d") {
    // Spec 16: la tecla V cambia a la vista 3D (antes del primer punto, así que
    // no pide reiniciar). Se espera a que la escena esté activa.
    await page.keyboard.press("v");
    await expect(
      page.getByRole("button", { name: "VISTA 3D", pressed: true }).first(),
    ).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1500);
  }

  const teclas = teclasDe(id);
  const rnd = azar(id.length * 7919 + (vista === "3d" ? 1 : 0));
  const todos: number[] = [];
  const etiquetas = { juego: id, vista, variante };
  const duracion = variante === "larga" ? DURACION_LARGA_MS : DURACION_MS;
  // Descarta los cuadros de la carga y toma el punto de partida de los renders.
  let rendersPrevios = (await leer(page)).renders;
  let rendersContados = 0;
  let msContados = 0;
  let loafCuenta = 0;
  let loafMs = 0;
  let conLoaf = false;
  let ignorarHasta = 0;

  const inicio = Date.now();
  let ultimoSegundo = inicio;
  while (Date.now() - inicio < duracion) {
    const tecla = teclas[Math.floor(rnd() * teclas.length)];
    await page.keyboard.down(tecla);
    await page.waitForTimeout(80 + rnd() * 80);
    await page.keyboard.up(tecla);
    await page.waitForTimeout(
      PAUSA_MIN_MS + rnd() * (PAUSA_MAX_MS - PAUSA_MIN_MS),
    );

    if (Date.now() - ultimoSegundo >= 1000) {
      // El fin de partida se detecta antes de leer: su commit (el modal) cae
      // en este mismo tramo, que tampoco cuenta para los renders.
      if (await seguirJugando(page)) {
        ignorarHasta = Date.now() + MARGEN_REINICIO_MS;
      }
      const ahora = Date.now();
      const tramo = ahora - ultimoSegundo;
      ultimoSegundo = ahora;
      const { deltas, loaf, renders } = await leer(page);
      todos.push(...deltas);
      const lineas: string[] = [];
      let rendersTramo: number | null = null;
      if (renders !== null && rendersPrevios !== null) {
        rendersTramo = renders - rendersPrevios;
        if (ahora > ignorarHasta) {
          rendersContados += rendersTramo;
          msContados += tramo;
        }
      }
      rendersPrevios = renders;
      const suma = deltas.reduce((a, b) => a + b, 0);
      if (deltas.length > 0 && suma > 0) {
        lineas.push(
          linea(
            "frame",
            etiquetas,
            {
              fps: redondear((deltas.length * 1000) / suma),
              frame_p95_ms: redondear(percentil95(deltas)),
              cuadros_largos: deltas.filter((d) => d > CUADRO_LARGO_MS).length,
              ...(rendersTramo === null
                ? {}
                : { renders_s: redondear((rendersTramo * 1000) / tramo, 2) }),
            },
            ahora,
          ),
        );
      }
      if (loaf) {
        conLoaf = true;
        loafCuenta += loaf.cuenta;
        loafMs += loaf.ms;
        lineas.push(
          linea(
            "loaf",
            etiquetas,
            { cuenta: loaf.cuenta, ms: redondear(loaf.ms) },
            ahora,
          ),
        );
      }
      await aInflux(lineas);
    }
  }
  const final = await leer(page);
  todos.push(...final.deltas);
  if (final.loaf) {
    conLoaf = true;
    loafCuenta += final.loaf.cuenta;
    loafMs += final.loaf.ms;
  }

  const vitals = await page.evaluate(() => {
    const av = (window as unknown as { __av: { lcp: number; cls: number } })
      .__av;
    return { lcp: av.lcp, cls: av.cls };
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  const suma = todos.reduce((a, b) => a + b, 0);
  const muestra: MuestraFps = {
    juego: id,
    vista,
    variante,
    fpsMedio: redondear(suma > 0 ? (todos.length * 1000) / suma : 0),
    frameP95Ms: redondear(percentil95(todos)),
    cuadrosLargos: todos.filter((d) => d > CUADRO_LARGO_MS).length,
    lcpMs: Math.round(vitals.lcp),
    cls: redondear(vitals.cls, 3),
    loaf: conLoaf ? { cuenta: loafCuenta, msTotal: Math.round(loafMs) } : null,
    renders:
      rendersPrevios === null || msContados === 0
        ? null
        : {
            porSegundo: redondear((rendersContados * 1000) / msContados, 2),
            total: rendersContados,
          },
  };
  guardarMuestra(muestra);
  await aInflux([
    linea(
      "vitals",
      etiquetas,
      { lcp_ms: muestra.lcpMs, cls: muestra.cls },
      Date.now(),
    ),
    linea(
      "resumen",
      etiquetas,
      {
        fps_medio: muestra.fpsMedio,
        frame_p95_ms: muestra.frameP95Ms,
        cuadros_largos: muestra.cuadrosLargos,
        ...(muestra.loaf ? { loaf_cuenta: muestra.loaf.cuenta } : {}),
        ...(muestra.renders ? { renders_s: muestra.renders.porSegundo } : {}),
      },
      Date.now(),
    ),
  ]);

  // Sin cuadros no hay medición: algo falló al cargar el juego.
  expect(todos.length).toBeGreaterThan(0);
}

for (const id of JUEGOS) {
  test(`${id} 2d: FPS con CPU ×${CPU_X}`, async ({ page }) => {
    await medir(page, id, "2d");
  });
}

// Spec 28: las dos variantes de Cruce, el juego donde la persona ve tirones.
test(`cruce 2d larga: FPS con CPU ×${CPU_X} durante 3 min`, async ({
  page,
}) => {
  test.setTimeout(DURACION_LARGA_MS + 60_000);
  await medir(page, "cruce", "2d", "larga");
});

test(`cruce 2d sin-crt: FPS con CPU ×${CPU_X} sin capas CRT`, async ({
  page,
}) => {
  await medir(page, "cruce", "2d", "sin-crt");
});

// Sin GPU en el contenedor, WebGL necesita SwiftShader (render por software):
// el 3D se registra sin umbral y se compara solo consigo mismo. Lanza su propio
// Chromium para que esos argumentos no cambien la medición de los 2D.
test(`culebra 3d: FPS con CPU ×${CPU_X}`, async ({ browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "CDP y SwiftShader solo en Chromium");
  const navegador = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const contexto = await navegador.newContext({ ...PANTALLA_REAL, baseURL });
    await medir(await contexto.newPage(), "culebra", "3d");
  } finally {
    await navegador.close();
  }
});
