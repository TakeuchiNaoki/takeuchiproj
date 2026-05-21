# 作業予定: 教職員氏名取得を VW_KOJIN_M に切替 (hotfix)

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 種別: 緊急対応 (hotfix)

## 背景

直前 PR (#24) のデプロイ後、ログに `ORA-00942` が再発:

```
[oracledb] staff name lookup failed: ORA-00942
  offset: 84
```

`offset: 84` を SQL に当てると `JINJISYS.KYOSYOKUIN_V` の `KYOSYOKUIN_V` 部分。接続ユーザはこのビューへの SELECT 権限を持たない。

依頼者確認: 接続ユーザは `JINJISYS.VW_KOJIN_M` ならアクセス可能。

## 対応

教職員クエリ Q-02a の参照ビューを差し替える:

```sql
SELECT k.KJN_KANJI AS NAME
  FROM ISS.ACCOUNT_T a
  JOIN JINJISYS.VW_KOJIN_M k ON k.KJN_CD = a.AC_KOJIN_CD   -- ← KYOSYOKUIN_V から変更
 WHERE a.AC_ACCOUNT = :account
   AND ROWNUM = 1
```

VW_KOJIN_M の DDL を確認したところ、`KJN_KANJI` 列は内部で `nvl(KJN_TUSYO, kjn_kanji)` で解決されており、KYOSYOKUIN_V と同等の通称優先氏名が得られる。クエリの構造変更なし、ビュー名のみ置換。

## 変更ファイル

- `src/lib/oracle.ts` — ビュー名差し替え + コメント更新
- `docs/database/sample-query.md` — オブジェクト表、Q-02a、変更履歴
- `.env.example` — 必要権限のコメント

## 完了条件

- [ ] release deploy 後、`staff name lookup failed` の warn が消える
- [ ] 教職員アカウントで氏名併記が表示される
