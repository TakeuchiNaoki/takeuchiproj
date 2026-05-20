# 作業予定: oracledb の型解決を修正 (hotfix)

- 作成日: 2026-05-20
- 担当: Claude (依頼者: waga)
- 種別: hotfix

## 背景

main → release のマージで起動した deploy workflow (Run #26168608937) の `Build & start container` ステップで `pnpm build` 中に TypeScript エラー:

```
./src/lib/oracle.ts:4:31
Type error: Could not find a declaration file for module 'oracledb'.
'/app/node_modules/.pnpm/oracledb@6.10.0/node_modules/oracledb/index.js' implicitly has an 'any' type.
```

調査結果: `oracledb` 6.10.0 の package.json には `types` フィールドが無く、ルートに `index.d.ts` も無い。型定義は DefinitelyTyped の `@types/oracledb` (6.10.4 が最新) で提供されている。

## 対応

`package.json` の `devDependencies` に `@types/oracledb` を追加する。

## 変更ファイル

- `package.json` — `@types/oracledb: ^6.5.0` を devDependencies に追加
- `docs/work-logs/2026-05-20-fix-oracledb-types.md` (新規)

## 完了条件

- [ ] deploy workflow が `pnpm build` を通過する
- [ ] コンテナが起動し health check が成功する

## リスク

特になし (純粋な型定義追加)
