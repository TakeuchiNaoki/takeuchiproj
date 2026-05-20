---
name: nextjs-to-oracle
description: "Nextjsからoracleに接続する手順"
---
 
# Claude メモ — Oracle クライアントの方式
 
将来 Claude セッションが Oracle 接続周りに触る際に、ゼロから調べ直さなくて
済むようにまとめておくメモ。
 
## 結論
 
**Thick モードが必須。Thin モードでは本番 DB に接続できない。**
 
理由: 本番 DB アカウント (例: `conta`) の password verifier が 11g 形式
(`0x939`) で残っている。node-oracledb の Thin モード実装は 11g verifier を
サポートしておらず、接続時に `NJS-116: password verifier type 0x939 is not
supported by node-oracledb in Thin mode` が出る。
 
DBA 側で `ALTER USER ... IDENTIFIED BY ...` を実行して 12c 以降の verifier に
更新してもらえれば Thin モードに切り替えられる (`SQLNET.ALLOWED_LOGON_VERSION_SERVER=12`
が前提) が、現状その依頼は出していないので、アプリ側で Thick モードを
実装する方針で固めている。
 
## 本番コンテナでの Thick モード構成
 
### Dockerfile (runner ステージ)
 
`Dockerfile` の runner ステージで以下を実施:
 
1. Oracle Instant Client **Basic** 21.13 を `/opt/oracle/instantclient_21_13`
   に unzip し、`/opt/oracle/instantclient` のシンボリックリンクを張る。
   - 配布元: `https://download.oracle.com/otn_software/linux/instantclient/2113000/instantclient-basic-linux.x64-21.13.0.0.0dbru.zip`
   - **Basic Light ではなく Basic** を使う。Basic Light は NLS データを含まず、
     日本語の文字コード変換で問題が出る可能性がある。
2. `libaio1` を `apt-get install` で導入 (libclntsh の dlopen 依存)。
   bookworm では `libaio1`、trixie 以降は `libaio1t64` にパッケージ名が
   変わる。
3. `/etc/ld.so.conf.d/oracle.conf` に Instant Client パスを追記し
   `ldconfig` を実行。これがないと `libclntsh.so` が依存ライブラリ
   `libnnz21.so` を動的解決できず `DPI-1047` で死ぬ。
4. `ENV ORACLE_INSTANT_CLIENT_DIR=/opt/oracle/instantclient` と
   `ENV LD_LIBRARY_PATH=/opt/oracle/instantclient` を設定 (env_file で
   上書きされ得るが、デフォルト値として効く)。
### oracledb の native binary 配置
 
Next.js の `output: 'standalone'` は file tracer (NFT) で必要モジュールを
切り出すが、`oracledb` の `.node` バイナリは computed require で読まれる
ため静的解析で取りこぼす。具体的には NJS-045 が出る。
 
対策として Dockerfile の runner ステージで以下を明示コピー:
 
```dockerfile
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/oracledb ./node_modules/oracledb
```
 
これで COPY が pnpm の symlink を辿って `/app/node_modules/.pnpm/oracledb@*/...`
の実体を `/app/node_modules/oracledb` にコピーする。canonical な場所に
本体一式があるので、`require('oracledb')` が `.node` を含む全ファイルを
解決できる。
 
`next.config.mjs` の `outputFileTracingIncludes` で頑張る方法もあるが、
direct COPY のほうがロックインせず壊れにくい。
 
### datasource.ts の初期化ロジック
 
`src/server/db/datasource.ts` の `findOracleClientDir()` が以下の順で
Thick モード用ライブラリディレクトリを探す:
 
1. `ORACLE_CLIENT_LIB_DIR` (env) — 存在すれば採用
2. `ORACLE_INSTANT_CLIENT_DIR` (env、Dockerfile で `/opt/oracle/instantclient` に固定)
3. `/opt/oracle/instantclient`
各候補について `fs.existsSync()` で実在を確認するので、Windows パス
(`C:\Oracle\...`) が env に残っていてもコンテナ内では自動でフォールバックする。
 
`ensureOracleClient()` は `libclntsh.so` 等の実体検証もしてから
`oracledb.initOracleClient({ libDir })` を呼ぶ。**失敗時は throw する**
設計に変更済み (silent catch にしていた頃は Thin モードに気付かず落ちて
NJS-116 で困った)。成功時は `[oracledb] Initialized in Thick mode: ...` を
コンソールに出す。
 
初期化フラグは `global.__conta_oracle_thick_initialized` に置く
(`let` だと Next.js webpack のルートバンドル分離で複数インスタンスに
なってしまう)。
 
## ローカル開発の場合
 
Windows でローカルに Oracle Instant Client を入れている場合、`.env` に:
 
```
ORACLE_CLIENT_LIB_DIR=C:\Oracle\product\19.0.0\client64\bin
```
 
を入れる。データソースが existsSync で実在を見て採用する。
 
Instant Client が無くて Thin モードを試したい場合は env 変数を空にして
おけば良い。ただし `0x939` verifier のままだと NJS-116 で接続できないので、
TestDB (`issdb1`) や別アカウントで 12c verifier に更新済みのものを使う必要が
ある。
 
## トラブルシュート早見表
 
| 症状 | 原因 | 対処 |
|---|---|---|
| `NJS-116 password verifier 0x939 ... in Thin mode` | Thin モードのまま接続 | Thick モード初期化に失敗していないか `[oracledb] Initialized in Thick mode` ログを確認 |
| `NJS-045 cannot load Thick mode binary` | `.node` がコンテナに来ていない | Dockerfile の `COPY .../node_modules/oracledb` が効いているか確認 |
| `DPI-1047 ... libnnz21.so cannot open` | 動的リンカが Instant Client を見つけられない | `/etc/ld.so.conf.d/oracle.conf` + `ldconfig` を確認 |
| `initOracleClient failed: ...` がログに | libDir のパスが実在しない / 必要なライブラリが無い | `docker exec conta ls /opt/oracle/instantclient/libclntsh*` |
 
## 関連ファイル
 
- `Dockerfile` — Instant Client 同梱、ldconfig、oracledb 直接 COPY
- `src/server/db/datasource.ts` — Thick モード初期化と libDir 探索
- `docs/DEPLOY.md` §7 トラブルシューティング — 同様の内容の運用者向け版
- `next.config.mjs` — `serverExternalPackages: ['oracledb', 'typeorm']`
  で oracledb を bundle 対象から外している
