# 作業予定: ヘッダーにログインユーザの氏名を表示

- 作成日: 2026-05-21
- 担当: Claude (依頼者: waga)
- 関連Issue: なし

## 背景・目的

現状ヘッダー右の表示は `ユーザー: <username>` のみで、ユーザに対して馴染みが薄い。`<username>(氏名)` の形にして、`X-Remote-User` で受け取ったアカウント名に対応する漢字氏名を Oracle から引いて並記する。

依頼者から提供された GAKUMUSYS / JINJISYS スキーマ定義書 (`GAKUMUSYS.md` / `JINJISYS.md`) を参考に、`GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` (ACCOUNT, SHIMEI_KANJI) を使う方針とする。学生・教職員を 1 つのビューで引けるため、判定ロジックなしで両方を扱える。

## 影響範囲

- 新規ファイル
  - `GAKUMUSYS.md` / `JINJISYS.md` — リファレンスドキュメントとしてリポジトリに追加 (リポジトリは Private)
  - `docs/plans/2026-05-21-display-name.md` — 本ファイル
  - `docs/work-logs/2026-05-21-display-name.md`
- 修正ファイル
  - `src/lib/oracle.ts` — `getUserDisplayName(username)` を追加
  - `src/lib/auth.ts` — `CurrentUser` に `displayName?: string` を追加し、`getCurrentUser()` で Oracle 参照
  - `src/components/Header.tsx` — `ユーザー: {username}({displayName})` 形式に変更
  - `docs/specifications/authentication.md` — 表示名取得仕様を追記
  - `docs/specifications/layout.md` — ヘッダー右セル仕様の更新
  - `docs/database/sample-query.md` — Q-02 として VW_GAKUSEI_KYOSYOKUIN_INFO クエリを追記
  - `.env.example` — `ORACLE_USER` が `GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` への SELECT 権限を持つ必要があることをコメントで明記

## 設計判断

- ビュー: `GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO` (列: `ACCOUNT VARCHAR2(384)`, `SHIMEI_KANJI VARCHAR2(180)` 他)
- SQL: `SELECT SHIMEI_KANJI FROM GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO WHERE ACCOUNT = :account`
  - **バインド変数を使う** (CLAUDE.md セキュリティ対策に準拠)
- ACCOUNT に該当行が無い場合 → null を返す。Header は `displayName` が無ければ `ユーザー: {username}` だけ表示する (氏名取得失敗で UI を落とさない)
- Oracle 接続失敗 / 列値 NULL も同様にフォールバックで username のみ表示
- MOCK モード時: `displayName = 'ダミー ユーザ'` を固定で返す
- キャッシュ: 本サンプルでは導入しない (リクエスト毎にクエリ発行)。実プロジェクトで気になる場合は LRU や revalidate を別途検討
- 表示形式: ユーザの指定通り `ユーザー: <username>（<氏名>）` で **全角括弧** を使う

## 作業手順

1. 本ブランチ `feature/display-name` を main から派生
2. 参考ドキュメント `GAKUMUSYS.md` / `JINJISYS.md` をリポジトリに追加
3. `docs/database/sample-query.md` / `authentication.md` / `layout.md` を更新
4. 実装: oracle.ts → auth.ts → Header.tsx
5. README / .env.example の補足
6. 作業記録
7. PR は依頼者にて作成 (CLAUDE.md 大原則 5、PR 駆動が必要なら別途確認)

## 完了条件

- [ ] `X-Remote-User` の username を ACCOUNT として GAKUMUSYS.VW_GAKUSEI_KYOSYOKUIN_INFO に引き、`SHIMEI_KANJI` をヘッダーに併記表示
- [ ] MOCK モードではダミー氏名を表示
- [ ] 該当無し / Oracle 失敗時は username のみで落ちずに描画
- [ ] SQL はバインド変数

## 想定されるリスク

- VW_GAKUSEI_KYOSYOKUIN_INFO はビュー定義に DDL の SELECT 文が `GAKUMUSYS.md` に含まれていないため、ACCOUNT がどう計算されるか厳密には未確認 (列名と意図から推測)。本番デプロイ前に sqlplus 等で実 DB を `WHERE ACCOUNT = 'sample-user' AND ROWNUM = 1` で叩いて確認すべき
- 認証ユーザの命名規則 (`i + 6桁` 等) が運用変更されるとマッチしなくなる。今後発生する場合は spec を更新
