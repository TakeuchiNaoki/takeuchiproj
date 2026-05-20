# 詳細仕様書: Oracle 連携

- 版: 1.0
- 最終更新: 2026-05-20
- 対応する要件: FR-04, FR-07, NFR-02, NFR-04

## 1. 方針

CLAUDE.md および `nextjs-to-oracle.md` の方針を踏襲する。要点のみ再掲し、詳細は元文書を参照。

- **Thick モード必須**。本番 DB の password verifier が 11g 形式 (`0x939`) のため、Thin モードでは `NJS-116` で接続できない。
- Oracle Instant Client (Basic 21.13) のパスは環境変数で渡す:
  - `ORACLE_CLIENT_LIB_DIR` (env) 優先
  - 次点で `ORACLE_INSTANT_CLIENT_DIR`
  - どちらも未指定なら Linux 既定 `/opt/oracle/instantclient`
- 接続プールを `oracledb.createPool()` で 1 個保持。HMR でプールが多重生成されないよう `globalThis.__example_oracle_pool` にキャッシュする。
- 初期化失敗・接続失敗は throw せず、空配列 / 既定値を返す (graceful degradation)。

## 2. モジュール構成

| ファイル | 役割 |
|---|---|
| `src/lib/env.ts` | 環境変数の読み取り。`MOCK_MODE`, `ORACLE_*` の集約 |
| `src/lib/oracle.ts` | Thick モード初期化、接続プール管理、`getSysdate()` API |
| `src/app/api/sysdate/route.ts` | Route Handler。`getSysdate()` を呼んで JSON で返す |

## 3. 環境変数

| 名前 | 用途 | 例 |
|---|---|---|
| `MOCK_MODE` | `1` でモックモード有効 | `1` (開発時) |
| `ORACLE_USER` | Oracle 接続ユーザー | `sample_user` |
| `ORACLE_PASSWORD` | Oracle 接続パスワード | `********` |
| `ORACLE_DSN` | Oracle 接続文字列 (EZConnect 形式) | `localhost:1521/ORCLPDB1` |
| `ORACLE_CLIENT_LIB_DIR` | Thick モード用 Instant Client ディレクトリ (Windows ローカル時) | `C:\Oracle\product\19.0.0\client64\bin` |
| `ORACLE_INSTANT_CLIENT_DIR` | 同上 (Docker / Linux) | `/opt/oracle/instantclient` |

## 4. 初期化シーケンス

```
[初回 getSysdate() コール]
  ├ MOCK_MODE=1 ? ─yes─> return { sysdate: '2026-05-20T12:00:00Z (mock)' }
  └ no
       ├ ensureOracleClient()
       │    ├ already initialized? ─yes─> skip
       │    └ no
       │         ├ findOracleClientDir()  (env から実在パスを選ぶ)
       │         ├ existsSync('libclntsh.*') 検証
       │         └ oracledb.initOracleClient({ libDir })
       │              ├ success: console.log('[oracledb] Initialized in Thick mode: ...')
       │              └ fail:    console.warn(...) ; throw
       ├ ensurePool()
       │    └ globalThis.__example_oracle_pool ?? oracledb.createPool({user, password, connectString, ...})
       └ pool.getConnection() → execute('SELECT SYSDATE FROM DUAL') → row[0] → release
```

エラー時 (initOracleClient 失敗、`createPool` 失敗、`execute` 失敗) は `console.warn` で記録し、呼び出し側に `null` を返す。`getSysdate()` の戻り値型は `{ sysdate: string | null }`。

## 5. API 仕様

### `GET /api/sysdate`

レスポンス:

```json
{ "sysdate": "2026-05-20T03:00:00.000Z" }
```

エラー時 (Oracle 接続失敗):

```json
{ "sysdate": null, "error": "oracle unavailable" }
```

ステータスコードは常に 200 (UI 側で null/error を見て表示を分ける)。

## 6. SQL

`SELECT SYSDATE FROM DUAL` のみ。サンプル目的でテーブル依存を持たせない。実プロジェクトで使う場合はバインド変数の使用を徹底すること (本サンプルは静的 SQL のため割愛)。

詳細は `docs/database/sample-query.md` を参照。

## 変更履歴

- 2026-05-20 初版作成
