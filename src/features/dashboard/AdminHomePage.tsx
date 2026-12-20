import { CheckCircle2, Layers, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';

const MODULES_ROADMAP = [
  { id: 'M0', name: 'Foundation & Auth', status: 'Completed', desc: 'Sanctum API, Role Guards, Responsive Shell' },
  { id: 'M1', name: 'Super Admin Core', status: 'Next Up', desc: 'Dashboard, Users/Roles, Businesses, Plans, Gateways' },
  { id: 'M2', name: 'Landing & CMS', status: 'Queued', desc: 'Blogs, Features, Testimonials, Public Pages' },
  { id: 'M3', name: 'Business & POS', status: 'Queued', desc: 'POS Checkout, Stock, Purchases, Parties, 13 Reports' },
];

export function AdminHomePage() {
  const { user } = useAuth();

  return (
    <AppShell title="Super Admin Workspace" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-600 via-teal-700 to-emerald-700 p-6 text-white shadow-lg shadow-teal-700/20 sm:p-8">
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                Module 0 Connected
              </span>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome, {user?.name}
              </h2>
              <p className="max-w-xl text-sm text-teal-50/90">
                React + TanStack frontend is authenticated against Laravel Sanctum. Your role &amp; permissions are loaded and ready for Module 1.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm sm:min-w-52">
              <p className="text-xs uppercase tracking-wider text-teal-100">Active Role</p>
              <p className="mt-1 text-lg font-bold capitalize">{user?.role}</p>
              <p className="mt-0.5 text-xs text-teal-100">
                {user?.permissions.length ?? 0} permissions loaded
              </p>
            </div>
          </div>
        </section>

        {/* Quick Stats */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Session Guard</p>
                <p className="text-base font-bold text-slate-900 dark:text-white">Sanctum Bearer</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <LockKeyhole className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">RBAC Permissions</p>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {user?.permissions.length ?? 0} Granted
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Stack</p>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  React + TanStack
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Migration Roadmap */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Migration Progress
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {MODULES_ROADMAP.map((mod) => (
              <div
                key={mod.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/70 p-4 dark:border-slate-800"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {mod.id}
                    </span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{mod.name}</p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{mod.desc}</p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    mod.status === 'Completed'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : mod.status === 'Next Up'
                        ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {mod.status === 'Completed' && <CheckCircle2 className="h-3 w-3" />}
                  {mod.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
