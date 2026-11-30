# syntax=docker/dockerfile:1

FROM node:22.23.4-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npm ci

FROM deps AS build
COPY nest-cli.json tsconfig.json tsconfig.build.json tsconfig.seed.json ./
COPY src ./src
RUN npx prisma generate && npm run build && npm run seed:build \
  && test -f dist/prisma/seed.js \
  && test -f dist/src/auth/password.js

FROM build AS production-deps
RUN npm prune --omit=dev \
  && npm install --no-save --omit=dev prisma@6.19.3 \
  && npm cache clean --force

FROM node:22.23.4-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    SIGNATURE_STORAGE_DIR=/app/storage/firmas
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates util-linux \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs --home-dir /app --shell /bin/sh nestjs
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=production-deps /app/dist ./dist
COPY --from=production-deps /app/prisma ./prisma
COPY --from=production-deps /app/package.json ./package.json
COPY --from=production-deps /app/prisma.config.ts ./prisma.config.ts
COPY docker/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint.sh \
  && mkdir -p /app/storage/firmas \
  && chown -R nestjs:nodejs /app \
  && test -f /app/dist/main.js \
  && test -f /app/dist/prisma/seed.js \
  && test -f /app/dist/src/auth/password.js
EXPOSE 3000
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "dist/main.js"]
