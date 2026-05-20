---
name: dev-team-workflow
description: 開発チームの標準ワークフロー(GitHub運用、ドキュメント管理、作業記録)に従って作業を進めるためのスキル。GitHubリポジトリでコードを修正する作業、要件定義書・詳細仕様書・データベース仕様書などの設計ドキュメントの作成や更新、作業予定や作業記録の作成、docsフォルダ内のドキュメント整備を行う際は必ずこのスキルを使うこと。「実装してほしい」「修正してほしい」「機能を追加して」「バグを直して」「仕様書を作って」「ドキュメントを更新して」といった開発タスク全般で利用すること。ユーザーが明示的に「ワークフローに従って」と言わなくても、このリポジトリでの開発作業であればトリガーすること。
---

# 開発チーム ワークフロー スキル

このスキルは、開発チームの標準的な作業手順に従ってタスクを進めるためのガイドである。コード修正、ドキュメント作成・更新、作業記録のすべてがこのフローに従う。

## 大原則

1. **作業前にドキュメントを読む** — 既存の要件定義・仕様書・過去の作業記録を確認してから着手する
2. **修正はブランチで行う** — `main` / `master` 等のメインブランチで直接作業しない
3. **作業ごとに記録を残す** — どんな小さな修正でも作業記録ドキュメントを必ず作成する
4. **設計が変わればドキュメントも変える** — コードと設計ドキュメントが乖離しないようにする
5. **プッシュまでがClaudeの仕事、プルリクエストは人間が出す** — Claudeは勝手に `gh pr create` などを実行しない
6. **セキュリティ対策を怠らない** — 認証・認可・CSRF・XSS・SQLi・Secrets 管理は機能と同じ重みで設計する。詳細は後述「セキュリティ対策」セクション参照

## リポジトリ構成の前提

```
リポジトリルート/
├── README.md           # プロジェクト概要、セットアップ手順
└── docs/
    ├── requirements/   # 要件定義書
    ├── specifications/ # 詳細仕様書
    ├── database/       # データベース仕様書
    ├── plans/          # 作業予定
    └── work-logs/      # 作業記録
```

実際のフォルダ名はリポジトリの慣例に合わせる。最初にdocs配下を `ls` などで確認し、既存の命名規則を踏襲すること。新規にこの構造を立ち上げる場合は上記をベースにする。

## ワークフロー

作業は以下の順序で進める。スキップしてよいステップはない。

### Step 1: 状況把握

ユーザーから作業依頼を受けたら、まず以下を確認する。

- リポジトリのルートで `git status` を実行し、現在のブランチと作業ツリーの状態を見る
- `docs/` 配下を読み、関連する要件定義・仕様書・過去の作業記録を把握する
- 直近の作業記録を1〜2件読む(同じような変更を以前にやっているかもしれない)

依頼内容が不明確な場合、推測で進めずユーザーに確認する。特に「どのドキュメントの記述を信頼すべきか」が曖昧な場合は必ず聞く。

### Step 2: 作業予定ドキュメントの作成

`docs/plans/` 配下に作業予定ドキュメントを作成する。ファイル名は `YYYY-MM-DD-<タスクの短い名前>.md` 形式とする。

テンプレート:

```markdown
# 作業予定: <タスク名>

- 作成日: YYYY-MM-DD
- 担当: <担当者名 または Claude (依頼者: ユーザー名)>
- 関連Issue: <あれば>

## 背景・目的

<なぜこの作業をするのか>

## 影響範囲

- 修正対象ファイル: <予測される範囲>
- 影響を受ける機能: <予測>
- 関連ドキュメント: <更新が必要そうな仕様書>

## 作業手順

1. ...
2. ...

## 完了条件

- [ ] ...
- [ ] ...

## 想定されるリスク

<懸念点>
```

軽微な作業(タイポ修正など)であっても作業予定は作成する。長さは内容に応じて短くてよい。

### Step 3: ブランチを切る

メインブランチから新しいブランチを切る。ブランチ名は以下の規則で決める。

- 機能追加: `feature/<短い説明>`
- バグ修正: `fix/<短い説明>`
- ドキュメントのみ: `docs/<短い説明>`
- リファクタリング: `refactor/<短い説明>`

例: `feature/user-profile-edit`, `fix/login-redirect-loop`

```bash
git checkout main          # またはmaster、メインブランチに合わせる
git pull
git checkout -b feature/xxx
```

### Step 4: 設計ドキュメントの更新(コード修正の前に)

コードを書く前に、関連する設計ドキュメントを更新する。順序が逆になると「実装が先で仕様が後付け」になり、レビュー時に何が正なのか判断できなくなる。

更新対象:

- **要件定義書** (`docs/requirements/`) — 機能要件・非機能要件の変更がある場合
- **詳細仕様書** (`docs/specifications/`) — API仕様、画面仕様、処理フローの変更がある場合
- **データベース仕様書** (`docs/database/`) — テーブル定義、インデックス、リレーションの変更がある場合

ドキュメントが存在しない場合は新規作成する。既存ドキュメントは追記・修正する形で更新し、変更履歴セクションがあれば日付と変更内容を追記する。

### Step 5: コード修正

設計ドキュメントの内容に沿ってコードを修正する。修正中に「あれ、設計書と違う方が良さそうだ」と気づいたら、コードを書き進めずに一旦戻ってStep 4の設計ドキュメントを更新する。

### Step 6: 作業記録の作成

`docs/work-logs/` 配下に作業記録を作成する。ファイル名は `YYYY-MM-DD-<タスクの短い名前>.md` 形式。作業予定のファイル名と対応させると追跡しやすい。

テンプレート:

```markdown
# 作業記録: <タスク名>

- 実施日: YYYY-MM-DD
- 担当: <担当者名 または Claude (依頼者: ユーザー名)>
- ブランチ: `feature/xxx`
- 関連作業予定: `docs/plans/YYYY-MM-DD-xxx.md`

## 実施内容

<実際にやったこと。予定との差分があればそれも書く>

## 変更ファイル

- `path/to/file1.ext` — <変更概要>
- `path/to/file2.ext` — <変更概要>

## 更新したドキュメント

- `docs/specifications/xxx.md` — <変更概要>

## 動作確認

<どのように確認したか。テストの実行結果など>

## 残課題・申し送り事項

<あれば。なければ「なし」と明記>
```

「なし」と明記するのも記録のうち。空欄にしない。

### Step 7: コミットとプッシュ

変更をコミットする。コミットメッセージは慣例的に以下の形式を推奨する(プロジェクトに既存の規則があればそちらを優先)。

```
<type>(<scope>): <概要>

<本文: なぜ変更したか>

Refs: <関連Issue>
```

type の例: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`

コード修正・ドキュメント更新・作業記録は同じブランチでコミットする。コミットを分けるかまとめるかは、レビューしやすさを優先して判断する。一般には「設計ドキュメントの更新」「実装」「作業記録」で分けると読みやすい。

プッシュまで実行する。

```bash
git push -u origin <ブランチ名>
```

### Step 8: ユーザーへの引き渡し

プッシュ完了をユーザーに報告する。報告には以下を含める。

- ブランチ名
- 作成・更新したドキュメントのパス
- 変更したコードファイルのパス
- 確認してほしい事項(あれば)

**プルリクエストはユーザーが手動で作成する。** Claudeは `gh pr create` などのコマンドを実行しない。GitHubのWeb UIへのリンクを案内するに留める。

報告例:

```
作業が完了しました。`feature/user-profile-edit` ブランチにプッシュ済みです。

更新したドキュメント:
- docs/specifications/user-profile.md (画面仕様を追記)
- docs/database/users.md (列追加を反映)

新規作成したドキュメント:
- docs/plans/2026-05-07-user-profile-edit.md
- docs/work-logs/2026-05-07-user-profile-edit.md

変更したコード:
- src/components/UserProfile.tsx
- src/api/users.ts

GitHub上でプルリクエストを作成してください。
動作確認時に <特記事項> を確認してもらえると安心です。
```

## よくあるケースの判断指針

### コードを書かないドキュメント作業のみの場合

Step 5(コード修正)を飛ばす。それ以外のステップ(ブランチを切る・作業記録を残す等)はすべて実施する。`docs/` ブランチ名を使うとよい。

### 緊急のhotfix

ステップは省略しないが、作業予定ドキュメントは簡潔でよい(数行でも可)。作業記録には「緊急対応につき手順を簡略化した」旨を明記する。

### 試行錯誤して方針が変わった場合

作業記録に試行錯誤の内容を残す。「最初はAで実装しようとしたがBに変更した。理由は…」といった経緯は将来の保守で価値がある。

### ドキュメントとコードが既に乖離していた場合

依頼された作業の前に、まずユーザーに報告する。勝手に正解を決めない。「実装はこうなっているが仕様書ではこうなっている。どちらを正にするか?」と確認する。

## セキュリティ対策

業務アプリとしての本リポジトリには認証情報・個人情報・社内データが流れる前提があるため、以下を必須とする。機能追加・修正のレビュー時に下記観点を必ず確認する。

### 認証・認可

- 認証は Apache + mod_auth_openidc に集約する。アプリ自身は `X-Remote-User` を信頼するが、**Apache 経由でないと届かないネットワーク配置** を維持する (アプリは `127.0.0.1:3000` でのみ listen、外部に直接晒さない)
- 認可 (誰が何にアクセス可能か) はアプリ側で実装する。ユーザー名だけで判定せず、ロール / グループ等のクレームを Apache から渡してもらう設計を検討する
- `.env.production` に `MOCK_MODE=1` を絶対に書かない (認証バイパスにつながる)

### CSRF 対策

state を変える処理 (POST / PUT / PATCH / DELETE / Server Actions) を追加する場合、以下のいずれかを必ず取る:

- **Server Actions に揃える (推奨)** — Next.js は Server Actions に `Origin` / `Host` ヘッダ検証を組み込んでおり、クロスオリジン POST は弾かれる
- **Route Handler のままなら手動でガード** — `Origin` / `Sec-Fetch-Site` ヘッダの allowlist 検証、または CSRF token (Synchronizer Token / Double-Submit Cookie)
- **Cookie 側の防御** — Apache 側で `OIDCCookieSameSite Strict` を設定し、OIDC セッション Cookie のクロスサイト送信を抑止

GET エンドポイントには副作用を持たせない (削除や更新を GET で行わない)。

### XSS 対策

- ユーザー入力を `dangerouslySetInnerHTML` に渡さない。やむを得ない場合は DOMPurify 等でサニタイズ
- HTML 文字列を組み立てる場合は必ずサニタイズライブラリを通す
- React の通常テンプレートリテラル `{value}` は自動エスケープされるので原則そちらを使う

### SQL インジェクション対策

- Oracle へのクエリは **必ずバインド変数を使う** (`oracledb` の `execute(sql, [params])` や名前付きバインド)
- 文字列連結で SQL を組み立てない。識別子 (テーブル名/列名) を動的にする場合は allowlist 検証を必須にする

### Secrets 管理

- 接続文字列・パスワード・キーは `.env.local` / `/opt/example/.env.production` 等に置き、Git にコミットしない
- `.env.example` には実値を書かない (プレースホルダのみ)
- GitHub Actions の Secrets は最小限の利用に留め、runner ホスト上の env file を基本とする
- ログに secrets を出さない (例外スタックや debug log に DSN/パスワードが混ざらないか確認)

### 依存ライブラリ

- 機密データを扱う変更時は `pnpm audit` の結果を確認
- Dependabot / Renovate を活用してセキュリティパッチに追随
- 未知の作者・低 download package の追加は避ける

### レビュー観点

セキュリティに関わる変更 (認証・認可・SQL・ファイル I/O・外部 API 呼び出し・暗号処理・新規エンドポイント追加) は spec を先に書いて影響範囲をレビューしてから着手する。不明点は推測で進めず必ず確認 (大原則 1)。

## やってはいけないこと

- メインブランチに直接コミットする
- 作業記録を残さずに作業を終える
- ドキュメントを更新せずにコードだけ変更する(設計と実装の乖離を生む)
- ユーザーの確認なしにプルリクエストを作成する
- 既存のドキュメント命名規則を無視して新しい規則を持ち込む
- 「軽微だから」を理由にプロセスを省略する(軽微かどうかの判断こそ記録に残す価値がある)
- state を変える処理を CSRF 対策無しで追加する
- 文字列連結で SQL を組み立てる(バインド変数を使う)
- secrets / 認証情報を Git にコミットする(`.env`, credentials.json 等)
- `.env.production` に `MOCK_MODE=1` を書く
- ユーザー入力をサニタイズなしで `dangerouslySetInnerHTML` に渡す
- 認証情報・個人情報をログに出す

---

# Oracle 接続

詳細は [nextjs-to-oracle.md](nextjs-to-oracle.md)を参照。本セクションは要点のみ。

## 基本方針: Thick モード必須

node-oracledb は **Thick モード必須**。Thin モードでは本番 DB に接続できない。

**理由**: 本番アカウント (例: `conta`) の password verifier が 11g 形式 (`0x939`) で残っており、Thin モード実装は 11g verifier をサポートしていないため `NJS-116: password verifier type 0x939 is not supported by node-oracledb in Thin mode` で接続失敗する。

DBA に `ALTER USER ... IDENTIFIED BY ...` で 12c verifier に更新してもらえば Thin に切替可能だが、現状その依頼は出していないため Thick モードで運用。

## 接続先 4 つの Oracle インスタンス

| 名前 | 用途 | env プレフィックス |
|---|---|---|
| `COMDB` | 個人マスタ、UMS マスタ | `COMDB_DSN` / `COMDB_USER` / `COMDB_PASSWORD` |
| `NSSDB0` | アカウント (`ACCOUNT_T`)、教職員 (`KYOSYOKUIN_V`)、印刷ログ (`T_LOG` / `T_PT_IN`) | `NSSDB0_DSN` / `NSSDB0_USER` / `NSSDB0_PASSWORD` |
| `ISSDB0` | 電話番号 (`VW_TELNO_M_AMI`) | `ISSDB0_DSN` / `ISSDB0_USER` / `ISSDB0_PASSWORD` |
| `SICDB` | グループアカウント (`T_GROUPACCOUNT`) | `SICDB_DSN` / `SICDB_USER` / `SICDB_PASSWORD` |

各 DB ごとに `oracledb.createPool()` で接続プールを保持 (`src/lib/oracle.ts`)。`AMI_MOCK_USER_DATA=1` のときは接続を一切試みず呼出側でスタブを返す。

## Instant Client の配置

### 本番 (Docker)

Dockerfile の `oracle-base` ステージで:

1. Oracle Instant Client **Basic** 21.13 を `/opt/oracle/instantclient_21_13` に unzip し、`/opt/oracle/instantclient` のシンボリックリンクを張る
   - 配布元: `https://download.oracle.com/otn_software/linux/instantclient/2113000/instantclient-basic-linux.x64-21.13.0.0.0dbru.zip`
   - **Basic Light ではなく Basic** (NLS データが必要。日本語の文字コード変換で問題が出る可能性がある)
2. `libaio1` を apt-get で導入 (`libclntsh` の dlopen 依存)
3. `/etc/ld.so.conf.d/oracle.conf` に Instant Client パスを追記し `ldconfig` を実行
   (これがないと `libclntsh.so` が依存ライブラリ `libnnz21.so` を動的解決できず `DPI-1047` で死ぬ)
4. `ENV ORACLE_INSTANT_CLIENT_DIR=/opt/oracle/instantclient` と `ENV LD_LIBRARY_PATH=/opt/oracle/instantclient`

### `oracledb` の native binary 配置 (Docker)

Next.js の `output: 'standalone'` は file tracer (NFT) で必要モジュールを切り出すが、`oracledb` の `.node` バイナリは computed require で読まれるため静的解析で取りこぼす (NJS-045)。

Dockerfile の web ステージで以下を明示 COPY する:

```dockerfile
COPY --from=builder --chown=ami:ami /app/node_modules/oracledb ./node_modules/oracledb
```

これで pnpm の symlink を辿って `.pnpm/oracledb@*/...` の実体を `node_modules/oracledb/` にコピーする。

## 初期化ロジック (`src/lib/oracle.ts`)

`findOracleClientDir()` が以下の順で Thick モード用ライブラリディレクトリを探す:

1. `ORACLE_CLIENT_LIB_DIR` (env) — 存在すれば採用
2. `ORACLE_INSTANT_CLIENT_DIR` (env、Dockerfile で `/opt/oracle/instantclient` に固定)
3. `/opt/oracle/instantclient` (Dockerfile 既定)

`existsSync()` で実在を確認するので、Windows パスが env に残っていてもコンテナ内では自動でフォールバックする。

`ensureOracleClient()` は `libclntsh.so` 等の実体検証もしてから `oracledb.initOracleClient({ libDir })` を呼ぶ。**失敗時は throw する** 設計 (silent catch にしていた頃は Thin モードに気付かず落ちて NJS-116 で困った)。成功時は `[oracledb] Initialized in Thick mode: ...` をコンソールに出す。

初期化フラグは `globalThis.__ami_oracle_thick_initialized` に置く (`let` だと Next.js webpack のルートバンドル分離で複数インスタンスになる)。

## graceful degradation

Instant Client が無い / DSN 未設定 / 接続失敗 の場合は `tryEnsureOracleClient()` が null を返し、初回失敗時のみ `console.warn` を出してそれ以降のクエリは空配列を返す。USERINFO 等の画面は落ちずに描画され、電話番号セクション等 Oracle 由来の部分だけが空表示になる。

`AMI_ORACLE_DISABLED=1` を `.env.local` に書くと Oracle 関連を完全に初期化スキップして warning も出さない (Oracle 未整備の dev 環境向け)。

## トラブルシュート早見表

| 症状 | 原因 | 対処 |
|---|---|---|
| `NJS-116 password verifier 0x939 ... in Thin mode` | Thin モードのまま接続 | `[oracledb] Initialized in Thick mode` ログを確認。Thick 初期化失敗していないか |
| `NJS-045 cannot load Thick mode binary` | `.node` がコンテナに来ていない | Dockerfile の `COPY .../node_modules/oracledb` を確認 |
| `DPI-1047 ... libnnz21.so cannot open` | 動的リンカが Instant Client を見つけられない | `/etc/ld.so.conf.d/oracle.conf` + `ldconfig` を確認 |
| `initOracleClient failed: ...` | libDir のパスが実在しない / 必要なライブラリが無い | `docker exec ami-web ls /opt/oracle/instantclient/libclntsh*` |
| `ORA-12541` / `ORA-12170` | DSN 内のホスト名・ポート間違い、ネットワーク断 | `*_DSN` 環境変数を確認、deploy ホストから Oracle ホストへ tnsping / nc |
| `ORA-01017` (invalid username/password) | 接続情報誤り | `*_USER` / `*_PASSWORD` を確認 |

## 関連ファイル

- `nextjs-to-oracle.md` — 詳細メモ (本セクションの元ソース)