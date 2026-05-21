# 作業記録: pnpm 10+ の build スクリプト承認 (hotfix)

- 実施日: 2026-05-21
- 担当: Claude (依頼者: waga)
- ブランチ: `fix/pnpm-approve-builds`
- 種別: 緊急対応 (hotfix)
- 関連作業予定: `docs/plans/2026-05-21-fix-pnpm-approve-builds.md`

## 実施内容

緊急対応につき手順を簡略化した (`package.json` への設定追加 1 箇所のみ)。

pnpm 10 以降は postinstall を既定で実行しない方針となっており、`oracledb` と `sharp` のビルドスクリプトがブロックされ `[ERR_PNPM_IGNORED_BUILDS]` で deploy が落ちていた (Run #26198460735)。

`package.json` に以下を追加:

```json
"pnpm": {
  "onlyBuiltDependencies": ["oracledb", "sharp"]
}
```

これらは元々の Dockerfile も前提としていた信頼済みパッケージなので、明示許可することに問題はない。

## 変更ファイル

- `package.json` — `pnpm.onlyBuiltDependencies` を追加

## 動作確認

release への merge 後の deploy workflow で検証する想定。

## 残課題・申し送り事項

- 今後新たな native パッケージを追加する場合 (例: bcrypt, better-sqlite3 等) は `onlyBuiltDependencies` にも追加が必要
- 別案として `pnpm install --ignore-scripts=false` を Dockerfile に書く手もあるが、設定で許可する方が意図が明確
- 今後 CLAUDE.md のセキュリティ対策セクションに「pnpm.onlyBuiltDependencies は明示管理する」旨を追記する選択肢もあるが、今回はスコープを絞って package.json への追加のみとした
