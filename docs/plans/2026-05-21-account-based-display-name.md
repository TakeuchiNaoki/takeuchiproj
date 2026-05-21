# 作業予定: 氏名取得を ISS.ACCOUNT_T + JINJISYS.KYOSYOKUIN_V 経由に切替

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 関連: 直前の deploy 後ログで `ORA-00942: 表またはビューが存在しません` が発生

## 背景

直前の release deploy (Run #26198775574) は成功したが、コンテナ稼働後にログで以下が連発していた:

```
[oracledb] query failed: Error: ORA-00942: 表またはビューが存在しません。
  errorNum: 942, offset: 35
```

`offset: 35` は SQL `SELECT SHIMEI_KANJI FROM GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO ...` の `V` (`VW_GAKUSEI_KYOSYOKUIN_INFO` の頭) に相当。接続ユーザに該当ビューへの SELECT 権限が無い (または存在しない) ことが原因。

UI は graceful degradation で落ちず username のみで表示されているが、ログ汚染と機能未達。

## 対応

依頼者からの追加情報により、アカウント名 → 個人コード (教職員番号) のマッピングは **`ISS.ACCOUNT_T`** (`AC_ACCOUNT` → `AC_KOJIN_CD`) で取得できると判明。`JINJISYS.KYOSYOKUIN_V` に JOIN して `KJN_KANJI` を返す経路に切替える。

新しいクエリ:

```sql
SELECT k.KJN_KANJI
  FROM ISS.ACCOUNT_T a
  JOIN JINJISYS.KYOSYOKUIN_V k ON k.KJN_CD = a.AC_KOJIN_CD
 WHERE a.AC_ACCOUNT = :account
   AND ROWNUM = 1
```

## 変更ファイル

- `src/lib/oracle.ts` — `getUserDisplayName` の SQL を変更
- `docs/database/sample-query.md` — Q-02 / §1 オブジェクト / §3 必要権限 / 変更履歴
- `.env.example` — 必要権限のコメント更新
- `JINJISYS.md` — 依頼者更新版を反映 (ISS.ACCOUNT_T セクション追記済み)
- `GAKUMUSYS.md` — 依頼者更新版を反映 (差分は本対応のスコープ外だがファイルが更新済み)

## スコープ外 (残課題)

- 学生 (X-Remote-User が学籍番号系) の氏名取得経路は未対応。ISS.ACCOUNT_T が教職員のみカバーであれば、学生用には別経路 (TS01_GAKUSEI + TS02_PERSONAL 等) を追加する必要がある。本サンプルでは未対応とし、後日要件確認の上で別 PR

## 完了条件

- [ ] release deploy 後、ヘッダー右に氏名が併記表示される
- [ ] `ORA-00942` がログから消える
- [ ] DB 経路: `X-Remote-User` → `ISS.ACCOUNT_T` → `JINJISYS.KYOSYOKUIN_V` → 氏名
