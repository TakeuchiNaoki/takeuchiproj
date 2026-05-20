# 要件定義書: Next.js + Oracle サンプルアプリ

- 版: 1.0
- 最終更新: 2026-05-20

## 1. 目的

社内向け業務アプリの雛形として、以下を兼ね備えた Next.js アプリの参照実装を提供する。

- Oracle (Thick モード) からのデータ取得
- Apache 前段 + mod_auth_openidc によるシングルサインオン
- ローカル開発を Oracle 無しで進められる MOCK モード

## 2. 機能要件

| ID | 要件 |
|---|---|
| FR-01 | ヘッダー左側に「サンプルシステム」を常に表示する |
| FR-02 | ヘッダー右側にログイン中のユーザー名を表示する |
| FR-03 | ヘッダーにメニュー「ホーム」「商品一覧」を表示し、各ページに遷移できる |
| FR-04 | ホーム画面で Oracle から取得した現在日時 (SYSDATE) を表示する |
| FR-05 | 商品一覧画面で固定のダミー商品リストを表示する |
| FR-06 | 認証は Apache (mod_auth_openidc) が行い、Next.js は `X-Remote-User` ヘッダからユーザー名を取得する |
| FR-07 | `MOCK_MODE=1` のとき、Oracle に接続せずダミー SYSDATE を返す |
| FR-08 | `MOCK_MODE=1` のとき、`X-Remote-User` を参照せず固定のダミーユーザー (`dummy-user`) を表示する |

## 3. 非機能要件

| ID | 要件 |
|---|---|
| NFR-01 | Next.js App Router + TypeScript で実装する |
| NFR-02 | Oracle 接続は `node-oracledb` の **Thick モード**を使用する (理由: 本番 DB に 11g password verifier が残っている、詳細は CLAUDE.md / nextjs-to-oracle.md) |
| NFR-03 | 環境変数は `.env.local` / `.env.production` 等 Next.js 標準の機構で読み込む。サンプル値は `.env.example` に置く |
| NFR-04 | Oracle 接続失敗時もアプリ全体は落ちず、該当セクションのみ空表示/エラー表示で graceful degradation する |

## 4. スコープ外

- 商品の CRUD 操作 (一覧表示のみ)
- 実際の認可 (ロール/権限) 制御
- セッション管理 (Apache の OIDC セッションに委ねる)
- 多言語対応 (日本語のみ)
- Dockerfile / Apache 設定例 (CLAUDE.md / nextjs-to-oracle.md を参照する想定)

## 5. 用語

| 用語 | 定義 |
|---|---|
| MOCK モード | Mock モード。`MOCK_MODE=1` で有効化。外部依存 (Oracle / Apache 認証) を一切呼ばず、ローカル開発を可能にする |
| `X-Remote-User` | Apache + mod_auth_openidc が認証済みリクエストに付与する HTTP リクエストヘッダ。OIDC IdP から得たユーザー識別子が格納される |

## 変更履歴

- 2026-05-20 初版作成 (Claude / waga 依頼)
