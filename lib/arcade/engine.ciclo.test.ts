// Pruebas del ciclo del motor (spec 32, criterios C1–C20): bucle, `dt`, pausa,
// `end`, avisos, campo ancho, vista 3D, `snapshot` y `destroy`.
import { afterEach, describe, expect, it, vi } from "vitest";
import { FIELD_HEIGHT, startGame, type GameView } from "./engine";
import {
  arrancar,
  crearBucle,
  crearCanvasFalso,
  crearManejadores,
  limpiar,
  type Partida,
} from "./engine.test-utils";

let partida: Partida | undefined;

afterEach(() => {
  partida?.running.destroy();
  partida = undefined;
  limpiar();
});

/** Vista falsa con `render` y `fieldResize` espiados. */
function crearVista() {
  return {
    render: vi.fn<GameView["render"]>(),
    fieldResize: vi.fn<GameView["fieldResize"]>(),
  };
}

/** Arranca un juego con `resize` espiado (campo ancho, spec 09). */
function arrancarConResize() {
  const resize = vi.fn<(w: number, h: number) => void>();
  partida = arrancar({ resize });
  return { p: partida, resize };
}

describe("motor: arranque", () => {
  it("C1: sin contexto 2D, startGame lanza un error", () => {
    crearBucle(0);
    const canvas = crearCanvasFalso({ sinContexto: true });
    const factory = vi.fn(() => ({ update: vi.fn(), draw: vi.fn() }));
    expect(() => startGame(factory, canvas, crearManejadores())).toThrow(
      "No se pudo crear el contexto 2D del canvas.",
    );
    expect(factory).not.toHaveBeenCalled();
  });

  it("C2: font es --font-press-start recortado", () => {
    crearBucle(0);
    const canvas = crearCanvasFalso();
    canvas.style.setProperty("--font-press-start", "  'Press Start 2P'  ");
    let font = "";
    const running = startGame(
      (g) => {
        font = g.font;
        return { update: vi.fn(), draw: vi.fn() };
      },
      canvas,
      crearManejadores(),
    );
    running.destroy();
    expect(font).toBe("'Press Start 2P'");
  });

  it("C2: font es monospace si la variable está vacía", () => {
    partida = arrancar();
    expect(partida.g.font).toBe("monospace");
  });

  it("C3: W arranca con canvas.width y H es FIELD_HEIGHT", () => {
    partida = arrancar({}, { width: 600 });
    expect(partida.g.W).toBe(600);
    expect(partida.g.H).toBe(FIELD_HEIGHT);
    expect(FIELD_HEIGHT).toBe(480);
  });

  it("C4: al arrancar avisa field(480, 480) una vez", () => {
    partida = arrancar();
    expect(partida.manejadores.field).toHaveBeenCalledTimes(1);
    expect(partida.manejadores.field).toHaveBeenCalledWith(480, 480);
    partida.bucle.cuadro(16);
    partida.bucle.cuadro(32);
    expect(partida.manejadores.field).toHaveBeenCalledTimes(1);
  });
});

describe("motor: bucle y dt", () => {
  it("C5: update recibe dt en segundos (16 ms → 0,016)", () => {
    partida = arrancar();
    partida.bucle.cuadro(16);
    expect(partida.juego.update).toHaveBeenCalledTimes(1);
    expect(partida.juego.update.mock.calls[0][0]).toBeCloseTo(0.016);
    partida.bucle.cuadro(48);
    expect(partida.juego.update.mock.calls[1][0]).toBeCloseTo(0.032);
  });

  it("C6: el dt se acota a 0,05 s", () => {
    partida = arrancar();
    const { bucle, juego } = partida;
    bucle.cuadro(50);
    bucle.cuadro(101);
    bucle.cuadro(5101);
    const dts = juego.update.mock.calls.map((c) => c[0]);
    expect(dts[0]).toBeCloseTo(0.05);
    expect(dts[1]).toBeCloseTo(0.05);
    expect(dts[2]).toBeCloseTo(0.05);
  });

  it("C7: draw en cada cuadro; update no en pausa ni tras end()", () => {
    partida = arrancar();
    const { bucle, juego, running, g } = partida;
    bucle.cuadro(16);
    running.setPaused(true);
    bucle.cuadro(32);
    expect(juego.update).toHaveBeenCalledTimes(1);
    expect(juego.draw).toHaveBeenCalledTimes(2);
    running.setPaused(false);
    g.end(10);
    bucle.cuadro(48);
    bucle.cuadro(64);
    expect(juego.update).toHaveBeenCalledTimes(1);
    expect(juego.draw).toHaveBeenCalledTimes(4);
  });

  it("C8: setPaused(false) reanuda update", () => {
    partida = arrancar();
    const { bucle, juego, running } = partida;
    running.setPaused(true);
    bucle.cuadro(16);
    expect(juego.update).not.toHaveBeenCalled();
    running.setPaused(false);
    bucle.cuadro(32);
    expect(juego.update).toHaveBeenCalledTimes(1);
    // El dt cuenta desde el cuadro en pausa (el motor actualiza `last` siempre).
    expect(juego.update.mock.calls[0][0]).toBeCloseTo(0.016);
  });
});

describe("motor: avisos", () => {
  it("C9: end() dos veces avisa over una vez con la primera puntuación", () => {
    partida = arrancar();
    partida.g.end(120);
    partida.g.end(300);
    expect(partida.manejadores.over).toHaveBeenCalledTimes(1);
    expect(partida.manejadores.over).toHaveBeenCalledWith(120);
  });

  it("C10: score, lives y level solo avisan al cambiar", () => {
    partida = arrancar();
    const { g, manejadores } = partida;
    for (const k of ["score", "lives", "level"] as const) {
      g.handlers[k](3);
      g.handlers[k](3);
      expect(manejadores[k]).toHaveBeenCalledTimes(1);
      g.handlers[k](4);
      expect(manejadores[k]).toHaveBeenCalledTimes(2);
      expect(manejadores[k]).toHaveBeenLastCalledWith(4);
      g.handlers[k](3);
      expect(manejadores[k]).toHaveBeenCalledTimes(3);
    }
  });

  it("C11: handlers.over del contexto no se deduplica", () => {
    partida = arrancar();
    partida.g.handlers.over(5);
    partida.g.handlers.over(5);
    expect(partida.manejadores.over).toHaveBeenCalledTimes(2);
    // Tampoco marca la partida como terminada: update sigue llamándose.
    partida.bucle.cuadro(16);
    expect(partida.juego.update).toHaveBeenCalledTimes(1);
  });
});

describe("motor: campo ancho", () => {
  it("C12: setScreenAspect(16/9) ensancha a 853 en el cuadro siguiente", () => {
    const { p, resize } = arrancarConResize();
    p.running.setScreenAspect(16 / 9);
    expect(p.canvas.width).toBe(480);
    expect(p.g.W).toBe(480);
    expect(resize).not.toHaveBeenCalled();
    p.bucle.cuadro(16);
    expect(p.canvas.width).toBe(853);
    expect(p.g.W).toBe(853);
    expect(resize).toHaveBeenCalledWith(853, 480);
    expect(p.manejadores.field).toHaveBeenLastCalledWith(853, 480);
    // resize se aplica antes del update de ese cuadro.
    expect(resize.mock.invocationCallOrder[0]).toBeLessThan(
      p.juego.update.mock.invocationCallOrder[0],
    );
  });

  it("C13: el ancho se limita a [480, 853]", () => {
    const { p, resize } = arrancarConResize();
    p.running.setScreenAspect(1);
    p.bucle.cuadro(16);
    expect(resize).not.toHaveBeenCalled();
    p.running.setScreenAspect(2);
    p.bucle.cuadro(32);
    expect(p.g.W).toBe(853);
    p.running.setScreenAspect(1.5);
    p.bucle.cuadro(48);
    expect(p.g.W).toBe(720);
    p.running.setScreenAspect(0.5);
    p.bucle.cuadro(64);
    expect(p.g.W).toBe(480);
    expect(resize.mock.calls).toEqual([
      [853, 480],
      [720, 480],
      [480, 480],
    ]);
  });

  it("C14: proporciones inválidas se ignoran", () => {
    const { p, resize } = arrancarConResize();
    for (const a of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      p.running.setScreenAspect(a);
      p.bucle.cuadro(16 * (resize.mock.calls.length + 1));
    }
    expect(resize).not.toHaveBeenCalled();
    expect(p.g.W).toBe(480);
    // Una inválida no borra una válida pendiente.
    p.running.setScreenAspect(2);
    p.running.setScreenAspect(Number.NaN);
    p.bucle.cuadro(200);
    expect(p.g.W).toBe(853);
  });

  it("C15: dos setScreenAspect antes de un cuadro: cuenta el último", () => {
    const { p, resize } = arrancarConResize();
    p.running.setScreenAspect(2);
    p.running.setScreenAspect(1.5);
    p.bucle.cuadro(16);
    expect(resize).toHaveBeenCalledTimes(1);
    expect(resize).toHaveBeenCalledWith(720, 480);
  });

  it("C16: sin resize, canvas.width y W no cambian nunca", () => {
    partida = arrancar();
    partida.running.setScreenAspect(16 / 9);
    partida.bucle.cuadro(16);
    expect(partida.canvas.width).toBe(480);
    expect(partida.g.W).toBe(480);
    expect(partida.manejadores.field).toHaveBeenCalledTimes(1);
  });
});

describe("motor: opciones, snapshot y vista", () => {
  it("C17: snapshot se llama una vez y su valor es state", () => {
    const estado = { vivo: true };
    const snapshot = vi.fn(() => estado);
    partida = arrancar({ snapshot });
    partida.bucle.cuadro(16);
    partida.bucle.cuadro(32);
    expect(snapshot).toHaveBeenCalledTimes(1);
    expect(partida.running.state).toBe(estado);
  });

  it("C17: sin snapshot, state es null", () => {
    partida = arrancar();
    expect(partida.running.state).toBeNull();
  });

  it("C18: pauseOnScreenChange y usesPointer valen false por defecto", () => {
    partida = arrancar();
    expect(partida.running.pauseOnScreenChange).toBe(false);
    expect(partida.running.usesPointer).toBe(false);
  });

  it("C18: pauseOnScreenChange y usesPointer copian el valor del juego", () => {
    partida = arrancar({ pauseOnScreenChange: true, usesPointer: true });
    expect(partida.running.pauseOnScreenChange).toBe(true);
    expect(partida.running.usesPointer).toBe(true);
  });

  it("C19: la vista sustituye a draw y recibe dt (0 en pausa o tras end)", () => {
    const { p, resize } = arrancarConResize();
    const vista = crearVista();
    p.running.setView(vista);
    expect(vista.fieldResize).toHaveBeenCalledWith(480, 480);

    p.bucle.cuadro(16);
    expect(p.juego.draw).not.toHaveBeenCalled();
    expect(vista.render).toHaveBeenCalledTimes(1);
    expect(vista.render.mock.calls[0][0]).toBeCloseTo(0.016);

    p.running.setPaused(true);
    p.bucle.cuadro(32);
    expect(vista.render).toHaveBeenLastCalledWith(0);
    p.running.setPaused(false);

    p.running.setScreenAspect(2);
    p.bucle.cuadro(48);
    expect(resize).toHaveBeenCalledWith(853, 480);
    expect(vista.fieldResize).toHaveBeenLastCalledWith(853, 480);
    expect(vista.render.mock.calls[2][0]).toBeCloseTo(0.016);

    p.g.end(1);
    p.bucle.cuadro(64);
    expect(vista.render).toHaveBeenLastCalledWith(0);

    p.running.setView(null);
    p.bucle.cuadro(80);
    expect(vista.render).toHaveBeenCalledTimes(4);
    expect(p.juego.draw).toHaveBeenCalledTimes(1);
  });
});

describe("motor: destroy", () => {
  it("C20: cancela el último cuadro y quita los listeners", () => {
    const quitarWindow = vi.spyOn(window, "removeEventListener");
    partida = arrancar({ usesPointer: true });
    const { running, bucle, canvas, g } = partida;
    const quitarCanvas = vi.spyOn(canvas, "removeEventListener");
    bucle.cuadro(16);
    bucle.cuadro(32);
    const ultimo = bucle.ultimoId();
    running.destroy();
    expect(bucle.cancelados).toEqual([ultimo]);
    expect(bucle.pendientes()).toBe(0);
    const eventosWindow = quitarWindow.mock.calls.map((c) => c[0]);
    expect(eventosWindow).toEqual(
      expect.arrayContaining(["keydown", "keyup", "blur"]),
    );
    const eventosCanvas = quitarCanvas.mock.calls.map((c) => c[0]);
    expect(eventosCanvas).toEqual(
      expect.arrayContaining(["pointermove", "pointerdown"]),
    );
    // Efecto: un keydown tras destroy no marca la tecla.
    window.dispatchEvent(
      new KeyboardEvent("keydown", { code: "ArrowLeft", cancelable: true }),
    );
    expect(g.keys.ArrowLeft).toBeUndefined();
  });

  it("C20: un cuadro pendiente tras destroy no llama a update, draw ni render", () => {
    partida = arrancar();
    const { running, juego } = partida;
    const vista = crearVista();
    running.setView(vista);
    // Se captura el callback pendiente antes de destroy, como haría un rAF ya
    // encolado por el navegador.
    let pendiente: FrameRequestCallback | undefined;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      pendiente = cb;
      return 99;
    });
    partida.bucle.cuadro(16);
    expect(vista.render).toHaveBeenCalledTimes(1);
    running.destroy();
    pendiente?.(32);
    expect(juego.update).toHaveBeenCalledTimes(1);
    expect(juego.draw).not.toHaveBeenCalled();
    expect(vista.render).toHaveBeenCalledTimes(1);
  });
});
