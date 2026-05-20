# 作業予定: Next.js + Oracle サンプルプロジェクトの初期構築

- 作成日: 2026-05-20
- 担当: Claude (依頼者: waga)
- 関連Issue: なし

## 背景・目的

CLAUDE.md および nextjs-to-oracle.md に記載のチーム標準構成 (Next.js から Oracle に Thick モードで接続するスタック) を再利用するためのサンプルプロジェクトを `E:\temp\example` 配下に構築する。

実プロジェクトに移植可能な最小構成を提示することが目的で、以下を満たす:

- Next.js (App Router) + TypeScript
- Oracle 接続を `src/lib/oracle.ts` に集約 (CLAUDE.md の方針を踏襲)
- `.env` の `AMI_MOCK_USER_DATA=1` 相当のフラグ (本サンプルでは `MOCK_MODE=1`) で Oracle 接続をスキップしダミーデータを返す
- 共通レイアウト (ヘッダー: 左=システム名「サンプルシステム」/ 右=ログインユーザ名 / メニュー「ホーム」「商品一覧」)
- 認証は Apache + mod_auth_openidc 経由の `X-Remote-User` ヘッダで受け取る。MOCK モード時は固定のダミーユーザに置き換える

## 影響範囲

- 修正対象ファイル: 新規作成のみ (既存ファイルは CLAUDE.md / nextjs-to-oracle.md のみ、変更しない)
- 影響を受ける機能: なし (新規プロジェクト)
- 関連ドキュメント:
  - `docs/requirements/sample-app.md` (新規)
  - `docs/specifications/layout.md` (新規)
  - `docs/specifications/authentication.md` (新規)
  - `docs/specifications/oracle-integration.md` (新規)
  - `docs/database/sample-query.md` (新規)

## 作業手順

1. `git init` + `docs/` ディレクトリ構成を作成
2. 設計ドキュメント (requirements / specifications / database) を先に書く
3. `main` に初期コミット (docs と claude.md/nextjs-to-oracle.md のみ)
4. `feature/initial-sample-project` ブランチを切る
5. Next.js プロジェクト一式を手動でファイル作成
   - `package.json`, `tsconfig.json`, `next.config.mjs`, `.gitignore`, `.env.example`
   - `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/products/page.tsx`
   - `src/components/Header.tsx`
   - `src/lib/oracle.ts`, `src/lib/auth.ts`, `src/lib/env.ts`
   - `src/app/api/sysdate/route.ts` (Oracle SYSDATE 取得 API)
6. README に起動手順を書く
7. 作業記録を `docs/work-logs/` に作成
8. コミット (設計 docs / 実装 / 作業記録 で分割) → push はリモート未設定なのでスキップ
9. ユーザーへ報告

## 完了条件

- [ ] docs/requirements, docs/specifications, docs/database に該当の設計書がある
- [ ] `MOCK_MODE=1` で起動するとダミーデータが返り、ヘッダーに「ダミーユーザー」と表示される
- [ ] `MOCK_MODE` 未設定 (本番想定) では `X-Remote-User` ヘッダからユーザー名を読む
- [ ] ホーム画面に Oracle 由来の SYSDATE が表示される (MOCK モード時はダミー文字列)
- [ ] 商品一覧画面が静的ダミーデータで表示される
- [ ] README に `npm install` から `npm run dev` までの手順がある
- [ ] feature ブランチに作業記録が含まれた状態でコミット済み

## 想定されるリスク

- ローカルマシンに Node.js が無いため `npm install` の動作確認は実機で行えない。型エラーやパッケージ整合性はファイル記述レベルでのレビューに留まる
- Oracle Instant Client の実機検証も行わない (CLAUDE.md / nextjs-to-oracle.md の既知構成を踏襲)
- `MOCK_MODE` 環境変数名は実プロジェクトの `AMI_MOCK_USER_DATA` と命名が異なる。サンプル汎用化のため意図的に揃えていないことを README に明記する
