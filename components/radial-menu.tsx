"use client";

// Menú radial de herramientas de la vista 3D (spec 17). Se dibuja como el
// selector de canales de un televisor antiguo: 8 sectores en circunferencia con
// muescas negras entre ellos y un botón central opaco que dice qué hacer.
//
// Se abre desde la cabina manteniendo la tecla del menú (Q por defecto) o con
// un toque. Mantener y soltar sobre un sector lo elige; con un toque se queda
// abierto y se elige con el ratón (pasar y clic) o con las flechas y Enter.
// Esc cierra sin hacer nada. Mientras está abierto se queda con el teclado (en
// fase de captura) salvo F, y su capa transparente se queda con el ratón.
// Solo usa los tonos de la paleta del spec 04; el estado activo se marca con un
// cuadrado negro, nunca con color.
import { useEffect, useMemo, useRef, useState } from "react";

export type RadialAction =
  | "modo-juego"
  | "modo-libre"
  | "tercera"
  | "primera"
  | "general"
  | "iman"
  | "vista-2d"
  | "tecla";

export interface RadialItem {
  action: RadialAction;
  /** Una o dos líneas, en Press Start 2P. */
  label: readonly string[];
  /** Nombre accesible. */
  name: string;
  active?: boolean;
  disabled?: boolean;
  /** Spec 19: elegirlo cambia la modalidad y reinicia la partida (pide
   *  confirmación); su rótulo lleva borde discontinuo. */
  restarts?: boolean;
  /** Spec 20: rótulo con borde discontinuo sin reiniciar (p. ej. MODO LIBRE
   *  deshabilitado con puntero táctil). */
  dashed?: boolean;
}

/** Resultado de proponer una tecla nueva para el menú. */
export type KeyChoice = "ok" | "busy";

// Geometría (px CSS). Radios del spec 17.
const OUTER = 150;
const INNER = 56;
const HUB = 48;
const TICK_IN = 153;
const TICK_OUT = 161;
const SIZE = 2 * (TICK_OUT + 3);
const C = SIZE / 2;
const GAP_DEG = 1.5;
const LABEL_R = (OUTER + INNER) / 2;
const LABEL_PX = 9;
const HUB_PX = 7;
/** Una pulsación más corta que esto es un toque: el menú se queda abierto. */
const TAP_MS = 250;
/** El ratón tiene que moverse algo antes de elegir (si no, elegiría al abrir). */
const MOVE_PX = 6;
const SAVED_MS = 600;

const INK = "#000000";
const PLATE = "#8aa293";
const LINE = "#2f3b34";
const DIM_PLATE = "#748c7d";
const DIM_INK = "#0e1511";

const DEG = Math.PI / 180;
const polar = (r: number, deg: number) =>
  `${(C + r * Math.cos(deg * DEG)).toFixed(2)} ${(C + r * Math.sin(deg * DEG)).toFixed(2)}`;

// Sector i: centrado en −90° + 45°·i (arriba, en el sentido de las agujas).
function sectorPath(i: number): string {
  const a0 = -90 + 45 * i - 22.5 + GAP_DEG;
  const a1 = -90 + 45 * i + 22.5 - GAP_DEG;
  return [
    `M ${polar(OUTER, a0)}`,
    `A ${OUTER} ${OUTER} 0 0 1 ${polar(OUTER, a1)}`,
    `L ${polar(INNER, a1)}`,
    `A ${INNER} ${INNER} 0 0 0 ${polar(INNER, a0)}`,
    "Z",
  ].join(" ");
}

const SECTORS = Array.from({ length: 8 }, (_, i) => sectorPath(i));

/** Rótulo de una tecla a partir de `KeyboardEvent.code`. */
export function keyLabel(code: string): string {
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return `N${code.slice(6)}`;
  const names: Record<string, string> = {
    Backquote: "º",
    Minus: "-",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
    Semicolon: "Ñ",
    Quote: "´",
    Backslash: "Ç",
    Comma: ",",
    Period: ".",
    Slash: "-",
    IntlBackslash: "<",
  };
  return names[code] ?? code.toUpperCase().slice(0, 6);
}

export function RadialMenu({
  items,
  radialKey,
  heldAtOpen,
  hint,
  onAction,
  onClose,
  onKeyChosen,
}: {
  /** Los 8 sectores, en el sentido de las agujas del reloj desde arriba. */
  items: readonly RadialItem[];
  /** `KeyboardEvent.code` de la tecla del menú. */
  radialKey: string;
  /** Se abrió con la tecla pulsada (mantener y soltar); false: con un clic. */
  heldAtOpen: boolean;
  /** Texto del botón central cuando no hay nada elegido. */
  hint: readonly string[];
  onAction: (action: RadialAction) => void;
  onClose: () => void;
  /** Propuesta de tecla nueva (sector TECLA). La cabina valida y la guarda. */
  onKeyChosen: (code: string) => KeyChoice;
}) {
  const [highlight, setHighlight] = useState<number | null>(null);
  const [capture, setCapture] = useState<"off" | "waiting" | "busy" | "saved">(
    "off",
  );
  const [savedKey, setSavedKey] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  // El ratón ya se movió desde que se abrió: hasta entonces no elige nada
  // (el dial aparece bajo un puntero quieto y no debe resaltar ese sector).
  const armedRef = useRef(false);
  const dialRef = useRef<HTMLDivElement>(null);

  // Lo que leen los listeners sin volver a engancharse en cada render.
  const live = useRef({
    highlight,
    capture,
    items,
    radialKey,
    onAction,
    onClose,
    onKeyChosen,
  });
  useEffect(() => {
    live.current = {
      highlight,
      capture,
      items,
      radialKey,
      onAction,
      onClose,
      onKeyChosen,
    };
  });

  // Aparece con una escala corta; con movimiento reducido, sin animación.
  useEffect(() => {
    const dial = dialRef.current;
    if (!dial || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    dial.animate(
      [
        { transform: "scale(0.94)", opacity: 0 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 120, easing: "ease-out" },
    );
  }, []);

  useEffect(() => {
    const openedAt = performance.now();
    let held = heldAtOpen;
    let start: { x: number; y: number } | null = null;
    let savedTimer: number | undefined;

    const usable = (i: number) => !live.current.items[i]?.disabled;
    const step = (from: number | null, dir: 1 | -1) => {
      let i = from ?? (dir === 1 ? -1 : 0);
      for (let n = 0; n < 8; n++) {
        i = (i + dir + 8) % 8;
        if (usable(i)) return i;
      }
      return from;
    };
    const confirm = (i: number | null) => {
      if (i === null || !usable(i)) return false;
      const item = live.current.items[i];
      if (item.action === "tecla") {
        setCapture("waiting");
        return true;
      }
      live.current.onAction(item.action);
      return true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // F (pantalla completa) sigue siendo de la cabina.
      if (e.code === "KeyF" && live.current.capture === "off") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      const state = live.current;
      if (state.capture === "waiting" || state.capture === "busy") {
        if (e.code === "Escape") {
          setCapture("off");
          return;
        }
        if (state.onKeyChosen(e.code) === "busy") setCapture("busy");
        else {
          setSavedKey(keyLabel(e.code));
          setCapture("saved");
          savedTimer = window.setTimeout(
            () => live.current.onClose(),
            SAVED_MS,
          );
        }
        return;
      }
      if (state.capture === "saved") return;
      if (e.code === "Escape") state.onClose();
      else if (e.code === state.radialKey && !held) state.onClose();
      else if (e.code === "ArrowRight" || e.code === "ArrowDown")
        setHighlight((h) => step(h, 1));
      else if (e.code === "ArrowLeft" || e.code === "ArrowUp")
        setHighlight((h) => step(h, -1));
      else if (e.code === "Enter" || e.code === "NumpadEnter")
        confirm(state.highlight);
    };

    // Soltar la tecla del menú: elige el sector resaltado; un toque deja el
    // menú abierto; mantenerla sin elegir nada lo cierra.
    const onKeyUp = (e: KeyboardEvent) => {
      if (!held || e.code !== live.current.radialKey) return;
      held = false;
      if (live.current.capture !== "off") return;
      if (confirm(live.current.highlight)) return;
      if (performance.now() - openedAt >= TAP_MS) live.current.onClose();
    };

    // El ratón elige por ángulo alrededor del centro, también fuera del aro.
    const onPointerMove = (e: PointerEvent) => {
      if (live.current.capture !== "off") return;
      const rect = dialRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (!armedRef.current) {
        start ??= { x: e.clientX, y: e.clientY };
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < MOVE_PX)
          return;
        armedRef.current = true;
      }
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      if (Math.hypot(dx, dy) < INNER / 2) {
        setHighlight(null);
        return;
      }
      const deg = (Math.atan2(dy, dx) / DEG + 90 + 22.5 + 360) % 360;
      const i = Math.floor(deg / 45) % 8;
      setHighlight(usable(i) ? i : null);
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      window.clearTimeout(savedTimer);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [heldAtOpen]);

  const hub = useMemo(() => {
    if (capture === "waiting") return ["PULSA", "LA TECLA", "NUEVA"];
    if (capture === "busy") return ["TECLA", "OCUPADA"];
    if (capture === "saved") return ["TECLA", savedKey];
    if (highlight !== null) return ["SUELTA O", "ENTER"];
    return hint;
  }, [capture, savedKey, highlight, hint]);

  const announce =
    capture === "busy"
      ? "Tecla ocupada, elige otra"
      : capture === "waiting"
        ? "Pulsa la tecla nueva del menú"
        : capture === "saved"
          ? `Tecla del menú: ${savedKey}`
          : highlight !== null
            ? items[highlight].name
            : "";

  return (
    <div
      ref={rootRef}
      // Capa transparente: el clic fuera del dial cierra y no llega a la escena.
      // Spec 20, paso 11: es un contenedor de tamaño para que el dial quepa en
      // pantallas bajas (consola en horizontal en ventana).
      className="absolute inset-0 z-[7] flex items-center justify-center [container-type:size]"
      onPointerDown={(e) => {
        if (e.target === rootRef.current && capture === "off") onClose();
      }}
    >
      <div
        ref={dialRef}
        role="menu"
        aria-label="Herramientas de la vista 3D"
        className="relative shrink-0"
        // Spec 20, paso 11: nunca más grande que la pantalla; el SVG escala con
        // su viewBox y la elección por ángulo usa el centro real del dial.
        style={{
          width: `min(${SIZE}px, 100cqmin)`,
          height: `min(${SIZE}px, 100cqmin)`,
        }}
      >
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="block h-full w-full"
          style={{ fontFamily: "var(--font-press-start), monospace" }}
        >
          {/* Muescas del selector, entre sector y sector */}
          {SECTORS.map((_, i) => {
            const a = -90 + 45 * i + 22.5;
            return (
              <path
                key={`tick-${i}`}
                d={`M ${polar(TICK_IN, a)} L ${polar(TICK_OUT, a)}`}
                stroke={INK}
                strokeWidth={2}
                strokeLinecap="square"
              />
            );
          })}
          {items.map((item, i) => {
            const on = highlight === i;
            const a = -90 + 45 * i;
            const lx = C + LABEL_R * Math.cos(a * DEG);
            const ly = C + LABEL_R * Math.sin(a * DEG);
            const lines = item.label;
            const widest = Math.max(...lines.map((l) => l.length));
            const pip = item.active ? 10 : 0;
            const w = widest * LABEL_PX + 8 + pip;
            const lineH = LABEL_PX + 5;
            const h = lines.length * lineH + 4;
            const ink = item.disabled ? DIM_INK : on ? PLATE : INK;
            const plate = item.disabled ? DIM_PLATE : on ? INK : PLATE;
            return (
              <g
                key={item.action}
                role="menuitem"
                aria-label={
                  item.restarts
                    ? `${item.name} (reinicia la partida)`
                    : item.name
                }
                aria-disabled={item.disabled || undefined}
                aria-current={item.active || undefined}
                className={
                  item.disabled ? "cursor-not-allowed" : "cursor-pointer"
                }
                onPointerEnter={() => {
                  if (!item.disabled && capture === "off" && armedRef.current)
                    setHighlight(i);
                }}
                onClick={() => {
                  if (item.disabled || capture !== "off") return;
                  if (item.action === "tecla") setCapture("waiting");
                  else onAction(item.action);
                }}
              >
                <path
                  d={SECTORS[i]}
                  fill={on ? INK : PLATE}
                  fillOpacity={on ? 1 : 0.72}
                  stroke={LINE}
                  strokeWidth={2}
                />
                <rect
                  x={lx - w / 2}
                  y={ly - h / 2}
                  width={w}
                  height={h}
                  fill={plate}
                  stroke={item.restarts || item.dashed ? ink : undefined}
                  strokeWidth={item.restarts || item.dashed ? 1.5 : undefined}
                  strokeDasharray={
                    item.restarts || item.dashed ? "3 2" : undefined
                  }
                />
                {item.active && (
                  <rect
                    x={lx - w / 2 + 4}
                    y={ly - 3}
                    width={6}
                    height={6}
                    fill={ink}
                  />
                )}
                {lines.map((line, n) => (
                  <text
                    key={n}
                    x={lx + pip / 2}
                    y={ly - h / 2 + 2 + lineH * n + lineH / 2 + 1}
                    fontSize={LABEL_PX}
                    fill={ink}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
          {/* Botón central: opaco, cierra al pulsarlo */}
          <g
            className="cursor-pointer"
            onClick={() => {
              if (capture === "off") onClose();
            }}
          >
            <circle
              cx={C}
              cy={C}
              r={HUB}
              fill={PLATE}
              stroke={INK}
              strokeWidth={2}
            />
            <circle
              cx={C}
              cy={C}
              r={HUB - 6}
              fill="none"
              stroke={LINE}
              strokeWidth={1}
            />
            {hub.map((line, n) => (
              <text
                key={n}
                x={C}
                y={C + (n - (hub.length - 1) / 2) * (HUB_PX + 6)}
                fontSize={HUB_PX}
                fill={INK}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {line}
              </text>
            ))}
          </g>
        </svg>
        <div role="status" aria-live="polite" className="sr-only">
          {announce}
        </div>
      </div>
    </div>
  );
}
