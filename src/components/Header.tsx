import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import HeaderNav from './HeaderNav';

export default async function Header() {
  const user = await getCurrentUser();

  return (
    <header className="bg-slate-800 text-white">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <Link href="/" className="text-lg font-semibold tracking-wide">
          サンプルシステム
        </Link>

        <HeaderNav />

        <div className="text-sm">
          ユーザー:{' '}
          <span className="font-medium">
            {user.username}
            {user.displayName ? `（${user.displayName}）` : ''}
          </span>
        </div>
      </div>
    </header>
  );
}
