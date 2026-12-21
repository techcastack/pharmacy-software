import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Hospital, Settings } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';

export function HospitalModeGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isHospital = user?.business?.app_mode === 'hospital';

  if (isHospital) {
    return <>{children}</>;
  }

  return (
    <AppShell title="Hospital Module Disabled" navItems={BUSINESS_NAV}>
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
          <Hospital className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Hospital (HMS) Mode is Off
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This store is running in standalone <strong>Pharmacy Mode</strong>. To unlock Patients (UHID), Doctors, Departments, OPD, IPD, and Lab modules, switch Operating Mode to <strong>Hospital</strong> in Store Settings.
        </p>
        <Link
          to="/business/settings"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white transition hover:bg-teal-500"
        >
          <Settings className="h-4 w-4" />
          Open Store Settings
        </Link>
      </div>
    </AppShell>
  );
}
