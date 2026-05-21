# syntax=docker/dockerfile:1.7

# ============================================================
# Stage 1: oracle-base — Node.js + Oracle Instant Client (Thick)
# ============================================================
FROM node:22-bookworm-slim AS oracle-base

ARG INSTANT_CLIENT_URL=https://download.oracle.com/otn_software/linux/instantclient/2113000/instantclient-basic-linux.x64-21.13.0.0.0dbru.zip

# libaio1 は libclntsh の dlopen 依存 (bookworm では libaio1)
# unzip / curl は Instant Client 取得用
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
       ca-certificates curl unzip libaio1 \
  && rm -rf /var/lib/apt/lists/*

# Oracle Instant Client Basic (NLS データ込み、日本語対応)
RUN mkdir -p /opt/oracle \
  && curl -fsSL "${INSTANT_CLIENT_URL}" -o /tmp/instantclient.zip \
  && unzip -q /tmp/instantclient.zip -d /opt/oracle \
  && rm /tmp/instantclient.zip \
  && ln -s /opt/oracle/instantclient_21_13 /opt/oracle/instantclient \
  && echo "/opt/oracle/instantclient" > /etc/ld.so.conf.d/oracle.conf \
  && ldconfig

ENV ORACLE_INSTANT_CLIENT_DIR=/opt/oracle/instantclient
ENV LD_LIBRARY_PATH=/opt/oracle/instantclient

# corepack で pnpm を有効化 (package.json の packageManager フィールドを利用)
RUN corepack enable

WORKDIR /app

# ============================================================
# Stage 2: deps — install dependencies for the build
# ============================================================
FROM oracle-base AS deps

COPY package.json pnpm-lock.yaml* .npmrc* ./
# pnpm 10+ は postinstall を既定で実行せず ERR_PNPM_IGNORED_BUILDS で
# 非ゼロ終了するため、CI では --ignore-scripts で明示的にスキップする。
# oracledb / sharp の native binding は npm パッケージに .node ファイルとして
# 同梱されているので、install スクリプトを実行しなくても機能上は問題ない。
# pnpm-lock.yaml がコミットされていれば --frozen-lockfile で再現性を担保。
# 未コミットの場合は通常の pnpm install にフォールバック。
RUN if [ -f pnpm-lock.yaml ]; then \
      pnpm install --frozen-lockfile --ignore-scripts; \
    else \
      echo "[WARN] pnpm-lock.yaml not found; running pnpm install without --frozen-lockfile" 1>&2; \
      pnpm install --ignore-scripts; \
    fi

# ============================================================
# Stage 3: builder — Next.js build (standalone)
# ============================================================
FROM oracle-base AS builder

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

# ============================================================
# Stage 4: runner — runtime image
# ============================================================
FROM oracle-base AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# 非 root ユーザーで動かす
RUN groupadd --system --gid 1001 nodejs \
  && useradd  --system --uid 1001 --gid nodejs nextjs

# Next.js standalone output
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# oracledb の native binding (.node) は file tracer で取りこぼすので明示 COPY。
# 詳細は CLAUDE.md / nextjs-to-oracle.md を参照。
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/oracledb ./node_modules/oracledb

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
