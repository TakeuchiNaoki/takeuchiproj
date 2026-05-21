import { existsSync, readdirSync } from 'node:fs';
import { isMockMode, oracleClientLibCandidates, oracleConfig } from './env';

type OracleDB = typeof import('oracledb');
type Pool = import('oracledb').Pool;
type Connection = import('oracledb').Connection;

const GLOBAL_POOL_KEY = '__example_oracle_pool';
const GLOBAL_THICK_KEY = '__example_oracle_thick_initialized';

type GlobalCache = {
  [GLOBAL_POOL_KEY]?: Pool;
  [GLOBAL_THICK_KEY]?: boolean;
};

const globalCache = globalThis as unknown as GlobalCache;

const MOCK_SYSDATE = '2026-05-20T12:00:00.000Z (mock)';
const MOCK_DISPLAY_NAME = 'ダミー ユーザ';

export type SysdateResult = { sysdate: string | null; error?: string };

export async function getSysdate(): Promise<SysdateResult> {
  if (isMockMode()) return { sysdate: MOCK_SYSDATE };

  return withConnection(
    async (oracledb, conn) => {
      const result = await conn.execute<{ SYSDATE: Date }>(
        'SELECT SYSDATE FROM DUAL',
        [],
        { outFormat: oracledb.OUT_FORMAT_OBJECT },
      );
      const row = result.rows?.[0];
      if (!row) return { sysdate: null, error: 'no row returned' };
      return { sysdate: row.SYSDATE.toISOString() };
    },
    (error) => ({ sysdate: null, error }),
  );
}

/**
 * X-Remote-User の username (アカウント名) を ISS.ACCOUNT_T で KOJIN_CD に変換し、
 * 教職員 (JINJISYS.VW_KOJIN_M) を優先で引き、無ければ学生 (GAKUMUSYS.TS01_GAKUSEI
 * + TS02_PERSONAL) を引いて氏名を返す。該当無し・接続失敗時は null。
 *
 * 学生側経路は AC_KOJIN_CD == TS01_GAKUSEKI_NO の前提に依存 (どちらも 7 桁)。
 * VW_KOJIN_M.KJN_KANJI は内部で nvl(KJN_TUSYO, kjn_kanji) 解決済み (通称優先)。
 */
export async function getUserDisplayName(username: string): Promise<string | null> {
  if (isMockMode()) return MOCK_DISPLAY_NAME;
  if (!username) return null;

  return withConnection(async (oracledb, conn) => {
    const opts = { outFormat: oracledb.OUT_FORMAT_OBJECT };

    // 1. 教職員
    try {
      const staff = await conn.execute<{ NAME: string | null }>(
        `SELECT k.KJN_KANJI AS NAME
           FROM ISS.ACCOUNT_T a
           JOIN JINJISYS.VW_KOJIN_M k ON k.KJN_CD = a.AC_KOJIN_CD
          WHERE a.AC_ACCOUNT = :account
            AND ROWNUM = 1`,
        { account: username },
        opts,
      );
      const name = staff.rows?.[0]?.NAME;
      if (name) return name;
    } catch (e) {
      console.warn('[oracledb] staff name lookup failed:', e);
    }

    // 2. 学生 (フォールバック)
    try {
      const student = await conn.execute<{ NAME: string | null }>(
        `SELECT p.TS02_SHIMEI_KANJI AS NAME
           FROM ISS.ACCOUNT_T a
           JOIN GAKUMUSYS.TS01_GAKUSEI g ON g.TS01_GAKUSEKI_NO = a.AC_KOJIN_CD
           JOIN GAKUMUSYS.TS02_PERSONAL p ON p.TS02_PERSONAL_ID = g.TS01_PERSONAL_ID
          WHERE a.AC_ACCOUNT = :account
            AND ROWNUM = 1`,
        { account: username },
        opts,
      );
      return student.rows?.[0]?.NAME ?? null;
    } catch (e) {
      console.warn('[oracledb] student name lookup failed:', e);
      return null;
    }
  }, () => null);
}

function ensureThickMode(oracledb: OracleDB): void {
  if (globalCache[GLOBAL_THICK_KEY]) return;

  const libDir = findOracleClientDir();
  if (!libDir) {
    throw new Error(
      'No Oracle Instant Client directory found. Set ORACLE_CLIENT_LIB_DIR or ORACLE_INSTANT_CLIENT_DIR.',
    );
  }

  oracledb.initOracleClient({ libDir });
  globalCache[GLOBAL_THICK_KEY] = true;
  console.log(`[oracledb] Initialized in Thick mode: ${libDir}`);
}

function findOracleClientDir(): string | null {
  for (const dir of oracleClientLibCandidates()) {
    if (!existsSync(dir)) continue;
    if (!containsOracleClientLib(dir)) continue;
    return dir;
  }
  return null;
}

function containsOracleClientLib(dir: string): boolean {
  try {
    const entries = readdirSync(dir);
    return entries.some((name) =>
      // Linux: libclntsh.so / libclntsh.so.21.1 ... Windows: oci.dll
      name.startsWith('libclntsh') || name.toLowerCase() === 'oci.dll',
    );
  } catch {
    return false;
  }
}

async function withConnection<T>(
  query: (oracledb: OracleDB, conn: Connection) => Promise<T>,
  onError: (error: string) => T,
): Promise<T> {
  let oracledb: OracleDB;
  try {
    oracledb = (await import('oracledb')).default;
  } catch (e) {
    console.warn('[oracledb] module import failed:', e);
    return onError('oracledb module not available');
  }

  try {
    ensureThickMode(oracledb);
  } catch (e) {
    console.warn('[oracledb] thick mode init failed:', e);
    return onError('oracle thick mode init failed');
  }

  let pool: Pool;
  try {
    pool = await ensurePool(oracledb);
  } catch (e) {
    console.warn('[oracledb] pool create failed:', e);
    return onError('oracle pool unavailable');
  }

  let conn: Connection | undefined;
  try {
    conn = await pool.getConnection();
    return await query(oracledb, conn);
  } catch (e) {
    console.warn('[oracledb] query failed:', e);
    return onError('query failed');
  } finally {
    if (conn) {
      try {
        await conn.close();
      } catch {
        // ignore
      }
    }
  }
}

async function ensurePool(oracledb: OracleDB): Promise<Pool> {
  if (globalCache[GLOBAL_POOL_KEY]) return globalCache[GLOBAL_POOL_KEY]!;

  const cfg = oracleConfig();
  if (!cfg.user || !cfg.password || !cfg.connectString) {
    throw new Error('Oracle connection env vars are not fully set (ORACLE_USER / ORACLE_PASSWORD / ORACLE_DSN)');
  }

  const pool = await oracledb.createPool({
    user: cfg.user,
    password: cfg.password,
    connectString: cfg.connectString,
    poolMin: 1,
    poolMax: 4,
    poolIncrement: 1,
  });
  globalCache[GLOBAL_POOL_KEY] = pool;
  return pool;
}
