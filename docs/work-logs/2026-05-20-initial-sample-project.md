# 作業記録: Next.js + Oracle サンプルプロジェクトの初期構築

- 実施日: 2026-05-20
- 担当: Claude (依頼者: waga)
- ブランチ: `feature/initial-sample-project`
- 関連作業予定: `docs/plans/2026-05-20-initial-sample-project.md`

## 実施内容

CLAUDE.md / nextjs-to-oracle.md の方針に沿った Next.js サンプルアプリの初期構築を完了した。

### 構成判断

- フレームワーク: Next.js 15 + React 19 + TypeScript + Tailwind CSS (App Router)
- メニュー: 「ホーム」「商品一覧」(ユーザーへのヒアリングで決定)
- Oracle サンプルクエリ: `SELECT SYSDATE FROM DUAL` のみ (テーブル依存無し)
- 環境変数 `MOCK_MODE` を新設。`1` でモック動作

### 実装の特記事項

- `src/lib/auth.ts` で `next/headers` の `headers()` を await する形にした (Next.js 15 で `headers()` は非同期 API になっているため)
- `src/lib/oracle.ts` の Thick モード初期化フラグは `globalThis.__example_oracle_thick_initialized` に保持 (CLAUDE.md の `__ami_oracle_thick_initialized` と同様、Next.js webpack のバンドル分離で多重初期化が起きるのを防ぐ)
- 接続失敗時は throw せず `{ sysdate: null, error: '...' }` を返す graceful degradation 方針
- Header と HeaderNav を Server / Client Component に分けた。アクティブメニューの判定に `usePathname()` が要るためナビ部分だけ Client Component 化

### 作業中の修正

依頼者より「MOC は MOCK の誤記」との指摘があり、ドキュメント・コード横断で `MOC モード` → `MOCK モード` に統一した (環境変数 `MOCK_MODE` は元から正しい綴り)。

### 試行錯誤

- `src/lib/oracle.ts` で `node:path` の `join` を import したが結局未使用だったので除去
- 商品一覧ページに何を表示するか迷ったが、Oracle のサンプルクエリが SYSDATE 1 本のみで商品テーブルは無いため、商品一覧は固定ダミー配列に決めた。ホーム = Oracle、商品 = 静的、と用途を分担

## 変更ファイル

新規作成のみ (既存 `claude.md` / `nextjs-to-oracle.md` は触っていない)。

### プロジェクト基盤

- `package.json` — 依存定義
- `tsconfig.json` — TS 設定 (`@/*` パスエイリアスあり)
- `next.config.mjs` — `serverExternalPackages: ['oracledb']`
- `tailwind.config.ts`, `postcss.config.mjs`
- `.env.example` — 環境変数サンプル
- `.gitignore` — Node/Next.js 標準
- `README.md` — セットアップ・起動手順

### ソース

- `src/app/layout.tsx` — ルートレイアウト
- `src/app/globals.css` — Tailwind ディレクティブ + 基本スタイル
- `src/app/page.tsx` — ホーム画面 (Oracle SYSDATE)
- `src/app/products/page.tsx` — 商品一覧 (ダミー)
- `src/app/api/sysdate/route.ts` — SYSDATE API
- `src/components/Header.tsx` — ヘッダー (Server Component)
- `src/components/HeaderNav.tsx` — メニュー (Client Component)
- `src/lib/env.ts` — 環境変数アクセサ
- `src/lib/auth.ts` — `X-Remote-User` からユーザー名取得
- `src/lib/oracle.ts` — Thick モード初期化 + プール + `getSysdate()`

## 更新したドキュメント

- `docs/plans/2026-05-20-initial-sample-project.md` — 作業予定 (新規)
- `docs/requirements/sample-app.md` — 要件定義 (新規)
- `docs/specifications/layout.md` — レイアウト仕様 (新規)
- `docs/specifications/authentication.md` — 認証仕様 (新規)
- `docs/specifications/oracle-integration.md` — Oracle 連携仕様 (新規)
- `docs/database/sample-query.md` — DB 仕様 (新規)

## 動作確認

ローカルマシンに Node.js が入っていないため `pnpm install` / `pnpm dev` / `pnpm typecheck` は **未実施**。コードレビューレベルでの確認のみ:

- TypeScript 型は手動検証で問題ないと判断 (oracledb の `outFormat` キャスト周りに注意)
- 環境変数のフォールバック順序は CLAUDE.md / nextjs-to-oracle.md と整合
- `MOCK_MODE=1` のときは `getSysdate()` が即 return するため Oracle 関連コードに到達しない (`AMI_ORACLE_DISABLED` 相当)

ユーザー側で以下を確認してほしい:

1. `corepack enable` 済みで `pnpm install` がエラー無く完了すること (`pnpm-lock.yaml` が生成される)
2. `pnpm typecheck` が通ること
3. `.env.local` に `MOCK_MODE=1` を書いた状態で `pnpm dev` → `http://localhost:3000/` を開き、ヘッダー右に「ユーザー: dummy-user」、ホーム画面に `2026-05-20T12:00:00.000Z (mock)` が表示されること
4. `MOCK_MODE=` (空) にして `curl -H 'X-Remote-User: alice' http://localhost:3000/` で alice が表示されること (Oracle 接続情報未設定の場合 SYSDATE は「取得失敗」になる想定)

## 残課題・申し送り事項

- Node.js / Oracle Instant Client 未配備のため本機での実機テストはできていない。ユーザー側で初回 `pnpm install` + 起動確認をお願いしたい
- 本サンプルは `MOCK_MODE` 環境変数名を新設したが、移植先プロジェクトでは既存の命名 (`AMI_MOCK_USER_DATA` 等) に揃える必要がある場合がある。`src/lib/env.ts` の `isMockMode()` を書き換えれば差し替え可能
- Apache の `RequestHeader unset X-Remote-User early` 設定は本リポジトリ管理外。本番組込時は必ず設定すること (READMEで案内済み)
- 本サンプルはリモート未設定のため `git push` 未実施。リモート設定後にユーザーが push する想定
