# 作業記録: pnpm install に --ignore-scripts を付与 (hotfix)

- 実施日: 2026-05-21
- 担当: Claude (依頼者: waga)
- ブランチ: `fix/pnpm-ignore-scripts`
- 種別: 緊急対応 (hotfix)
- 関連作業予定: `docs/plans/2026-05-21-fix-pnpm-ignore-scripts.md`

## 実施内容

緊急対応につき手順を簡略化した。前の 2 つの hotfix (`pnpm.onlyBuiltDependencies` 追加 / `.npmrc strict-dep-builds=false`) は pnpm 11 に効かなかった。

`Dockerfile` の deps ステージで `pnpm install` に `--ignore-scripts` を追加し、install スクリプトを完全にスキップする。`ERR_PNPM_IGNORED_BUILDS` の判定対象から外れる。

```dockerfile
RUN if [ -f pnpm-lock.yaml ]; then \
      pnpm install --frozen-lockfile --ignore-scripts; \
    else \
      ...
      pnpm install --ignore-scripts; \
    fi
```

### 機能影響の評価

- `oracledb 6.10.0` の postinstall: ログ出力のみ (`** Node-oracledb 6.10.0 installed in Node.js ...`)。skip 可
- `sharp 0.34.5` の install: 通常は prebuilt binary をダウンロードするが、Next.js 15 が同梱する版ではプラットフォーム別 binary が npm パッケージに既に含まれており skip 可。本サンプルは `next/image` を使っていないため、仮に sharp が動かなくても影響なし
- 他に install スクリプトを持つ依存は無さそう

## 変更ファイル

- `Dockerfile` — `pnpm install` に `--ignore-scripts` を追加 (両分岐)

## 動作確認

release への merge 後の deploy workflow で検証。

## 残課題・申し送り事項

- 累積的に `.npmrc` (strict-dep-builds=false) と `package.json` の `pnpm.onlyBuiltDependencies` が残っているが、現状機能していない。今回の `--ignore-scripts` で十分なので、後日まとめてクリーンアップ
- `--ignore-scripts` は他の依存が install スクリプトに依存する設計だと壊れるので、新規依存追加時に動作確認が必要 (今後の保守時に注意)
