# 詳細仕様書: デプロイ (release ブランチ + self-hosted runner + Docker)

- 版: 1.0
- 最終更新: 2026-05-20

## 1. 全体像

```
[main] --(PR merge)--> [release] --(push event)--> [GitHub Actions]
                                                       │
                                                       └─ runs-on: [self-hosted, example]
                                                            │
                                                            ▼
                                                    [Runner ホスト]
                                                       │  docker compose up -d --build
                                                       ▼
                                                  [example-web コンテナ]
                                                       │  Next.js (standalone, port 3000)
                                                       │  Oracle Instant Client 同梱
                                                       └─ env_file: /opt/example/.env.production
```

- `main` は通常の統合ブランチ。`release` は本番反映用。`release` に push が入る = 本番に出る。
- self-hosted runner は **デプロイ先のホスト自身** で動かす想定 (`docker compose` が同一ホストの daemon に対して効くため)。別ホストに deploy する場合は ssh 等の別途仕組みが必要。

## 2. ブランチ運用ルール

| ブランチ | 意味 | 更新方法 |
|---|---|---|
| `main` | 開発統合 | feature/* からの PR merge |
| `release` | 本番リリース反映 | `main` からの PR merge のみ。直接 push しない |

`main` -> `release` の PR が merge されると、release ブランチに push が走り、後述の workflow が起動する。

## 3. Self-hosted runner の前提

| 項目 | 要件 |
|---|---|
| OS | Linux (Debian / Ubuntu / RHEL 系想定。Dockerfile は debian:bookworm 系前提) |
| Docker | `docker` および `docker compose` (v2) が利用可能 |
| ラベル | runner 登録時に `example` ラベルを付与 (`./config.sh --labels example,...`) |
| `.env.production` | `/opt/example/.env.production` に事前配置 (compose の `env_file:` で参照) |
| Oracle 接続 | runner ホストから Oracle DB へ到達可能なネットワーク。Instant Client は **コンテナ内** に同梱するので runner 自体には不要 |
| Docker daemon 権限 | runner を動かすユーザーが docker グループに所属しているか、`sudo` で docker を叩けること |

### `.env.production` のテンプレート

`docs/specifications/oracle-integration.md` の env 表と同じ形式。例:

```env
ORACLE_USER=app_user
ORACLE_PASSWORD=*****
ORACLE_DSN=oracle-host:1521/ORCLPDB1
ORACLE_INSTANT_CLIENT_DIR=/opt/oracle/instantclient
# MOCK_MODE は書かない (release は本番想定)
```

`ORACLE_INSTANT_CLIENT_DIR` は **コンテナ内のパス**。Dockerfile で固定なのでホスト側で書き換える必要は通常ないが、明示するため env に置く。

## 4. Dockerfile 構成

CLAUDE.md と `nextjs-to-oracle.md` の方針を踏襲する。マルチステージ構成:

| ステージ | 役割 |
|---|---|
| `oracle-base` | `debian:bookworm-slim` + Node.js + Oracle Instant Client Basic 21.13 + libaio1 + `ldconfig` 設定 |
| `builder` | `oracle-base` を継承し、`pnpm install --frozen-lockfile` + `pnpm build` で `.next/standalone` を生成 |
| `runner` | `oracle-base` を継承し、builder の `.next/standalone` と `.next/static`、および `node_modules/oracledb` を明示 COPY して `node server.js` で起動 |

### oracledb の明示 COPY

Next.js standalone は file tracer で必要モジュールを切り出すが、`oracledb` の `.node` バイナリは computed require で読まれて静的解析を抜けるため、別途明示 COPY が必要 (詳細は `nextjs-to-oracle.md`)。

```dockerfile
COPY --from=builder /app/node_modules/oracledb /app/node_modules/oracledb
```

### Instant Client 配置

- 配布元: `https://download.oracle.com/otn_software/linux/instantclient/2113000/instantclient-basic-linux.x64-21.13.0.0.0dbru.zip`
- 配置先: `/opt/oracle/instantclient_21_13` + symlink `/opt/oracle/instantclient`
- `/etc/ld.so.conf.d/oracle.conf` に追加 + `ldconfig`
- env: `ORACLE_INSTANT_CLIENT_DIR=/opt/oracle/instantclient`, `LD_LIBRARY_PATH=/opt/oracle/instantclient`

**Basic Light ではなく Basic** を使う (NLS データ、日本語文字コード変換のため)。

## 5. compose.yml

```yaml
services:
  web:
    container_name: example-web
    build: .
    image: example-web:latest
    restart: unless-stopped
    ports:
      - "127.0.0.1:3000:3000"
    env_file:
      - /opt/example/.env.production
    environment:
      NODE_ENV: production
```

- bind は `127.0.0.1:3000:3000`。外部公開は Apache (mod_auth_openidc) が前段でリバースプロキシする前提。
- `env_file:` は runner ホスト上の絶対パス。compose 起動時に解決される。
- `restart: unless-stopped` で再起動耐性。

## 6. GitHub Actions workflow

ファイル: `.github/workflows/release-deploy.yml`

### トリガー

```yaml
on:
  push:
    branches: [release]
  workflow_dispatch:
```

`workflow_dispatch` は手動再実行用 (デプロイ失敗時の再試行に便利)。

### ジョブ

```yaml
jobs:
  deploy:
    runs-on: [self-hosted, example]
    timeout-minutes: 20
    concurrency:
      group: release-deploy
      cancel-in-progress: false
    steps:
      - uses: actions/checkout@v4
      - name: Build & start container
        run: docker compose up -d --build
      - name: Health check
        run: |
          sleep 5
          # basePath が /example のため、ルート / は 404 になる。/example/ を叩く。
          for i in 1 2 3 4 5; do
            if curl -fsS http://127.0.0.1:3000/example/ > /dev/null; then
              echo "Healthy"
              exit 0
            fi
            sleep 3
          done
          echo "Health check failed"
          docker compose logs --tail=100
          exit 1
```

- `concurrency` で同時実行を抑止 (連続 push 時のレース防止)。`cancel-in-progress: false` にすることで進行中のデプロイを途中停止しない (中途半端な状態を避ける)。
- Health check は HTTP 200 を 3 秒間隔で最大 5 回確認 (約 15 秒)。`/example/` は Oracle 接続失敗時も 200 を返す (graceful degradation) ため、HTTP 通信レベルの生存確認として機能する。
- 失敗時は `docker compose logs` をワークフロー出力に流す。

### 権限・セキュリティ

- `secrets` は使わない (env は runner ホスト上の `.env.production` を参照)
- workflow が runner ホストの docker daemon を直接操作するため、runner を動かすユーザーは **デプロイ権限を持つ前提**。SSH 鍵や DB クレデンシャルは workflow から見えない構成

## 7. 初回セットアップ手順 (runner ホスト側)

1. Docker, docker compose v2 をインストール
2. GitHub Actions self-hosted runner を Organization or Repo settings から登録、ラベル `example` を付与
3. `/opt/example/` ディレクトリを作成、`.env.production` を配置 (root 所有、`chmod 600`)
4. runner サービスを起動 (`systemd` で常駐推奨)

## 8. release ブランチ作成手順

本リポジトリは release ブランチがまだ存在しない。以下の手順で初回作成する:

```bash
git checkout main
git pull
git checkout -b release
git push -u origin release
```

**注意**: この最初の push でも workflow が起動する。事前に runner と `.env.production` の準備が済んでいること。準備ができていない場合は GitHub Actions の "Disable workflow" を一時的に有効化してから release を作成し、準備完了後に re-enable + workflow_dispatch で初回デプロイする運用が安全。

## 9. ロールバック

`release` ブランチを 1 つ前のコミットに `revert` で戻し、PR を作って merge する。`reset --hard` + force push は禁止 (履歴破壊・他の作業が乗っている可能性)。

```bash
git checkout release
git revert <bad-commit-sha>
# revert commit を含む PR を main 経由で release に戻す or
# 直接 release に PR を出す運用にする (方針はチームで合意)
```

## 変更履歴

- 2026-05-20 初版作成
