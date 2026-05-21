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
export type CurrentUser = { username: string; displayName: string | null };

export async function getCurrentUser(): Promise<CurrentUser>;
```

### username の正規化

`X-Remote-User` の生値は IdP の `OIDCRemoteUserClaim` 設定によって `alice` の形にも `alice@example.com` の形にもなる。一方 DB 側 (`ISS.ACCOUNT_T.AC_ACCOUNT`) は `@` 無しのアカウント名で登録されている。

そのため `getCurrentUser` 内で **`@` より前の部分のみ** を抽出してから username として扱う:

```
alice@example.com  → alice
alice              → alice
"" or null         → '(不明)'
```

ヘッダー表示も DB 検索もこの正規化後の値を使う。

### 振る舞い

| 条件 | username | displayName |
|---|---|---|
| `MOCK_MODE=1` | `'dummy-user'` | `'ダミー ユーザ'` (固定) |
| `MOCK_MODE` 未設定 かつ `X-Remote-User` ヘッダあり、DB に該当行あり | 正規化したヘッダ値 (`@` 以降を除去) | `JINJISYS.VW_KOJIN_M.KJN_KANJI` (教職員) または `GAKUMUSYS.TS02_PERSONAL.TS02_SHIMEI_KANJI` (学生) |
| `MOCK_MODE` 未設定 かつ `X-Remote-User` ヘッダあり、DB に該当行無し or Oracle 失敗 | 正規化したヘッダ値 | `null` |
| `MOCK_MODE` 未設定 かつ `X-Remote-User` ヘッダ無し / 空 / `@xxx` のみ | `'(不明)'` | `null` |

- `headers()` (next/headers) は Server Component / Route Handler から呼ぶ前提
- ヘッダ名は HTTP 仕様上ケースインセンシティブだが、`headers().get('x-remote-user')` のように小文字で取得する (Next.js / Node の標準動作)
- 氏名取得は `src/lib/oracle.ts` の `getUserDisplayName(username)` に委譲する。詳細クエリは [`docs/database/sample-query.md`](../database/sample-query.md) Q-02 を参照
- 氏名取得失敗時はログに `console.warn` を出すが、UI は落とさず username のみで描画する (graceful degradation)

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

## 6. CSRF 対策

### 現状

本サンプルは全エンドポイントが GET (副作用なし) のため CSRF の被害は原理的に生じない。明示的な CSRF 対策は実装していない。

### 将来 state 変更処理を追加する場合の方針

Apache + mod_auth_openidc の OIDC セッション Cookie はクロスオリジンでもブラウザが自動送信するため、攻撃者ページから誘発されたリクエストでも Apache は認証通過とみなして `X-Remote-User` を Next.js に転送する。**POST 等を追加した瞬間に CSRF 脆弱性が顕在化する** ため、以下のいずれかを必ず取る:

| 選択肢 | 内容 | 備考 |
|---|---|---|
| Server Actions に揃える | Next.js の Server Actions は `Origin` / `Host` ヘッダ検証が組み込みで入っている (Next.js 14+) | 推奨。Route Handler で POST を書かずに済むなら最も安全 |
| Origin / Sec-Fetch-Site 検証 | Route Handler で `request.headers.get('origin')` を自ドメイン allowlist と照合。`Sec-Fetch-Site: same-origin` 以外を拒否 | Route Handler を残す場合の最低ライン |
| CSRF Token | Synchronizer Token / Double-Submit Cookie。`next-csrf` 等のライブラリ、または自前 | API クライアント (fetch) 側にも token 送信実装が必要 |
| Cookie SameSite | Apache 側で `OIDCCookieSameSite Strict` を設定 | 単独では不十分 (古いブラウザ・特殊ケース) だが他と組み合わせると強い |

### 必須ルール

- GET エンドポイントには副作用を持たせない (削除や更新を GET で行わない)
- 認証セッション Cookie には可能な限り `SameSite=Lax` 以上 / `Secure` / `HttpOnly` を設定する (Apache 側の責務)
- 新規エンドポイント追加時、CSRF 観点のレビューを必ず通す (`claude.md` の「セキュリティ対策」セクションに準拠)

## 変更履歴

- 2026-05-20 初版作成
- 2026-05-20 basePath `/example` 反映に伴い Apache 設定例と URL を更新
- 2026-05-21 §6 CSRF 対策を追記 (現状の評価 + 将来の選択肢)
- 2026-05-21 §3 `CurrentUser` に `displayName` を追加 (GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO から取得)
- 2026-05-21 §3 username 正規化を追記 (`@` 以降除去) + 振る舞い表に反映
