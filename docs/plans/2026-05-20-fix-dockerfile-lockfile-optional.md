# 作業予定: Dockerfile の pnpm-lock.yaml 任意化 (hotfix)

- 作成日: 2026-05-20
- 担当: Claude (依頼者: waga)
- 種別: hotfix
- 関連Issue: なし

## 背景

`release` ブランチへの初回 push で deploy workflow を起動したが、`Build & start container` ステップで失敗:

```
#13 [deps 1/2] COPY package.json pnpm-lock.yaml ./
#13 ERROR: failed to calculate checksum of ref ...: "/pnpm-lock.yaml": not found
```

リポジトリに `pnpm-lock.yaml` をまだコミットしていないため Dockerfile の COPY が解決できない。

## 対応方針

Dockerfile を **lockfile が存在すれば `--frozen-lockfile`、無ければ通常の `pnpm install` にフォールバック** する構成に変更。これによりロックファイル未コミット状態でもデプロイは成立する。

ロックファイルのコミットは別途お願いし、コミットされた以降は `--frozen-lockfile` が再現性を担保する。

## 変更ファイル

- `Dockerfile` — `deps` ステージの `COPY` を `pnpm-lock.yaml*` (glob) に変更し、`RUN` を `if [ -f pnpm-lock.yaml ]; then ... fi` の分岐に
- `docs/work-logs/2026-05-20-fix-dockerfile-lockfile-optional.md` (新規)

## 完了条件

- [ ] Dockerfile が lockfile 不在でもビルド可能
- [ ] PR を main にマージ → main から release に PR で merge → workflow 再走 → 成功
- [ ] 作業記録に「緊急対応につき手順を簡略化」と明記

## リスク

- `--frozen-lockfile` 無しの場合、依存解決のたびに最新の許容版が引かれる可能性がある。本来 CI 上では避けたい挙動だが、サンプル運用の初動として許容
