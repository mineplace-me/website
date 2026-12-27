FROM oven/bun:alpine AS build
WORKDIR /app
RUN apk add --no-cache git nodejs

# Keep dependency installation cached when only application code changes.
COPY package.json bun.lock vite.config.ts ./
COPY packages/bluemap/package.json ./packages/bluemap/
COPY packages/mineplace/package.json ./packages/mineplace/
RUN bun install --frozen-lockfile

COPY packages/ ./packages/
RUN bun run build

FROM oven/bun:alpine
WORKDIR /app
RUN apk add --no-cache wget
ENV NODE_ENV=production
COPY --from=build /app/packages/mineplace/dist ./dist
COPY --from=build /app/packages/mineplace/server ./server
CMD ["bun", "server/entry.bun.js"]
