# 作業記録: セキュリティ指針の追記

- 実施日: 2026-05-21
- 担当: Claude (依頼者: waga)
- ブランチ: `docs/security-guidance`
- 関連作業予定: `docs/plans/2026-05-21-security-guidance.md`

## 実施内容

依頼者からの CSRF 対策有無の問い合わせをきっかけに、セキュリティ指針をリポジトリ規約として正式に追記した。

### claude.md (ワークフロー本体)

- 「大原則」に第 6 項として「セキュリティ対策を怠らない」を追加
- 「やってはいけないこと」の下に独立セクション「セキュリティ対策」を新設
  - 認証・認可
  - CSRF 対策 (Server Actions / Route Handler 手動ガード / Cookie SameSite)
  - XSS 対策
  - SQL インジェクション対策
  - Secrets 管理
  - 依存ライブラリ
  - レビュー観点
- 「やってはいけないこと」リストに以下を追加:
  - state を変える処理を CSRF 対策無しで追加する
  - 文字列連結で SQL を組み立てる
  - secrets / 認証情報を Git にコミットする
  - `.env.production` に `MOCK_MODE=1` を書く
  - ユーザー入力をサニタイズなしで `dangerouslySetInnerHTML` に渡す
  - 認証情報・個人情報をログに出す

### docs/specifications/authentication.md

- §6 「CSRF 対策」を新設
- 現状: 全エンドポイントが GET のため実害なしと明記
- 将来 state 変更処理を追加する場合の選択肢を表形式で記述
  - Server Actions に揃える (推奨)
  - Origin / Sec-Fetch-Site 検証
  - CSRF Token
  - Cookie SameSite
- 必須ルールとして「GET に副作用を持たせない」「Cookie 属性」「レビュー通過」を記載
- 変更履歴に追記

## 変更ファイル

- `claude.md` — 大原則 / セキュリティ対策セクション / やってはいけないこと追記
- `docs/specifications/authentication.md` — §6 CSRF 対策 + 変更履歴
- `docs/plans/2026-05-21-security-guidance.md` (新規)
- `docs/work-logs/2026-05-21-security-guidance.md` (本ファイル)

## 動作確認

ドキュメントのみのため動作確認は不要。Markdown のレンダリングを GitHub Web UI で確認推奨。

## 残課題・申し送り事項

- 本対応で「方針」は明文化された。**実装** (CSRF token 機構、Apache の `OIDCCookieSameSite` 設定、`pnpm audit` の CI 組込み等) は将来 state 変更処理を追加する PR で都度行う
- Apache 側の `OIDCCookieSameSite Strict` 設定は本リポジトリ管理外。インフラ担当に共有する必要あり
- PR は依頼者にて作成 (本対応は push まで、CLAUDE.md 大原則 5 に準拠)
