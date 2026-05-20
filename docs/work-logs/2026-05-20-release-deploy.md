# 作業記録: release ブランチ + self-hosted runner による Docker デプロイ

- 実施日: 2026-05-20
- 担当: Claude (依頼者: waga)
- ブランチ: `feature/release-deploy` (`feature/initial-sample-project` から派生)
- 関連作業予定: `docs/plans/2026-05-20-release-deploy.md`

## 実施内容

`release` ブランチへの push をトリガーに self-hosted runner で Docker コンテナを起動するデプロイ設定を追加。あわせて依頼者の指示に従いパッケージマネージャを **npm → pnpm** に切替。

### 設計判断 (依頼者確認済み)

| 項目 | 採用案 |
|---|---|
| Runner ラベル | `[self-hosted, example]` |
| 起動方式 | `docker compose up -d --build` (compose.yml をリポジトリに同梱) |
| Secrets | runner ホスト `/opt/example/.env.production` を `env_file:` で参照 |
| MOCK_MODE | release は本番想定。Oracle Instant Client (Basic 21.13) を Dockerfile に同梱 |
| Health check | `curl http://127.0.0.1:3000/` を 3 秒間隔で最大 5 回 |
| concurrency | `release-deploy` グループ、`cancel-in-progress: false` |

### Dockerfile の構成

`oracle-base` → `deps` → `builder` → `runner` の 4 ステージ:

- `oracle-base`: `node:20-bookworm-slim` ベース、`libaio1` 導入、Instant Client Basic 21.13 を `/opt/oracle/instantclient` に展開、`ldconfig` 設定、`corepack enable`
- `deps`: `package.json` + `pnpm-lock.yaml` から `pnpm install --frozen-lockfile`
- `builder`: アプリ全体 COPY + `pnpm build` (`output: 'standalone'`)
- `runner`: 非 root ユーザー (`nextjs` uid 1001) で `.next/standalone` を実行、`node_modules/oracledb` を明示 COPY

`next.config.mjs` に `output: 'standalone'` を追加。Dockerfile が `server.js` 直起動するため必須。

### pnpm 切替

- `package.json` に `"packageManager": "pnpm@9.12.0"` を追加 (corepack で固定)
- Dockerfile の `oracle-base` ステージで `corepack enable`
- README, plan, work-log の `npm` 系コマンドを `pnpm` に統一
- `pnpm-lock.yaml` はユーザーがローカルで `pnpm install` した結果をコミットする想定 (Dockerfile の `--frozen-lockfile` が要求)

### release ブランチを今は作成しない判断

- `main` がまだ初期 bare commit のままで、`feature/initial-sample-project` と本ブランチ `feature/release-deploy` がいずれも未マージ
- この状態で release を作ると、release が main より進んだ状態 (= main→release の merge が常に backward) になりデータフローが破綻する
- 加えて、runner 登録 / `.env.production` 配置が未確認のまま push すると workflow が失敗する
- よって release ブランチの **作成は依頼者側でランナー準備完了後** にお願いする方針とし、手順を README と spec に明記

## 変更ファイル

### 新規

- `Dockerfile` — マルチステージビルド
- `compose.yml` — `127.0.0.1:3000` バインド、`env_file:` で `/opt/example/.env.production` 参照
- `.dockerignore` — node_modules / .next / docs / .env を除外
- `.github/workflows/release-deploy.yml` — `push: release` + `workflow_dispatch` トリガー、`[self-hosted, example]` で実行
- `public/.gitkeep` — Dockerfile の `COPY public` を成立させるため
- `docs/plans/2026-05-20-release-deploy.md` — 作業予定
- `docs/specifications/deployment.md` — デプロイ仕様
- `docs/work-logs/2026-05-20-release-deploy.md` — 本ファイル

### 変更

- `next.config.mjs` — `output: 'standalone'` 追加
- `package.json` — `packageManager: pnpm@9.12.0` 追加
- `README.md` — pnpm 切替、デプロイ手順節を追記
- `docs/plans/2026-05-20-initial-sample-project.md` — npm → pnpm 表記更新 (依頼を受けてから書き換え)
- `docs/work-logs/2026-05-20-initial-sample-project.md` — 同上

## 更新したドキュメント

- `docs/specifications/deployment.md` (新規)
- 既存 spec/req/db は変更なし

## 動作確認

self-hosted runner と Oracle DB が無い環境のため **実機動作確認はできていない**。レビュー観点での確認のみ:

- Dockerfile のステージ依存関係 (oracle-base ← deps / builder / runner) が CLAUDE.md 既存パターンと一致
- `COPY --from=builder /app/node_modules/oracledb` が pnpm 配下でも symlink を辿って実体を持ってくる挙動 (CLAUDE.md L286-288 と同じ)
- workflow の `runs-on: [self-hosted, example]` ラベル指定
- compose の env_file パスが絶対パスで指定されている

依頼者側で確認してほしい:

1. self-hosted runner を `example` ラベル付きで登録
2. runner ホストに `/opt/example/.env.production` を root 所有 / `chmod 600` で配置
3. 上記準備完了後、 `git checkout main; git pull; git checkout -b release; git push -u origin release` で初回トリガー
4. Actions タブで `Deploy on release` ジョブが成功すること
5. runner ホスト上で `docker compose ps` → `example-web` が `Up` になっていること
6. `curl http://127.0.0.1:3000/` で 200 が返ること

## 残課題・申し送り事項

- **release ブランチは未作成**。依頼者側で上記手順に従って作成のこと
- `pnpm-lock.yaml` 未コミット。初回 `pnpm install` 後にコミットすると、Dockerfile の `--frozen-lockfile` が機能して CI ビルドが再現性を持つ
- Apache (mod_auth_openidc) と runner ホストの接続経路 (`X-Remote-User` を 127.0.0.1:3000 に転送) は本リポジトリ管理外。README の §Apache 設定例を参照
- ロールバックは `git revert` を使う方針を spec に明記済み (`reset --hard` + force push は禁止)
- 本ブランチは `feature/initial-sample-project` から派生したため、initial-sample-project の PR が main にマージされる前にこの PR を main に持っていくと依存関係が崩れる。マージ順序: `initial-sample-project` → `release-deploy` の順
