# 作業予定: pnpm install に --ignore-scripts を付与 (hotfix)

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 種別: 緊急対応 (hotfix)

## 背景

pnpm 11 の `[ERR_PNPM_IGNORED_BUILDS]` を解消すべく以下を順に試みたが、いずれも CI でビルドを通せなかった:

1. `package.json` の `pnpm.onlyBuiltDependencies` に `oracledb` / `sharp` を追加 → 効かず (Run #26198555164)
2. `.npmrc` に `strict-dep-builds=false` → 効かず (Run #26198691803)

## 対応

Dockerfile の `pnpm install` に `--ignore-scripts` フラグを追加する。これにより install スクリプト自体が実行されず、`ERR_PNPM_IGNORED_BUILDS` の対象にもならない。

oracledb 6.x / sharp 0.34.x の `.node` バインディングは npm パッケージに同梱配布されているため、install スクリプトをスキップしても機能影響はない。

## 変更ファイル

- `Dockerfile` — deps ステージの `pnpm install` に `--ignore-scripts` を付与

## 完了条件

- [ ] deploy workflow の `Build & start container` が pass
- [ ] Health check も pass しコンテナが Up

## 残課題 (今回スコープ外)

- `.npmrc` の `strict-dep-builds=false` と `package.json` の `pnpm.onlyBuiltDependencies` を残しているが、現状効いていない。削除するクリーンアップは後日別 PR で
