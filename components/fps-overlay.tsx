"use client";

import { useEffect, useRef } from "react";

// Spec 26: contador de FPS para medir el rendimiento (`?fps=1`). Lleva su propio
// bucle `requestAnimationFrame`, así que no toca el motor ni los juegos: mide la
// cadencia de cuadros que ve la persona. Muestra los FPS de la última ventana de
// 1 s y el percentil 95 del tiempo entre cuadros, en ms.
//
// Spec 28: también los renders por segundo de la cabina, que cuenta un
// `<Profiler>` en play-screen.tsx con `contarRender`. El total queda en
// `window.__avRenders` para que lo lea el proyecto `rendimiento`.

declare global {
  interface Window {
    __avRenders?: number;
  }
}

/** `onRender` del `<Profiler>` de la cabina: un commit más. */
export function contarRender(): void {
  window.__avRenders = (window.__avRenders ?? 0) + 1;
}

const VENTANA_MS = 1000;
const REFRESCO_MS = 500;

function percentil95(valores: number[]): number {
  if (valores.length === 0) return 0;
  const orden = [...valores].sort((a, b) => a - b);
  return orden[Math.min(orden.length - 1, Math.ceil(orden.length * 0.95) - 1)];
}

// Spec 28: la lectura se escribe directamente en el texto del `<output>` desde
// su propio bucle, sin estado de React: refrescarla cada 500 ms ya no hace un
// commit de la cabina (ni cuenta en sus renders por segundo).
export function FpsOverlay() {
  const salida = useRef<HTMLOutputElement>(null);

  useEffect(() => {
    // Marca de tiempo de cada cuadro de la última ventana.
    const marcas: number[] = [];
    let ultimoRefresco = 0;
    let rendersPrevios = window.__avRenders ?? 0;
    let id = 0;

    const cuadro = (ahora: number) => {
      marcas.push(ahora);
      while (marcas.length > 0 && ahora - marcas[0] > VENTANA_MS)
        marcas.shift();
      if (ahora - ultimoRefresco >= REFRESCO_MS && marcas.length > 1) {
        const deltas: number[] = [];
        for (let i = 1; i < marcas.length; i++) {
          deltas.push(marcas[i] - marcas[i - 1]);
        }
        const duracion = marcas[marcas.length - 1] - marcas[0];
        const renders = window.__avRenders ?? 0;
        const desde = ahora - ultimoRefresco;
        ultimoRefresco = ahora;
        const fps = duracion > 0 ? (deltas.length * 1000) / duracion : 0;
        const porSegundo =
          desde > 0 ? ((renders - rendersPrevios) * 1000) / desde : 0;
        if (salida.current) {
          salida.current.textContent = `${fps.toFixed(0)} FPS · p95 ${percentil95(deltas).toFixed(1)} ms · ${porSegundo.toFixed(1)} R/s`;
        }
        rendersPrevios = renders;
      }
      id = requestAnimationFrame(cuadro);
    };

    id = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <output
      ref={salida}
      aria-label="Rendimiento"
      data-testid="fps-overlay"
      className="pointer-events-none fixed top-2 left-2 z-[200] border-2 border-crt-ink bg-crt-bg px-2 py-1 font-mono text-[13px] leading-tight text-crt-ink"
    >
      — FPS
    </output>
  );
}
