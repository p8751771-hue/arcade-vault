// Spec 33: escenarios en Chrome real de un emulador Android. Solo se ejecuta
// en `.github/workflows/mobile-android.yml` (proyecto `android`), un paso del
// workflow por escenario con `--grep`. Cada escenario graba su propio vídeo.
import { expect, test, type Page } from "@playwright/test";
import {
  BASE,
  CARPETA,
  conectar,
  medirAncho,
  ORIENTACION,
  PERFIL,
  type Movil,
} from "./android/dispositivo";
import { grabar, TOPE_MS } from "./android/grabacion";
import { botonesEsperados, TURNO } from "./android/perder";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ARCADE_GAMES } from "@/lib/arcade";
import type { GameId } from "@/lib/games";

// Spec 33: nombre de las partidas del workflow (excepción a `USUARIO-TEST`).
const NOMBRE = "BOT.AND";
const PUNTUACIONES = `${CARPETA}/puntuaciones.json`;
const JUEGOS = Object.keys(ARCADE_GAMES) as GameId[];

interface PartidaAndroid {
  perfil: string;
  orientacion: string;
  juego: GameId;
  modalidad: "2d" | "3d-general";
  puntos: number;
  guardada: boolean;
  video: string[];
}

function anotar(partida: PartidaAndroid): void {
  mkdirSync(CARPETA, { recursive: true });
  const todas: PartidaAndroid[] = existsSync(PUNTUACIONES)
    ? JSON.parse(readFileSync(PUNTUACIONES, "utf8"))
    : [];
  todas.push(partida);
  writeFileSync(PUNTUACIONES, JSON.stringify(todas, null, 2));
}

const PAGINAS = [
  { ruta: "/", estado: 200 },
  { ruta: "/biblioteca", estado: 200 },
  { ruta: "/juegos/culebra", estado: 200 },
  { ruta: "/acerca-de", estado: 200 },
  { ruta: "/salon-de-la-fama", estado: 200 },
  { ruta: "/no-existe-spec-33", estado: 404 },
];

let movil: Movil;

test.beforeAll(async () => {
  movil = await conectar();
});

test.afterAll(async () => {
  await movil?.contexto.close();
  await movil?.dispositivo.close();
});

test("paginas", async () => {
  const video = grabar(`${PERFIL}-${ORIENTACION}-paginas`, CARPETA);
  try {
    const page = await movil.contexto.newPage();
    await page.goto(BASE + "/");
    // Diagnóstico: el gamepad táctil (spec 20) depende de `pointer: coarse`.
    console.log(
      "medios:",
      await page.evaluate(() =>
        [
          "(pointer: coarse)",
          "(pointer: fine)",
          "(any-pointer: coarse)",
          "(hover: hover)",
        ]
          .map((m) => `${m}=${matchMedia(m).matches}`)
          .join(" "),
      ),
    );
    for (const { ruta, estado } of PAGINAS) {
      await test.step(ruta, async () => {
        const respuesta = await page.goto(BASE + ruta);
        expect(respuesta?.status(), `estado HTTP de ${ruta}`).toBe(estado);
        await page.waitForLoadState("load");
        // Que la página se vea en el vídeo.
        await page.waitForTimeout(2000);
        const { ancho, scroll } = await page.evaluate(medirAncho);
        expect(scroll, `scroll horizontal en ${ruta}`).toBeLessThanOrEqual(
          ancho,
        );
        if (ruta === "/") {
          const caja = await page.locator("header").first().boundingBox();
          expect(caja, "header visible").not.toBeNull();
          expect(
            caja!.x + caja!.width,
            "header sin desbordes",
          ).toBeLessThanOrEqual(ancho + 0.5);
        }
      });
    }
  } finally {
    const tramos = await video.parar();
    console.log(`vídeo de paginas: ${tramos.join(", ") || "sin tramos"}`);
  }
});

/** Activa VISTA 3D antes del primer punto; si la cabina cae a 2D, es infraestructura. */
async function activar3d(page: Page): Promise<void> {
  await test.step("activar vista 3D", async () => {
    const vista = page
      .getByRole("button", { name: /^VISTA 3D$|^3D NO DISPONIBLE$/ })
      .filter({ visible: true })
      .first();
    await vista.tap();
    // Pasados 3 s de partida (spec 19) la cabina pide confirmar el cambio de
    // modalidad: se acepta, la partida vuelve a empezar en 3d-general.
    const reiniciar = page.getByRole("button", { name: "CAMBIAR Y REINICIAR" });
    const pide = await reiniciar
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (pide) {
      await reiniciar.tap();
    }
    // three.js se carga con import(): dar tiempo a la escena o a su caída.
    await page.waitForTimeout(8000);
    if ((await vista.innerText()).includes("NO DISPONIBLE")) {
      throw new Error("infraestructura: WebGL no disponible en el emulador");
    }
    await expect(vista).toHaveAttribute("aria-pressed", "true");
  });
}

const ESCENARIOS: {
  id: GameId;
  modalidad: PartidaAndroid["modalidad"];
}[] = [
  ...JUEGOS.map((id) => ({ id, modalidad: "2d" as const })),
  { id: "culebra", modalidad: "3d-general" },
];

for (const { id, modalidad } of ESCENARIOS) {
  const vista = modalidad === "2d" ? "2d" : "3d";
  test(`${id} ${vista}`, async () => {
    const video = grabar(`${PERFIL}-${ORIENTACION}-${id}-${vista}`, CARPETA);
    const partida: PartidaAndroid = {
      perfil: PERFIL,
      orientacion: ORIENTACION,
      juego: id,
      modalidad,
      puntos: 0,
      guardada: false,
      video: [],
    };
    const page = await movil.contexto.newPage();
    try {
      await page.goto(`${BASE}/juegos/${id}/jugar`);
      // Empezar siempre en 2D y con la cámara general (preferencias recordadas).
      await page.evaluate(() => {
        localStorage.setItem("av_view", "2d");
        localStorage.setItem("av_camera", "general");
      });
      await page.reload();
      const fin = page.getByRole("dialog", { name: "FIN DEL JUEGO" });
      // Mientras dice CARGANDO la cabina ignora los botones (también VISTA 3D).
      await expect(page.getByText("CARGANDO...")).toBeHidden({
        timeout: 60_000,
      });
      if (vista === "3d") await activar3d(page);

      await test.step("gamepad táctil", async () => {
        for (const nombre of botonesEsperados(id)) {
          const boton = page
            .getByRole("button", { name: nombre })
            .filter({ visible: true })
            .first();
          await expect(boton, `botón ${nombre}`).toBeVisible();
          const caja = await boton.boundingBox();
          expect
            .soft(caja?.width ?? 0, `ancho de ${nombre}`)
            .toBeGreaterThanOrEqual(48);
          expect
            .soft(caja?.height ?? 0, `alto de ${nombre}`)
            .toBeGreaterThanOrEqual(48);
        }
      });

      await test.step("jugar hasta el fin", async () => {
        const inicio = Date.now();
        for (let turno = 0; !(await fin.isVisible()); turno++) {
          if (Date.now() - inicio > TOPE_MS - 60_000) {
            throw new Error("partida demasiado larga");
          }
          // Un toque puede fallar justo cuando se abre la pantalla de fin.
          await TURNO[id](page, turno).catch(() => undefined);
        }
      });

      await test.step("fin de partida y guardar", async () => {
        const campo = fin.getByRole("textbox");
        await expect(
          campo,
          "el teclado no se abre solo (spec 22)",
        ).not.toBeFocused();
        const texto = await fin.innerText();
        const puntos = /PUNTUACIÓN FINAL\s+([\d.]+)/.exec(texto)?.[1] ?? "0";
        partida.puntos = Number(puntos.replaceAll(".", ""));
        await campo.tap();
        await campo.fill(NOMBRE);
        // Enter envía el formulario: el teclado de Android sigue abierto tras
        // escribir y el diálogo tapa el botón GUARDAR, que no recibe el toque.
        await campo.press("Enter");
        await expect(
          fin.getByRole("status", { name: "PUNTUACIÓN GUARDADA" }),
        ).toBeVisible({ timeout: 30_000 });
        partida.guardada = true;
        console.log(`${id} ${vista}: ¡logré ${partida.puntos} puntos!`);
        // Que el guardado se vea en el vídeo.
        await page.waitForTimeout(2000);
      });
    } finally {
      partida.video = await video.parar();
      anotar(partida);
      await page.close();
    }
  });
}
