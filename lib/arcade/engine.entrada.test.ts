// Pruebas de entrada del motor (spec 32, criterios E1–E14): teclado, alias,
// `hit` / `pressed`, `blur`, `input()` y ratón.
import { afterEach, describe, expect, it } from "vitest";
import { arrancar, limpiar, type Partida } from "./engine.test-utils";

let partida: Partida | undefined;

afterEach(() => {
  partida?.running.destroy();
  partida = undefined;
  limpiar();
});

describe("motor: entrada", () => {
  it("arranca sin teclas pulsadas", () => {
    partida = arrancar();
    expect(partida.g.pressed).toEqual([]);
  });
});
