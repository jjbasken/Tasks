FROM oven/bun:1.5.0-alpine@sha256:7e147893b5d516a55e86dddb9e2613c9ff255533f43d88ae870f5fc86e897645 AS base
WORKDIR /app
RUN apk upgrade --no-cache libcrypto3 libssl3 && apk add --no-cache 'busybox>=1.37.0-r32' 'busybox-binsh>=1.37.0-r32' 'ssl_client>=1.37.0-r32'

# Install dependencies
COPY package.json bun.lock ./
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/
COPY packages/shared/package.json ./packages/shared/
# Omit peers: @trpc/server peer-depends on typescript, which is build-time only.
RUN bun install --production --omit=peer --frozen-lockfile --filter backend

# Copy source
COPY apps/backend/ ./apps/backend/
COPY packages/shared/ ./packages/shared/

WORKDIR /app/apps/backend
ENV NODE_ENV=production
USER bun
EXPOSE 3001
CMD ["bun", "run", "src/index.ts"]
