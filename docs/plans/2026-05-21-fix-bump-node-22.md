# 作業予定: Dockerfile の Node を 20 → 22 に更新 (hotfix)

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 種別: 緊急対応 (hotfix)

## 背景

前回 PR で pnpm を 9.12.0 → 11.1.3 に上げたが、deploy workflow Run #26198391570 の `Build & start container` で以下のエラーが発生:

```
warn: This version of pnpm requires at least Node.js v22.13
warn: The current version of Node.js is v20.20.2
Error [ERR_UNKNOWN_BUILTIN_MODULE]: No such built-in module: node:sqlite
```

pnpm 11 系は Node 22.13 以上を要求するが、`Dockerfile` のベースイメージが `node:20-bookworm-slim` のままだった。

## 対応

`Dockerfile` の `FROM node:20-bookworm-slim AS oracle-base` を `node:22-bookworm-slim` に変更。Node 22 は現行 LTS のため安定。

## 変更ファイル

- `Dockerfile` — Node 20 → 22

## 完了条件

- [ ] deploy workflow が `Build & start container` を通過
- [ ] Health check が pass
