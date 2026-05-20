# Next.js + Oracle サンプルプロジェクト

社内業務アプリの雛形となるサンプル。Next.js (App Router) から Oracle (Thick モード) に接続し、Apache + mod_auth_openidc 経由の SSO ユーザー名をヘッダーに表示する。

詳細は [`docs/`](docs/) 配下を参照。

## 構成

| 項目 | 内容 |
|---|---|
| フレームワーク | Next.js 15 (App Router) + React 19 + TypeScript |
| スタイル | Tailwind CSS |
| DB | Oracle (`node-oracledb` Thick モード) |
| 認証 | Apache + mod_auth_openidc → `X-Remote-User` ヘッダ |

## ディレクトリ

```
.
├── README.md
├── claude.md, nextjs-to-oracle.md   # ワークフロー & Oracle 接続メモ
├── docs/
│   ├── requirements/                # 要件定義書
│   ├── specifications/              # 詳細仕様書
│   ├── database/                    # データベース仕様書
│   ├── plans/                       # 作業予定
│   └── work-logs/                   # 作業記録
├── src/
│   ├── app/
│   │   ├── layout.tsx               # ルートレイアウト (Header 配置)
│   │   ├── page.tsx                 # ホーム (Oracle SYSDATE 表示)
│   │   ├── products/page.tsx        # 商品一覧 (ダミーデータ)
│   │   ├── api/sysdate/route.ts     # SYSDATE 取得 API
│   │   └── globals.css
│   ├── components/
│   │   ├── Header.tsx               # ヘッダー Server Component
│   │   └── HeaderNav.tsx            # アクティブリンク用 Client Component
│   └── lib/
│       ├── env.ts                   # 環境変数
│       ├── auth.ts                  # X-Remote-User からユーザー名取得
│       └── oracle.ts                # Thick モード初期化 + プール + SYSDATE
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
└── .env.example
```

## セットアップ

```powershell
# 1. 依存インストール
npm install

# 2. 環境変数ファイル作成
Copy-Item .env.example .env.local

# 3. .env.local を編集 — 開発時は MOCK_MODE=1 のままで OK
```

## 起動

### MOCK モード (Oracle 不要)

`.env.local` に `MOCK_MODE=1` がある状態で:

```powershell
npm run dev
```

- ヘッダー右に「ユーザー: dummy-user」と表示される
- ホーム画面の SYSDATE はダミー値 (`2026-05-20T12:00:00.000Z (mock)`)
- Oracle に接続を試みないため Instant Client 未設定でも動く

### 本番風モード (Oracle + Apache 想定)

`.env.local` を以下のように編集:

```env
MOCK_MODE=
ORACLE_USER=sample_user
ORACLE_PASSWORD=*****
ORACLE_DSN=oracle-host:1521/ORCLPDB1
ORACLE_CLIENT_LIB_DIR=C:\Oracle\product\19.0.0\client64\bin  # Windows ローカルの場合
```

```powershell
npm run dev
```

`X-Remote-User` を付けて動作確認:

```powershell
curl http://localhost:3000/ -Headers @{ 'X-Remote-User' = 'alice' }
```

→ ヘッダー右に「ユーザー: alice」が表示されること。

ヘッダーを付けずにアクセスすると「ユーザー: (不明)」になる。本番では Apache が常に `X-Remote-User` を付与するため通常は発生しない。

## Apache + mod_auth_openidc 設定例 (参考)

```apache
<Location />
    AuthType openid-connect
    Require valid-user
    RequestHeader set X-Remote-User %{REMOTE_USER}s
    ProxyPass http://localhost:3000/
    ProxyPassReverse http://localhost:3000/
</Location>

# クライアントが偽の X-Remote-User を送らないよう無条件で剥がす
RequestHeader unset X-Remote-User early
```

詳細は [docs/specifications/authentication.md](docs/specifications/authentication.md) を参照。

## Oracle 接続について

`node-oracledb` の **Thick モード必須**。理由・トラブルシュートは [nextjs-to-oracle.md](nextjs-to-oracle.md) と [docs/specifications/oracle-integration.md](docs/specifications/oracle-integration.md) を参照。

`MOCK_MODE` という名前は本サンプル独自のもの。実プロジェクト (`AMI_MOCK_USER_DATA` など) に組み込む場合は `src/lib/env.ts` の参照名を書き換える。

## スクリプト

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバ起動 (`http://localhost:3000`) |
| `npm run build` | 本番ビルド |
| `npm run start` | 本番ビルドの起動 |
| `npm run lint` | Lint |
| `npm run typecheck` | 型チェック (tsc --noEmit) |

## ワークフロー

本リポジトリで作業する際は [claude.md](claude.md) のワークフローを遵守する (要件定義 → 仕様 → 作業予定 → 実装 → 作業記録 → コミット)。
