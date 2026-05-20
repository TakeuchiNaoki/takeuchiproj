# 作業予定: release ブランチ + self-hosted runner による Docker デプロイ

- 作成日: 2026-05-20
- 担当: Claude (依頼者: waga)
- 関連Issue: なし
- 前提ブランチ: `feature/initial-sample-project` (まだ main にマージされていないため、本ブランチはそこから派生する)

## 背景・目的

サンプルアプリのデプロイ自動化を整える。`main` ブランチへの変更が完了したら `release` ブランチへマージして本番反映する Git 運用とし、`release` への push を self-hosted runner で受けて Docker コンテナを起動・差し替える。

## 影響範囲

- 修正対象ファイル:
  - `next.config.mjs` — `output: 'standalone'` を追加 (Dockerfile が前提とする)
  - `README.md` — デプロイ手順セクションを追記
- 新規作成ファイル:
  - `Dockerfile` — Oracle Instant Client 同梱 + Next.js standalone build
  - `.dockerignore`
  - `compose.yml` — `docker compose up -d --build` で起動する設定
  - `.github/workflows/release-deploy.yml` — `push: release` で self-hosted runner 実行
  - `docs/specifications/deployment.md` — デプロイ構成詳細

## 設計の決定事項 (ユーザー確認済み)

| 項目 | 決定 |
|---|---|
| Runner ラベル | `[self-hosted, example]` |
| 起動方式 | `docker compose up -d --build` |
| Secrets | runner ホスト上の `.env.production` ファイルを compose の `env_file:` で参照 |
| MOCK_MODE | `release` は本番想定。MOCK_MODE は使わず実 Oracle に接続。Oracle Instant Client を Docker イメージに同梱 |

## release ブランチ運用方針

- `main` を本流の開発統合先とし、`release` を本番デプロイ用ブランチとする
- `main` → `release` を PR で merge した瞬間に release ブランチへ push が発生し、workflow が起動する
- 本リポジトリでは `main` がまだ初期状態 (bare commit) のため、本作業の PR と先行の `feature/initial-sample-project` の PR が両方マージされた後で `release` ブランチを作成する想定。詳細は work-log と README に記載

## 作業手順

1. `feature/release-deploy` ブランチを `feature/initial-sample-project` から作成 (本ブランチ)
2. `docs/specifications/deployment.md` を新規作成
3. `next.config.mjs` を更新 (`output: 'standalone'`)
4. `Dockerfile`, `.dockerignore`, `compose.yml` を作成
5. `.github/workflows/release-deploy.yml` を作成
6. README にデプロイ手順を追記
7. 作業記録を作成
8. コミット (設計 / 実装 / 作業記録) → push

## 完了条件

- [ ] `Dockerfile` で Next.js + Oracle Instant Client がビルドできる構成になっている
- [ ] `compose.yml` で `.env.production` を `env_file:` 参照している
- [ ] workflow が `branches: [release]` の push でトリガーされ `[self-hosted, example]` で動く
- [ ] release ブランチを作るタイミングと runner 側の事前準備 (Docker, .env.production 配置) が README/spec に明記されている

## 想定されるリスク

- self-hosted runner が未登録、または `.env.production` が runner ホストに無いまま release 押下するとデプロイ失敗。事前準備の手順を spec/README で明示
- Dockerfile の Oracle Instant Client URL は将来切れる可能性あり (Oracle 配布元の事情)。URL を一箇所に集中させ、変更時の修正範囲を最小化する
- `next.config.mjs` に `output: 'standalone'` を入れると `next start` のフローが変わる (server.js を直接起動するパターン)。ローカル `pnpm dev` には影響しないが、`pnpm start` を使う場合は別途確認が必要 — Dockerfile 内のみで使う想定なので影響は限定的
- パッケージマネージャを pnpm に切替。corepack 経由で `package.json` の `packageManager` フィールドからバージョンを固定。`pnpm-lock.yaml` のコミットを README で明記
