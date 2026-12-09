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
