FROM oven/bun:1.4.4 AS builder

WORKDIR /app

ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1
ENV MEDIASOUP_WORKER_BIN=/tmp/mediasoup-worker

# Placeholder avoids compiling mediasoup C++ from source during `bun install`;
# `apps/server/build/build.ts` downloads and embeds the official Linux x64 worker.
RUN touch /tmp/mediasoup-worker && chmod +x /tmp/mediasoup-worker

COPY package.json bun.lock ./
COPY patches ./patches
COPY apps/client/package.json ./apps/client/package.json
COPY apps/server/package.json ./apps/server/package.json
COPY apps/desktop/package.json ./apps/desktop/package.json
COPY packages/shared/package.json ./packages/shared/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/plugin-sdk/package.json ./packages/plugin-sdk/package.json
COPY packages/e2e/package.json ./packages/e2e/package.json
COPY packages/scripts/package.json ./packages/scripts/package.json

RUN bun install --frozen-lockfile

COPY . .

# Compiles apps/client (Vite -> interface.zip), packages all SQLite migrations
# (including 0045, 0046, 0047 -> drizzle.zip), embeds mediasoup-worker, and
# produces /app/apps/server/build/out/sharkord-linux-x64.
RUN cd /app/apps/server && bun run build

FROM oven/bun:1.4.4

ENV RUNNING_IN_DOCKER=true

USER root

COPY --from=builder /app/apps/server/build/out/sharkord-linux-x64 /sharkord

RUN chmod +x /sharkord && \
    chown bun:bun /sharkord && \
    mkdir -p \
      /home/bun/.config/sharkord/public/cosmetics/avatars \
      /home/bun/.config/sharkord/public/cosmetics/effects \
      /home/bun/.config/sharkord/public/cosmetics/nameplates \
      /home/bun/.config/sharkord/public/cosmetics/badges && \
    chown -R bun:bun /home/bun/.config

COPY docker-entrypoint.sh /entrypoint.sh
RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

EXPOSE 4991/tcp
EXPOSE 40000/udp

WORKDIR /home/bun

ENTRYPOINT ["/entrypoint.sh"]
