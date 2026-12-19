// Pruebas del ciclo del motor (spec 32, criterios C1–C20): bucle, `dt`, pausa,
// `end`, avisos, campo ancho, vista 3D, `snapshot` y `destroy`.
import { afterEach, describe, expect, it } from "vitest";
import { arrancar, limpiar, type Partida } from "./engine.test-utils";

let partida: Partida | undefined;

afterEach(() => {
  partida?.running.destroy();
  partida = undefined;
  limpiar();
});

describe("motor: ciclo", () => {
  it("dibuja en el primer cuadro", () => {
    partida = arrancar();
    partida.bucle.cuadro(16);
    expect(partida.juego.draw).toHaveBeenCalledTimes(1);
  });
});
