# データベース仕様書: サンプルクエリ

- 版: 1.3
- 最終更新: 2026-05-21

## 1. 利用するオブジェクト

| オブジェクト | 種別 | スキーマ/DB | 説明 |
|---|---|---|---|
| `DUAL` | システム表 | (sys) | Oracle 標準のダミー 1 行表 |
| `ACCOUNT_T` | テーブル | `ISS` (ISSDB0) | アカウント↔個人/学籍コード対応。`AC_ACCOUNT` → `AC_KOJIN_CD` (教職員: 教職員番号 / 学生: 学籍番号として解釈)。詳細は [`JINJISYS.md`](../../JINJISYS.md) の §ISS.ACCOUNT_T |
| `VW_KOJIN_M` | ビュー | `JINJISYS` (ISSDB0) | 個人マスタ参照ビュー。`KJN_CD` をキーに `KJN_KANJI` (内部で `nvl(KJN_TUSYO, kjn_kanji)` 解決済み、通称優先) を取得 |
| `TS01_GAKUSEI` | テーブル | `GAKUMUSYS` (ISSDB0) | 学籍。`TS01_GAKUSEKI_NO` をキーに `TS01_PERSONAL_ID` を取得 |
| `TS02_PERSONAL` | テーブル | `GAKUMUSYS` (ISSDB0) | パーソナル。`TS02_PERSONAL_ID` をキーに `TS02_SHIMEI_KANJI` (漢字氏名) を取得 |

参考スキーマドキュメント:

- [`JINJISYS.md`](../../JINJISYS.md) — 人事系スキーマ主要ビュー + ISS.ACCOUNT_T
- [`GAKUMUSYS.md`](../../GAKUMUSYS.md) — 学務系スキーマ全テーブル/ビュー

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

教職員と学生で異なる経路を持つため、`src/lib/oracle.ts` の `getUserDisplayName` は 2 段クエリ構成。

#### Q-02a 教職員 (1 段目)

```sql
SELECT k.KJN_KANJI AS NAME
  FROM ISS.ACCOUNT_T a
  JOIN JINJISYS.VW_KOJIN_M k ON k.KJN_CD = a.AC_KOJIN_CD
 WHERE a.AC_ACCOUNT = :account
   AND ROWNUM = 1
```

経路: `X-Remote-User` → `AC_ACCOUNT` → `AC_KOJIN_CD` (= 教職員番号 / KJN_CD) → `VW_KOJIN_M.KJN_KANJI`。
`VW_KOJIN_M` は通称優先の解決済み氏名を返す (DDL: `nvl(KJN_TUSYO, kjn_kanji) kjn_kanji`)。

#### Q-02b 学生 (2 段目フォールバック)

```sql
SELECT p.TS02_SHIMEI_KANJI AS NAME
  FROM ISS.ACCOUNT_T a
  JOIN GAKUMUSYS.TS01_GAKUSEI g ON g.TS01_GAKUSEKI_NO = a.AC_KOJIN_CD
  JOIN GAKUMUSYS.TS02_PERSONAL p ON p.TS02_PERSONAL_ID = g.TS01_PERSONAL_ID
 WHERE a.AC_ACCOUNT = :account
   AND ROWNUM = 1
```

経路: `X-Remote-User` → `AC_ACCOUNT` → `AC_KOJIN_CD` (学生では学籍番号と同値) → `TS01_GAKUSEI.TS01_PERSONAL_ID` → `TS02_PERSONAL.TS02_SHIMEI_KANJI`。

#### 共通

| 項目 | 内容 |
|---|---|
| 用途 | ヘッダーに `ユーザ名（氏名）` 形式で氏名を併記表示 |
| 戻り値 | `NAME` (VARCHAR2(180)) 0 または 1 行 |
| 呼出元 | `src/lib/oracle.ts` の `getUserDisplayName(username)` |
| バインド変数 | `:account` — `X-Remote-User` ヘッダの値 |
| 想定実行頻度 | 教職員ヒット時 1 回 / 学生ヒット or 該当無し時 2 回 |
| 該当無し時 | 両クエリとも 0 行 → 呼出側は `null` を扱い、氏名なしで描画 |

`ROWNUM = 1` は安全策。`ISS.ACCOUNT_T` は `AC_ACCOUNT` が PK なので本来一意。学生側は `TS01_GAKUSEI` の PK が `(GAKUSEKI_NO, HAITO_NENDO)` で同一 GAKUSEKI_NO に複数行ありえるが、PERSONAL_ID 経由の氏名は同一なので任意の 1 行で OK。

### 旧 Q-02 (使用中止)

以前は `GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` を直接引いていたが、本サンプルの接続ユーザに該当ビューへの SELECT 権限が無く `ORA-00942: 表またはビューが存在しません` で失敗していた。`ISS.ACCOUNT_T` 経由の 2 段クエリ (Q-02a / Q-02b) に変更したのが現行版。

## 3. 必要権限

- 接続ユーザーが以下に SELECT 権限を持つこと
  - `DUAL` (既定)
  - `ISS.ACCOUNT_T`
  - `JINJISYS.VW_KOJIN_M` (教職員氏名取得用)
  - `GAKUMUSYS.TS01_GAKUSEI` (学生氏名取得用)
  - `GAKUMUSYS.TS02_PERSONAL` (学生氏名取得用)

教職員のみ / 学生のみに権限がある場合、もう一方はクエリ失敗で warn ログが出るが UI は落ちない (graceful degradation)。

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
- 2026-05-21 Q-02 を 2 段構成に分割: Q-02a (教職員、JINJISYS) → Q-02b (学生、GAKUMUSYS.TS01_GAKUSEI + TS02_PERSONAL)
- 2026-05-21 Q-02a の参照を `JINJISYS.KYOSYOKUIN_V` → `JINJISYS.VW_KOJIN_M` に変更 (KYOSYOKUIN_V への SELECT 権限が無く ORA-00942 が再発したため)
