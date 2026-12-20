import { CalendarClock, CheckCircle2, Store } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';

export function BusinessHomePage() {
  const { user } = useAuth();

  return (
    <AppShell title="Pharmacy Store Workspace" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-5xl space-y-6">
        <section className="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Store Authenticated
              </span>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {user?.business?.companyName || user?.name}
              </h2>
              <p className="text-sm text-emerald-50/90">
                Your store account is ready. Module 3 will migrate POS, Inventory, Purchases, Dues, and Reports here.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-xs text-emerald-100">
                <Store className="h-4 w-4" />
                <span>Business ID #{user?.business_id ?? '—'}</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-emerald-100">
                <CalendarClock className="h-4 w-4" />
                <span>Plan Expiry: {user?.business?.will_expire ? user.business.will_expire.slice(0, 10) : 'N/A'}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
