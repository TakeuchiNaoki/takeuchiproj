import { headers } from 'next/headers';
import { isMockMode } from './env';
import { getUserDisplayName } from './oracle';

export type CurrentUser = { username: string; displayName: string | null };

export async function getCurrentUser(): Promise<CurrentUser> {
  if (isMockMode()) {
    return { username: 'dummy-user', displayName: 'ダミー ユーザ' };
  }

  const h = await headers();
  const remoteUser = h.get('x-remote-user');
  const username = remoteUser && remoteUser.length > 0 ? remoteUser : '(不明)';

  if (!remoteUser) {
    return { username, displayName: null };
  }

  const displayName = await getUserDisplayName(remoteUser);
  return { username, displayName };
}
