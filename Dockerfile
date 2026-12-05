# ---------- base: Node + pnpm ----------
FROM node:24-slim AS base

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml ./

# ---------- deps: solo dependencias de producción ----------
FROM base AS deps

RUN pnpm install --prod --frozen-lockfile

# ---------- build: compila TypeScript ----------
FROM base AS build

RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src ./src

RUN pnpm run build

# ---------- runtime: imagen final ----------
FROM node:24-slim AS runtime

ENV NODE_ENV=production

WORKDIR /app

# package.json es necesario por "type": "module"
COPY --chown=node:node package.json ./
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist

USER node

CMD ["node", "dist/server.js"]
