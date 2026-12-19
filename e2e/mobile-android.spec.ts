// Spec 33: escenarios en Chrome real de un emulador Android. Solo se ejecuta
// en `.github/workflows/mobile-android.yml` (proyecto `android`), un paso del
// workflow por escenario con `--grep`. Cada escenario graba su propio vídeo.
import { expect, test } from "@playwright/test";
import {
  BASE,
  CARPETA,
  conectar,
  medirAncho,
  ORIENTACION,
  PERFIL,
  type Movil,
} from "./android/dispositivo";
import { grabar } from "./android/grabacion";

const PAGINAS = [
  { ruta: "/", estado: 200 },
  { ruta: "/juegos", estado: 200 },
  { ruta: "/juegos/culebra", estado: 200 },
  { ruta: "/acerca-de", estado: 200 },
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
