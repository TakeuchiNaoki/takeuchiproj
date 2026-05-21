# 詳細仕様書: 共通レイアウト

- 版: 1.0
- 最終更新: 2026-05-20
- 対応する要件: FR-01, FR-02, FR-03

## 1. 概要

全ページ共通のヘッダーとメインコンテンツ領域を持つレイアウトを提供する。`src/app/layout.tsx` を Next.js App Router のルートレイアウトとして実装し、その内側に `<Header />` を配置する。

## 2. 画面構成

```
+--------------------------------------------------------------+
| サンプルシステム  [ホーム] [商品一覧]            ユーザ名: foo |  <- Header (固定)
+--------------------------------------------------------------+
|                                                              |
|                    <ページごとのコンテンツ>                  |
|                                                              |
+--------------------------------------------------------------+
```

## 3. ヘッダー仕様 (`src/components/Header.tsx`)

| 領域 | 内容 | 備考 |
|---|---|---|
| 左 | 「サンプルシステム」(固定文字列) | システム名。将来 i18n する場合は `env` から差し替え可能にする想定 |
| 中央 | メニュー: `ホーム` (`/`), `商品一覧` (`/products`) | Next.js `<Link>` で遷移。アクティブなパスは強調表示。`basePath: '/example'` が設定されているため、実 URL は `/example/`, `/example/products` だが、コード上は `/`, `/products` で書く (Next.js が自動でプレフィックス付与) |
| 右 | `ユーザー: <username>（<displayName>）` (氏名取得できた場合)。氏名なしなら `ユーザー: <username>` のみ | `getCurrentUser()` の戻り値 (`{ username, displayName }`) を Server Component で取得して埋め込む。括弧は **全角** |

### スタイリング

- Tailwind CSS を使用
- ヘッダー高さ 56px、背景 `bg-slate-800`、文字 `text-white`
- メニュー項目は左右に `px-4` のパディング、ホバー時に `bg-slate-700`
- アクティブなメニューは `bg-slate-900` + `font-bold`

## 4. ルートレイアウト (`src/app/layout.tsx`)

- メタタグ: `<title>サンプルシステム</title>`、`lang="ja"`
- グローバル CSS: `src/app/globals.css` (Tailwind の `@tailwind` ディレクティブ)
- フォント: Next.js 標準 (system-ui)
- `<Header />` を `<body>` 直下に置き、その下に `{children}` を `<main className="container mx-auto p-6">` で囲む

## 5. ユーザー名表示の取得経路

1. `Header` は Server Component
2. `src/lib/auth.ts` の `getCurrentUser()` を呼ぶ
3. MOCK モード時: `dummy-user` を返す
4. 通常時: `next/headers` の `headers()` から `x-remote-user` を取得
5. ヘッダー欠落時は `'(不明)'` を表示 (Apache 前段でブロックされる想定なので通常は来ない)

詳細は `authentication.md` を参照。

## 変更履歴

- 2026-05-20 初版作成
- 2026-05-20 `basePath: '/example'` の挙動 (Link が自動でプレフィックス付与) を追記
- 2026-05-21 ヘッダー右の氏名併記 (`ユーザー: username（氏名）`) を仕様に反映
