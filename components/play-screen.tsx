"use client";

import Link from "next/link";
import {
  Profiler,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { FpsOverlay, contarRender } from "@/components/fps-overlay";
import { MagnetDialog } from "@/components/magnet/magnet-dialog";
import { MagnetLayer } from "@/components/magnet/magnet-layer";
import { useSession } from "@/components/session-provider";
import { useCoarsePointer } from "@/components/use-coarse-pointer";
import { useFullscreen } from "@/components/use-fullscreen";
import { GameHelpDialog } from "@/components/game-help-dialog";
import {
  ConsolePill,
  TouchActions,
  TouchCross,
  useTouchKeys,
  type TouchInput,
} from "@/components/touch-pad";
import {
  RadialMenu,
  keyLabel,
  type KeyChoice,
  type RadialAction,
  type RadialItem,
} from "@/components/radial-menu";
import {
  expectedCamera,
  useView3D,
  type SavedScore,
} from "@/components/use-view-3d";
import {
  ARCADE_GAMES,
  ARCADE_SKINS_3D,
  GAME_HELP,
  PRUEBA_SKIN_3D,
  TOUCH_PADS,
} from "@/lib/arcade";
import {
  FIELD_HEIGHT,
  FIELD_MIN_WIDTH,
  startGame,
  type KeyCode,
  type RunningGame,
} from "@/lib/arcade/engine";
import { submitScore } from "@/lib/api";
import {
  DIFFICULTY_SHORT,
  gameModeOf,
  modeIdFor,
  modeLabel,
  type Game,
  type ModeId,
} from "@/lib/games";
import { ModeChangeDialog, ModeHudBox } from "@/components/mode-badge";
import type { MagnetState } from "@/lib/magnet";
import {
  PLAYER_NAME_MAX,
  normalizePlayerName,
  readPlayerName,
  savePlayerName,
} from "@/lib/player-name";
import { formatScore } from "@/lib/scores";
import type { CameraKind } from "@/lib/arcade/3d/types";
import {
  DEFAULT_RADIAL_KEY,
  currentRadialKey,
  isReservedRadialKey,
  subscribeRadialKey,
  writeRadialKey,
} from "@/lib/view-preference";

type PlayPhase = "loading" | "running" | "paused" | "over";
type SaveState = "idle" | "saving" | "typing" | "done" | "error";

// Marcadores al empezar una partida. Con un juego real los actualiza el propio
// juego (Canvas → React); con un placeholder se quedan así.
const INITIAL_HUD = { score: 0, lives: 3, level: 1 };

/** Línea de marcadores de la cabecera de la consola (spec 20). */
function consoleHudText(h: typeof INITIAL_HUD): string {
  return `${formatScore(h.score)} · VIDAS ${h.lives} · NIVEL ${h.level}`;
}

// Puntuación del "SIMULAR FIN DE PARTIDA" (solo juegos sin motor). Desde el
// spec 11 el catálogo ya no trae `baseScore`.
const SIMULATED_SCORE = 2500;

// Proporción ancho / alto de la pantalla para el campo del juego (spec 09): solo
// en pantalla completa; en ventana el campo es el cuadrado de siempre.
function currentAspect(): number {
  return document.fullscreenElement
    ? window.innerWidth / window.innerHeight
    : 1;
}

const LOADING_MS = 1100;
// Spec 19: la modalidad de la partida se cierra con el primer punto o a los 3 s.
const MODE_GRACE_MS = 3000;
const serverCamera = () => "general" as const;
const TYPING_MS = 70;
const SAVED_MESSAGE = "PUNTUACIÓN GUARDADA";

// El botón de depuración no debe llegar al usuario final.
const SHOW_SIMULATE_END = process.env.NODE_ENV !== "production";

// Spec 16: escena 3D de prueba con `?skin3d=prueba`, solo fuera de producción.
const noSubscribe = () => () => {};
const sinContar = () => {};
const readPrueba = () =>
  process.env.NODE_ENV !== "production" &&
  new URLSearchParams(window.location.search).get("skin3d") === "prueba";
const serverPrueba = () => false;

// Spec 26: contador de FPS con `?fps=1`, fuera de producción o en un build con
// `NEXT_PUBLIC_FPS_OVERLAY=1` (solo la imagen local `web` cuando se mide).
const readFps = () =>
  (process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_FPS_OVERLAY === "1") &&
  new URLSearchParams(window.location.search).get("fps") === "1";
const serverRadialKey = () => DEFAULT_RADIAL_KEY;

// Teclas de la cabina: se ignoran al escribir el nombre en el modal (spec 11).
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA")
  );
}

// Spec 17: mandos del modo libre, en el rótulo de la pantalla.
const FLY_HINTS = [
  "WASD MOVER",
  "SHIFT RÁPIDO",
  "ESPACIO SUBE",
  "C BAJA",
  "ARRASTRA PARA MIRAR",
  "P SALE",
] as const;

function PixelSpinner({
  rgb,
  className = "",
}: {
  rgb: string;
  className?: string;
}) {
  const color = `rgb(${rgb})`;
  const tone = (a: number) => `rgb(${rgb} / ${a})`;
  return (
    <div
      aria-hidden="true"
      className={`animate-px-spin relative h-11 w-11 ${className}`}
    >
      <div
        className="absolute top-[19px] left-[19px] h-1.5 w-1.5"
        style={{
          background: color,
          boxShadow: `16px 0 0 ${color}, 11px 11px 0 ${tone(0.75)}, 0 16px 0 ${tone(0.55)}, -11px 11px 0 ${tone(0.38)}, -16px 0 0 ${tone(0.24)}, -11px -11px 0 ${tone(0.12)}`,
        }}
      />
    </div>
  );
}

// Spec 04: los marcadores del HUD comparten la paleta (borde crt-ink, etiqueta crt-ink-2);
// antes cada uno tenía su neón (cian, magenta, amarillo) y el de puntuación brillaba.
function HudBox({
  label,
  value,
  valueRef,
  className = "",
}: {
  label: string;
  value: string;
  /** Spec 28: la cabina escribe aquí el valor sin volver a renderizar. */
  valueRef?: (el: HTMLDivElement | null) => void;
  className?: string;
}) {
  return (
    <div
      className={`min-w-0 border-2 border-crt-ink bg-crt-surface px-3 py-[9px] ${className}`}
    >
      <div className="mb-2 font-pixel text-[7px] text-crt-ink-2">{label}</div>
      <div ref={valueRef} className="font-pixel text-sm text-crt-ink">
        {value}
      </div>
    </div>
  );
}

export function PlayScreen({ game }: { game: Game }) {
  const { user } = useSession();
  const player = user?.name ?? "INVITADO";

  // Spec 08: el elemento en pantalla completa es todo el <main> (así el modal de
  // fin se sigue viendo), pero dentro solo se muestra el canvas: sin marco, sin
  // HUD de React, sin botones ni botonera. Queda el HUD que dibuja el propio juego.
  const {
    ref: mainRef,
    supported: canFullscreen,
    active: fullscreen,
    toggle: toggleFullscreen,
  } = useFullscreen<HTMLElement>();

  // En ventana: ancho común del HUD, la cabina y la botonera (spec 07). 170 px =
  // HUD + márgenes + pie de la cabina, para que no haya scroll vertical.
  const columnWidth = "w-[min(100%,860px,calc(100svh_-_170px))]";

  // Spec 09: tamaño lógico del campo, que avisa el motor (480×480 en ventana; en
  // pantalla completa el ancho sigue la proporción de la pantalla, hasta 853).
  const [field, setField] = useState({
    w: FIELD_MIN_WIDTH,
    h: FIELD_HEIGHT,
  });
  // En pantalla completa el contenedor tiene la proporción del campo y es el
  // más grande que quepa en la pantalla, así que no se deforma.
  const fullscreenWidth = `min(100vw, calc(100svh * ${field.w} / ${field.h}))`;

  const [phase, setPhase] = useState<PlayPhase>("loading");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [typed, setTyped] = useState("");
  const saveTimers = useRef<{ type?: number }>({});
  // Spec 11: el nombre que se escribe en el modal (`null` = aún no tocado, se
  // rellena con el recordado), y dos guardas contra guardar dos veces: `saving`
  // (un guardado en curso) y `saveRun` (descarta la respuesta de uno anterior si
  // se reinició la partida mientras tanto).
  const [nameInput, setNameInput] = useState<string | null>(null);
  const saving = useRef(false);
  const saveRun = useRef(0);

  // Juego real (canvas) o placeholder: lo decide el registro, no este componente.
  const factory = ARCADE_GAMES[game.id];
  // Spec 20: gamepad táctil (variante C, consola portátil). Solo los juegos con
  // entrada en `TOUCH_PADS`; la disposición de consola solo se aplica con
  // puntero táctil (`pointer-coarse:`), así que con ratón la cabina no cambia.
  const pad = factory ? TOUCH_PADS[game.id] : undefined;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runningRef = useRef<RunningGame | null>(null);
  // Spec 16: la partida en marcha también como estado (la vista 3D se crea para
  // cada partida) y un contador de partidas para el canvas 3D.
  const [running, setRunning] = useState<RunningGame | null>(null);
  const [runGen, setRunGen] = useState(0);
  // Puntuación guardada con éxito en esta partida: el monumento la destaca.
  const [saved, setSaved] = useState<SavedScore | null>(null);
  // Spec 28: los marcadores cambian mientras se juega y solo son texto: viven
  // en una ref y se escriben directamente en sus nodos, así un punto, una vida
  // o un nivel no vuelven a renderizar la cabina. El JSX lleva los valores
  // iniciales (React no los vuelve a tocar porque no cambian) y cada nodo,
  // al montarse (por ejemplo, al salir de pantalla completa), se rellena con
  // el valor actual.
  const hudRef = useRef({ ...INITIAL_HUD });
  const hudNodes = useRef<{
    score?: HTMLElement | null;
    lives?: HTMLElement | null;
    level?: HTMLElement | null;
    consola?: HTMLElement | null;
  }>({});
  const paintHud = useCallback(() => {
    const h = hudRef.current;
    const n = hudNodes.current;
    if (n.score) n.score.textContent = formatScore(h.score);
    if (n.lives) n.lives.textContent = String(h.lives);
    if (n.level) n.level.textContent = String(h.level);
    if (n.consola) n.consola.textContent = consoleHudText(h);
  }, []);
  const scoreNode = useCallback(
    (el: HTMLElement | null) => {
      hudNodes.current.score = el;
      paintHud();
    },
    [paintHud],
  );
  const livesNode = useCallback(
    (el: HTMLElement | null) => {
      hudNodes.current.lives = el;
      paintHud();
    },
    [paintHud],
  );
  const levelNode = useCallback(
    (el: HTMLElement | null) => {
      hudNodes.current.level = el;
      paintHud();
    },
    [paintHud],
  );
  const consoleNode = useCallback(
    (el: HTMLElement | null) => {
      hudNodes.current.consola = el;
      paintHud();
    },
    [paintHud],
  );
  const [finalScore, setFinalScore] = useState(0);

  // Spec 19: modalidad de la partida: la de la vista y la cámara de juego. Se
  // cierra al acabar la gracia (primer punto o 3 s): desde entonces cambiar de
  // vista o de cámara pide confirmación y reinicia, así que la modalidad viva
  // es siempre la de la partida. Va en estado porque se calcula con datos de
  // `useView3D`, que la necesita para el top del monumento.
  const [runMode, setRunMode] = useState<ModeId>("2d");
  const [graceOver, setGraceOver] = useState(false);

  // Spec 10: el imán. El estado vive aquí porque el diálogo pausa el juego y se
  // pinta dentro del <main>; la capa de la pantalla gestiona el puntero y el
  // temporizador de 10 s. El motor y los juegos no saben nada de esto.
  const [magnet, setMagnet] = useState<MagnetState>("idle");
  const startMagnet = useCallback(() => setMagnet("active"), []);
  const finishMagnet = useCallback(() => setMagnet("dialog"), []);
  const closeMagnet = useCallback(() => setMagnet("idle"), []);
  // Spec 13: la partida en marcha lee el ratón (`usesPointer`): sin imán, para
  // que el clic y el movimiento lleguen al canvas.
  const [usesPointer, setUsesPointer] = useState(false);

  // Spec 14: ayuda "?" del juego (botón y tecla H), solo si el registro la tiene.
  // Mientras está abierta, la partida está en pausa.
  const help = GAME_HELP[game.id];
  const [helpOpen, setHelpOpen] = useState(false);
  const closeHelp = useCallback(() => setHelpOpen(false), []);
  const canOpenHelp =
    !!help &&
    (phase === "running" || phase === "paused") &&
    magnet !== "dialog";
  const toggleHelp = useCallback(() => {
    if (!canOpenHelp) return;
    setHelpOpen((open) => !open);
    // Abrir la ayuda corta el efecto del imán: si no, su diálogo se abriría encima.
    setMagnet("idle");
  }, [canOpenHelp]);

  const clearSaveTimers = useCallback(() => {
    window.clearInterval(saveTimers.current.type);
    saveTimers.current = {};
  }, []);

  // Carga simulada: cada vez que se entra en "loading" pasan ~1,1 s.
  useEffect(() => {
    if (phase !== "loading") return;
    const timer = window.setTimeout(() => setPhase("running"), LOADING_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => clearSaveTimers, [clearSaveTimers]);

  // Spec 20: en pantalla completa con la consola, el campo toma la proporción
  // del hueco de la pantalla (la celda menos el bisel de 26 px y, en vertical,
  // el rótulo de 24 px), no la de la ventana: así los agarres no lo tapan.
  const coarse = useCoarsePointer();
  const cellRef = useRef<HTMLDivElement>(null);
  const screenAspect = useCallback((): number => {
    const cell = cellRef.current;
    if (document.fullscreenElement && pad && coarse && cell) {
      const box = cell.getBoundingClientRect();
      const title = window.matchMedia("(orientation: portrait)").matches
        ? 24
        : 0;
      const w = box.width - 26;
      const h = box.height - 26 - title;
      if (w > 0 && h > 0) return w / h;
    }
    return currentAspect();
  }, [pad, coarse]);
  const screenAspectRef = useRef(screenAspect);
  useEffect(() => {
    screenAspectRef.current = screenAspect;
  }, [screenAspect]);

  // Canvas → React: el juego vive dentro del canvas y avisa de sus cambios. Se
  // arranca al terminar la carga y se destruye al reiniciar o al salir.
  const loaded = phase !== "loading";
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!loaded || !factory || !canvas) return;
    const running = startGame(factory, canvas, {
      score: (value) => {
        hudRef.current.score = value;
        paintHud();
        if (value > 0) setGraceOver(true); // spec 19: el primer punto cierra la modalidad
      },
      lives: (value) => {
        hudRef.current.lives = value;
        paintHud();
      },
      level: (value) => {
        hudRef.current.level = value;
        paintHud();
      },
      over: (value) => {
        setFinalScore(value);
        setPhase("over");
        // Un fin de partida durante el efecto lo cancela y omite el diálogo.
        setMagnet("idle");
        setHelpOpen(false);
      },
      field: (w, h) => setField({ w, h }),
    });
    // Una partida nueva en pantalla completa debe empezar ya con el campo ancho.
    running.setScreenAspect(screenAspectRef.current());
    runningRef.current = running;
    // Spec 13: un juego que usa el ratón no tiene imán.
    setUsesPointer(running.usesPointer);
    setRunning(running);
    setRunGen((n) => n + 1);
    return () => {
      running.destroy();
      runningRef.current = null;
      setRunning(null);
    };
  }, [loaded, factory, paintHud]);

  // Spec 16: vista 3D. Solo con una escena en el registro (o la de prueba) y
  // con un juego real; la escena se carga con `import()` al activar la vista.
  const prueba = useSyncExternalStore(noSubscribe, readPrueba, serverPrueba);
  const fpsOverlay = useSyncExternalStore(noSubscribe, readFps, serverPrueba);
  const {
    has3d,
    available: available3d,
    want3d,
    scene: scene3d,
    camera: camera3d,
    canvas3dRef,
    containerRef: screenRef,
    canvasKey,
    toggleView: toggleView3d,
    magnetEnabled: magnet3d,
    toggleMagnet,
    flying,
    enterFly: enterFly3d,
    exitFly: exitFly3d,
    selectCamera,
    holdFly,
  } = useView3D({
    gameId: game.id,
    gameTitle: game.title,
    loader: factory
      ? prueba
        ? PRUEBA_SKIN_3D
        : (ARCADE_SKINS_3D[game.id] ?? null)
      : null,
    running,
    runGen,
    gameCanvas: canvasRef,
    over: phase === "over",
    saved,
    rankingMode: runMode,
    rankingLabel: modeLabel(gameModeOf(game, runMode)),
  });
  const in3d = scene3d !== null;

  // Spec 19: la cámara de la escena solo se conoce al cargarla; antes vale la
  // que elegirá (`expectedCamera`).
  const pendingCamera = useSyncExternalStore(
    noSubscribe,
    expectedCamera,
    serverCamera,
  );
  const liveMode = modeIdFor(want3d, scene3d ? camera3d : pendingCamera);
  if (liveMode !== runMode) setRunMode(liveMode);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setGraceOver(true), MODE_GRACE_MS);
    return () => window.clearTimeout(timer);
  }, [running]);
  // Spec 17: en 3D el imán solo existe si se encendió desde el menú radial.
  const magnetAllowed =
    (phase === "running" || phase === "paused") &&
    !usesPointer &&
    (!in3d || (magnet3d && !flying));
  // Spec 19: con la partida contando (gracia terminada), cambiar de modalidad
  // pide confirmación y reinicia; antes, cambia sin preguntar.
  const runModeInfo = gameModeOf(game, runMode);
  const [modeChange, setModeChange] = useState<{
    mode: ModeId;
    apply: () => void;
  } | null>(null);
  const counting = graceOver && (phase === "running" || phase === "paused");
  const changeMode = useCallback(
    (target: ModeId, apply: () => void) => {
      if (!counting || target === runMode) apply();
      else setModeChange({ mode: target, apply });
    },
    [counting, runMode],
  );

  // Cambiar de vista corta un efecto del imán en marcha (su capa se desmonta).
  const toggleView = useCallback(() => {
    if (!available3d) return;
    changeMode(modeIdFor(!want3d, scene3d ? camera3d : pendingCamera), () => {
      setMagnet((m) => (m === "active" ? "idle" : m));
      toggleView3d();
    });
  }, [
    available3d,
    changeMode,
    want3d,
    scene3d,
    camera3d,
    pendingCamera,
    toggleView3d,
  ]);

  // Spec 17: modo libre. Entrar pausa la partida (y corta el imán); al salir la
  // cámara vuelve a la de juego y la partida sigue en pausa hasta pulsar P.
  const enterFly = useCallback(() => {
    if (phase !== "running" && phase !== "paused") return;
    setMagnet((m) => (m === "active" ? "idle" : m));
    enterFly3d();
  }, [phase, enterFly3d]);
  const exitFly = useCallback(() => {
    exitFly3d();
    setPhase((p) => (p === "running" ? "paused" : p));
  }, [exitFly3d]);

  // Spec 17: menú radial de herramientas (solo en 3D). `held`: se abrió con la
  // tecla pulsada (mantener y soltar); false: con el botón MENÚ 3D.
  const radialKey = useSyncExternalStore(
    subscribeRadialKey,
    currentRadialKey,
    serverRadialKey,
  );
  const [radial, setRadial] = useState<{ held: boolean } | null>(null);
  const canOpenRadial =
    in3d &&
    (phase === "running" || phase === "paused") &&
    magnet !== "dialog" &&
    !helpOpen;
  const radialOpen = radial !== null && canOpenRadial;
  const openRadial = useCallback(
    (held: boolean) => {
      if (!canOpenRadial) return;
      // Como la ayuda: abrir el menú corta un efecto del imán en marcha.
      setMagnet((m) => (m === "active" ? "idle" : m));
      setRadial({ held });
    },
    [canOpenRadial],
  );
  const closeRadial = useCallback(() => setRadial(null), []);
  useEffect(() => holdFly(radialOpen), [holdFly, radialOpen]);
  // Sector TECLA: rechaza las reservadas ("TECLA OCUPADA") y guarda la nueva.
  const chooseKey = useCallback((code: string): KeyChoice => {
    if (isReservedRadialKey(code)) return "busy";
    writeRadialKey(code);
    return "ok";
  }, []);

  const radialItems: RadialItem[] = [
    {
      action: "modo-juego",
      label: ["MODO", "JUEGO"],
      name: "Modo juego",
      active: !flying,
    },
    // Spec 20: con puntero táctil no hay mando de vuelo: MODO LIBRE se
    // deshabilita (rótulo discontinuo, "NO TÁCTIL").
    coarse
      ? {
          action: "modo-libre",
          label: ["MODO LIBRE", "NO TÁCTIL"],
          name: "Modo libre: no disponible con pantalla táctil",
          disabled: true,
          dashed: true,
        }
      : {
          action: "modo-libre",
          label: ["MODO", "LIBRE"],
          name: "Modo libre: volar con la partida en pausa",
          active: flying,
        },
    ...(
      [
        ["tercera", "TERCERA", "Cámara en tercera persona"],
        ["primera", "PRIMERA", "Cámara en primera persona"],
        ["general", "GENERAL", "Cámara general"],
      ] as const
    ).map(([kind, label, name]): RadialItem => ({
      action: kind,
      label: [
        label,
        DIFFICULTY_SHORT[gameModeOf(game, modeIdFor(true, kind)).difficulty],
      ],
      name,
      restarts: counting && modeIdFor(true, kind) !== runMode,
      active: !flying && camera3d === kind,
      disabled: !scene3d?.cameras.some((c) => c.kind === kind),
    })),
    {
      action: "iman",
      label: ["IMÁN", magnet3d ? "SÍ" : "NO"],
      name: magnet3d ? "Apagar el imán" : "Encender el imán",
      active: magnet3d,
    },
    {
      action: "vista-2d",
      label: ["VISTA", "2D"],
      name: "Volver a la vista 2D",
      restarts: counting,
    },
    {
      action: "tecla",
      label: ["TECLA", keyLabel(radialKey)],
      name: "Cambiar la tecla del menú",
    },
  ];

  const runRadial = (action: RadialAction) => {
    setRadial(null);
    // Salir del vuelo nunca reanuda la partida bajo los pies de quien juega.
    const pauseIfFlying = () => {
      if (flying) setPhase((p) => (p === "running" ? "paused" : p));
    };
    switch (action) {
      case "modo-juego":
        if (flying) exitFly();
        else setPhase((p) => (p === "paused" ? "running" : p));
        break;
      case "modo-libre":
        if (!flying) enterFly();
        break;
      case "tercera":
      case "primera":
      case "general":
        changeMode(modeIdFor(true, action), () => {
          pauseIfFlying();
          selectCamera(action satisfies CameraKind);
        });
        break;
      case "iman":
        if (magnet3d) setMagnet((m) => (m === "active" ? "idle" : m));
        toggleMagnet();
        break;
      case "vista-2d":
        pauseIfFlying();
        toggleView();
        break;
      case "tecla":
        break; // lo resuelve el propio menú
    }
  };

  // React → Canvas: la pausa es de la aplicación; el juego no tiene control propio.
  // También se pausa mientras el diálogo del imán está abierto; al cerrarlo el
  // juego vuelve al estado que tenía (si ya estaba en pausa, sigue en pausa).
  useEffect(() => {
    runningRef.current?.setPaused(
      phase === "paused" ||
        magnet === "dialog" ||
        helpOpen ||
        flying ||
        radialOpen ||
        modeChange !== null,
    );
  }, [phase, magnet, helpOpen, flying, radialOpen, modeChange]);

  // Spec 20: el gamepad solo pulsa con la partida en marcha y sin nada que la pause: el motor sí
  // registraría teclas en pausa.
  const touchEnabled =
    phase === "running" &&
    magnet !== "dialog" &&
    !helpOpen &&
    !flying &&
    !radialOpen &&
    modeChange === null;
  // Spec 20: en 3D las pulsaciones del gamepad pasan por `Scene3D.mapKey` igual
  // que las del teclado (CULEBRA: flechas relativas a la cabeza en TERCERA y
  // PRIMERA). Al soltar se suelta la tecla que se envió al pulsar.
  const touchInput = useMemo<TouchInput | null>(() => {
    if (!running) return null;
    const sent = new Map<KeyCode, KeyCode | null>();
    return (code, down) => {
      if (down) {
        const mapped = scene3d?.mapKey?.(code);
        const target = mapped === undefined ? code : (mapped as KeyCode | null);
        sent.set(code, target);
        if (target) running.input(target, true);
        return;
      }
      const target = sent.has(code) ? sent.get(code) : code;
      sent.delete(code);
      if (target) running.input(target, false);
    };
  }, [running, scene3d]);
  const touchKeys = useTouchKeys(touchInput, touchEnabled);
  const hasActions = (pad?.actions.length ?? 0) > 0;
  // Carcasa de la consola: rejilla que ocupa la pantalla del móvil. En
  // vertical: cabecera, pantalla, cruceta + acciones y píldoras; en
  // horizontal: agarre izquierdo, pantalla y agarre derecho. Columnas
  // `minmax(0,1fr)` (no `1fr` como el resto de rejillas): sin referencia que
  // pida ensanchar, y así la cruceta y las acciones nunca desbordan a 360 px.
  const consoleLayout = pad
    ? `pointer-coarse:m-1.5 pointer-coarse:grid pointer-coarse:h-[calc(100svh_-_12px)] pointer-coarse:min-h-0 pointer-coarse:items-center pointer-coarse:gap-2 pointer-coarse:rounded-[26px] pointer-coarse:border-[3px] pointer-coarse:border-crt-ink pointer-coarse:bg-crt-surface pointer-coarse:p-3 pointer-coarse:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] pointer-coarse:grid-rows-[auto_minmax(0,1fr)_auto_auto] ${
        hasActions
          ? "pointer-coarse:[grid-template-areas:'head_head'_'screen_screen'_'left_right'_'foot_foot']"
          : "pointer-coarse:[grid-template-areas:'head_head'_'screen_screen'_'left_left'_'foot_foot']"
      } pointer-coarse:landscape:grid-cols-[auto_minmax(0,1fr)_auto] pointer-coarse:landscape:grid-rows-[minmax(0,1fr)] pointer-coarse:landscape:gap-3 pointer-coarse:landscape:p-2.5 pointer-coarse:landscape:[grid-template-areas:'left_screen_right']`
    : "";

  // React → Canvas: la proporción de la pantalla. Se recalcula al entrar y salir
  // de pantalla completa y mientras se redimensiona la ventana: al entrar, el
  // navegador aún no ha cambiado el tamaño de la ventana, así que el aviso
  // definitivo llega con el evento `resize`.
  useEffect(() => {
    const apply = () => runningRef.current?.setScreenAspect(screenAspect());
    apply();
    if (!fullscreen) return;
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [fullscreen, screenAspect]);

  // Spec 12: un juego puede pedir que entrar o salir de pantalla completa pause
  // la partida en marcha (`pauseOnScreenChange`). Se escucha el mismo evento del
  // que sale `fullscreen`, así cubre el botón, la tecla F y Esc. Solo desde
  // "running": la carga, la pausa y el modal de fin no cambian.
  useEffect(() => {
    const onChange = () => {
      if (!runningRef.current?.pauseOnScreenChange) return;
      setPhase((p) => (p === "running" ? "paused" : p));
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Pausa solo desde "running" / "paused": ignora la carga y el modal de fin.
  const togglePause = useCallback(() => {
    setPhase((p) =>
      p === "running" ? "paused" : p === "paused" ? "running" : p,
    );
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      // Spec 11: escribir el nombre en el modal no debe pausar ni cambiar de pantalla.
      if (isTyping(e.target)) return;
      if (modeChange) return; // spec 19: el aviso de modalidad tiene sus teclas
      // Spec 17: la tecla del menú radial lo abre (también en modo libre).
      if (e.code === radialKey) {
        openRadial(true);
        return;
      }
      // Spec 17: en modo libre P y Esc vuelven a la cámara de juego (en pausa).
      if (flying) {
        if (e.code === "KeyP" || e.code === "Escape") exitFly();
        else if (e.code === "KeyF") toggleFullscreen();
        return;
      }
      // Con el diálogo del imán o la ayuda abiertos, P no cambia la pausa.
      if (e.code === "KeyP") {
        if (magnet !== "dialog" && !helpOpen) togglePause();
      } else if (e.code === "KeyF") toggleFullscreen();
      else if (e.code === "KeyH")
        toggleHelp(); // spec 14: solo con ayuda
      else if (e.code === "KeyV") toggleView(); // spec 16: solo con 3D
      // Spec 17: C ya no cicla cámaras (lo hace el menú radial).
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    togglePause,
    toggleFullscreen,
    toggleHelp,
    magnet,
    helpOpen,
    toggleView,
    flying,
    exitFly,
    radialKey,
    openRadial,
    modeChange,
  ]);

  // Solo para los placeholders: un juego real termina por sí mismo.
  const simulateEnd = () => {
    if (phase !== "running" && phase !== "paused") return;
    setFinalScore(SIMULATED_SCORE);
    setPhase("over");
  };

  const restart = () => {
    clearSaveTimers();
    saveRun.current += 1; // descarta un guardado en curso
    saving.current = false;
    setSaveState("idle");
    setNameInput(null); // la próxima vez vuelve a rellenarse con el nombre recordado
    setTyped("");
    hudRef.current = { ...INITIAL_HUD };
    paintHud();
    setSaved(null);
    setMagnet("idle");
    setHelpOpen(false);
    setRadial(null);
    setGraceOver(false); // spec 19: la partida nueva elige su modalidad
    setModeChange(null);
    setPhase("loading");
  };

  // Nombre del modal: lo escrito, o el último recordado, o el de la sesión simulada.
  // Solo se lee mientras el modal está abierto (nunca en el servidor).
  const playerName =
    nameInput ??
    (phase === "over" ? (readPlayerName() ?? user?.name ?? "") : "");

  const save = async () => {
    const name = playerName.trim();
    if (!name || saving.current) return;
    if (saveState !== "idle" && saveState !== "error") return;
    saving.current = true;
    const run = ++saveRun.current;
    setSaveState("saving");
    try {
      // Solo un juego con motor guarda en la base: el fin simulado de un
      // placeholder no escribe nada en `scores`.
      if (factory) await submitScore(game.id, runMode, name, finalScore);
    } catch (error) {
      console.error("[jugar] no se pudo guardar la puntuación", error);
      if (run === saveRun.current) {
        saving.current = false;
        setSaveState("error");
      }
      return;
    }
    if (run !== saveRun.current) return; // se reinició la partida mientras guardaba
    saving.current = false;
    savePlayerName(name);
    setTyped("");
    setSaveState("typing");
    let n = 0;
    saveTimers.current.type = window.setInterval(() => {
      n += 1;
      setTyped(SAVED_MESSAGE.slice(0, n));
      if (n >= SAVED_MESSAGE.length) {
        window.clearInterval(saveTimers.current.type);
        setSaveState("done");
        setSaved({ name, score: finalScore }); // spec 16: refresca el monumento
      }
    }, TYPING_MS);
  };

  // Spec 20: botones de la consola. Cada uno se pinta en la cabecera / el pie
  // (vertical) y en un agarre (horizontal); el CSS muestra solo uno.
  const consoleHelp = help && (
    <button
      type="button"
      onClick={toggleHelp}
      aria-label="Ayuda del juego"
      aria-haspopup="dialog"
      className="h-12 w-12 cursor-pointer border-2 border-crt-ink bg-transparent font-pixel text-[14px] text-crt-ink active:bg-crt-ink active:text-crt-invert"
    >
      ?
    </button>
  );
  const consoleExit = (
    <Link
      href={`/juegos/${game.id}`}
      className="flex h-12 items-center border-2 border-crt-ink bg-transparent px-3.5 font-pixel text-[9px] text-crt-ink no-underline active:bg-crt-ink active:text-crt-invert"
    >
      SALIR
    </Link>
  );
  const consolePause = (
    <ConsolePill onClick={togglePause}>
      {phase === "paused" ? "REANUDAR" : "PAUSA"}
    </ConsolePill>
  );
  const consoleScreen = canFullscreen && (
    <ConsolePill onClick={toggleFullscreen}>
      {fullscreen ? "VENTANA" : "PANTALLA"}
    </ConsolePill>
  );
  const console3d = (
    <>
      {has3d && (
        <button
          type="button"
          onClick={toggleView}
          disabled={!available3d}
          aria-pressed={available3d ? want3d : undefined}
          className={`h-12 border-2 border-crt-ink px-3 font-pixel text-[8px] ${
            want3d
              ? "bg-crt-ink text-crt-invert"
              : "bg-transparent text-crt-ink"
          } ${available3d ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}
        >
          {available3d ? "VISTA 3D" : "3D NO DISPONIBLE"}
        </button>
      )}
      {in3d && (
        <button
          type="button"
          onClick={() => openRadial(false)}
          aria-haspopup="menu"
          aria-label="Herramientas 3D"
          className="h-12 cursor-pointer border-2 border-crt-ink bg-transparent px-3 font-pixel text-[8px] text-crt-ink active:bg-crt-ink active:text-crt-invert"
        >
          MENÚ 3D
        </button>
      )}
    </>
  );

  return (
    // Spec 28: cuenta los commits de la cabina para `?fps=1` (renders por
    // segundo en el contador y en el proyecto `rendimiento`). Siempre montado,
    // para que activarlo no cambie el árbol; sin `?fps=1` no cuenta nada.
    <Profiler id="cabina" onRender={fpsOverlay ? contarRender : sinContar}>
      <main
        ref={mainRef}
        className={`animate-fade-slide relative z-[1] flex flex-col items-center ${
          // Fuera de pantalla completa el fondo lo pone la página; dentro, el
          // navegador solo dibuja este elemento y sería negro.
          fullscreen
            ? "h-screen justify-center bg-crt-bg"
            : "min-h-screen gap-4 px-3.5 pt-3.5 pb-7"
        } ${consoleLayout}`}
      >
        {fpsOverlay && <FpsOverlay />}
        {/* HUD de React: no se muestra en pantalla completa */}
        {!fullscreen && (
          <div
            className={`flex ${columnWidth} flex-wrap items-stretch justify-between gap-2.5 ${
              pad ? "pointer-coarse:hidden" : ""
            }`}
          >
            {/* Spec 16: con VISTA 3D y CÁMARA los botones pasan a otra fila
              antes que aplastar los marcadores. */}
            <div
              className={`flex min-w-0 flex-1 flex-wrap gap-2.5 ${
                has3d ? "basis-[320px]" : ""
              }`}
            >
              <HudBox
                label="PUNTUACIÓN"
                value={formatScore(INITIAL_HUD.score)}
                valueRef={scoreNode}
                className="flex-[2_1_120px]"
              />
              <HudBox
                label="VIDAS"
                value={String(INITIAL_HUD.lives)}
                valueRef={livesNode}
                className="flex-[1_1_60px]"
              />
              <HudBox
                label="NIVEL"
                value={String(INITIAL_HUD.level)}
                valueRef={levelNode}
                className="flex-[1_1_60px]"
              />
              <div className="min-w-0 flex-[2_1_110px] border-2 border-crt-line bg-crt-surface px-3 py-[9px]">
                <div className="mb-2 font-pixel text-[7px] text-crt-ink-2">
                  JUGADOR
                </div>
                <div className="truncate text-base font-bold text-crt-ink">
                  {player}
                </div>
              </div>
              {factory && (
                <ModeHudBox
                  mode={runModeInfo}
                  ranked={runModeInfo.ranked}
                  className="flex-[2_1_120px]"
                />
              )}
            </div>
            <div className={`flex flex-wrap gap-2.5 ${has3d ? "ml-auto" : ""}`}>
              {help && (
                <button
                  type="button"
                  onClick={toggleHelp}
                  aria-label="Ayuda del juego"
                  aria-haspopup="dialog"
                  aria-keyshortcuts="H"
                  className="cursor-pointer border-2 border-crt-ink bg-transparent px-3.5 py-2.5 font-pixel text-[14px] text-crt-ink hover:bg-crt-ink hover:text-crt-invert active:scale-[0.92]"
                >
                  ?
                </button>
              )}
              {has3d && (
                <button
                  type="button"
                  onClick={toggleView}
                  disabled={!available3d}
                  aria-pressed={available3d ? want3d : undefined}
                  aria-keyshortcuts="V"
                  className={`border-2 border-crt-ink px-3.5 py-2.5 font-pixel text-[10px] ${
                    want3d
                      ? "bg-crt-ink text-crt-invert"
                      : "bg-transparent text-crt-ink"
                  } ${
                    available3d
                      ? "cursor-pointer hover:bg-crt-ink hover:text-crt-invert active:scale-[0.92]"
                      : "cursor-not-allowed opacity-50"
                  }`}
                >
                  {available3d ? "VISTA 3D" : "3D NO DISPONIBLE"}
                </button>
              )}
              {in3d && (
                // Spec 17: abre el menú radial (antes ciclaba cámaras con C).
                <button
                  type="button"
                  onClick={() => openRadial(false)}
                  aria-haspopup="menu"
                  aria-label={`Herramientas 3D (tecla ${keyLabel(radialKey)})`}
                  aria-keyshortcuts={keyLabel(radialKey)}
                  className="flex cursor-pointer flex-col items-center justify-center gap-1 border-2 border-crt-ink bg-transparent px-3.5 py-1.5 font-pixel text-[10px] text-crt-ink hover:bg-crt-ink hover:text-crt-invert active:scale-[0.92]"
                >
                  <span>MENÚ 3D</span>
                  <span className="text-[8px]">
                    {flying
                      ? "LIBRE"
                      : (scene3d?.cameras.find((c) => c.kind === camera3d)
                          ?.label ?? "")}{" "}
                    · {keyLabel(radialKey)}
                  </span>
                </button>
              )}
              {canFullscreen && (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-keyshortcuts="F"
                  className="cursor-pointer border-2 border-crt-ink bg-transparent px-3.5 py-2.5 font-pixel text-[10px] text-crt-ink hover:bg-crt-ink hover:text-crt-invert active:scale-[0.92]"
                >
                  PANTALLA COMPLETA
                </button>
              )}
              <button
                type="button"
                onClick={togglePause}
                className="cursor-pointer border-2 border-crt-ink bg-transparent px-3.5 font-pixel text-[10px] text-crt-ink hover:bg-crt-ink hover:text-crt-invert active:scale-[0.92]"
              >
                {phase === "paused" ? "REANUDAR" : "PAUSA"}
              </button>
              <Link
                href={`/juegos/${game.id}`}
                className="flex cursor-pointer items-center border-2 border-crt-ink bg-transparent px-3.5 font-pixel text-[10px] text-crt-ink no-underline hover:bg-crt-ink hover:text-crt-invert active:scale-[0.92]"
              >
                SALIR
              </Link>
            </div>
          </div>
        )}

        {/* Spec 20: cabecera de la consola (solo con puntero táctil y en vertical) */}
        {pad && (
          <div className="hidden w-full min-w-0 flex-col gap-1 [grid-area:head] pointer-coarse:flex pointer-coarse:landscape:hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-[10px] text-crt-ink">
                ARCADE VAULT
              </span>
              <span className="flex gap-2">
                {consoleHelp}
                {consoleExit}
              </span>
            </div>
            <div className="truncate text-center font-pixel text-[7px] leading-[1.6] text-crt-ink-2">
              <span ref={consoleNode}>{consoleHudText(INITIAL_HUD)}</span>
              {factory ? ` · ${runModeInfo.name}` : ""}
            </div>
          </div>
        )}

        {/* Spec 20: con la consola, la pantalla ocupa su celda y se ajusta a ella
          (consultas de contenedor); sin ella, esta caja no existe para el layout. */}
        <div
          ref={cellRef}
          className={
            pad
              ? "contents pointer-coarse:flex pointer-coarse:h-full pointer-coarse:min-h-0 pointer-coarse:w-full pointer-coarse:items-center pointer-coarse:justify-center pointer-coarse:[container-type:size] pointer-coarse:[grid-area:screen]"
              : "contents"
          }
        >
          {/* Marco de la máquina (en pantalla completa: solo el canvas, sin marco) */}
          <div
            className={`${
              fullscreen
                ? ""
                : `${columnWidth} rounded-[38px] p-[clamp(10px,3.2vw,24px)]`
            } ${
              // Spec 20: en la consola, el marco es el bisel oscuro de la pantalla.
              pad
                ? "pointer-coarse:w-auto! pointer-coarse:rounded-[12px] pointer-coarse:border-[3px] pointer-coarse:border-crt-ink pointer-coarse:bg-crt-line! pointer-coarse:p-2.5 pointer-coarse:shadow-none!"
                : ""
            }`}
            style={
              fullscreen
                ? { width: fullscreenWidth }
                : {
                    // Spec 04: marco del televisor en la paleta; solo sombras negras.
                    background: "var(--color-crt-surface)",
                    boxShadow:
                      "0 0 0 2px rgb(0 0 0 / 0.65), 0 30px 60px rgb(0 0 0 / 0.35), inset 0 -6px 14px rgb(0 0 0 / 0.2)",
                  }
            }
          >
            <div
              ref={screenRef}
              className={`relative overflow-hidden bg-crt-well ${
                fullscreen ? "" : "aspect-square rounded-[26px/22px]"
              } ${
                // Spec 20: la mayor pantalla con la proporción del campo que quepa en
                // la celda, descontando bisel (26 px) y rótulo del juego (--title).
                pad
                  ? "[--title:0px] pointer-coarse:w-[min(calc(100cqw_-_26px),calc((100cqh_-_26px_-_var(--title))*var(--fa)))] pointer-coarse:rounded-none pointer-coarse:border-2 pointer-coarse:border-crt-ink pointer-coarse:portrait:[--title:24px]"
                  : ""
              }`}
              style={{
                // Spec 20: proporción del campo para el ancho de la consola.
                ...({ "--fa": field.w / field.h } as CSSProperties),
                ...(fullscreen
                  ? { aspectRatio: `${field.w} / ${field.h}` }
                  : { boxShadow: "inset 0 0 0 3px rgb(0 0 0 / 0.65)" }),
              }}
            >
              {factory ? (
                // Juego real: 480×480 lógicos, el CSS lo escala a la pantalla.
                <>
                  <canvas
                    ref={canvasRef}
                    width={480}
                    height={480}
                    aria-label={`Pantalla de ${game.title}`}
                    // Spec 16: en 3D sigue recibiendo el ratón (juego y vuelo del modo libre).
                    style={in3d ? { opacity: 0 } : undefined}
                    className="absolute inset-0 block h-full w-full touch-none"
                  />
                  {/* Spec 16: canvas de la vista 3D, uno nuevo por partida */}
                  {want3d && (
                    <canvas
                      key={canvasKey}
                      ref={canvas3dRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 block h-full w-full"
                    />
                  )}
                  {/* Spec 10: puntero de imán, cartel y disparo del efecto.
                  Spec 17: en 3D no se monta hasta encenderlo en el menú. */}
                  {(!in3d || magnet3d) && (
                    <MagnetLayer
                      enabled={magnetAllowed}
                      gameCanvas={in3d ? canvas3dRef : canvasRef}
                      state={magnet}
                      onTrigger={startMagnet}
                      onFinish={finishMagnet}
                    />
                  )}
                </>
              ) : (
                // Pantalla placeholder: aún no hay juego
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-crt-well px-6 text-center">
                  <div className="font-pixel text-[clamp(14px,4vw,24px)] leading-[1.4] text-crt-ink">
                    {game.title}
                  </div>
                  <div className="font-pixel text-[10px] leading-[1.8] text-crt-ink-2">
                    EL JUEGO AÚN NO ESTÁ DISPONIBLE
                  </div>
                </div>
              )}
              {/* Viñeta y scanlines de la pantalla (no en pantalla completa) */}
              {!fullscreen && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(ellipse at 50% 50%, transparent 55%, rgb(0 0 0 / 0.25) 100%)",
                      boxShadow: "inset 0 0 60px rgb(0 0 0 / 0.3)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "repeating-linear-gradient(to bottom, rgb(0 0 0 / 0) 0, rgb(0 0 0 / 0) 2px, rgb(0 0 0 / 0.08) 3px)",
                    }}
                  />
                </>
              )}
              {phase === "loading" && (
                <div
                  role="status"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-[22px] overflow-hidden bg-crt-well"
                >
                  <div
                    aria-hidden="true"
                    className="animate-wipe absolute inset-x-0 top-0 h-2/5"
                    style={{
                      background:
                        "linear-gradient(to bottom, transparent, rgb(0 0 0 / 0.12), transparent)",
                    }}
                  />
                  <PixelSpinner rgb="0 0 0" />
                  <div className="animate-blink relative font-pixel text-xs text-crt-ink">
                    CARGANDO...
                  </div>
                </div>
              )}
              {/* Spec 17: rótulo del modo libre (la tarjeta de pausa no tapa el vuelo) */}
              {flying && (
                <div
                  role="status"
                  className="pointer-events-none absolute inset-x-0 top-3 z-[6] flex flex-col items-center gap-1.5 px-3 text-center"
                >
                  <span className="border-2 border-crt-ink bg-crt-surface px-2.5 py-1.5 font-pixel text-[9px] leading-[1.6] text-crt-ink">
                    MODO LIBRE · JUEGO EN PAUSA
                  </span>
                  <span className="flex max-w-[360px] flex-wrap justify-center gap-x-2 border-2 border-crt-line bg-crt-surface px-2 py-1 font-pixel text-[7px] leading-[1.8] text-crt-ink">
                    {FLY_HINTS.map((hint, i) => (
                      <span key={hint} className="whitespace-nowrap">
                        {hint}
                        {i < FLY_HINTS.length - 1 ? " ·" : ""}
                      </span>
                    ))}
                  </span>
                </div>
              )}
              {phase === "paused" && !flying && !radialOpen && (
                <div
                  role="status"
                  // Spec 16: en 3D deja pasar el ratón (el vuelo mira arrastrando en pausa).
                  className={`absolute inset-0 flex flex-col items-center justify-center gap-4 bg-crt-well/90 ${
                    in3d ? "pointer-events-none" : ""
                  }`}
                >
                  <div className="font-pixel text-[26px] text-crt-ink">
                    PAUSA
                  </div>
                  <div className="text-[15px] text-crt-ink-2">
                    {/* En pantalla completa no se ve el botón REANUDAR */}
                    <span className={pad ? "pointer-coarse:hidden" : ""}>
                      {fullscreen
                        ? "Pulsa P para reanudar"
                        : "Pulsa REANUDAR o la tecla P"}
                    </span>
                    {pad && (
                      <span className="hidden pointer-coarse:inline">
                        Toca REANUDAR para seguir
                      </span>
                    )}
                  </div>
                </div>
              )}
              {/* Spec 17: menú radial, centrado en la pantalla de la cabina */}
              {radialOpen && radial && (
                <RadialMenu
                  items={radialItems}
                  radialKey={radialKey}
                  heldAtOpen={radial.held}
                  hint={["ELIGE", "ESC SALE"]}
                  onAction={runRadial}
                  onClose={closeRadial}
                  onKeyChosen={chooseKey}
                />
              )}
              {fullscreen && (
                // Salir de pantalla completa. Abajo a la derecha: arriba el canvas
                // dibuja "NIVEL n". Semitransparente para no tapar el juego.
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="Salir de pantalla completa"
                  className={`absolute right-3 bottom-3 z-10 cursor-pointer border-2 border-crt-ink bg-crt-surface/70 px-3 py-2 font-pixel text-[10px] text-crt-ink opacity-70 hover:bg-crt-ink hover:text-crt-invert hover:opacity-100 focus-visible:opacity-100 ${
                    pad ? "pointer-coarse:hidden" : ""
                  }`}
                >
                  VENTANA
                </button>
              )}
              {/* Spec 20: en horizontal en ventana se juega igual; este aviso
                invita a la pantalla completa (toca 48 px de alto). Abajo:
                arriba el canvas dibuja la puntuación y el nivel. */}
              {pad && canFullscreen && !fullscreen && (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="absolute inset-x-0 bottom-0 z-10 mx-auto hidden h-12 w-fit cursor-pointer items-end justify-center bg-transparent pointer-coarse:landscape:flex"
                >
                  <span className="mb-1 border-2 border-crt-ink bg-crt-surface px-2 py-1 font-pixel text-[7px] text-crt-ink active:bg-crt-ink active:text-crt-invert">
                    TOCA: PANTALLA COMPLETA
                  </span>
                </button>
              )}
            </div>
            {pad && (
              <div className="hidden justify-center pt-2 pointer-coarse:portrait:flex">
                <span className="bg-crt-surface px-2 py-0.5 font-pixel text-[7px] leading-[1.6] text-crt-ink">
                  {game.title}
                </span>
              </div>
            )}
            {!fullscreen && (
              <div
                className={`flex items-center justify-between gap-2 px-2.5 pt-3 ${
                  pad ? "pointer-coarse:hidden" : ""
                }`}
              >
                <span className="font-pixel text-[8px] tracking-[2px] text-crt-ink-2">
                  ARCADE VAULT
                </span>
                <span className="flex items-center gap-3">
                  {canFullscreen && (
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-keyshortcuts="F"
                      className="cursor-pointer border-2 border-crt-ink bg-transparent px-2.5 py-1.5 font-pixel text-[8px] text-crt-ink hover:bg-crt-ink hover:text-crt-invert active:scale-[0.92]"
                    >
                      PANTALLA COMPLETA
                    </button>
                  )}
                  <span className="h-2.5 w-2.5 rounded-full bg-crt-ink" />
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Spec 20: gamepad táctil, variante C (consola portátil). En vertical,
          cruceta y A / B / X bajo la pantalla; en horizontal, en los agarres de
          los lados con las píldoras. Oculto con el modal de fin. */}
        {pad && (
          <div className="hidden flex-col items-center justify-center gap-1 justify-self-center [grid-area:left] [--cross:172px] max-[381px]:[--cross:150px] pointer-coarse:flex pointer-coarse:landscape:h-full pointer-coarse:landscape:justify-between pointer-coarse:landscape:[--cross:148px]">
            <div className="hidden w-full flex-col items-start gap-0.5 pointer-coarse:landscape:flex">
              <span className="font-pixel text-[8px] text-crt-ink">
                ARCADE VAULT
              </span>
              {consolePause}
            </div>
            {phase !== "over" && <TouchCross pad={pad} keys={touchKeys} />}
            <div className="hidden gap-1.5 pointer-coarse:landscape:flex">
              {console3d}
            </div>
          </div>
        )}
        {pad && (
          <div
            className={`hidden flex-col items-center justify-center gap-1 justify-self-center [grid-area:right] pointer-coarse:flex pointer-coarse:landscape:h-full pointer-coarse:landscape:justify-between ${
              hasActions ? "" : "pointer-coarse:portrait:hidden"
            }`}
          >
            <div className="hidden flex-col items-end gap-0.5 pointer-coarse:landscape:flex">
              <span className="flex gap-1.5">
                {consoleHelp}
                {consoleExit}
              </span>
              {consoleScreen}
            </div>
            {phase !== "over" && (
              // A 360 px de ancho, cruceta y tres acciones solo caben algo más pequeñas.
              <TouchActions
                pad={pad}
                keys={touchKeys}
                className="max-[381px]:scale-90"
              />
            )}
            <span
              aria-hidden="true"
              className="hidden h-1 pointer-coarse:landscape:block"
            />
          </div>
        )}
        {pad && (
          <div className="hidden w-full flex-wrap items-center justify-center gap-x-2 [grid-area:foot] pointer-coarse:flex pointer-coarse:landscape:hidden">
            {consolePause}
            {consoleScreen}
            {console3d}
            {!has3d && (
              <span
                aria-hidden="true"
                className="h-8 w-14"
                style={{
                  background:
                    "repeating-linear-gradient(-60deg, transparent 0 7px, var(--color-crt-line) 7px 10px)",
                }}
              />
            )}
          </div>
        )}

        {SHOW_SIMULATE_END && !factory && !fullscreen && phase !== "over" && (
          <button
            type="button"
            onClick={simulateEnd}
            className="btn-crt text-[9px]"
          >
            SIMULAR FIN DE PARTIDA
          </button>
        )}

        {magnet === "dialog" && <MagnetDialog onClose={closeMagnet} />}

        {help && helpOpen && <GameHelpDialog help={help} onClose={closeHelp} />}

        {modeChange && (
          <ModeChangeDialog
            mode={gameModeOf(game, modeChange.mode)}
            onConfirm={() => {
              modeChange.apply();
              restart();
            }}
            onCancel={() => setModeChange(null)}
          />
        )}

        {phase === "over" && (
          <div
            // Spec 16: en 3D sin velo y abajo a la izquierda, para ver el monumento.
            className={`fixed inset-0 z-[150] flex p-4 ${
              in3d
                ? // Spec 20, paso 11: con la consola en horizontal, centrado para
                  // no tapar los botones de los lados.
                  "items-end justify-start pointer-coarse:landscape:justify-center pointer-coarse:landscape:p-2"
                : "items-center justify-center bg-black/60"
            }`}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="game-over-title"
              // Spec 20, paso 11: en pantallas bajas se desplaza en vez de
              // cortarse por arriba.
              className={`animate-modal-in flex max-h-full w-full overflow-y-auto ${
                in3d ? "max-w-[420px]" : "max-w-[480px]"
              } flex-col items-center gap-5 border-[3px] border-crt-ink bg-crt-surface px-6 py-[30px] text-center pointer-coarse:landscape:gap-3 pointer-coarse:landscape:py-4`}
            >
              <div
                id="game-over-title"
                className="animate-flicker font-pixel text-[clamp(20px,5vw,28px)] text-crt-ink"
              >
                FIN DEL JUEGO
              </div>
              <div className="font-pixel text-[9px] text-crt-ink-2">
                PUNTUACIÓN FINAL
              </div>
              <div className="font-pixel text-[clamp(24px,7vw,36px)] text-crt-ink">
                {formatScore(finalScore)}
              </div>
              {factory && (
                <div className="font-pixel text-[9px] leading-[1.6] text-crt-ink-2">
                  {modeLabel(runModeInfo)}
                </div>
              )}

              {factory && !runModeInfo.ranked && (
                <p className="m-0 text-base text-crt-ink-2">
                  Esta modalidad no tiene ranking en este juego: la puntuación
                  no se guarda.
                </p>
              )}
              {(saveState === "idle" || saveState === "error") &&
                (!factory || runModeInfo.ranked) && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void save();
                    }}
                    className="flex w-full flex-col gap-2.5"
                  >
                    <label className="flex flex-col gap-2 text-left">
                      <span className="font-pixel text-[9px] text-crt-ink-2">
                        TU NOMBRE
                      </span>
                      {/* Spec 22: con puntero táctil no se enfoca solo, para que no
                        se abra el teclado del móvil (ni escriba un dedo que
                        sigue en el gamepad); con ratón y teclado, como siempre. */}
                      <input
                        type="text"
                        autoFocus={!coarse}
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={PLAYER_NAME_MAX}
                        value={playerName}
                        onChange={(e) =>
                          setNameInput(normalizePlayerName(e.target.value))
                        }
                        placeholder="ESCRIBE TU NOMBRE"
                        className="input-crt w-full uppercase"
                      />
                    </label>
                    {saveState === "error" && (
                      <div
                        role="alert"
                        className="border-2 border-crt-err bg-crt-surface px-3 py-2.5 text-left text-sm text-crt-ink"
                      >
                        No se pudo guardar la puntuación. Revisa tu conexión e
                        inténtalo de nuevo.
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={!playerName.trim()}
                      className="btn-crt-solid p-[15px] text-[11px] disabled:pointer-events-none disabled:opacity-50"
                    >
                      {saveState === "error"
                        ? "REINTENTAR"
                        : "GUARDAR PUNTUACIÓN"}
                    </button>
                    <span className="text-sm text-crt-ink-2">
                      Tu nombre aparecerá en el Salón de la Fama.
                    </span>
                  </form>
                )}
              {saveState === "saving" && (
                <div
                  role="status"
                  className="flex h-[52px] items-center gap-3.5"
                >
                  <PixelSpinner rgb="0 0 0" className="scale-[0.7]" />
                  <span className="font-pixel text-[10px] text-crt-ink">
                    GUARDANDO...
                  </span>
                </div>
              )}
              {(saveState === "typing" || saveState === "done") && (
                <div
                  role="status"
                  aria-label={saveState === "done" ? SAVED_MESSAGE : undefined}
                  className="flex h-[52px] items-center font-pixel text-[clamp(11px,3vw,14px)] text-crt-ink"
                >
                  {typed}
                  <span
                    aria-hidden="true"
                    className="animate-blink ml-1 inline-block h-4 w-2.5 bg-crt-ink"
                  />
                </div>
              )}

              <div className="flex w-full flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={restart}
                  className="btn-crt flex-[1_1_150px] leading-[1.5]"
                >
                  JUGAR DE NUEVO
                </button>
                <Link
                  href="/biblioteca"
                  className="btn-crt flex-[1_1_150px] text-center leading-[1.5] no-underline hover:text-crt-invert"
                >
                  VOLVER AL VAULT
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </Profiler>
  );
}
