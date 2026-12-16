FROM ghcr.io/voidzero-dev/vite-plus:1.8.0 AS build
WORKDIR /app
COPY --chown=vp:vp . .
RUN vp install --frozen-lockfile
RUN vp run --filter web build
RUN cd apps/server && ./node_modules/.bin/prisma generate
RUN cp "$(vp env which node | head -n1)" /tmp/node

FROM ghcr.io/voidzero-dev/vite-plus:1.8.0 AS deps
WORKDIR /app
COPY --chown=vp:vp package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=vp:vp apps/server/package.json apps/server/
COPY --chown=vp:vp apps/web/package.json apps/web/
COPY --chown=vp:vp packages/api/package.json packages/api/
RUN vp install --frozen-lockfile --prod

FROM debian:bookworm-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends libatomic1 poppler-utils poppler-data openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
COPY --from=build /tmp/node /usr/local/bin/node
WORKDIR /app
COPY --from=deps /app/node_modules /app/node_modules
COPY --from=build /app/apps/server /app/apps/server
COPY --from=deps /app/apps/server/node_modules /app/apps/server/node_modules
COPY --from=build /app/apps/web/dist /app/apps/web/dist
ENV NODE_ENV=production
WORKDIR /app/apps/server
USER nobody
EXPOSE 8787
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node src/main.ts"]
