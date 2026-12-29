// Spec 33: vídeo de un escenario con `screenrecord`. Android corta cada
// grabación a los 180 s, así que se encadenan tramos hasta `parar()`, con un
// tope de 10 min por escenario. Al parar se bajan los .mp4 a `carpeta`.
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { basename, join } from "node:path";

const TRAMO_S = 180;
export const TOPE_MS = 10 * 60_000;

export interface Grabacion {
  /** Detiene la grabación y devuelve las rutas locales de los tramos, en orden. */
  parar(): Promise<string[]>;
}

function adb(...args: string[]): void {
  // Con tope: un `adb` colgado dejaba el paso esperando hasta el límite del job.
  execFileSync("adb", args, { stdio: "ignore", timeout: 30_000 });
}

export function grabar(nombre: string, carpeta: string): Grabacion {
  const remotos: string[] = [];
  const inicio = Date.now();
  let proceso: ChildProcess | null = null;
  let parado = false;

  const siguiente = () => {
    if (parado || Date.now() - inicio >= TOPE_MS) return;
    const tramo = String(remotos.length + 1).padStart(2, "0");
    const remoto = `/sdcard/${nombre}-${tramo}.mp4`;
    remotos.push(remoto);
    proceso = spawn(
      "adb",
      ["shell", "screenrecord", "--time-limit", String(TRAMO_S), remoto],
      { stdio: "ignore" },
    );
    proceso.once("exit", siguiente);
  };
  siguiente();

  return {
    async parar() {
      parado = true;
      const actual = proceso as ChildProcess | null;
      if (actual && actual.exitCode === null) {
        const fin = new Promise((resolver) => actual.once("exit", resolver));
        try {
          // SIGINT: screenrecord cierra el .mp4 bien antes de salir.
          adb("shell", "pkill", "-2", "screenrecord");
        } catch {
          // ya había terminado
        }
        // Si screenrecord no responde a SIGINT, no esperar para siempre.
        const espera = setTimeout(() => actual.kill("SIGKILL"), 15_000);
        await fin;
        clearTimeout(espera);
      }
      // El dispositivo tarda un momento en terminar de escribir el archivo.
      await new Promise((resolver) => setTimeout(resolver, 1000));
      mkdirSync(carpeta, { recursive: true });
      const locales: string[] = [];
      for (const remoto of remotos) {
        const local = join(carpeta, basename(remoto));
        try {
          adb("pull", remoto, local);
          adb("shell", "rm", remoto);
          locales.push(local);
        } catch {
          // un tramo vacío (parado al instante) no se pudo crear
        }
      }
      return locales;
    },
  };
}
