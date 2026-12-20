import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CreditCard,
  DollarSign,
  FolderTree,
  Layers,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { adminKeys, fetchAdminDashboard } from '@/features/admin/api';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';
import { useSiteConfig } from '@/lib/siteConfig';

export function AdminDashboardPage() {
  const { money } = useSiteConfig();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);

  const { data, isLoading } = useQuery({
    queryKey: adminKeys.dashboard(year),
    queryFn: () => fetchAdminDashboard(year),
  });

  const kpis = data?.kpis;
  const maxMonthAmount = Math.max(
    1,
    ...(data?.yearly_subscriptions.map((m) => m.total_amount) ?? [0]),
  );

  const cards = [
    {
      label: 'Total Businesses',
      value: kpis?.total_businesses ?? 0,
      icon: Building2,
      tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    },
    {
      label: 'Active Stores',
      value: kpis?.active_businesses ?? 0,
      icon: Activity,
      tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Expired Stores',
      value: kpis?.expired_businesses ?? 0,
      icon: AlertTriangle,
      tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    },
    {
      label: 'Total Revenue',
      value: money(kpis?.total_revenue ?? 0),
      icon: DollarSign,
      tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    },
    {
      label: 'Subscriptions',
      value: kpis?.plan_subscribes ?? 0,
      icon: CreditCard,
      tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      label: 'Plans',
      value: kpis?.total_plans ?? 0,
      icon: Layers,
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      label: 'Categories',
      value: kpis?.business_categories ?? 0,
      icon: FolderTree,
      tone: 'bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400',
    },
    {
      label: 'Admin Staff',
      value: kpis?.total_staffs ?? 0,
      icon: Users,
      tone: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    },
  ];

  return (
    <AppShell title="Super Admin Dashboard" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Platform Overview"
          subtitle="Real-time SaaS performance across all pharmacy stores & subscriptions"
          actions={
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="Select year"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          }
        />

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ label, value, icon: Icon, tone }) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-transform hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {label}
                </p>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {isLoading ? '—' : value}
              </p>
            </div>
          ))}
        </section>

        {/* Chart + Top Plans */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Monthly Subscription Revenue
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Paid subscription volume for {year}
                </p>
              </div>
            </div>

            <div className="flex h-56 items-end gap-2 overflow-x-auto pt-4 sm:gap-3">
              {(data?.yearly_subscriptions ?? []).map((item) => {
                const heightPct = Math.max(6, Math.round((item.total_amount / maxMonthAmount) * 100));
                return (
                  <div key={item.month} className="flex min-w-[36px] flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {money(item.total_amount, 0)}
                    </span>
                    <div className="flex h-36 w-full items-end rounded-xl bg-slate-100/80 p-1 dark:bg-slate-800/60">
                      <div
                        style={{ height: `${item.total_amount > 0 ? heightPct : 4}%` }}
                        className="w-full rounded-lg bg-gradient-to-t from-teal-600 to-emerald-400 transition-all duration-300"
                        title={`${item.month}: ${money(item.total_amount)} (${item.total_count})`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {item.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Plans Breakdown</h3>
              <Link
                to="/admin/plans"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
              >
                Manage <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-3">
              {(data?.plans_overview ?? []).length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No subscriptions recorded for {year}.
                </p>
              ) : (
                data?.plans_overview.map((plan) => (
                  <div
                    key={plan.plan_id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{plan.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {plan.plan_count} subscriptions
                      </p>
                    </div>
                    <Badge tone="teal">{money(plan.total_amount)}</Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Recent Businesses */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Stores</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Latest pharmacy registrations</p>
            </div>
            <Link
              to="/admin/businesses"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
            >
              View All <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {(data?.recent_businesses ?? []).length === 0 ? (
              <p className="col-span-full py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No stores created yet.
              </p>
            ) : (
              data?.recent_businesses.map((biz) => {
                const isExpired = biz.will_expire ? new Date(biz.will_expire) < new Date() : false;
                return (
                  <div
                    key={biz.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/70 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{biz.companyName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {biz.category?.name ?? 'Uncategorized'}
                        </p>
                      </div>
                      <Badge tone={isExpired ? 'rose' : 'emerald'}>
                        {isExpired ? 'Expired' : 'Active'}
                      </Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Plan: {biz.enrolled_plan?.plan?.subscriptionName ?? 'None'}</span>
                      <span>{biz.will_expire ? biz.will_expire.slice(0, 10) : '—'}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
