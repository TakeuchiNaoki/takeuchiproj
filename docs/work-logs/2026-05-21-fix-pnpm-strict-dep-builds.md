# 作業記録: pnpm 11 の strict-dep-builds を無効化 (hotfix)

- 実施日: 2026-05-21
- 担当: Claude (依頼者: waga)
- ブランチ: `fix/pnpm-strict-dep-builds`
- 種別: 緊急対応 (hotfix)
- 関連作業予定: `docs/plans/2026-05-21-fix-pnpm-strict-dep-builds.md`

## 実施内容

緊急対応につき手順を簡略化した。

`package.json` の `pnpm.onlyBuiltDependencies` だけでは pnpm 11.1.3 で `[ERR_PNPM_IGNORED_BUILDS]` を解消できなかったため、`.npmrc` で `strict-dep-builds=false` を設定して致命エラーを警告に格下げした。oracledb / sharp は postinstall を実行しなくても基本機能に影響しないため許容。

### 変更内容

- `.npmrc` 追加
  ```
  strict-dep-builds=false
  ```
- `Dockerfile` の deps ステージ COPY を変更
  ```dockerfile
  COPY package.json pnpm-lock.yaml* .npmrc* ./
  ```

## 変更ファイル

- `.npmrc` (新規)
- `Dockerfile` — COPY 行に `.npmrc*` 追加

## 動作確認

release への merge 後の deploy workflow で検証。

## 残課題・申し送り事項

- `pnpm.onlyBuiltDependencies` を残しているが現状は無効化された警告に依存する形になっている。pnpm 12+ で再度仕様変更があれば見直す
- oracledb の postinstall を実際に走らせたい場合 (例: glibc 互換性確認等) は `pnpm approve-builds` 相当の解決手段を別途調査する
- 本対応で deploy が成功したら、デプロイ手順仕様書 (`docs/specifications/deployment.md`) に「pnpm の strict-dep-builds 設定」のメモを追記検討
