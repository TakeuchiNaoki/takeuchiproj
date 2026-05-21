# 作業予定: X-Remote-User の `@` 以降を除去 (hotfix)

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 種別: 緊急対応 (hotfix)

## 背景

直前 PR (#26 VW_KOJIN_M 切替) のデプロイ後、警告ログは消えたが、教職員アカウントで氏名が **表示されない** 事象が継続。

依頼者の追加情報: ヘッダー表示が `<アカウント>@<ドメイン>` の形式になっており、`ISS.ACCOUNT_T.AC_ACCOUNT` は `@` 無しのアカウント名のみ。

つまり Apache + mod_auth_openidc の `OIDCRemoteUserClaim` が email/preferred_username (full address) を返しており、Next.js はそのまま `X-Remote-User` で受けて DB 検索しているため `WHERE AC_ACCOUNT = 'alice@example.com'` で 0 行になっている。

## 対応

`src/lib/auth.ts` の `getCurrentUser` で X-Remote-User を読み込む際、`@` より前のローカル部分のみを抽出する関数を導入:

```typescript
function normalizeAccount(raw: string | null): string {
  const trimmed = raw?.trim() ?? '';
  const local = trimmed.split('@')[0];
  return local.length > 0 ? local : '(不明)';
}
```

これで:

| 入力 | 出力 |
|---|---|
| `alice@example.com` | `alice` |
| `alice` | `alice` |
| `` / null | `(不明)` |
| `@example.com` | `(不明)` |

正規化後の値を **表示** にも **DB 検索** にも使う。

## 変更ファイル

- `src/lib/auth.ts` — `normalizeAccount` 追加、`getCurrentUser` でそれを利用
- `docs/specifications/authentication.md` — §3 に正規化説明と振る舞い表更新

## 完了条件

- [ ] 教職員アカウントで `<アカウント>（氏名）` が表示される (`@` 以降は出ない)
- [ ] DB 検索が成功し氏名が併記される
- [ ] X-Remote-User が `@` 無しの形 (`alice`) でも互換動作 (退行なし)
