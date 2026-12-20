import type { ReactNode } from 'react';
import { Activity, ShieldCheck, Sparkles, Store } from 'lucide-react';
import { BrandLogo, ThemeToggle } from '@/components/ui/Brand';
import { useSiteConfig } from '@/lib/siteConfig';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const highlights = [
  {
    icon: Store,
    title: 'Multi-Store Pharmacy SaaS',
    desc: 'Manage multiple pharmacies, plans, and store billing from one unified workspace.',
  },
  {
    icon: Activity,
    title: 'Real-Time Stock & POS',
    desc: 'Batch-level expiry tracking, barcode checkout, purchases, returns, and due collection.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    desc: 'Granular permissions across Super Admin, Managers, Shop Owners, and Store Staff.',
  },
];

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { general } = useSiteConfig();

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 lg:grid lg:grid-cols-12">
      {/* Left Branded Showcase Panel (Desktop) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:col-span-5">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
              <Sparkles className="h-5 w-5 text-teal-300" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">{general.title || 'Pharmacy Portal'}</p>
              <p className="text-[11px] uppercase tracking-widest text-teal-300/80">
                {general.admin_footer_text ? `${general.admin_footer_text} ${general.admin_footer_link_text ?? ''}` : 'Cloud POS & Management'}
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-8">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-400/15 px-3 py-1 text-xs font-medium text-teal-200 ring-1 ring-teal-400/25">
              React + TanStack Stack
            </span>
            <h2 className="text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
              Streamline pharmacy operations &amp; SaaS control.
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-slate-300">
              Fast, responsive workspace powered by your Laravel API backend—built for effortless daily POS and admin governance.
            </p>
          </div>

          <div className="space-y-4">
            {highlights.map(({ icon: Icon, title: itemTitle, desc }) => (
              <div
                key={itemTitle}
                className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{itemTitle}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          {general.copy_right || ''}
        </p>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="relative flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:px-12 lg:py-10">
        <div className="flex items-center justify-between">
          <div className="lg:invisible">
            <BrandLogo />
          </div>
          <ThemeToggle />
        </div>

        <div className="mx-auto my-8 w-full max-w-md">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none sm:p-8">
            <div className="mb-6 space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {title}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 dark:text-slate-500">
          Powered by Laravel Sanctum API &bull; React + TanStack
        </p>
      </main>
    </div>
  );
}
