"use client";

// Spec 19: un ranking por modalidad. Pestañas con el nombre de la modalidad y
// su medidor de dificultad (chips `chip-crt`, invertidas al elegirlas); un
// juego con una sola modalidad no tiene pestañas, solo su etiqueta. Los paneles
// llegan ya pintados (en la ficha, desde el servidor).
import { useState, type ReactNode } from "react";
import { DifficultyMeter } from "@/components/mode-badge";
import { DIFFICULTY_LABEL, type GameMode, type ModeId } from "@/lib/games";

export function ModeTabs({
  modes,
  panels,
  idPrefix,
  size = "md",
}: {
  /** Modalidades del juego, en orden de dificultad (la primera es la inicial). */
  modes: readonly GameMode[];
  panels: Partial<Record<ModeId, ReactNode>>;
  /** Para ids únicos si hay varias pestañas en la página. */
  idPrefix: string;
  /** "sm": en el panel lateral de la ficha. */
  size?: "sm" | "md";
}) {
  const [selected, setSelected] = useState<ModeId>(modes[0]?.id ?? "2d");
  const current = modes.find((m) => m.id === selected) ?? modes[0];
  if (!current) return null;
  const panelId = `${idPrefix}-panel`;

  if (modes.length === 1)
    return (
      <>
        <p className="m-0 mb-3 flex items-center gap-2 text-crt-ink">
          <DifficultyMeter difficulty={current.difficulty} size={7} />
          <span className="font-pixel text-[9px] leading-[1.6] text-crt-ink-2">
            {current.name} · {DIFFICULTY_LABEL[current.difficulty]}
          </span>
        </p>
        {panels[current.id]}
      </>
    );

  return (
    <>
      <div
        role="tablist"
        aria-label="Modalidad"
        className={`mb-4 flex flex-wrap gap-2 ${size === "md" ? "justify-center" : ""}`}
      >
        {modes.map((mode) => (
          <button
            key={mode.id}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${mode.id}`}
            aria-selected={mode.id === current.id}
            aria-controls={panelId}
            aria-label={`${mode.name}, ${DIFFICULTY_LABEL[mode.difficulty]}`}
            onClick={() => setSelected(mode.id)}
            className={`chip-crt flex flex-col items-start gap-1.5 ${
              size === "sm" ? "px-2.5 py-2 text-[8px]" : "py-2.5"
            }`}
          >
            <span>{mode.name}</span>
            <DifficultyMeter
              difficulty={mode.difficulty}
              size={size === "sm" ? 6 : 7}
            />
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={`${idPrefix}-tab-${current.id}`}
      >
        <p className="m-0 mb-3 font-pixel text-[8px] leading-[1.6] text-crt-ink-2">
          {current.name} · {DIFFICULTY_LABEL[current.difficulty]}
        </p>
        {panels[current.id]}
      </div>
    </>
  );
}
