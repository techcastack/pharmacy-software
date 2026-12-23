import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import {
  AlertTriangle,
  ArrowUpRight,
  Package,
  ShoppingBag,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { bizKeys, fetchBusinessDashboard } from '@/features/business/api';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { useSiteConfig } from '@/lib/siteConfig';

export function BusinessDashboardPage() {
  const { money } = useSiteConfig();
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const searchParams = useSearch({ strict: false }) as {
    year?: number;
    period?: string;
    date?: string;
  };
  const year = Number(searchParams?.year) || currentYear;
  const period = searchParams?.period || 'yearly';
  const selectedDate = searchParams?.date || new Date().toISOString().slice(0, 10);
  const periodLabel =
    period === 'daily'
      ? selectedDate
      : period === 'weekly'
      ? 'Weekly'
      : period === 'monthly'
      ? 'Monthly'
      : period === 'quarterly'
      ? 'Quarterly'
      : period === 'half_yearly'
      ? 'Half-Yearly'
      : String(year);

  const { data, isLoading } = useQuery({
    queryKey: bizKeys.dashboard(year),
    queryFn: () => fetchBusinessDashboard(year),
  });

  const kpis = data?.kpis;
  const maxVal = Math.max(
    1,
    ...(data?.chart.flatMap((c) => [c.sales, c.purchases]) ?? [0]),
  );

  const statCards = useMemo(
    () => [
      { id: 'total_sales', label: 'Total Sales', value: money(kpis?.total_sales ?? 0), icon: ShoppingCart, tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400' },
      { id: 'total_purchases', label: 'Total Purchases', value: money(kpis?.total_purchase ?? 0), icon: ShoppingBag, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400' },
      { id: 'shop_balance', label: 'Shop Balance', value: money(kpis?.remaining_balance ?? 0), icon: Wallet, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
      { id: 'total_stock', label: 'Total Stock Qty', value: kpis?.total_stock ?? 0, icon: Package, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400' },
      { id: 'customer_due', label: 'Customer Due', value: money(kpis?.customer_due ?? 0), icon: TrendingUp, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
      { id: 'supplier_due', label: 'Supplier Due', value: money(kpis?.supplier_due ?? 0), icon: TrendingDown, tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' },
      { id: 'customers_suppliers', label: 'Customers / Suppliers', value: `${kpis?.total_customer ?? 0} / ${kpis?.total_supplier ?? 0}`, icon: Users, tone: 'bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400' },
      { id: 'expired_batches', label: 'Expired Batches', value: kpis?.expired_count ?? 0, icon: AlertTriangle, tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' },
    ],
    [kpis, money],
  );

  const [cardOrder, setCardOrder] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('medstack:dashboard:card-order');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [
      'total_sales',
      'total_purchases',
      'shop_balance',
      'total_stock',
      'customer_due',
      'supplier_due',
      'customers_suppliers',
      'expired_batches',
    ];
  });
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [dragOverCardId, setDragOverCardId] = useState<string | null>(null);

  const orderedCards = useMemo(() => {
    const map = new Map(statCards.map((c) => [c.id, c]));
    const result = cardOrder
      .map((id) => map.get(id))
      .filter((c): c is (typeof statCards)[number] => Boolean(c));
    statCards.forEach((c) => {
      if (!cardOrder.includes(c.id)) result.push(c);
    });
    return result;
  }, [statCards, cardOrder]);

  const handleCardDrop = (targetId: string) => {
    if (!draggedCardId || draggedCardId === targetId) {
      setDraggedCardId(null);
      setDragOverCardId(null);
      return;
    }
    const current = orderedCards.map((c) => c.id);
    const fromIdx = current.indexOf(draggedCardId);
    const toIdx = current.indexOf(targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      const next = [...current];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      setCardOrder(next);
      try {
        localStorage.setItem('medstack:dashboard:card-order', JSON.stringify(next));
      } catch {}
    }
    setDraggedCardId(null);
    setDragOverCardId(null);
  };

  return (
    <AppShell title="Store Dashboard" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
        {/* Mobile & Tablet Filter Bar (desktop shows these in topbar) */}
        <div className="flex flex-wrap items-center gap-2 xl:hidden">
          <select
            value={period}
            onChange={(e) => {
              navigate({
                to: '/business' as never,
                search: { year, period: e.target.value, date: selectedDate } as never,
              });
            }}
            className="h-9 flex-1 min-w-[120px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            <option value="daily">Day Wise</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="half_yearly">Half-Yearly</option>
            <option value="yearly">Yearly</option>
          </select>
          {period === 'daily' ? (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                navigate({
                  to: '/business' as never,
                  search: { year, period, date: e.target.value } as never,
                });
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            />
          ) : period === 'yearly' ? (
            <select
              value={year}
              onChange={(e) => {
                navigate({
                  to: '/business' as never,
                  search: { year: Number(e.target.value), period, date: selectedDate } as never,
                });
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              {[currentYear, currentYear - 1].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          ) : null}
          <Link
            to="/business/pos"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Open POS
          </Link>
        </div>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {orderedCards.map(({ id, label, value, icon: Icon, tone }) => (
            <div
              key={id}
              draggable
              onDragStart={(e) => {
                setDraggedCardId(id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverCardId !== id) setDragOverCardId(id);
              }}
              onDragLeave={() => {
                if (dragOverCardId === id) setDragOverCardId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleCardDrop(id);
              }}
              onDragEnd={() => {
                setDraggedCardId(null);
                setDragOverCardId(null);
              }}
              title="Drag to reorder"
              className={`rounded-2xl border bg-white p-5 transition-all cursor-grab active:cursor-grabbing select-none dark:bg-slate-900 ${
                draggedCardId === id
                  ? 'opacity-50 scale-[0.98] border-teal-400 dark:border-teal-600'
                  : dragOverCardId === id
                  ? 'border-teal-500 ring-2 ring-teal-500/40 dark:border-teal-400'
                  : 'border-slate-200/80 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
                  {label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {isLoading ? '—' : value}
              </p>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Sales vs Purchases ({periodLabel})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Monthly store volume</p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-500" /> Sales
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Purchases
                </span>
              </div>
            </div>

            <div className="flex h-52 items-end gap-2 overflow-x-auto pt-3 sm:gap-3">
              {(data?.chart ?? []).map((row) => (
                <div key={row.month} className="flex min-w-[36px] flex-1 flex-col items-center gap-2">
                  <div className="flex h-36 w-full items-end justify-center gap-1 rounded-xl bg-slate-100/70 p-1 dark:bg-slate-800/60">
                    <div
                      style={{ height: `${row.sales > 0 ? Math.max(8, (row.sales / maxVal) * 100) : 4}%` }}
                      className="w-1/2 rounded-md bg-teal-500"
                      title={`Sales: ${money(row.sales)}`}
                    />
                    <div
                      style={{ height: `${row.purchases > 0 ? Math.max(8, (row.purchases / maxVal) * 100) : 4}%` }}
                      className="w-1/2 rounded-md bg-sky-500"
                      title={`Purchases: ${money(row.purchases)}`}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {row.month}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Top Products</h3>
              <Link
                to="/business/catalog"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400"
              >
                Catalog <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-2.5">
              {(data?.top_products ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No sales recorded yet.</p>
              ) : (
                data?.top_products.slice(0, 3).map((tp) => (
                  <div
                    key={`${tp.id}-${tp.batch_no}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {tp.productName}
                      </p>
                      <p className="text-xs text-slate-500">Batch: {tp.batch_no || '—'}</p>
                    </div>
                    <Badge tone="teal">{tp.total_quantity} sold</Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Low Stock Alerts</h3>
              <Link
                to="/business/catalog/low-stock"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-2">
              {(data?.low_stocks ?? []).length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">All stock levels healthy.</p>
              ) : (
                data?.low_stocks.slice(0, 3).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-amber-200/60 bg-amber-50/40 px-3 py-2.5 text-sm dark:border-amber-900/40 dark:bg-amber-950/20"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {s.product?.productName}
                      </p>
                      <p className="text-xs text-slate-500">Batch {s.batch_no}</p>
                    </div>
                    <Badge tone="amber">{s.productStock} left</Badge>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Expired Stock Batches</h3>
              <Link
                to="/business/catalog/expired"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-2">
              {(data?.expired_stocks ?? []).length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">No expired stock batches.</p>
              ) : (
                data?.expired_stocks.slice(0, 3).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-rose-200/60 bg-rose-50/40 px-3 py-2.5 text-sm dark:border-rose-900/40 dark:bg-rose-950/20"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {s.product?.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        Batch {s.batch_no} &bull; Exp: {s.expire_date?.slice(0, 10)}
                      </p>
                    </div>
                    <Badge tone="rose">{s.productStock} qty</Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
