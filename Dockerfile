# ── 1단계: TypeScript 빌드 ──────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

COPY tsconfig.json ./
COPY src/ ./src/
RUN yarn build

# ── 2단계: 프로덕션 런타임 ──────────────────────────────────
FROM node:20-alpine
WORKDIR /app

COPY package.json yarn.lock ./
RUN yarn install --production --frozen-lockfile

COPY --from=builder /app/dist ./dist
COPY public/ ./public/

EXPOSE 3000
CMD ["node", "dist/server.js"]
