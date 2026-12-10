import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    // Desactivado: solo sirve para que los agentes preparen reportes de fallos
    // para el equipo de Next.js (experimental, apagado por defecto según la
    // documentación). Las reglas de AGENTS.md (`agentRules`) no dependen de esto.
    agentFeedback: false,
  },
  // Spec 25: carpeta `.next/standalone` con un `server.js` mínimo para la
  // imagen Docker local. `next dev` y `next start` no cambian.
  output: "standalone",
  // Spec 28: el `<Profiler>` de la cabina solo cuenta renders en producción con
  // la build de perfilado de React. Solo en la imagen de medición (la que se
  // construye con NEXT_PUBLIC_FPS_OVERLAY=1); la normal no cambia.
  reactProductionProfiling: process.env.NEXT_PUBLIC_FPS_OVERLAY === "1",
  // Spec 29: source maps del navegador solo en la imagen del CI que mide la
  // cobertura del humo (E2E_COBERTURA=1). La normal y producción no los sirven.
  productionBrowserSourceMaps: process.env.E2E_COBERTURA === "1",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
