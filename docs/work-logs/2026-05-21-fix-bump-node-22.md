# 作業記録: Dockerfile の Node を 20 → 22 に更新 (hotfix)

- 実施日: 2026-05-21
- 担当: Claude (依頼者: waga)
- ブランチ: `fix/bump-node-22`
- 種別: 緊急対応 (hotfix)
- 関連作業予定: `docs/plans/2026-05-21-fix-bump-node-22.md`

## 実施内容

緊急対応につき手順を簡略化した (Dockerfile 1 行のみ修正)。

pnpm 11.1.3 が Node ≥ 22.13 を要求するため、Dockerfile のベース `node:20-bookworm-slim` を `node:22-bookworm-slim` に変更。Node 22 は現行 LTS。

## 変更ファイル

- `Dockerfile` — `FROM node:20-bookworm-slim AS oracle-base` → `node:22-bookworm-slim`

## 動作確認

release への merge 後の deploy workflow で検証する。

## 残課題・申し送り事項

- 今後 pnpm のメジャー更新時には Node 要件も確認すること (CLAUDE.md の依存ライブラリ管理に追記する選択肢もあるが、現状の plan/work-log で警告として残す)
- Node 22 ベースに上げたことで oracledb の native binding 等が引き続き動くかは deploy 結果で確認
