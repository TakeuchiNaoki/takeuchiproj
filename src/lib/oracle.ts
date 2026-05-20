import { existsSync, readdirSync } from 'node:fs';
import { isMockMode, oracleClientLibCandidates, oracleConfig } from './env';

type OracleDB = typeof import('oracledb');
type Pool = import('oracledb').Pool;

const GLOBAL_POOL_KEY = '__example_oracle_pool';
const GLOBAL_THICK_KEY = '__example_oracle_thick_initialized';

type GlobalCache = {
  [GLOBAL_POOL_KEY]?: Pool;
  [GLOBAL_THICK_KEY]?: boolean;
};

const globalCache = globalThis as unknown as GlobalCache;

const MOCK_SYSDATE = '2026-05-20T12:00:00.000Z (mock)';

export type SysdateResult = { sysdate: string | null; error?: string };

export async function getSysdate(): Promise<SysdateResult> {
  if (isMockMode()) return { sysdate: MOCK_SYSDATE };

  let oracledb: OracleDB;
  try {
    oracledb = (await import('oracledb')).default;
  } catch (e) {
    console.warn('[oracledb] module import failed:', e);
    return { sysdate: null, error: 'oracledb module not available' };
  }

  try {
    ensureThickMode(oracledb);
  } catch (e) {
    console.warn('[oracledb] thick mode init failed:', e);
    return { sysdate: null, error: 'oracle thick mode init failed' };
  }

  let pool: Pool;
  try {
    pool = await ensurePool(oracledb);
  } catch (e) {
    console.warn('[oracledb] pool create failed:', e);
    return { sysdate: null, error: 'oracle pool unavailable' };
  }

  let conn;
  try {
    conn = await pool.getConnection();
    const result = await conn.execute<{ SYSDATE: Date }>(
      'SELECT SYSDATE FROM DUAL',
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT },
    );
    const row = result.rows?.[0];
    if (!row) return { sysdate: null, error: 'no row returned' };
    return { sysdate: row.SYSDATE.toISOString() };
  } catch (e) {
    console.warn('[oracledb] query failed:', e);
    return { sysdate: null, error: 'query failed' };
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
