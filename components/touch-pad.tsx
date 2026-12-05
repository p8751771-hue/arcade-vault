"use client";

// Gamepad táctil, variante C "consola portátil" (spec 20). Un solo gamepad para
// todos los juegos: cada juego declara sus botones en `TOUCH_PADS`. Los botones
// pulsan teclas del motor con `RunningGame.input` (sin eventos de teclado).
// Multitáctil: cada botón sigue sus propios dedos (`setPointerCapture`), así que
// se pueden mantener varios a la vez y arrastrar el dedo fuera no suelta la tecla.
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type { KeyCode } from "@/lib/arcade/engine";
import {
  ACTION_LETTERS,
  TOUCH_DIRS,
  type TouchDir,
  type TouchPad,
} from "@/lib/arcade/touch-pad";

export type TouchInput = (code: KeyCode, down: boolean) => void;

export interface TouchKeys {
  /** Teclas que el gamepad mantiene pulsadas ahora (para pintarlas invertidas). */
  down: ReadonlySet<KeyCode>;
  /** Handlers de puntero para el botón de `code`. */
  bind(code: KeyCode): {
    onPointerDown(e: ReactPointerEvent<HTMLElement>): void;
    onPointerUp(e: ReactPointerEvent<HTMLElement>): void;
    onPointerCancel(e: ReactPointerEvent<HTMLElement>): void;
    onLostPointerCapture(e: ReactPointerEvent<HTMLElement>): void;
    onContextMenu(e: ReactPointerEvent<HTMLElement> | React.MouseEvent): void;
  };
}

const NONE: ReadonlySet<KeyCode> = new Set();

// Vibración corta al apoyar el dedo (spec 20). Solo donde existe
// `navigator.vibrate` (no en iPhone) y nunca con movimiento reducido, que se
// lee en cada toque por si cambia durante la partida. Sin interruptor.
const BUZZ_MS = 10;
function buzz(): void {
  if (typeof navigator.vibrate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate(BUZZ_MS);
}

/**
 * Estado de las teclas del gamepad. Solo pulsa con `enabled` (partida en marcha
 * y nada que la pause); al dejar de estarlo, al cambiar de partida, al perder
 * el foco o al ocultar la pestaña suelta todo, para que ninguna tecla se quede
 * pegada.
 */
export function useTouchKeys(
  input: TouchInput | null,
  enabled: boolean,
): TouchKeys {
  // Dedos sobre cada tecla: se suelta cuando se levanta el último.
  const held = useRef(new Map<KeyCode, Set<number>>());
  const [down, setDown] = useState<ReadonlySet<KeyCode>>(NONE);
  const live = useRef({ input, enabled });
  useEffect(() => {
    live.current = { input, enabled };
  }, [input, enabled]);

  const releaseAll = useCallback((to: TouchInput | null) => {
    for (const code of held.current.keys()) to?.(code, false);
    held.current.clear();
    setDown(NONE);
  }, []);

  // Fin de la partida en marcha o pausa: suelta lo que hubiera.
  useEffect(() => {
    if (!enabled || !input) return;
    return () => releaseAll(input);
  }, [enabled, input, releaseAll]);

  useEffect(() => {
    const onBlur = () => releaseAll(live.current.input);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onBlur();
    };
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [releaseAll]);

  const bind = useCallback((code: KeyCode) => {
    const release = (e: ReactPointerEvent<HTMLElement>) => {
      const fingers = held.current.get(code);
      if (!fingers?.delete(e.pointerId)) return;
      if (fingers.size > 0) return;
      held.current.delete(code);
      live.current.input?.(code, false);
      setDown(new Set(held.current.keys()));
    };
    return {
      onPointerDown(e: ReactPointerEvent<HTMLElement>) {
        const { input: send, enabled: on } = live.current;
        if (!on || !send) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        buzz();
        let fingers = held.current.get(code);
        if (!fingers) {
          fingers = new Set();
          held.current.set(code, fingers);
          send(code, true);
        }
        fingers.add(e.pointerId);
        setDown(new Set(held.current.keys()));
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onContextMenu(e: { preventDefault(): void }) {
        e.preventDefault();
      },
    };
  }, []);

  return { down, bind };
}

// Flecha de la cruceta (Press Start 2P no trae flechas).
const ARROW_ROTATION: Record<TouchDir, number> = {
  ArrowUp: 0,
  ArrowRight: 90,
  ArrowDown: 180,
  ArrowLeft: 270,
};
function Arrow({ dir }: { dir: TouchDir }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-[18px] w-[18px]"
      style={{ transform: `rotate(${ARROW_ROTATION[dir]}deg)` }}
    >
      <polygon points="10,2 18,16 2,16" fill="currentColor" />
    </svg>
  );
}

const DIR_NAME: Record<TouchDir, string> = {
  ArrowUp: "Arriba",
  ArrowDown: "Abajo",
  ArrowLeft: "Izquierda",
  ArrowRight: "Derecha",
};

// Geometría de la cruceta en % de su caja cuadrada: brazos de 58 / 172.
const ARM = 33.72;
const EDGE = (100 - ARM) / 2;
const ARM_BOX: Record<TouchDir, React.CSSProperties> = {
  ArrowUp: { left: `${EDGE}%`, top: 0, width: `${ARM}%`, height: `${EDGE}%` },
  ArrowDown: {
    left: `${EDGE}%`,
    top: `${EDGE + ARM}%`,
    width: `${ARM}%`,
    height: `${EDGE}%`,
  },
  ArrowLeft: { left: 0, top: `${EDGE}%`, width: `${EDGE}%`, height: `${ARM}%` },
  ArrowRight: {
    left: `${EDGE + ARM}%`,
    top: `${EDGE}%`,
    width: `${EDGE}%`,
    height: `${ARM}%`,
  },
};

const PLUS = "M57 1.5H115V57H170.5V115H115V170.5H57V115H1.5V57H57Z"; // en un viewBox de 172

/**
 * Cruceta de una pieza. Los brazos que el juego no declara se rayan y no hacen
 * nada. La etiqueta de arriba va encima; las de los lados, bajo su brazo.
 */
export function TouchCross({
  pad,
  keys,
  className = "",
}: {
  pad: TouchPad;
  keys: TouchKeys;
  className?: string;
}) {
  const hatch = useId();
  const unused = TOUCH_DIRS.filter((d) => pad.dirs[d] === undefined);
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <span className="h-4 font-pixel text-[7px] leading-4 text-crt-ink">
        {pad.dirs.ArrowUp ?? ""}
      </span>
      <div className="relative aspect-square w-[var(--cross,172px)] touch-none select-none">
        <svg
          aria-hidden="true"
          viewBox="0 0 172 172"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <pattern
              id={hatch}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="var(--color-crt-line)"
                strokeWidth="3"
              />
            </pattern>
          </defs>
          <path d={PLUS} fill="var(--color-crt-surface)" />
          {unused.map((d) => {
            const r = {
              ArrowUp: [57, 1.5, 58, 55.5],
              ArrowDown: [57, 115, 58, 55.5],
              ArrowLeft: [1.5, 57, 55.5, 58],
              ArrowRight: [115, 57, 55.5, 58],
            }[d];
            return (
              <rect
                key={d}
                x={r[0]}
                y={r[1]}
                width={r[2]}
                height={r[3]}
                fill={`url(#${hatch})`}
              />
            );
          })}
          <circle
            cx="86"
            cy="86"
            r="12"
            fill="none"
            stroke="var(--color-crt-line)"
            strokeWidth="2"
          />
        </svg>
        {TOUCH_DIRS.map((dir) =>
          pad.dirs[dir] === undefined ? null : (
            <button
              key={dir}
              type="button"
              tabIndex={-1}
              aria-label={
                pad.dirs[dir]
                  ? `${DIR_NAME[dir]}: ${pad.dirs[dir]}`
                  : DIR_NAME[dir]
              }
              {...keys.bind(dir)}
              style={ARM_BOX[dir]}
              className={`absolute flex touch-none items-center justify-center select-none ${
                keys.down.has(dir)
                  ? "bg-crt-ink text-crt-invert"
                  : "bg-transparent text-crt-ink"
              }`}
            >
              <Arrow dir={dir} />
            </button>
          ),
        )}
        {/* Contorno encima de los brazos pulsados */}
        <svg
          aria-hidden="true"
          viewBox="0 0 172 172"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d={PLUS}
            fill="none"
            stroke="var(--color-crt-ink)"
            strokeWidth="3"
          />
        </svg>
        {(["ArrowLeft", "ArrowRight"] as const).map((dir) =>
          pad.dirs[dir] ? (
            <span
              key={dir}
              aria-hidden="true"
              className="pointer-events-none absolute top-[70%] w-[33%] text-center font-pixel text-[6px] text-crt-ink-2"
              style={dir === "ArrowLeft" ? { left: 0 } : { right: 0 }}
            >
              {pad.dirs[dir]}
            </span>
          ) : null,
        )}
      </div>
      {pad.dirs.ArrowDown ? (
        <span className="h-4 font-pixel text-[7px] leading-4 text-crt-ink">
          {pad.dirs.ArrowDown}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Botones de acción redondos A / B / X. A es el grande. Con una sola acción, el
 * hueco de B se dibuja discontinuo con "SIN USO". Sin acciones no se pinta nada.
 */
export function TouchActions({
  pad,
  keys,
  className = "",
}: {
  pad: TouchPad;
  keys: TouchKeys;
  className?: string;
}) {
  if (pad.actions.length === 0) return null;
  const slots = [
    "right-0 top-0 h-[88px] w-[88px]", // A
    "bottom-4 left-0 h-[58px] w-[58px]", // B
    "left-0 top-0 h-[58px] w-[58px]", // X
  ];
  return (
    <div className={`relative h-[172px] w-[164px] select-none ${className}`}>
      {pad.actions.slice(0, 3).map(({ code, label }, i) => {
        const on = keys.down.has(code);
        return (
          <div
            key={code}
            className={`absolute flex flex-col items-center ${slots[i]}`}
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label={`${ACTION_LETTERS[i]}: ${label}`}
              {...keys.bind(code)}
              className={`flex h-full w-full shrink-0 touch-none items-center justify-center rounded-full border-[3px] border-crt-ink font-pixel select-none ${
                i === 0 ? "text-[16px]" : "text-[12px]"
              } ${on ? "bg-crt-ink text-crt-invert" : "bg-crt-surface text-crt-ink"}`}
            >
              {ACTION_LETTERS[i]}
            </button>
            <span className="mt-1.5 font-pixel text-[7px] whitespace-nowrap text-crt-ink">
              {label}
            </span>
          </div>
        );
      })}
      {pad.actions.length === 1 && (
        <div
          aria-hidden="true"
          className={`absolute flex flex-col items-center ${slots[1]}`}
        >
          <span className="flex h-full w-full items-center justify-center rounded-full border-[3px] border-dashed border-crt-ink font-pixel text-[12px] text-crt-ink-2">
            B
          </span>
          <span className="mt-1.5 font-pixel text-[6px] whitespace-nowrap text-crt-ink-2">
            SIN USO
          </span>
        </div>
      )}
    </div>
  );
}

/** Botón-píldora de la consola (PAUSA, PANTALLA). Toca 48 px de alto. */
export function ConsolePill({
  children,
  onClick,
  pressed,
  label,
}: {
  children: ReactNode;
  onClick(): void;
  pressed?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className="group flex h-12 min-w-[96px] cursor-pointer touch-manipulation items-center justify-center bg-transparent px-1 select-none"
    >
      <span className="flex h-[22px] w-full -rotate-[20deg] items-center justify-center rounded-full border-2 border-crt-ink bg-crt-surface px-3 font-pixel text-[7px] text-crt-ink group-active:bg-crt-ink group-active:text-crt-invert">
        {children}
      </span>
    </button>
  );
}
