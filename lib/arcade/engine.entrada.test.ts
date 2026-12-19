// Pruebas de entrada del motor (spec 32, criterios E1–E14): teclado, alias,
// `hit` / `pressed`, `blur`, `input()` y ratón.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameView, KeyCode } from "./engine";
import { arrancar, limpiar, type Partida } from "./engine.test-utils";

let partida: Partida | undefined;

afterEach(() => {
  partida?.running.destroy();
  partida = undefined;
  limpiar();
});

interface Modificadores {
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

/** Lanza un `keydown` sobre `window` y devuelve el evento. */
function bajar(code: string, mods: Modificadores = {}): KeyboardEvent {
  const e = new KeyboardEvent("keydown", { code, cancelable: true, ...mods });
  window.dispatchEvent(e);
  return e;
}

/** Lanza un `keyup` sobre `window` y devuelve el evento. */
function subir(code: string, mods: Modificadores = {}): KeyboardEvent {
  const e = new KeyboardEvent("keyup", { code, cancelable: true, ...mods });
  window.dispatchEvent(e);
  return e;
}

interface OpcionesPuntero {
  clientX?: number;
  clientY?: number;
  pointerType?: string;
  button?: number;
}

/**
 * Lanza un evento de puntero sobre el canvas. Si la versión de jsdom no
 * respetara `pointerType` o `button`, se fijan con `defineProperty`.
 */
function puntero(
  canvas: HTMLCanvasElement,
  tipo: "pointermove" | "pointerdown",
  {
    clientX = 0,
    clientY = 0,
    pointerType = "mouse",
    button = 0,
  }: OpcionesPuntero,
): PointerEvent {
  const e = new PointerEvent(tipo, {
    clientX,
    clientY,
    pointerType,
    button,
    bubbles: true,
  });
  if (e.pointerType !== pointerType) {
    Object.defineProperty(e, "pointerType", { value: pointerType });
  }
  if (e.button !== button)
    Object.defineProperty(e, "button", { value: button });
  canvas.dispatchEvent(e);
  return e;
}

describe("motor: teclado", () => {
  it("E1: por defecto W A S D llegan como flechas", () => {
    partida = arrancar();
    for (const code of ["KeyW", "KeyA", "KeyS", "KeyD"]) bajar(code);
    expect(partida.g.pressed).toEqual([
      "ArrowUp",
      "ArrowLeft",
      "ArrowDown",
      "ArrowRight",
    ]);
    expect(partida.g.keys).toEqual({
      ArrowUp: true,
      ArrowLeft: true,
      ArrowDown: true,
      ArrowRight: true,
    });
  });

  it("E2: con wasdAsArrows false, A y D llegan con su código y W y S no marcan nada", () => {
    partida = arrancar({ wasdAsArrows: false });
    for (const code of ["KeyW", "KeyA", "KeyS", "KeyD"]) bajar(code);
    expect(partida.g.pressed).toEqual(["KeyA", "KeyD"]);
    expect(partida.g.keys).toEqual({ KeyA: true, KeyD: true });
    // Las flechas siguen funcionando sin alias.
    bajar("ArrowUp");
    expect(partida.g.pressed).toEqual(["KeyA", "KeyD", "ArrowUp"]);
  });

  it("E3: una tecla ajena no marca nada ni llama a preventDefault", () => {
    partida = arrancar();
    const z = bajar("KeyZ");
    const enter = bajar("Enter");
    expect(z.defaultPrevented).toBe(false);
    expect(enter.defaultPrevented).toBe(false);
    expect(partida.g.pressed).toEqual([]);
    expect(partida.g.keys).toEqual({});
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Meta", { metaKey: true }],
    ["Alt", { altKey: true }],
  ])("E4: con %s pulsado el keydown se ignora", (_nombre, mods) => {
    partida = arrancar();
    const e = bajar("ArrowLeft", mods);
    expect(e.defaultPrevented).toBe(false);
    expect(partida.g.pressed).toEqual([]);
    expect(partida.g.keys.ArrowLeft).toBeUndefined();
  });

  it("E5: preventDefault solo con la partida en marcha", () => {
    partida = arrancar();
    expect(bajar("Space").defaultPrevented).toBe(true);
    subir("Space");

    partida.running.setPaused(true);
    const enPausa = bajar("Space");
    expect(enPausa.defaultPrevented).toBe(false);
    // En pausa la tecla se registra igualmente.
    expect(partida.g.keys.Space).toBe(true);
    subir("Space");

    partida.running.setPaused(false);
    expect(bajar("ArrowUp").defaultPrevented).toBe(true);

    partida.g.end(10);
    expect(bajar("ArrowDown").defaultPrevented).toBe(false);
  });

  it("E6: un keydown repetido sin keyup deja la tecla una sola vez en pressed", () => {
    partida = arrancar();
    bajar("ArrowLeft");
    bajar("ArrowLeft");
    bajar("KeyA"); // alias de ArrowLeft
    expect(partida.g.pressed).toEqual(["ArrowLeft"]);
    // Tras soltarla vuelve a contar.
    subir("ArrowLeft");
    bajar("ArrowLeft");
    expect(partida.g.pressed).toEqual(["ArrowLeft", "ArrowLeft"]);
  });

  it("E7: pressed conserva el orden y hit solo es true en el cuadro siguiente", () => {
    partida = arrancar();
    const { g, juego, bucle } = partida;
    const vistos: { pressed: KeyCode[]; hitSpace: boolean; hitUp: boolean }[] =
      [];
    juego.update.mockImplementation(() => {
      vistos.push({
        pressed: [...g.pressed],
        hitSpace: g.hit("Space"),
        hitUp: g.hit("ArrowUp"),
      });
    });
    bajar("Space");
    bajar("ArrowRight");
    bajar("ArrowUp");
    bucle.cuadro(16);
    bucle.cuadro(32);
    expect(vistos).toEqual([
      {
        pressed: ["Space", "ArrowRight", "ArrowUp"],
        hitSpace: true,
        hitUp: true,
      },
      // La tecla sigue mantenida (keys), pero ya no es pulsación nueva.
      { pressed: [], hitSpace: false, hitUp: false },
    ]);
    expect(g.keys.Space).toBe(true);
  });

  it("E8: tras cada cuadro pressed está vacío y es el mismo array", () => {
    partida = arrancar();
    const referencia = partida.g.pressed;
    bajar("Space");
    expect(referencia).toEqual(["Space"]);
    partida.bucle.cuadro(16);
    expect(partida.g.pressed).toBe(referencia);
    expect(referencia).toEqual([]);
    bajar("ArrowLeft");
    partida.bucle.cuadro(32);
    expect(partida.g.pressed).toBe(referencia);
    expect(referencia).toHaveLength(0);
  });

  it("E9: una tecla pulsada en pausa entra en pressed y se pierde sin llegar a update", () => {
    partida = arrancar();
    const { g, juego, bucle, running } = partida;
    running.setPaused(true);
    bajar("Space");
    expect(g.pressed).toEqual(["Space"]);
    bucle.cuadro(16);
    expect(juego.update).not.toHaveBeenCalled();
    expect(g.pressed).toEqual([]);
    running.setPaused(false);
    let hit: boolean | undefined;
    juego.update.mockImplementation(() => {
      hit = g.hit("Space");
    });
    bucle.cuadro(32);
    expect(juego.update).toHaveBeenCalledTimes(1);
    expect(hit).toBe(false);
  });

  it("E10: keyup suelta la tecla, también con un modificador, y blur suelta todas", () => {
    partida = arrancar();
    const { g } = partida;
    bajar("ArrowLeft");
    subir("ArrowLeft", { ctrlKey: true });
    expect(g.keys.ArrowLeft).toBe(false);

    bajar("KeyD"); // alias: suelta ArrowRight con su keyup
    subir("KeyD", { altKey: true, metaKey: true });
    expect(g.keys.ArrowRight).toBe(false);

    // Una tecla ajena en keyup no toca nada.
    subir("KeyZ");
    expect(g.keys).toEqual({ ArrowLeft: false, ArrowRight: false });

    bajar("ArrowUp");
    bajar("Space");
    window.dispatchEvent(new Event("blur"));
    expect(g.keys).toEqual({
      ArrowLeft: false,
      ArrowRight: false,
      ArrowUp: false,
      Space: false,
    });
  });

  it("E11: input pulsa y suelta como el teclado, sin alias, y no hace nada tras destroy", () => {
    partida = arrancar();
    const { g, running } = partida;
    running.input("KeyA", true);
    expect(g.keys.KeyA).toBe(true);
    expect(g.keys.ArrowLeft).toBeUndefined();
    expect(g.pressed).toEqual(["KeyA"]);

    running.input("KeyA", true); // repetida sin soltar: no es nueva
    expect(g.pressed).toEqual(["KeyA"]);

    running.input("Space", true);
    expect(g.pressed).toEqual(["KeyA", "Space"]);
    running.input("KeyA", false);
    expect(g.keys.KeyA).toBe(false);

    running.destroy();
    running.input("ArrowUp", true);
    running.input("Space", false);
    expect(g.keys.ArrowUp).toBeUndefined();
    expect(g.keys.Space).toBe(true);
    expect(g.pressed).toEqual(["KeyA", "Space"]);
    partida = undefined; // ya destruida
  });
});

describe("motor: ratón", () => {
  it("E12: sin usesPointer un pointermove no cambia pointer", () => {
    partida = arrancar();
    const { g, canvas } = partida;
    puntero(canvas, "pointermove", { clientX: 100, clientY: 200 });
    puntero(canvas, "pointerdown", { clientX: 100, clientY: 200 });
    expect(g.pointer).toEqual({ x: 0, y: 0, moved: false, pressed: false });
  });

  it("E13: con usesPointer el ratón pasa a coordenadas lógicas", () => {
    partida = arrancar(
      { usesPointer: true },
      { width: 480, rect: { left: 10, top: 20, width: 240, height: 240 } },
    );
    const { g, canvas } = partida;
    puntero(canvas, "pointermove", { clientX: 70, clientY: 140 });
    // nx = 60 / 240 = 0,25 → 0,25 × W (480); ny = 120 / 240 = 0,5 → 0,5 × H.
    expect(g.pointer).toEqual({ x: 120, y: 240, moved: true, pressed: false });
  });

  it("E13: con usesPointer el dedo y el lápiz se ignoran", () => {
    partida = arrancar({ usesPointer: true });
    const { g, canvas } = partida;
    for (const pointerType of ["touch", "pen"]) {
      puntero(canvas, "pointermove", { clientX: 50, clientY: 60, pointerType });
      puntero(canvas, "pointerdown", { clientX: 50, clientY: 60, pointerType });
    }
    expect(g.pointer).toEqual({ x: 0, y: 0, moved: false, pressed: false });
  });

  it("E13: el botón derecho no marca pressed ni mueve", () => {
    partida = arrancar({ usesPointer: true });
    const { g, canvas } = partida;
    puntero(canvas, "pointerdown", { clientX: 50, clientY: 60, button: 2 });
    expect(g.pointer).toEqual({ x: 0, y: 0, moved: false, pressed: false });
  });

  it("E13: el clic izquierdo marca pressed y moved, y vuelven a false tras cada cuadro, también en pausa", () => {
    partida = arrancar({ usesPointer: true });
    const { g, canvas, bucle, running, juego } = partida;
    let visto: unknown;
    juego.update.mockImplementation(() => {
      visto = { ...g.pointer };
    });
    puntero(canvas, "pointerdown", { clientX: 48, clientY: 96 });
    expect(g.pointer).toEqual({ x: 48, y: 96, moved: true, pressed: true });
    bucle.cuadro(16);
    expect(visto).toEqual({ x: 48, y: 96, moved: true, pressed: true });
    // La posición se conserva; moved y pressed duran un cuadro.
    expect(g.pointer).toEqual({ x: 48, y: 96, moved: false, pressed: false });

    running.setPaused(true);
    puntero(canvas, "pointerdown", { clientX: 240, clientY: 240 });
    expect(g.pointer).toEqual({ x: 240, y: 240, moved: true, pressed: true });
    bucle.cuadro(32);
    expect(g.pointer).toEqual({ x: 240, y: 240, moved: false, pressed: false });
  });

  it("E13: las coordenadas usan el W actual tras ensanchar el campo", () => {
    partida = arrancar({ usesPointer: true, resize: vi.fn() });
    const { g, canvas, bucle, running } = partida;
    running.setScreenAspect(16 / 9);
    bucle.cuadro(16);
    expect(g.W).toBe(853);
    puntero(canvas, "pointermove", { clientX: 240, clientY: 120 });
    expect(g.pointer.x).toBeCloseTo(0.5 * 853);
    expect(g.pointer.y).toBe(120);
  });

  it.each([
    ["ancho", { width: 0 }],
    ["alto", { height: 0 }],
  ])(
    "E14: con el %s del rect a 0 la posición no cambia, pero pointerdown marca pressed",
    (_nombre, rect) => {
      partida = arrancar({ usesPointer: true }, { rect });
      const { g, canvas } = partida;
      puntero(canvas, "pointermove", { clientX: 100, clientY: 100 });
      expect(g.pointer).toEqual({ x: 0, y: 0, moved: false, pressed: false });
      // Comportamiento actual (spec 32): `readPointer` sale sin tocar nada,
      // pero `onPointerDown` marca `pressed` igualmente, sin posición nueva.
      puntero(canvas, "pointerdown", { clientX: 100, clientY: 100 });
      expect(g.pointer).toEqual({ x: 0, y: 0, moved: false, pressed: true });
    },
  );

  it("E14: con una vista cuyo unproject devuelve true se usan sus coordenadas", () => {
    partida = arrancar(
      { usesPointer: true },
      { rect: { left: 0, top: 0, width: 200, height: 100 } },
    );
    const { g, canvas, running } = partida;
    const unproject = vi.fn<NonNullable<GameView["unproject"]>>(
      (_nx, _ny, out) => {
        out.x = 7;
        out.y = 9;
        return true;
      },
    );
    running.setView({ render: vi.fn(), fieldResize: vi.fn(), unproject });
    puntero(canvas, "pointermove", { clientX: 50, clientY: 25 });
    expect(unproject).toHaveBeenCalledWith(0.25, 0.25, expect.any(Object));
    expect(g.pointer).toEqual({ x: 7, y: 9, moved: true, pressed: false });
    puntero(canvas, "pointerdown", { clientX: 50, clientY: 25 });
    expect(g.pointer.pressed).toBe(true);
  });

  it("E14: con una vista cuyo unproject devuelve false la posición no cambia, pero pointerdown marca pressed", () => {
    partida = arrancar({ usesPointer: true });
    const { g, canvas, running } = partida;
    const unproject = vi.fn<NonNullable<GameView["unproject"]>>(() => false);
    running.setView({ render: vi.fn(), fieldResize: vi.fn(), unproject });
    puntero(canvas, "pointermove", { clientX: 100, clientY: 100 });
    expect(unproject).toHaveBeenCalledTimes(1);
    expect(g.pointer).toEqual({ x: 0, y: 0, moved: false, pressed: false });
    // Comportamiento actual (spec 32): un clic fuera del campo según la
    // cámara no mueve el puntero, pero sí deja `pressed` en true.
    puntero(canvas, "pointerdown", { clientX: 100, clientY: 100 });
    expect(g.pointer).toEqual({ x: 0, y: 0, moved: false, pressed: true });
  });

  it("E14: una vista sin unproject usa la regla lineal", () => {
    partida = arrancar({ usesPointer: true });
    const { g, canvas, running } = partida;
    running.setView({ render: vi.fn(), fieldResize: vi.fn() });
    puntero(canvas, "pointermove", { clientX: 120, clientY: 360 });
    expect(g.pointer).toEqual({ x: 120, y: 360, moved: true, pressed: false });
  });
});
