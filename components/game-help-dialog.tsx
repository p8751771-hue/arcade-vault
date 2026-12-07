"use client";

import { useEffect, useRef } from "react";
import {
  HELP_SPRITE_COLORS,
  type GameHelp,
  type GameHelpItem,
} from "@/lib/arcade/help";

// Spec 14. Diálogo de ayuda de un juego, abierto con el botón "?" o la tecla H
// de la cabina. Genérico: pinta cualquier `GameHelp`. Mismo estilo que el
// diálogo del imán; vive dentro del <main> de la pantalla de juego, así que se
// ve también en pantalla completa. La cabina pausa la partida mientras está abierto.

const SPRITE_SCALE = 3;

// Sprite de pixel art en un canvas pequeño (sin suavizado: píxeles cuadrados).
function HelpSprite({ sprite }: { sprite: GameHelpItem["sprite"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = (sprite[0]?.length ?? 0) * SPRITE_SCALE;
  const height = sprite.length * SPRITE_SCALE;

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, size, height);
    sprite.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        const color = HELP_SPRITE_COLORS[ch];
        if (!color) return;
        ctx.fillStyle = color;
        ctx.fillRect(
          i * SPRITE_SCALE,
          j * SPRITE_SCALE,
          SPRITE_SCALE,
          SPRITE_SCALE,
        );
      }),
    );
  }, [sprite, size, height]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={height}
      className="pixelated block bg-crt-well"
    />
  );
}

export function GameHelpDialog({
  help,
  onClose,
}: {
  help: GameHelp;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  // Esc cierra (H la gestiona la cabina, que también abre el diálogo).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-help-title"
        className="animate-modal-in flex max-h-[min(92vh,820px)] w-full max-w-[900px] flex-col border-[3px] border-crt-ink bg-crt-surface"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-crt-ink px-6 pt-6 pb-3">
          <h2
            id="game-help-title"
            className="font-pixel text-[clamp(11px,3vw,14px)] leading-[1.6] text-crt-ink"
          >
            {help.title}
          </h2>
          <span className="font-pixel text-[8px] text-crt-ink-2">
            Partida en pausa
          </span>
        </div>

        <div className="overflow-y-auto px-6 py-4">
          <ul className="flex flex-col gap-2">
            {help.items.map((item) => (
              <li
                key={item.name}
                className={`grid grid-cols-[30px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 border-l-[3px] pl-2 min-[760px]:grid-cols-[30px_150px_170px_minmax(0,1fr)] ${
                  item.negative ? "border-crt-ink" : "border-transparent"
                }`}
              >
                {/* Sprite decorativo: el nombre está en el texto de al lado.
                    aria-hidden va en el span y no en el canvas, porque Sonar
                    (S6825) trata todo <canvas> como enfocable. */}
                <span
                  aria-hidden="true"
                  className="row-span-3 min-[760px]:row-span-1"
                >
                  <HelpSprite sprite={item.sprite} />
                </span>
                <span className="font-pixel text-[10px] text-crt-ink">
                  {item.name}
                </span>
                <span className="font-pixel text-[10px] text-crt-ink">
                  {item.points}
                </span>
                <span className="text-[14px] leading-[1.4] text-crt-ink">
                  {item.effect}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-col gap-1 border-t border-crt-ink pt-3 text-[14px] leading-[1.45] text-crt-ink">
            {help.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-crt-ink px-6 py-4">
          <span className="text-[13px] text-crt-ink-2">
            Esc, H o el botón cierran; el juego vuelve al estado que tenía.
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="btn-crt-solid p-[15px] text-[11px]"
          >
            SEGUIR JUGANDO
          </button>
        </div>
      </div>
    </div>
  );
}
