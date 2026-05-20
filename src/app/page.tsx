import { getSysdate } from '@/lib/oracle';
import { isMockMode } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { sysdate, error } = await getSysdate();
  const mock = isMockMode();

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">ホーム</h1>
        <p className="mt-2 text-slate-600">
          Next.js + Oracle 接続のサンプル画面です。
        </p>
      </section>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Oracle SYSDATE</h2>
        <div className="mt-2 font-mono text-slate-800">
          {sysdate ?? `(取得失敗${error ? `: ${error}` : ''})`}
        </div>
        <div className="mt-2 text-xs text-slate-500">
          {mock
            ? 'MOCK モードのためダミー値を表示しています'
            : 'Oracle DB から SELECT SYSDATE FROM DUAL を実行した結果です'}
        </div>
      </section>
    </div>
  );
}
