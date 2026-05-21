# データベース仕様書: サンプルクエリ

- 版: 1.2
- 最終更新: 2026-05-21

## 1. 利用するオブジェクト

| オブジェクト | 種別 | スキーマ/DB | 説明 |
|---|---|---|---|
| `DUAL` | システム表 | (sys) | Oracle 標準のダミー 1 行表 |
| `ACCOUNT_T` | テーブル | `ISS` (ISSDB0) | アカウント↔個人コード(教職員番号) 対応。`AC_ACCOUNT` → `AC_KOJIN_CD`。詳細は [`JINJISYS.md`](../../JINJISYS.md) の §ISS.ACCOUNT_T |
| `KYOSYOKUIN_V` | ビュー | `JINJISYS` (ISSDB0) | 教職員ビュー。`KJN_CD` をキーに `KJN_KANJI` (通称優先の漢字氏名) を取得 |

参考スキーマドキュメント:

- [`JINJISYS.md`](../../JINJISYS.md) — 人事系スキーマ主要ビュー + ISS.ACCOUNT_T
- [`GAKUMUSYS.md`](../../GAKUMUSYS.md) — 学務系スキーマ全テーブル/ビュー (本サンプルでは現在未使用)

## 2. クエリ

### Q-01 現在日時取得

```sql
SELECT SYSDATE FROM DUAL
```

| 項目 | 内容 |
|---|---|
| 用途 | ホーム画面に表示する現在の DB サーバー時刻取得 |
| 戻り値 | `SYSDATE` (DATE 型) 1 行 |
| 呼出元 | `src/lib/oracle.ts` の `getSysdate()` |
| バインド変数 | なし |
| 想定実行頻度 | ホームページのリロード毎 (キャッシュ無し) |

### Q-02 ログインユーザの氏名取得

```sql
SELECT k.KJN_KANJI
  FROM ISS.ACCOUNT_T a
  JOIN JINJISYS.KYOSYOKUIN_V k ON k.KJN_CD = a.AC_KOJIN_CD
 WHERE a.AC_ACCOUNT = :account
   AND ROWNUM = 1
```

| 項目 | 内容 |
|---|---|
| 用途 | ヘッダーに `ユーザ名（氏名）` 形式で氏名を併記表示 |
| 戻り値 | `KJN_KANJI` (VARCHAR2(180)) 0 または 1 行。`KYOSYOKUIN_V` 内で `nvl(kjn_tusyo, kjn_kanji)` の解決済み |
| 呼出元 | `src/lib/oracle.ts` の `getUserDisplayName(username)` |
| バインド変数 | `:account` — `X-Remote-User` ヘッダの値 |
| 想定実行頻度 | 各リクエスト 1 回 (キャッシュ無し) |
| 該当無し時 | 0 行で返る → 呼出側は `null` を扱い、氏名なしで描画 |

経路: `X-Remote-User` (アカウント名) → `ISS.ACCOUNT_T.AC_ACCOUNT` → `AC_KOJIN_CD` → `JINJISYS.KYOSYOKUIN_V.KJN_CD` → `KJN_KANJI`。

`ROWNUM = 1` は安全策。`ISS.ACCOUNT_T` は `AC_ACCOUNT` を PK としており本来一意。

### 旧 Q-02 (使用中止)

以前は `GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` を直接引いていたが、本サンプルの接続ユーザに該当ビューへの SELECT 権限が無く `ORA-00942: 表またはビューが存在しません` で失敗していた。`ISS.ACCOUNT_T` + `JINJISYS.KYOSYOKUIN_V` の JOIN 経路に変更したのが現行版。

## 3. 必要権限

- 接続ユーザーが以下に SELECT 権限を持つこと
  - `DUAL` (既定)
  - `ISS.ACCOUNT_T`
  - `JINJISYS.KYOSYOKUIN_V`

## 4. MOCK モード時の振る舞い

| クエリ | 振る舞い |
|---|---|
| Q-01 | Oracle 接続せず固定値 `2026-05-20T12:00:00.000Z (mock)` を返す |
| Q-02 | Oracle 接続せず固定値 `ダミー ユーザ` を返す |

実装は `src/lib/oracle.ts` の各関数冒頭で `isMockMode()` を見て分岐する。

## 変更履歴

- 2026-05-20 初版作成
- 2026-05-21 Q-02 (氏名取得) を追加。`GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` を利用
- 2026-05-21 Q-02 を `ISS.ACCOUNT_T` + `JINJISYS.KYOSYOKUIN_V` の JOIN 経路に変更 (ORA-00942 対策)
