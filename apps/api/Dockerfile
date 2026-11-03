# Compatibility build path; canonical recipe is /Dockerfile.
FROM node:22.23.4-bookworm-slim@sha256:4b150b48b4116e2a22f2c39cc27025fbf4f153e2078fd3b14d159fdb5c7279da AS dependencies
ENV npm_config_cache=/tmp/npm-cache NEXT_TELEMETRY_DISABLED=1
WORKDIR /build
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
RUN npm ci --no-audit --no-fund && rm -rf /tmp/npm-cache

FROM dependencies AS builder
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
COPY apps/web ./apps/web
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build ./node_modules/.bin/prisma generate --schema apps/api/prisma/schema.prisma
RUN npm run build && npm run typecheck -w apps/api

FROM builder AS tests
COPY contract_tests ./contract_tests
USER 10001:10001

FROM node:22.23.4-bookworm-slim@sha256:4b150b48b4116e2a22f2c39cc27025fbf4f153e2078fd3b14d159fdb5c7279da AS runtime
ENV NODE_ENV=production PORT=3001 HOST=0.0.0.0 WEB_ROOT=/app/web PRISMA_MIGRATIONS=/app/prisma/migrations
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* \
 && groupadd --gid 10001 leseflux && useradd --uid 10001 --gid 10001 --no-create-home leseflux
COPY --from=builder /build/node_modules ./node_modules
COPY --from=builder /build/apps/api/dist ./dist
COPY --from=builder /build/apps/web/dist ./web
COPY apps/api/prisma ./prisma
COPY scripts ./scripts
COPY packages/text ./packages/text
USER 10001:10001
EXPOSE 3001
HEALTHCHECK --interval=5s --timeout=3s --retries=12 CMD node -e "fetch('http://127.0.0.1:3001/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","dist/src/server.js"]
