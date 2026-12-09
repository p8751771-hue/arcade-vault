# Spec 25: imagen local de pruebas de Arcade Vault (no es para producción).
# Etapas: deps (npm ci) → build (next build standalone) → runner (server.js sin
# root). La etapa e2e (Playwright) llega en el paso 4 del spec.
#
# Cada FROM va fijado por tag y digest. Node es el de `.nvmrc`.

# ── deps: dependencias completas (también las de desarrollo, para el build) ──
FROM node:26.13.1-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5 AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Sin scripts de instalación: ninguna dependencia del build los necesita.
RUN npm ci --ignore-scripts

# ── build: next build con output "standalone" ────────────────────────────────
FROM node:26.13.1-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5 AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Las dos únicas variables que llegan a la imagen. Son públicas por diseño
# (Next las incrusta en el JavaScript del navegador); el resto de `.env` nunca
# entra (`.dockerignore`).
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json next.config.ts tsconfig.json proxy.ts ./
COPY app ./app
COPY components ./components
COPY lib ./lib
COPY public ./public
RUN npx next build

# ── runner: solo el servidor standalone, sin root ────────────────────────────
FROM node:26.13.1-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5 AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3100 \
    HOSTNAME=0.0.0.0
# `server.js` no sirve `public/` ni `.next/static` salvo que estén a su lado.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3100
CMD ["node", "server.js"]
