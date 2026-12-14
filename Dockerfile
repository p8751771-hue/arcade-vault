# Spec 25: imagen local de pruebas de Arcade Vault (no es para producción).
# Etapas: deps (npm ci) → build (next build standalone) → runner (server.js sin
# root). La etapa e2e (Playwright) llega en el paso 4 del spec.
#
# Cada FROM va fijado por tag y digest. Node es el de `.nvmrc`.

# ── deps: dependencias completas (también las de desarrollo, para el build) ──
FROM node:26.15.0-slim@sha256:d1bc497dd8ceb2b022365a924f667bca16d1cfe64079911ede70f426a8346818 AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Sin scripts de instalación: ninguna dependencia del build los necesita.
RUN npm ci --ignore-scripts

# ── build: next build con output "standalone" ────────────────────────────────
FROM node:26.15.0-slim@sha256:d1bc497dd8ceb2b022365a924f667bca16d1cfe64079911ede70f426a8346818 AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Las dos únicas variables que llegan a la imagen. Son públicas por diseño
# (Next las incrusta en el JavaScript del navegador); el resto de `.env` nunca
# entra (`.dockerignore`).
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
# Spec 26: opcional. Con "1", `?fps=1` muestra el contador de FPS en el build de
# producción (solo cuando @perf-tester construye la imagen para medir).
ARG NEXT_PUBLIC_FPS_OVERLAY
# Spec 29: opcional. Con "1", la build sirve source maps para medir la cobertura
# del humo en el CI; vacío por defecto.
ARG E2E_COBERTURA
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json next.config.ts tsconfig.json proxy.ts ./
COPY app ./app
COPY components ./components
COPY lib ./lib
COPY public ./public
RUN npx next build

# ── runner: solo el servidor standalone, sin root ────────────────────────────
FROM node:26.15.0-slim@sha256:d1bc497dd8ceb2b022365a924f667bca16d1cfe64079911ede70f426a8346818 AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# Spec 26: paquetes del sistema al día y sin npm, npx ni corepack. El servidor
# solo ejecuta `node server.js`, y el npm de la base trae un `tar` con CVE.
RUN apt-get update \
 && apt-get -y upgrade \
 && rm -rf /var/lib/apt/lists/* \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
# `server.js` no sirve `public/` ni `.next/static` salvo que estén a su lado.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]

# ── e2e: Playwright contra el servicio `web` ─────────────────────────────────
# La versión de la imagen es la de `@playwright/test` en package.json: trae
# sus navegadores en /ms-playwright. Corre como `pwuser`, no root.
FROM mcr.microsoft.com/playwright:v1.65.2-noble@sha256:d25b33f3d4d72b7cdc149823ebe8ced8df5d9cd2ceb543cfc92e1bfac071d2e5 AS e2e
WORKDIR /app
# Spec 26: Playwright se ejecuta desde node_modules/.bin, sin npx.
ENV NEXT_TELEMETRY_DISABLED=1 \
    PATH=/app/node_modules/.bin:$PATH
# Spec 26: paquetes del sistema al día y sin npm ni npx: el npm de la imagen
# (y también el último, 12.2.3) trae un `tar` con CVE, y aquí no hace falta.
RUN apt-get update \
 && apt-get -y upgrade \
 && rm -rf /var/lib/apt/lists/* \
 && rm -rf /usr/lib/node_modules/npm /usr/bin/npm /usr/bin/npx
COPY --from=deps --chown=pwuser:pwuser /app/node_modules ./node_modules
COPY --chown=pwuser:pwuser package.json tsconfig.json playwright.config.ts ./
# El humo lee la lista de juegos de `lib/arcade` (ARCADE_GAMES).
COPY --chown=pwuser:pwuser lib ./lib
COPY --chown=pwuser:pwuser e2e ./e2e
RUN mkdir -p e2e/resultados && chown pwuser:pwuser e2e/resultados
USER pwuser
# Spec 26: por defecto solo el humo. La medición se lanza aparte:
#   docker compose --profile e2e run --rm e2e playwright test --project=rendimiento
CMD ["playwright", "test", "--project=humo"]
