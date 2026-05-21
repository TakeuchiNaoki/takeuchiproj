import { headers } from 'next/headers';
import { isMockMode } from './env';
import { getUserDisplayName } from './oracle';

export type CurrentUser = { username: string; displayName: string | null };

export async function getCurrentUser(): Promise<CurrentUser> {
  if (isMockMode()) {
    return { username: 'dummy-user', displayName: 'ダミー ユーザ' };
  }

  const h = await headers();
  // OIDC IdP によっては `alice@example.com` の形で渡るので @ 以降を落とす。
  // ISS.ACCOUNT_T.AC_ACCOUNT は @ 無しのアカウント名で登録されている前提。
  const username = normalizeAccount(h.get('x-remote-user'));

  if (username === '(不明)') {
    return { username, displayName: null };
  }

  const displayName = await getUserDisplayName(username);
  return { username, displayName };
}

function normalizeAccount(raw: string | null): string {
  const trimmed = raw?.trim() ?? '';
  const local = trimmed.split('@')[0];
  return local.length > 0 ? local : '(不明)';
}
