import type { Metadata } from 'next';
import Header from '@/components/Header';
import './globals.css';

export const metadata: Metadata = {
  title: 'サンプルシステム',
  description: 'Next.js + Oracle サンプルアプリ',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <Header />
        <main className="container mx-auto p-6">{children}</main>
      </body>
    </html>
  );
}
