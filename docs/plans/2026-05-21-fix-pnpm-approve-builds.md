# 作業予定: pnpm 10+ の build スクリプト承認 (hotfix)

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 種別: 緊急対応 (hotfix)

## 背景

Node 22 への更新後、deploy workflow Run #26198460735 で次のエラー:

```
[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: oracledb@6.10.0, sharp@0.34.5
Run "pnpm approve-builds" to pick which dependencies should be allowed to run scripts.
```

pnpm 10 以降は、セキュリティ強化のため依存パッケージの postinstall などビルドスクリプトを **既定で実行しない**。`oracledb` と `sharp` がそれに該当しブロックされている。

## 対応

`package.json` に `pnpm.onlyBuiltDependencies` を追加し、`oracledb` と `sharp` のみビルドスクリプト実行を許可する。

```json
"pnpm": {
  "onlyBuiltDependencies": ["oracledb", "sharp"]
}
```

- `oracledb`: ネイティブモジュールの情報出力 (実害は無いが pnpm 10+ では非ゼロ終了になる)
- `sharp`: Next.js の画像最適化用ネイティブバインディング

## 完了条件

- [ ] `pnpm install` が `ERR_PNPM_IGNORED_BUILDS` で落ちない
- [ ] deploy workflow が成功
