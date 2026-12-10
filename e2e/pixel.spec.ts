// Spec 28: prueba de píxel (proyecto `pixel`). Cada juego de ARCADE_GAMES juega
// una partida guionizada con reloj y azar fijos y resume ciertos cuadros con el
// SHA-256 de su `getImageData`. Las huellas doradas (e2e/pixel/huellas.json) se
// grabaron con los juegos sin optimizar: un arreglo de rendimiento debe dar
// exactamente los mismos bytes.
//
// - La prueba sustituye `requestAnimationFrame` y `performance.now` antes de
//   cargar la página y hace avanzar cada cuadro ella misma: el tiempo solo pasa
//   de 16 en 16 ms, así que el motor recibe siempre el mismo `dt`. El resto
//   (temporizadores, React, la carga) va con el reloj real. Con `page.clock`
//   no salía: el efecto que arranca el motor podía caer a mitad de un paso.
// - `Math.random` pasa a un generador con semilla antes de cargar la página. Es
//   el uso que permite .claude/rules/juegos.md: solo se lee el canvas.
// - Un contador envuelve los métodos y estilos de `CanvasRenderingContext2D`
//   del canvas del juego: da las llamadas de canvas por cuadro.
//
// Las huellas solo valen dentro de la imagen `e2e` (mismas fuentes y Chromium):
// fuera de Docker la prueba se salta. `ACTUALIZAR_HUELLAS=1` no compara y
// escribe e2e/resultados/huellas-nuevas.json, que se copia a mano a
// e2e/pixel/huellas.json (solo con el código sin cambios o en un spec que
// cambie el aspecto a propósito).
//
//   docker compose --profile e2e run --rm e2e playwright test --project=pixel
//   docker compose --profile e2e run --rm -e ACTUALIZAR_HUELLAS=1 e2e \
//     playwright test --project=pixel
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { ARCADE_GAMES, TOUCH_PADS } from "@/lib/arcade";
import type { GameId } from "@/lib/games";

const JUEGOS = Object.keys(ARCADE_GAMES) as GameId[];
const HUELLAS = "e2e/pixel/huellas.json";
const NUEVAS = "e2e/resultados/huellas-nuevas.json";
const SALIDA = "e2e/resultados/pixel.json";
const ACTUALIZAR = process.env.ACTUALIZAR_HUELLAS === "1";
/** `PIXEL_PNG=1` guarda cada cuadro de control en e2e/resultados/pixel/. */
const PNG = process.env.PIXEL_PNG === "1";

const SEMILLA = 26028;
/** Un cuadro del reloj falso: el intervalo de `requestAnimationFrame`. */
const CUADRO_MS = 16;
/** Cuadros de la partida: 30 s a 60 FPS. */
const CUADROS = 1800;
/** Cuadros cuya huella se guarda y se compara. */
const CONTROL = [1, 60, 300, 600, 900, 1200, 1500, 1800];
/** Una pulsación cada 20–40 cuadros, mantenida 4–10 cuadros. */
const PAUSA_MIN = 20;
const PAUSA_MAX = 40;
const PULSACION_MIN = 4;
const PULSACION_MAX = 10;

interface Huellas {
  semilla: number;
  juegos: Partial<Record<GameId, { cuadros: Record<string, string> }>>;
}

interface Resultado {
  coinciden: boolean;
  distintos: number[];
  llamadasPorCuadro: { media: number; max: number };
}

/** Generador con semilla (el mismo que el de la página). */
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function leerJson<T>(ruta: string, vacio: T): T {
  if (!existsSync(ruta)) return vacio;
  try {
    return JSON.parse(readFileSync(ruta, "utf8")) as T;
  } catch {
    return vacio;
  }
}

function escribirJson(ruta: string, datos: unknown): void {
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, `${JSON.stringify(datos, null, 2)}\n`);
}

/**
 * Teclas que no entran en el guion. En Cruce, subir al azar acaba la partida
 * antes del cuadro 600 y el resto de huellas serían todas la misma: sin ↑ el
 * erizo salta por la acera, se le acaba el tiempo y pierde vidas, con sus
 * carteles, hasta el final de la partida.
 */
const TECLAS_FUERA: Partial<Record<GameId, string[]>> = {
  cruce: ["ArrowUp"],
};

/** Teclas del juego: las de su gamepad táctil (spec 20). */
function teclasDe(id: GameId): string[] {
  const pad = TOUCH_PADS[id];
  const todas = pad
    ? [...Object.keys(pad.dirs), ...pad.actions.map((a) => a.code)]
    : ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"];
  const fuera = TECLAS_FUERA[id] ?? [];
  return todas.filter((t) => !fuera.includes(t));
}

/** Guion fijo: en qué cuadro se pulsa y se suelta cada tecla. */
interface Evento {
  cuadro: number;
  tecla: string;
  baja: boolean;
}

function guion(id: GameId): Evento[] {
  const teclas = teclasDe(id);
  const rnd = azar(SEMILLA + id.length * 7919);
  const eventos: Evento[] = [];
  let cuadro = 30;
  while (cuadro < CUADROS) {
    const tecla = teclas[Math.floor(rnd() * teclas.length)];
    const dura =
      PULSACION_MIN + Math.floor(rnd() * (PULSACION_MAX - PULSACION_MIN));
    eventos.push({ cuadro, tecla, baja: true });
    eventos.push({ cuadro: cuadro + dura, tecla, baja: false });
    cuadro += dura + PAUSA_MIN + Math.floor(rnd() * (PAUSA_MAX - PAUSA_MIN));
  }
  return eventos;
}

/**
 * Antes de cargar la página: azar con semilla y el contador de llamadas del
 * canvas del juego (el que tiene `aria-label="Pantalla de …"`).
 */
async function prepararPagina(page: Page): Promise<void> {
  await page.addInitScript(
    ({ semilla, cuadroMs }) => {
      let s = semilla >>> 0;
      Math.random = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 2 ** 32;
      };

      const w = window as unknown as {
        __avLlamadas: number;
        __avCuadro: () => number;
      };

      // Cuadros a mano: `requestAnimationFrame` encola y `__avCuadro` avanza el
      // tiempo 16 ms y llama a lo encolado, como haría el navegador. Devuelve
      // las llamadas de canvas del cuadro.
      // Solo desde que arranca el motor (`armado`): antes, la carga de la
      // página (Next, React) usa los nativos y necesita que corran solos.
      let armado = false;
      let tiempo = 1000;
      let siguienteId = 1;
      const cola = new Map<number, FrameRequestCallback>();
      const rafNativo = window.requestAnimationFrame.bind(window);
      const cancelNativo = window.cancelAnimationFrame.bind(window);
      const nowNativo = performance.now.bind(performance);
      window.requestAnimationFrame = (cb) => {
        if (!armado) return rafNativo(cb);
        const id = -siguienteId++;
        cola.set(id, cb);
        return id;
      };
      window.cancelAnimationFrame = (id) => {
        if (id < 0) cola.delete(id);
        else cancelNativo(id);
      };
      performance.now = () => (armado ? tiempo : nowNativo());
      w.__avCuadro = () => {
        tiempo += cuadroMs;
        const llamadas = [...cola.values()];
        cola.clear();
        w.__avLlamadas = 0;
        for (const cb of llamadas) cb(tiempo);
        return w.__avLlamadas;
      };
      // La carga de la página (React, Next) también usa `Math.random` y su
      // número de llamadas puede variar: se vuelve a sembrar justo cuando el
      // motor pide el contexto 2D del canvas del juego, lo primero que hace
      // `startGame` antes de crear el juego. Solo la primera vez: la huella
      // también pide el contexto.
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: Parameters<HTMLCanvasElement["getContext"]>
      ) {
        if (
          !armado &&
          args[0] === "2d" &&
          (this.getAttribute("aria-label") ?? "").startsWith("Pantalla de")
        ) {
          s = semilla >>> 0;
          armado = true;
        }
        return getContext.apply(this, args);
      } as HTMLCanvasElement["getContext"];
      w.__avLlamadas = 0;
      const delJuego = new WeakMap<HTMLCanvasElement, boolean>();
      const esDelJuego = (c: HTMLCanvasElement) => {
        let si = delJuego.get(c);
        if (si === undefined) {
          si = (c.getAttribute("aria-label") ?? "").startsWith("Pantalla de");
          // Hasta que React pone el aria-label no se guarda la respuesta.
          if (c.hasAttribute("aria-label")) delJuego.set(c, si);
        }
        return si;
      };
      const proto = CanvasRenderingContext2D.prototype as unknown as Record<
        string,
        unknown
      >;
      for (const nombre of Object.getOwnPropertyNames(proto)) {
        const d = Object.getOwnPropertyDescriptor(proto, nombre);
        if (!d || nombre === "constructor") continue;
        if (typeof d.value === "function") {
          const original = d.value as (...args: unknown[]) => unknown;
          proto[nombre] = function (
            this: CanvasRenderingContext2D,
            ...args: unknown[]
          ) {
            if (esDelJuego(this.canvas)) w.__avLlamadas += 1;
            return original.apply(this, args);
          };
        } else if (d.set && nombre !== "canvas") {
          const set = d.set;
          Object.defineProperty(proto, nombre, {
            ...d,
            set(this: CanvasRenderingContext2D, valor: unknown) {
              if (esDelJuego(this.canvas)) w.__avLlamadas += 1;
              set.call(this, valor);
            },
          });
        }
      }
    },
    { semilla: SEMILLA, cuadroMs: CUADRO_MS },
  );
}

/**
 * SHA-256 del contenido del canvas del juego, en hexadecimal. Se calcula en
 * Node: `crypto.subtle` no existe en `http://web:3000` (origen no seguro).
 */
async function huella(page: Page): Promise<string> {
  const base64 = await page
    .locator('canvas[aria-label^="Pantalla de"]')
    .evaluate((el: HTMLCanvasElement) => {
      const ctx = el.getContext("2d");
      if (!ctx) return "";
      const { data, width, height } = ctx.getImageData(
        0,
        0,
        el.width,
        el.height,
      );
      let binario = `${width}x${height}:`;
      for (let i = 0; i < data.length; i += 0x8000) {
        binario += String.fromCharCode(...data.subarray(i, i + 0x8000));
      }
      return btoa(binario);
    });
  if (!base64) return "sin-contexto";
  return createHash("sha256")
    .update(Buffer.from(base64, "base64"))
    .digest("hex");
}

/** Avanza un cuadro y devuelve sus llamadas de canvas. */
function avanzarCuadro(page: Page): Promise<number> {
  return page.evaluate(() =>
    (window as unknown as { __avCuadro: () => number }).__avCuadro(),
  );
}

async function jugar(
  page: Page,
  id: GameId,
): Promise<{ cuadros: Record<string, string>; llamadas: number[] }> {
  await prepararPagina(page);
  await page.goto(`/juegos/${id}/jugar`);
  const canvas = page.locator('canvas[aria-label^="Pantalla de"]');
  await expect(canvas).toBeVisible();

  // La fuente del juego tiene que estar cargada antes del primer texto: si no,
  // el canvas pinta con la de reserva y la huella depende de la red.
  // Solo la primera familia y con texto latino: la de reserva es `local(Arial)`,
  // que no existe en la imagen, y pedirla entera da un NetworkError.
  const cargada = await page.evaluate(async () => {
    const familia = getComputedStyle(document.documentElement)
      .getPropertyValue("--font-press-start")
      .split(",")[0]
      .trim();
    const caras = await document.fonts.load(
      `16px ${familia}`,
      "PUNTUACIÓN NIVEL TIEMPO 0123456789",
    );
    await document.fonts.ready;
    return caras.length > 0;
  });
  expect(cargada, "la fuente del juego no cargó").toBe(true);

  // Tras la carga simulada (1,1 s reales) React arranca el motor, que pide su
  // primer `requestAnimationFrame`. Hasta entonces los cuadros no dibujan nada;
  // el cuadro 1 es el primero que dibuja el juego.
  let primero = 0;
  for (let i = 0; i < 200 && primero === 0; i++) {
    await page.waitForTimeout(30);
    primero = await avanzarCuadro(page);
  }
  expect(primero, "el juego no dibujó ningún cuadro").toBeGreaterThan(0);

  const eventos = guion(id);
  const cuadros: Record<string, string> = {};
  const porCuadro: number[] = [primero];
  let siguiente = 0;
  for (let cuadro = 1; cuadro <= CUADROS; cuadro++) {
    if (cuadro > 1) {
      while (siguiente < eventos.length && eventos[siguiente].cuadro < cuadro) {
        const e = eventos[siguiente++];
        if (e.baja) await page.keyboard.down(e.tecla);
        else await page.keyboard.up(e.tecla);
      }
      porCuadro.push(await avanzarCuadro(page));
    }
    if (CONTROL.includes(cuadro)) {
      cuadros[String(cuadro)] = await huella(page);
      if (PNG) {
        await canvas.screenshot({
          path: `e2e/resultados/pixel/${id}-${cuadro}.png`,
        });
      }
    }
  }
  return { cuadros, llamadas: porCuadro };
}

test.beforeAll(() => {
  test.skip(
    !existsSync("/.dockerenv"),
    "Las huellas solo valen dentro de la imagen e2e (docs/pruebas-performance.md).",
  );
});

for (const id of JUEGOS) {
  test(`${id}: mismo bitmap que las huellas doradas`, async ({ page }) => {
    const { cuadros, llamadas: porCuadro } = await jugar(page, id);

    // Los cuadros sin dibujo (pausa del reloj entre `rAF`) no cuentan.
    const conDibujo = porCuadro.filter((n) => n > 0);
    const media =
      conDibujo.reduce((a, b) => a + b, 0) / Math.max(1, conDibujo.length);
    const llamadasPorCuadro = {
      media: Math.round(media),
      max: Math.max(0, ...conDibujo),
    };

    if (ACTUALIZAR) {
      const nuevas = leerJson<Huellas>(NUEVAS, {
        semilla: SEMILLA,
        juegos: {},
      });
      nuevas.juegos[id] = { cuadros };
      escribirJson(NUEVAS, nuevas);
    }

    const doradas = leerJson<Huellas>(HUELLAS, {
      semilla: SEMILLA,
      juegos: {},
    });
    const esperadas = doradas.juegos[id]?.cuadros ?? {};
    const distintos = CONTROL.filter(
      (c) => esperadas[String(c)] !== cuadros[String(c)],
    );
    const resultados = leerJson<Partial<Record<GameId, Resultado>>>(SALIDA, {});
    resultados[id] = {
      coinciden: distintos.length === 0,
      distintos,
      llamadasPorCuadro,
    };
    escribirJson(SALIDA, resultados);

    if (ACTUALIZAR) return;
    expect(
      doradas.semilla,
      "huellas grabadas con otra semilla: regrábalas",
    ).toBe(SEMILLA);
    expect(distintos, `cuadros con otra huella en ${id}`).toEqual([]);
  });
}
