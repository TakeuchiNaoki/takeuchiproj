# 作業記録: 教職員氏名取得を VW_KOJIN_M に切替 (hotfix)

- 実施日: 2026-05-21
- 担当: Claude (依頼者: waga)
- ブランチ: `fix/use-vw-kojin-m`
- 種別: 緊急対応 (hotfix)
- 関連作業予定: `docs/plans/2026-05-21-use-vw-kojin-m.md`

## 実施内容

緊急対応につき手順を簡略化した (ビュー名 1 箇所の置換 + 周辺ドキュメント更新)。

直前デプロイ後の警告ログ:

```
[oracledb] staff name lookup failed: ORA-00942
  offset: 84
```

offset 84 は教職員クエリの `JINJISYS.KYOSYOKUIN_V` の `K` (= KYOSYOKUIN_V) を指す。接続ユーザに当該ビューの SELECT 権限が無いことが原因。依頼者確認の上で `JINJISYS.VW_KOJIN_M` に切替。

### VW_KOJIN_M の挙動確認

`JINJISYS.md` の DDL を再確認:

```sql
-- VW_KOJIN_M
select kjn_cd,
   nvl(KJN_TUSYO_KANA, kjn_kana) kjn_kana,
   nvl(KJN_TUSYO, kjn_kanji) kjn_kanji,   -- ← 通称優先で解決済み
   ...
```

`KJN_KANJI` 列が既に `nvl(KJN_TUSYO, kjn_kanji)` の結果なので、KYOSYOKUIN_V と同等の挙動を得るためにアプリ側で追加処理は不要。

### コード変更

`src/lib/oracle.ts` の教職員クエリ:

```diff
- JOIN JINJISYS.KYOSYOKUIN_V k ON k.KJN_CD = a.AC_KOJIN_CD
+ JOIN JINJISYS.VW_KOJIN_M k ON k.KJN_CD = a.AC_KOJIN_CD
```

`SELECT k.KJN_KANJI` は両ビューで同じ列名で取れるので変更なし。

学生クエリ (Q-02b: `GAKUMUSYS.TS01_GAKUSEI` + `TS02_PERSONAL`) は変更なし。

## 変更ファイル

- `src/lib/oracle.ts` — ビュー名差し替え + JSDoc 修正
- `docs/database/sample-query.md` — オブジェクト表、Q-02a 経路説明、変更履歴
- `.env.example` — 必要権限コメントを KYOSYOKUIN_V → VW_KOJIN_M
- `docs/plans/2026-05-21-use-vw-kojin-m.md` (新規)
- `docs/work-logs/2026-05-21-use-vw-kojin-m.md` (本ファイル)

## 動作確認

release への merge 後の deploy + 実 DB アクセスで検証。

確認観点:

1. 教職員アカウントでアクセス → ヘッダーに氏名併記される
2. `docker logs example-web` で `[oracledb] staff name lookup failed: ORA-00942` が消える

## 残課題・申し送り事項

- VW_KOJIN_M も学生は引けない (個人マスタは教職員前提)。学生は引き続き Q-02b (TS01_GAKUSEI + TS02_PERSONAL) でカバー
- 接続ユーザに `GAKUMUSYS.TS01_GAKUSEI` / `GAKUMUSYS.TS02_PERSONAL` の SELECT 権限が無ければ学生氏名も出ない (次の課題)
- もし VW_KOJIN_M でも ORA-00942 が出るなら、次の候補は KOJIN_M (base table) もしくは Oracle DBA に直接権限の話を持ち込む
