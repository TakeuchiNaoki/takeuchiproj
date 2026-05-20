import { headers } from 'next/headers';
import { isMockMode } from './env';

export type CurrentUser = { username: string };

const DUMMY_USER: CurrentUser = { username: 'dummy-user' };

export async function getCurrentUser(): Promise<CurrentUser> {
  if (isMockMode()) return DUMMY_USER;

  const h = await headers();
  const username = h.get('x-remote-user');
  return { username: username && username.length > 0 ? username : '(不明)' };
}
