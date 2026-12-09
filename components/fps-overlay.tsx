"use client";

import { useEffect, useState } from "react";

// Spec 26: contador de FPS para medir el rendimiento (`?fps=1`). Lleva su propio
// bucle `requestAnimationFrame`, así que no toca el motor ni los juegos: mide la
// cadencia de cuadros que ve la persona. Muestra los FPS de la última ventana de
// 1 s y el percentil 95 del tiempo entre cuadros, en ms.

const VENTANA_MS = 1000;
const REFRESCO_MS = 500;

interface Lectura {
  fps: number;
  p95: number;
}

function percentil95(valores: number[]): number {
  if (valores.length === 0) return 0;
  const orden = [...valores].sort((a, b) => a - b);
  return orden[Math.min(orden.length - 1, Math.ceil(orden.length * 0.95) - 1)];
}

export function FpsOverlay() {
  const [lectura, setLectura] = useState<Lectura | null>(null);

  useEffect(() => {
    // Marca de tiempo de cada cuadro de la última ventana.
    const marcas: number[] = [];
    let ultimoRefresco = 0;
    let id = 0;

    const cuadro = (ahora: number) => {
      marcas.push(ahora);
      while (marcas.length > 0 && ahora - marcas[0] > VENTANA_MS)
        marcas.shift();
      if (ahora - ultimoRefresco >= REFRESCO_MS && marcas.length > 1) {
        ultimoRefresco = ahora;
        const deltas: number[] = [];
        for (let i = 1; i < marcas.length; i++) {
          deltas.push(marcas[i] - marcas[i - 1]);
        }
        const duracion = marcas[marcas.length - 1] - marcas[0];
        setLectura({
          fps: duracion > 0 ? (deltas.length * 1000) / duracion : 0,
          p95: percentil95(deltas),
        });
      }
      id = requestAnimationFrame(cuadro);
    };

    id = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <output
      aria-label="Rendimiento"
      data-testid="fps-overlay"
      className="pointer-events-none fixed top-2 left-2 z-[200] border-2 border-crt-ink bg-crt-bg px-2 py-1 font-mono text-[13px] leading-tight text-crt-ink"
    >
      {lectura
        ? `${lectura.fps.toFixed(0)} FPS · p95 ${lectura.p95.toFixed(1)} ms`
        : "— FPS"}
    </output>
  );
}
