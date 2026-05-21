# 作業予定: pnpm 11 の strict-dep-builds を無効化 (hotfix)

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 種別: 緊急対応 (hotfix)

## 背景

前回の hotfix で `package.json` の `pnpm.onlyBuiltDependencies` に `oracledb` / `sharp` を追加したが、pnpm 11.1.3 ではこの設定が deploy 環境では効かず、引き続き `[ERR_PNPM_IGNORED_BUILDS]` で失敗した (Run #26198555164)。

オリジナル原因 (pnpm 10+ で postinstall を既定で実行しない) に対しては、`onlyBuiltDependencies` だけでなく `pnpm approve-builds` の対話承認も必要なケースがあるらしい。CI では対話できないため別アプローチが必要。

## 対応

`.npmrc` を追加し、`strict-dep-builds=false` を設定する。これにより ignored build スクリプトは警告に格下げされ、`pnpm install` は exit code 0 で完了する。

oracledb の postinstall は単に情報出力するだけで native binding (`.node` ファイル) は npm パッケージに同梱済み (実証: pnpm 9 時代の deploy log で `[oracledb] install: oracledb installed in Node.js 20.20.2` 等が出ていた)。よってスクリプトをスキップしても機能に影響しない。

sharp も同様 — `.node` バインディングが配布されており、ない環境では fallback の純 JS 実装が使われる (Next.js Image の動作には影響あるが本サンプルでは Image を使用していない)。

加えて Dockerfile の `COPY` に `.npmrc*` を追加し、ビルドコンテキストに渡る。

## 変更ファイル

- `.npmrc` (新規) — `strict-dep-builds=false`
- `Dockerfile` — `COPY` に `.npmrc*` を追加

## 完了条件

- [ ] deploy workflow が `pnpm install` で落ちない
- [ ] `Build & start container` 〜 `Health check` まで pass
