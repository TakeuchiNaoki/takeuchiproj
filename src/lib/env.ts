export const isMockMode = (): boolean => process.env.MOCK_MODE === '1';

export const oracleConfig = () => ({
  user: process.env.ORACLE_USER ?? '',
  password: process.env.ORACLE_PASSWORD ?? '',
  connectString: process.env.ORACLE_DSN ?? '',
});

export const oracleClientLibCandidates = (): string[] => {
  const candidates = [
    process.env.ORACLE_CLIENT_LIB_DIR,
    process.env.ORACLE_INSTANT_CLIENT_DIR,
    '/opt/oracle/instantclient',
  ];
  return candidates.filter((c): c is string => typeof c === 'string' && c.length > 0);
};
