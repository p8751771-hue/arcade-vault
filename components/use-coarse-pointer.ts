import { useSyncExternalStore } from "react";

// Spec 20: ¿el puntero principal es táctil? La disposición del gamepad es solo
// CSS (`pointer-coarse:`); esto es para lo que necesita saberlo en JavaScript
// (MODO LIBRE deshabilitado y la proporción del campo en pantalla completa).
// `false` en el servidor y al hidratar, como `supported` en `use-fullscreen.ts`.

const QUERY = "(pointer: coarse)";

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const read = () => window.matchMedia(QUERY).matches;
const serverRead = () => false;

export function useCoarsePointer(): boolean {
  return useSyncExternalStore(subscribe, read, serverRead);
}
