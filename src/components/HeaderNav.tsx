'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const menu = [
  { href: '/', label: 'ホーム' },
  { href: '/products', label: '商品一覧' },
];

export default function HeaderNav() {
  const pathname = usePathname();

  return (
    <nav className="flex h-14 items-stretch">
      {menu.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              'flex items-center px-4 transition-colors ' +
              (active ? 'bg-slate-900 font-bold' : 'hover:bg-slate-700')
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
