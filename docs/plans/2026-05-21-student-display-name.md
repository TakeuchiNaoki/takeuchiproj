# 作業予定: 学生の氏名表示対応 (TS01_GAKUSEI 経由)

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)

## 背景

直前の対応 (PR #22) で教職員の氏名表示は通ったが、学生 (X-Remote-User が学籍番号系のアカウント) は氏名取得できない状態だった。

依頼者の追加情報: `ISS.ACCOUNT_T.AC_KOJIN_CD` と `GAKUMUSYS.TS01_GAKUSEI.TS01_GAKUSEKI_NO` は同値でマッピングされている (どちらも 7 桁の CHAR)。これにより学生用の氏名取得経路を組める。

## 設計

教職員クエリを先に実行し、ヒットしない場合のみ学生クエリにフォールバックする 2 段構成を採用。両方失敗しても UI は落ちず username のみで描画 (既存挙動を維持)。

### 教職員 (1 段目)

```sql
SELECT k.KJN_KANJI AS NAME
  FROM ISS.ACCOUNT_T a
  JOIN JINJISYS.KYOSYOKUIN_V k ON k.KJN_CD = a.AC_KOJIN_CD
 WHERE a.AC_ACCOUNT = :account
   AND ROWNUM = 1
```

### 学生 (2 段目フォールバック)

```sql
SELECT p.TS02_SHIMEI_KANJI AS NAME
  FROM ISS.ACCOUNT_T a
  JOIN GAKUMUSYS.TS01_GAKUSEI g ON g.TS01_GAKUSEKI_NO = a.AC_KOJIN_CD
  JOIN GAKUMUSYS.TS02_PERSONAL p ON p.TS02_PERSONAL_ID = g.TS01_PERSONAL_ID
 WHERE a.AC_ACCOUNT = :account
   AND ROWNUM = 1
```

### 設計判断

- **教職員優先** は名前空間衝突の可能性 (実運用上ほぼ無いはずだが念のため) と「教職員ビューは通称解決済み」という DDL の整合性から
- 各クエリは独立した `conn.execute()` で発行。一方が失敗 (権限エラー等) しても他方は試す
- 学生側は TS01_GAKUSEI の PK が `(GAKUSEKI_NO, HAITO_NENDO)` のため 1 アカウントで複数行ありえるが、PERSONAL_ID 経由の氏名は同一なので `ROWNUM = 1` で任意の 1 行で十分
- 2 段ともバインド変数 `:account` を使用 (SQL インジェクション対策、CLAUDE.md セキュリティ)

## 影響範囲

- `src/lib/oracle.ts` — `getUserDisplayName` を 2 段クエリ構成に
- `docs/database/sample-query.md` — Q-02 に学生フォールバックを追記
- `.env.example` — 必要権限に `GAKUMUSYS.TS01_GAKUSEI` / `GAKUMUSYS.TS02_PERSONAL` を追加

## リスク

- 接続ユーザに `GAKUMUSYS.TS01_GAKUSEI` または `TS02_PERSONAL` の SELECT 権限が無いと学生分は ORA-00942 で warn ログが出る (UI は落ちない)。教職員ユーザのみのアクセス権なら学生分はスキップされる挙動
- 2 段クエリにより、教職員ヒット時は 1 回・学生ヒット時 or 該当なし時は 2 回の DB roundtrip。サンプル運用想定では許容

## 完了条件

- [ ] 教職員アカウントで氏名併記が継続表示される
- [ ] 学生アカウントで氏名併記が表示される
- [ ] DB 側で該当が無い (退職/卒業等) アカウントでも UI が落ちない
