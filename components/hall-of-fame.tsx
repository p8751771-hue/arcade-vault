"use client";

import { useState } from "react";
import { EmptyRanking } from "@/components/data-states";
import { DifficultyMeter } from "@/components/mode-badge";
import { ModeTabs } from "@/components/mode-tabs";
import { useSession } from "@/components/session-provider";
import {
  DIFFICULTY_LABEL,
  type Game,
  type GameId,
  type ModeId,
} from "@/lib/games";
import { MEDALS, formatDate, formatScore, type ScoreEntry } from "@/lib/scores";

// Spec 11: GLOBAL (todas las puntuaciones de todos los juegos, con la columna
// del juego) y una pestaña por cada juego de la tabla `games`. Spec 19: dentro
// de cada juego, una pestaña por modalidad; el global mezcla modalidades y
// muestra la de cada fila.
const GLOBAL = "global";
type Tab = typeof GLOBAL | GameId;

export type ScoresByGame = Record<
  GameId,
  Partial<Record<ModeId, ScoreEntry[]>>
>;

const COLUMNS =
  "grid-cols-[48px_minmax(0,1fr)_auto] min-[760px]:grid-cols-[90px_minmax(0,1fr)_170px_130px]";
const COLUMNS_GLOBAL =
  "grid-cols-[48px_minmax(0,1fr)_auto] min-[760px]:grid-cols-[90px_minmax(0,1fr)_minmax(0,190px)_150px_110px]";

interface HallOfFameProps {
  games: Game[];
  global: ScoreEntry[];
  scoresByGame: ScoresByGame;
}

export function HallOfFame({ games, global, scoresByGame }: HallOfFameProps) {
  const { user } = useSession();
  const [tab, setTab] = useState<Tab>(GLOBAL);
  const isGlobal = tab === GLOBAL;
  const game = games.find((g) => g.id === tab);

  return (
    <>
      <div
        role="tablist"
        aria-label="Rankings"
        className="mb-7 flex flex-wrap justify-center gap-2.5"
      >
        <button
          type="button"
          role="tab"
          id={`hall-tab-${GLOBAL}`}
          aria-selected={isGlobal}
          aria-controls="hall-panel"
          onClick={() => setTab(GLOBAL)}
          className="chip-crt py-3"
        >
          GLOBAL
        </button>
        {games.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            id={`hall-tab-${g.id}`}
            aria-selected={tab === g.id}
            aria-controls="hall-panel"
            onClick={() => setTab(g.id)}
            className="chip-crt py-3"
          >
            {g.title}
          </button>
        ))}
      </div>

      {/* Las marcas propias no se guardan en este MVP: con sesión no hay marca aún. */}
      {user && !isGlobal && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-2 border-crt-ink bg-crt-ink/[0.07] px-[18px] py-4">
          <span className="font-pixel text-[11px] text-crt-ink">
            TU MEJOR MARCA
          </span>
          <span className="font-pixel text-xs leading-[1.6] text-crt-ink">
            AÚN SIN MARCA EN ESTE JUEGO
          </span>
        </div>
      )}

      <div role="tabpanel" id="hall-panel" aria-labelledby={`hall-tab-${tab}`}>
        {isGlobal || !game ? (
          <RankingRows rows={global} isGlobal listKey={GLOBAL} />
        ) : (
          // key: al cambiar de juego vuelve a su primera modalidad (2D).
          <ModeTabs
            key={game.id}
            modes={game.modes}
            idPrefix={`hall-${game.id}`}
            panels={Object.fromEntries(
              game.modes.map((mode) => [
                mode.id,
                <RankingRows
                  key={mode.id}
                  rows={scoresByGame[game.id]?.[mode.id] ?? []}
                  isGlobal={false}
                  listKey={`${game.id}-${mode.id}`}
                />,
              ]),
            )}
          />
        )}
      </div>
    </>
  );
}

function RankingRows({
  rows,
  isGlobal,
  listKey,
}: {
  rows: ScoreEntry[];
  isGlobal: boolean;
  /** Al cambiar, las filas se remontan y la animación se reinicia. */
  listKey: string;
}) {
  if (rows.length === 0) return <EmptyRanking />;
  const columns = isGlobal ? COLUMNS_GLOBAL : COLUMNS;

  return (
    <>
      <div
        className={`grid ${columns} gap-3 px-4 pb-3 font-pixel text-[9px] text-crt-ink-2`}
      >
        <span>RANGO</span>
        <span>JUGADOR</span>
        {isGlobal && (
          <span className="hidden min-[760px]:block">JUEGO Y MODALIDAD</span>
        )}
        <span className="text-right">PUNTUACIÓN</span>
        <span className="hidden min-[760px]:block">FECHA</span>
      </div>

      <ol key={listKey} className="m-0 flex list-none flex-col gap-2 p-0">
        {rows.map((row, i) => {
          const medal = MEDALS[i];
          const mode = `${row.modeName} · ${DIFFICULTY_LABEL[row.difficulty]}`;

          return (
            <li
              key={row.id}
              // Spec 05: top 3 con borde negro de 3 px (el relleno baja 1 px por lado para
              // que la fila mida lo mismo); el resto, borde crt-line de 2 px.
              className={`animate-row-in grid ${columns} items-center gap-3 bg-crt-surface ${
                medal
                  ? "border-[3px] px-[15px] py-[13px]"
                  : "border-2 border-crt-line px-4 py-3.5"
              }`}
              style={{
                borderColor: medal?.color,
                animationDelay: `${i * 70}ms`,
              }}
            >
              <span className="font-pixel text-sm text-crt-ink">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-lg font-bold text-crt-ink">
                  {row.name}
                </span>
                {/* En pantallas estrechas el juego y la modalidad van bajo el nombre. */}
                {isGlobal && (
                  <span className="truncate text-[13px] text-crt-ink-2 min-[760px]:hidden">
                    {row.gameTitle} · {mode}
                  </span>
                )}
              </span>
              {isGlobal && (
                <span className="hidden min-w-0 flex-col gap-1.5 min-[760px]:flex">
                  <span className="truncate font-pixel text-[10px] text-crt-ink">
                    {row.gameTitle}
                  </span>
                  <span className="flex items-center gap-2 text-crt-ink">
                    <DifficultyMeter difficulty={row.difficulty} size={6} />
                    <span className="truncate text-[13px] text-crt-ink-2">
                      {mode}
                    </span>
                  </span>
                </span>
              )}
              <span className="text-right font-pixel text-[13px] text-crt-ink">
                {formatScore(row.score)}
              </span>
              <span className="hidden text-base text-crt-ink-2 min-[760px]:block">
                {formatDate(row.date)}
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}
