# 作業記録: Dockerfile の pnpm-lock.yaml 任意化 (hotfix)

- 実施日: 2026-05-20
- 担当: Claude (依頼者: waga)
- ブランチ: `fix/dockerfile-lockfile-optional`
- 種別: 緊急対応 (hotfix)
- 関連作業予定: `docs/plans/2026-05-20-fix-dockerfile-lockfile-optional.md`

## 実施内容

緊急対応につき手順を簡略化した (設計ドキュメント変更なし、Dockerfile 1 ファイルのみ修正)。

`release` への初回 push で deploy workflow が `Build & start container` で失敗 (Run ID: 26168239700)。原因は `Dockerfile` の `COPY package.json pnpm-lock.yaml ./` で `pnpm-lock.yaml` がリポジトリにコミットされていなかったこと。

`Dockerfile` の deps ステージを以下のように変更:

```dockerfile
COPY package.json pnpm-lock.yaml* ./
RUN if [ -f pnpm-lock.yaml ]; then \
      pnpm install --frozen-lockfile; \
    else \
      echo "[WARN] pnpm-lock.yaml not found; running pnpm install without --frozen-lockfile" 1>&2; \
      pnpm install; \
    fi
```

- `COPY ... pnpm-lock.yaml*` の glob により lockfile 不在でもエラーにならない
- lockfile があれば `--frozen-lockfile` で再現性ロック、無ければ通常 install にフォールバック
- フォールバック時は標準エラーに警告を出す

## 変更ファイル

- `Dockerfile` — deps ステージの COPY と RUN を lockfile 任意化

## 動作確認

ローカルに docker が無いため build 実行は未確認。next の deploy workflow trigger (main → release への merge 後) で検証する。

## 残課題・申し送り事項

- 本対応はあくまで暫定。本来は **`pnpm-lock.yaml` をコミットして `--frozen-lockfile` を効かせるのが正**。次の機会に `pnpm install` をローカルで実行し、`pnpm-lock.yaml` をコミットすること
- フォールバックは `[WARN]` メッセージを出すので、deploy log に WARN が消えれば lockfile が効いている合図
- `release` ブランチ運用は維持。main にこの PR を merge → main から release に PR で merge → workflow 再走、というフロー
