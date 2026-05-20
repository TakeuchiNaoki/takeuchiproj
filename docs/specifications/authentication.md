# 詳細仕様書: 認証

- 版: 1.0
- 最終更新: 2026-05-20
- 対応する要件: FR-06, FR-08

## 1. 方針

本アプリ自体は認証処理を持たない。前段の Apache が `mod_auth_openidc` で OIDC 認証を行い、認証済みリクエストに対してリバースプロキシで Next.js へ転送する。Next.js は信頼できる `X-Remote-User` リクエストヘッダからユーザー識別子を読み出す。

## 2. デプロイ構成 (前提)

```
[Browser] --(HTTPS)--> [Apache + mod_auth_openidc] --(HTTP)--> [Next.js (Node) :3000]
                              |
                              +- /protected/* に AuthType openid-connect
                              +- OIDCRemoteUserClaim sub (もしくは preferred_username)
                              +- Apache が REMOTE_USER を X-Remote-User として転送
```

Apache 側の最小設定例 (参考、本リポジトリでは管理しない)。アプリは `basePath: '/example'` で動くので、Apache は `/example/*` を **書き換えずそのまま** 転送する:

```apache
<Location /example>
    AuthType openid-connect
    Require valid-user
    RequestHeader set X-Remote-User %{REMOTE_USER}s
    ProxyPass http://localhost:3000/example
    ProxyPassReverse http://localhost:3000/example
</Location>
```

`RequestHeader unset X-Remote-User` を **認証ブロックの外** にも書いて、クライアントが偽の `X-Remote-User` を送ってきても落とすこと。サンプル本体には書いていないが、本番組み込みの際は必須。

## 3. Next.js 側の実装 (`src/lib/auth.ts`)

```ts
export type CurrentUser = { username: string };

export async function getCurrentUser(): Promise<CurrentUser>;
```

### 振る舞い

| 条件 | 戻り値 |
|---|---|
| `MOCK_MODE=1` | `{ username: 'dummy-user' }` |
| `MOCK_MODE` 未設定 かつ `X-Remote-User` ヘッダあり | `{ username: ヘッダ値 }` |
| `MOCK_MODE` 未設定 かつ `X-Remote-User` ヘッダ無し | `{ username: '(不明)' }` |

- `headers()` (next/headers) は Server Component / Route Handler から呼ぶ前提。
- ヘッダ名は HTTP 仕様上ケースインセンシティブだが、`headers().get('x-remote-user')` のように小文字で取得する (Next.js / Node の標準動作)。

## 4. セキュリティ上の注意

- 本アプリは「`X-Remote-User` を信頼する」前提で動作する。Apache (またはそれと同等の前段) が居ない環境で直接 :3000 を晒すと、攻撃者が任意のユーザーに成りすませる。
- 本番デプロイ時は **Apache 経由でしかアクセスできないネットワーク配置** にする (例: Apache とアプリを同一ホスト、アプリは `127.0.0.1:3000` でのみ listen)。
- MOCK モードは開発専用。`.env.production` には絶対に `MOCK_MODE=1` を書かないこと。

## 5. テスト観点

| ケース | 期待結果 |
|---|---|
| `MOCK_MODE=1` で起動し `/example/` にアクセス | ヘッダー右に「ユーザー: dummy-user」 |
| `MOCK_MODE` 未設定で curl `-H "X-Remote-User: alice" http://localhost:3000/example/` | ヘッダー右に「ユーザー: alice」 |
| `MOCK_MODE` 未設定でヘッダー無し | 「ユーザー: (不明)」 |

## 変更履歴

- 2026-05-20 初版作成
- 2026-05-20 basePath `/example` 反映に伴い Apache 設定例と URL を更新
