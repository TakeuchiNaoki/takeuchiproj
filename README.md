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

パッケージマネージャは **pnpm** を使う (Node.js 20+ + corepack 同梱)。`package.json` の `packageManager` フィールドで pnpm のバージョンを固定している。

```powershell
# 0. corepack で pnpm を有効化 (初回のみ)
corepack enable

# 1. 依存インストール (pnpm-lock.yaml が生成される — コミットすること)
pnpm install

# 2. 環境変数ファイル作成
Copy-Item .env.example .env.local

# 3. .env.local を編集 — 開発時は MOCK_MODE=1 のままで OK
```

## 起動

### MOCK モード (Oracle 不要)

`.env.local` に `MOCK_MODE=1` がある状態で:

```powershell
pnpm dev
```

アクセス URL: `http://localhost:3000/example/` (basePath が `/example` のため、ルート `/` は 404 になり `/example/` にリダイレクトされる)。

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
pnpm dev
```

`X-Remote-User` を付けて動作確認:

```powershell
curl http://localhost:3000/example/ -Headers @{ 'X-Remote-User' = 'alice' }
```

→ ヘッダー右に「ユーザー: alice」が表示されること。

ヘッダーを付けずにアクセスすると「ユーザー: (不明)」になる。本番では Apache が常に `X-Remote-User` を付与するため通常は発生しない。

## Apache + mod_auth_openidc 設定例 (参考)

アプリは `basePath: '/example'` で動くため、Apache 側も `/example/*` をプロキシし、URL は **書き換えずそのまま** 転送する。

```apache
<Location /example>
    AuthType openid-connect
    Require valid-user
    RequestHeader set X-Remote-User %{REMOTE_USER}s
    ProxyPass http://localhost:3000/example
    ProxyPassReverse http://localhost:3000/example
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
| `pnpm dev` | 開発サーバ起動 (`http://localhost:3000`) |
| `pnpm build` | 本番ビルド |
| `pnpm start` | 本番ビルドの起動 |
| `pnpm lint` | Lint |
| `pnpm typecheck` | 型チェック (tsc --noEmit) |

## デプロイ (release ブランチ + self-hosted runner)

`main` を統合ブランチ、`release` を本番リリースブランチとして運用する。`main` -> `release` の PR を merge すると、GitHub Actions の [.github/workflows/release-deploy.yml](.github/workflows/release-deploy.yml) が `[self-hosted, example]` runner で起動し、Docker コンテナを `docker compose up -d --build` で差し替える。

### 構成

- `Dockerfile` — マルチステージ。`oracle-base` ステージで Oracle Instant Client Basic 21.13 を `/opt/oracle/instantclient` に同梱し、`runner` ステージで Next.js standalone build を起動
- `compose.yml` — `127.0.0.1:3000` でのみ公開 (Apache 前段想定)。`env_file: /opt/example/.env.production` を参照
- `.github/workflows/release-deploy.yml` — `push: release` でトリガー、`workflow_dispatch` で手動再実行可

### Runner ホストの事前準備

1. Docker / `docker compose` (v2) インストール
2. self-hosted runner を Repository or Org settings から登録し、ラベル `example` を付与
3. `/opt/example/.env.production` を root 所有 / `chmod 600` で配置。テンプレートは [docs/specifications/deployment.md](docs/specifications/deployment.md) §3
4. runner サービスを systemd 等で常駐起動

### release ブランチの初回作成手順

このリポジトリには `release` ブランチがまだ存在しない。runner と `.env.production` の準備完了後、以下で作成する:

```bash
git checkout main
git pull
git checkout -b release
git push -u origin release  # ← この push で初回 workflow が起動する
```

詳細・トラブルシュート・ロールバック手順は [docs/specifications/deployment.md](docs/specifications/deployment.md) を参照。

## ワークフロー

本リポジトリで作業する際は [claude.md](claude.md) のワークフローを遵守する (要件定義 → 仕様 → 作業予定 → 実装 → 作業記録 → コミット)。
