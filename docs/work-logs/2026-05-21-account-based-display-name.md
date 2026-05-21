# 作業記録: 氏名取得を ISS.ACCOUNT_T + JINJISYS.KYOSYOKUIN_V 経由に切替

- 実施日: 2026-05-21
- 担当: Claude (依頼者: waga)
- ブランチ: `feature/account-based-display-name`
- 関連作業予定: `docs/plans/2026-05-21-account-based-display-name.md`

## 実施内容

直前デプロイ後のログで以下が連発:

```
[oracledb] query failed: Error: ORA-00942: 表またはビューが存在しません。
  errorNum: 942, offset: 35
```

`offset: 35` は `GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` の `V` 位置 = 接続ユーザが当該ビューに SELECT 不可。

依頼者の補足: 「アカウント名 ↔ 個人コードのマッピングは `ISS.ACCOUNT_T`」。これを使う経路に切り替えた。

### 新しい SQL

```sql
SELECT k.KJN_KANJI
  FROM ISS.ACCOUNT_T a
  JOIN JINJISYS.KYOSYOKUIN_V k ON k.KJN_CD = a.AC_KOJIN_CD
 WHERE a.AC_ACCOUNT = :account
   AND ROWNUM = 1
```

- `KYOSYOKUIN_V.KJN_KANJI` は `nvl(kjn_tusyo, kjn_kanji)` の解決済み (通称優先)
- バインド変数 `:account` を継続使用
- `ROWNUM = 1` は安全策 (AC_ACCOUNT が PK なので本来一意)

### ファイル更新

- `src/lib/oracle.ts`: `getUserDisplayName` の SQL を JOIN 版に変更、コメント更新
- `docs/database/sample-query.md`: Q-02, §1 オブジェクト表, §3 必要権限, 変更履歴 を更新
- `.env.example`: 必要権限のコメント差し替え

### 注記

- `JINJISYS.md` / `GAKUMUSYS.md` の `ISS.ACCOUNT_T` セクション含む最新版は前回 PR #12 で既に main 入り済み。今回は再コミット不要
- 学生用の氏名取得は **未対応**。`ISS.ACCOUNT_T` は教職員のみカバー。学生対応は別途 (TS01_GAKUSEI + TS02_PERSONAL 等の組合せ) で要件確認の上で別 PR

## 変更ファイル

- `src/lib/oracle.ts`
- `docs/database/sample-query.md`
- `.env.example`
- `docs/plans/2026-05-21-account-based-display-name.md` (新規)
- `docs/work-logs/2026-05-21-account-based-display-name.md` (本ファイル)

## 動作確認

ローカル環境では DB 接続不可のため未実施。release deploy 後に以下を確認:

1. ヘッダー右に **氏名併記** が表示される
2. `docker compose logs example-web` で `ORA-00942` が消える
3. 該当無し (DB に登録の無いアカウント) でも UI は落ちない

## 残課題

- 学生 (学籍番号系アカウント) の氏名取得は未実装
- 接続ユーザの SELECT 権限は以下が必要:
  - `ISS.ACCOUNT_T`
  - `JINJISYS.KYOSYOKUIN_V`
  権限が無ければまた ORA-00942 が出るが、その場合 UI は落ちず username のみで描画される
