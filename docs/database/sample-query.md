# データベース仕様書: サンプルクエリ

- 版: 1.1
- 最終更新: 2026-05-21

## 1. 利用するオブジェクト

| オブジェクト | 種別 | スキーマ/DB | 説明 |
|---|---|---|---|
| `DUAL` | システム表 | (sys) | Oracle 標準のダミー 1 行表 |
| `VW_GAKUSEI_KYOSYOKUIN_INFO` | ビュー | `GAKUMUSYS` (ISSDB0) | 学生・教職員の統合参照ビュー。`ACCOUNT` をキーに `SHIMEI_KANJI` 等を取得できる。スキーマ詳細は [`GAKUMUSYS.md`](../../GAKUMUSYS.md) を参照 |

参考スキーマドキュメント:

- [`GAKUMUSYS.md`](../../GAKUMUSYS.md) — 学務系スキーマ全テーブル/ビュー
- [`JINJISYS.md`](../../JINJISYS.md) — 人事系スキーマ主要ビュー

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
SELECT SHIMEI_KANJI
  FROM GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO
 WHERE ACCOUNT = :account
   AND ROWNUM = 1
```

| 項目 | 内容 |
|---|---|
| 用途 | ヘッダーに `ユーザ名（氏名）` 形式で氏名を併記表示 |
| 戻り値 | `SHIMEI_KANJI` (VARCHAR2(180)) 0 または 1 行 |
| 呼出元 | `src/lib/oracle.ts` の `getUserDisplayName(username)` |
| バインド変数 | `:account` — `X-Remote-User` ヘッダの値 |
| 想定実行頻度 | 各リクエスト 1 回 (キャッシュ無し) |
| 該当無し時 | 0 行で返る → 呼出側は `null` を扱い、氏名なしで描画 |

`ROWNUM = 1` は安全策。`VW_GAKUSEI_KYOSYOKUIN_INFO` は ACCOUNT で一意になっているはずだが、二重登録があった場合でも UI を壊さないようにする。

## 3. 必要権限

- 接続ユーザーが以下に SELECT 権限を持つこと
  - `DUAL` (既定)
  - `GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` (要 GRANT。接続ユーザが `GAKUMUSYS` 自身の場合は不要)

## 4. MOCK モード時の振る舞い

| クエリ | 振る舞い |
|---|---|
| Q-01 | Oracle 接続せず固定値 `2026-05-20T12:00:00.000Z (mock)` を返す |
| Q-02 | Oracle 接続せず固定値 `ダミー ユーザ` を返す |

実装は `src/lib/oracle.ts` の各関数冒頭で `isMockMode()` を見て分岐する。

## 変更履歴

- 2026-05-20 初版作成
- 2026-05-21 Q-02 (氏名取得) を追加。`GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` を利用
