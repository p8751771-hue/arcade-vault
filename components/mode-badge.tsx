"use client";

// Spec 19: la modalidad de una partida y su dificultad. El medidor de 4
// cuadrados (lleno = nivel alcanzado, hueco = no) repite la dificultad sin
// depender del color; usa `currentColor`, así sirve sobre fondo claro y en los
// estados invertidos (pestaña activa, hover). El texto siempre acompaña.
import { useEffect, useRef } from "react";
import { DIFFICULTY_LABEL, type Difficulty, type GameMode } from "@/lib/games";

export function DifficultyMeter({
  difficulty,
  size = 8,
}: {
  difficulty: Difficulty;
  /** Lado de cada cuadrado en px. */
  size?: number;
}) {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-[3px]">
      {[1, 2, 3, 4].map((level) => (
        <span
          key={level}
          style={{ width: size, height: size }}
          className={
            level <= difficulty
              ? "bg-current"
              : "border-[1.5px] border-current opacity-70"
          }
        />
      ))}
    </span>
  );
}

/** Placa MODALIDAD del HUD de la cabina, junto a JUGADOR. */
export function ModeHudBox({
  mode,
  ranked,
  className = "",
}: {
  mode: GameMode;
  /** false: modalidad sin ranking (escena de prueba). */
  ranked: boolean;
  className?: string;
}) {
  return (
    <div
      className={`min-w-0 border-2 border-crt-ink bg-crt-surface px-3 py-[9px] ${className}`}
      aria-label={`Modalidad: ${mode.name}, ${DIFFICULTY_LABEL[mode.difficulty]}${
        ranked ? "" : ", sin ranking"
      }`}
    >
      <div className="mb-2 font-pixel text-[7px] text-crt-ink-2">MODALIDAD</div>
      <div className="truncate font-pixel text-[10px] text-crt-ink">
        {mode.name}
      </div>
      <div className="mt-1.5 flex items-center gap-2 text-crt-ink">
        <DifficultyMeter difficulty={mode.difficulty} size={7} />
        <span className="truncate font-pixel text-[7px] text-crt-ink-2">
          {ranked ? DIFFICULTY_LABEL[mode.difficulty] : "SIN RANKING"}
        </span>
      </div>
    </div>
  );
}

/**
 * Aviso antes de cambiar de modalidad con la partida contando: aceptar
 * reinicia la partida en la modalidad nueva (Enter), seguir no cambia nada
 * (Esc). Mismo marco que el modal de fin.
 */
export function ModeChangeDialog({
  mode,
  onConfirm,
  onCancel,
}: {
  mode: GameMode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    confirmRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCancel();
      }
    };
    // Captura: Esc no debe llegar a la cabina (saldría del modo libre o de la
    // pantalla completa). Enter lo resuelve el botón con el foco.
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/60 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="mode-change-title"
        aria-describedby="mode-change-desc"
        className="animate-modal-in flex w-full max-w-[460px] flex-col items-center gap-5 border-[3px] border-crt-ink bg-crt-surface px-6 py-[26px] text-center"
      >
        <div
          id="mode-change-title"
          className="font-pixel text-[clamp(13px,3.6vw,16px)] leading-[1.6] text-crt-ink"
        >
          CAMBIAR A {mode.name}
        </div>
        <div className="flex items-center gap-3 text-crt-ink">
          <DifficultyMeter difficulty={mode.difficulty} size={12} />
          <span className="font-pixel text-[11px]">
            {DIFFICULTY_LABEL[mode.difficulty]}
          </span>
        </div>
        <p
          id="mode-change-desc"
          className="m-0 max-w-[34ch] text-base leading-[1.5] text-crt-ink-2"
        >
          Cada modalidad tiene su propio ranking. La partida se reinicia desde
          cero.
        </p>
        <div className="flex w-full flex-wrap justify-center gap-3">
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            aria-keyshortcuts="Enter"
            className="btn-crt-solid flex-[1_1_180px] p-[13px] text-[10px] leading-[1.6]"
          >
            CAMBIAR Y REINICIAR
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-keyshortcuts="Escape"
            className="btn-crt flex-[1_1_160px] p-[13px] text-[10px] leading-[1.6]"
          >
            SEGUIR JUGANDO
          </button>
        </div>
      </div>
    </div>
  );
}
