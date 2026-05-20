type Product = { id: number; name: string; price: number };

const DUMMY_PRODUCTS: Product[] = [
  { id: 1, name: 'りんご', price: 180 },
  { id: 2, name: 'みかん', price: 120 },
  { id: 3, name: 'バナナ', price: 100 },
];

export default function ProductsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">商品一覧</h1>
      <p className="text-slate-600">
        サンプル用の固定ダミーデータを表示しています (Oracle 非接続)。
      </p>

      <table className="w-full border-collapse overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
        <thead className="bg-slate-100">
          <tr>
            <th className="border-b border-slate-200 px-4 py-2 text-left text-sm font-semibold">ID</th>
            <th className="border-b border-slate-200 px-4 py-2 text-left text-sm font-semibold">商品名</th>
            <th className="border-b border-slate-200 px-4 py-2 text-right text-sm font-semibold">価格</th>
          </tr>
        </thead>
        <tbody>
          {DUMMY_PRODUCTS.map((p) => (
            <tr key={p.id} className="odd:bg-white even:bg-slate-50">
              <td className="border-b border-slate-100 px-4 py-2 text-sm">{p.id}</td>
              <td className="border-b border-slate-100 px-4 py-2 text-sm">{p.name}</td>
              <td className="border-b border-slate-100 px-4 py-2 text-right text-sm">¥{p.price.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
