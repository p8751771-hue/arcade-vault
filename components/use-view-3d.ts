"use client";

// Vista 3D de la cabina (spec 16). Carga la escena del juego con `import()`
// solo cuando la vista es 3D, la pone en la partida con `setView`, la cambia
// de cámara, le pasa el ranking del juego y la libera al volver a 2D, al
// reiniciar y al desmontar. Si three.js no carga, la escena lanza (sin WebGL)
// o se pierde el contexto, vuelve a 2D sin reiniciar la partida y la vista 3D
// queda "NO DISPONIBLE" hasta salir de la cabina. No conoce ningún juego.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import type {
  CameraInfo,
  CameraKind,
  FlyInput,
  RankingRow,
  Scene3D,
  Scene3DLoader,
} from "@/lib/arcade/3d/types";
import type { RunningGame } from "@/lib/arcade/engine";
import type { GameId, ModeId } from "@/lib/games";
import type { ScoreEntry } from "@/lib/scores";
import { fetchTopScoresClient } from "@/lib/scores-client";
import {
  readCamera,
  readViewMode,
  saveCamera,
  saveViewMode,
} from "@/lib/view-preference";

// Spec 17: teclas del vuelo libre. No llegan al juego ni a la cabina.
const FLY_KEYS: ReadonlySet<string> = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "Space",
  "KeyC",
  "ShiftLeft",
  "ShiftRight",
]);

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const reducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
// `localStorage` no avisa de cambios hechos en esta misma pestaña.
const noSubscribe = () => () => {};

export interface SavedScore {
  name: string;
  score: number;
}

// Filas del monumento. La puntuación guardada desde esta cabina sale destacada:
// la fila con su nombre y sus puntos y el `created_at` más reciente; si no
// entra en el top, una fila 11 "TU PUNTUACIÓN" sin posición.
function toRows(entries: ScoreEntry[], saved: SavedScore | null): RankingRow[] {
  let mine: ScoreEntry | null = null;
  if (saved) {
    for (const entry of entries) {
      if (entry.name !== saved.name || entry.score !== saved.score) continue;
      if (!mine || entry.date > mine.date) mine = entry;
    }
  }
  const rows: RankingRow[] = entries.map((entry, i) => ({
    pos: i + 1,
    name: entry.name,
    score: entry.score,
    highlight: entry === mine,
  }));
  if (saved && !mine)
    rows.push({
      pos: 0,
      name: saved.name,
      score: saved.score,
      highlight: true,
    });
  return rows;
}

/**
 * Spec 20, paso 10: la última cámara elegida a mano en esta visita. Con
 * movimiento reducido la primera escena arranca en GENERAL (spec 16), pero una
 * elección explícita se respeta en las partidas siguientes: si no, "CAMBIAR Y
 * REINICIAR" (spec 19) reiniciaba en GENERAL y la cámara elegida se perdía.
 */
let chosenCamera: CameraKind | null = null;

/**
 * Spec 19: la cámara con la que arrancará la escena antes de que cargue (la de
 * `initialCamera` sin conocer aún sus cámaras), para saber la modalidad de la
 * partida desde el primer cuadro. Solo en el cliente.
 */
export function expectedCamera(): CameraKind {
  if (reducedMotion()) return chosenCamera ?? "general";
  const remembered = readCamera();
  return remembered === "general" ||
    remembered === "tercera" ||
    remembered === "primera"
    ? remembered
    : "tercera";
}

function initialCamera(cameras: readonly CameraInfo[]): CameraKind {
  const has = (kind: CameraKind | null) =>
    !!kind && cameras.some((c) => c.kind === kind);
  if (reducedMotion()) {
    return chosenCamera && has(chosenCamera) ? chosenCamera : "general";
  }
  const remembered = readCamera();
  if (has(remembered)) return remembered as CameraKind;
  return has("tercera") ? "tercera" : cameras[0].kind;
}

export function useView3D({
  gameId,
  gameTitle,
  loader,
  running,
  runGen,
  gameCanvas,
  over,
  saved,
  rankingMode,
  rankingLabel,
}: {
  gameId: GameId;
  gameTitle: string;
  /** Cargador de la escena (registro o escena de prueba), o null sin 3D. */
  loader: Scene3DLoader | null;
  running: RunningGame | null;
  /** Cambia con cada partida: la escena y su canvas son de una sola partida. */
  runGen: number;
  gameCanvas: RefObject<HTMLCanvasElement | null>;
  /** La partida terminó: la cámara viaja al monumento. */
  over: boolean;
  /** Puntuación guardada con éxito en esta partida (para destacarla). */
  saved: SavedScore | null;
  /** Spec 19: modalidad de la partida; el monumento enseña su top. */
  rankingMode: ModeId;
  /** Spec 19: "3D PRIMERA · MUY DIFÍCIL", bajo el título del monumento. */
  rankingLabel: string;
}) {
  // Vista pedida: la recordada en `av_view` (leída en el cliente, después de
  // hidratar) hasta que se pulsa el botón o V.
  const remembered = useSyncExternalStore(
    noSubscribe,
    () => readViewMode() === "3d",
    () => false,
  );
  const [override, setOverride] = useState<boolean | null>(null);
  const want3d = override ?? remembered;
  const [unavailable, setUnavailable] = useState(false);
  const [scene, setScene] = useState<Scene3D | null>(null);
  const [camera, setCamera] = useState<CameraKind>("general");
  // Spec 17: en 3D el ratón es para mirar; el imán arranca apagado en cada
  // escena y solo se enciende desde el sector IMÁN del menú radial.
  const [magnetEnabled, setMagnetEnabled] = useState(false);
  // Spec 17: modo libre (cámara "vuelo", partida en pausa).
  const [flying, setFlying] = useState(false);
  const canvas3dRef = useRef<HTMLCanvasElement>(null);
  // Spec 17: mandos del vuelo libre, un objeto vivo que lee el rig.
  const flyRef = useRef<FlyInput>({
    forward: 0,
    right: 0,
    up: 0,
    fast: false,
    lookDx: 0,
    lookDy: 0,
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const available = !!loader && !unavailable;
  const active = want3d && available;

  const fail = useCallback((error: unknown) => {
    console.warn("[jugar] vista 3D no disponible", error);
    setUnavailable(true);
  }, []);

  // Crear la escena para esta partida y liberarla al salir de 3D o de la partida.
  useEffect(() => {
    const canvas = canvas3dRef.current;
    const pointerElement = gameCanvas.current;
    if (!active || !loader || !running || !canvas || !pointerElement) return;
    let cancelled = false;
    let created: Scene3D | null = null;
    const onLost = (event: Event) => {
      event.preventDefault();
      if (!cancelled) fail(new Error("webglcontextlost"));
    };
    canvas.addEventListener("webglcontextlost", onLost);

    loader()
      .then((factory) => {
        if (cancelled) return; // la partida se reinició o se volvió a 2D
        const field = {
          W: pointerElement.width,
          H: pointerElement.height,
        };
        created = factory({
          canvas,
          pointerElement,
          usesPointer: running.usesPointer,
          state: running.state,
          field,
          font:
            getComputedStyle(pointerElement)
              .getPropertyValue("--font-press-start")
              .trim() || "monospace",
          gameTitle,
          reducedMotion,
          fly: flyRef.current,
        });
        const box = containerRef.current?.getBoundingClientRect();
        if (box) created.resize(box.width, box.height);
        const kind = initialCamera(created.cameras);
        created.setCamera(kind);
        created.setRanking({ status: "loading" });
        running.setView(created);
        setCamera(kind);
        setMagnetEnabled(false);
        setScene(created);
      })
      .catch((error: unknown) => {
        if (!cancelled) fail(error);
      });

    return () => {
      cancelled = true;
      // Primero sin escuchar: `dispose()` fuerza la pérdida del contexto.
      canvas.removeEventListener("webglcontextlost", onLost);
      if (created) {
        running.setView(null);
        created.dispose();
      }
      setScene(null);
      setFlying(false);
    };
  }, [active, loader, running, gameCanvas, gameTitle, fail]);

  // Tamaño: el canvas 3D ocupa la pantalla de la cabina.
  useEffect(() => {
    const box = containerRef.current;
    if (!scene || !box) return;
    const observer = new ResizeObserver(() => {
      const rect = box.getBoundingClientRect();
      scene.resize(rect.width, rect.height);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [scene]);

  // Ranking en el mundo: al crear la escena y tras guardar. Sin caché ni reintento.
  useEffect(() => {
    if (!scene) return;
    let cancelled = false;
    fetchTopScoresClient(gameId, rankingMode)
      .then((entries) => {
        if (!cancelled)
          scene.setRanking({
            status: "ok",
            rows: toRows(entries, saved),
            subtitle: rankingLabel,
          });
      })
      .catch((error: unknown) => {
        console.error("[jugar] no se pudo leer el ranking", error);
        if (!cancelled)
          scene.setRanking({ status: "error", subtitle: rankingLabel });
      });
    return () => {
      cancelled = true;
    };
  }, [scene, gameId, rankingMode, rankingLabel, saved]);

  // Fin de partida: viaje al monumento.
  useEffect(() => {
    scene?.showRanking(over);
  }, [scene, over]);

  const toggleView = useCallback(() => {
    if (!available) return;
    const next = !want3d;
    saveViewMode(next ? "3d" : "2d");
    setOverride(next);
  }, [available, want3d]);

  const toggleMagnet = useCallback(() => setMagnetEnabled((on) => !on), []);

  /** Elige una cámara de juego (sale del vuelo si estaba volando). */
  const selectCamera = useCallback(
    (kind: CameraKind) => {
      if (!scene || !scene.cameras.some((c) => c.kind === kind)) return;
      scene.setCamera(kind);
      saveCamera(kind);
      chosenCamera = kind;
      setCamera(kind);
      setFlying(false);
    },
    [scene],
  );

  /** Modo libre: la cámara "vuelo" arranca donde estaba la de juego. */
  const enterFly = useCallback(() => {
    if (!scene) return;
    scene.setCamera("vuelo");
    setFlying(true);
  }, [scene]);

  /** Vuelve a la cámara de juego (0,6 s; instantánea con movimiento reducido). */
  const exitFly = useCallback(() => {
    if (!scene) return;
    scene.setCamera(camera);
    setFlying(false);
  }, [scene, camera]);

  // Con el menú radial abierto el vuelo se detiene y sus teclas pasan al menú.
  const flyHoldRef = useRef(false);
  const holdFly = useCallback((hold: boolean) => {
    flyHoldRef.current = hold;
    if (!hold) return;
    const input = flyRef.current;
    input.forward = 0;
    input.right = 0;
    input.up = 0;
    input.fast = false;
    input.lookDx = 0;
    input.lookDy = 0;
  }, []);

  // Mandos del vuelo: teclado en fase de captura (antes que el motor y la
  // cabina) y arrastre con el botón izquierdo sobre el canvas del juego.
  useEffect(() => {
    const element = gameCanvas.current;
    if (!flying || !element) return;
    const input = flyRef.current;
    const held = new Set<string>();
    const apply = () => {
      const on = (code: string) => (held.has(code) ? 1 : 0);
      input.forward = on("KeyW") - on("KeyS");
      input.right = on("KeyD") - on("KeyA");
      input.up = on("Space") - on("KeyC");
      input.fast = held.has("ShiftLeft") || held.has("ShiftRight");
    };
    const reset = () => {
      held.clear();
      apply();
      input.lookDx = 0;
      input.lookDy = 0;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!FLY_KEYS.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (flyHoldRef.current) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // ni el juego ni la cabina la reciben
      held.add(e.code);
      apply();
    };
    // Soltar sí llega al motor: así nunca se queda una tecla del juego pulsada.
    const onKeyUp = (e: KeyboardEvent) => {
      if (!held.delete(e.code) || flyHoldRef.current) return;
      apply();
    };
    let dragging: number | null = null;
    let lastX = 0;
    let lastY = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || flyHoldRef.current) return;
      dragging = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      element.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== dragging) return;
      input.lookDx += e.clientX - lastX;
      input.lookDy += e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === dragging) dragging = null;
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", reset);
    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", onPointerUp);
    element.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", reset);
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", onPointerUp);
      element.removeEventListener("pointercancel", onPointerUp);
      reset();
    };
  }, [flying, gameCanvas]);

  // Spec 18: la escena puede traducir teclas antes del motor (p. ej. teclas
  // relativas a la cámara). Fase de captura: la tecla original no llega a nadie
  // y se reenvía la traducida como un evento más. Soltar la original suelta
  // también la traducida, para que el motor nunca la deje pulsada.
  useEffect(() => {
    const mapKey = scene?.mapKey?.bind(scene);
    if (!mapKey || flying) return;
    const held = new Map<string, string>(); // original → traducida
    const send = (type: "keydown" | "keyup", code: string) =>
      window.dispatchEvent(new KeyboardEvent(type, { code, key: code }));
    const editable = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA");
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.isTrusted || e.ctrlKey || e.metaKey || e.altKey) return;
      if (flyHoldRef.current || editable(e.target)) return;
      if (e.repeat && held.has(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation(); // mantener no encola más giros
        return;
      }
      const mapped = mapKey(e.code);
      if (mapped === undefined) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (mapped === null) return;
      for (const [original, code] of held)
        if (code === mapped) {
          held.delete(original);
          send("keyup", code); // la misma flecha otra vez: suelta la anterior
        }
      held.set(e.code, mapped);
      send("keydown", mapped);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = held.get(e.code);
      if (mapped === undefined) return;
      held.delete(e.code);
      send("keyup", mapped);
    };
    const release = () => {
      for (const code of held.values()) send("keyup", code);
      held.clear();
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", release);
      release();
    };
  }, [scene, flying]);

  return {
    /** La cabina tiene vista 3D (registro o escena de prueba). */
    has3d: !!loader,
    available,
    /** Vista 3D pedida (botón pulsado), aunque la escena aún esté cargando. */
    want3d: active,
    /** Escena cargada y puesta: el canvas 2D pasa a opacity 0. */
    scene,
    camera,
    canvas3dRef,
    containerRef,
    /** Clave del canvas 3D: uno nuevo por partida (el contexto liberado no se reusa). */
    canvasKey: runGen,
    toggleView,
    /** Spec 17: el imán está encendido en la vista 3D (apagado al entrar). */
    magnetEnabled,
    toggleMagnet,
    /** Spec 17: modo libre puesto (la cabina pausa la partida). */
    flying,
    enterFly,
    exitFly,
    selectCamera,
    /** Detiene el vuelo mientras el menú radial está abierto. */
    holdFly,
  };
}
