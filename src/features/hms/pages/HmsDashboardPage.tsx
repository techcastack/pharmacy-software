import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BedDouble,
  ClipboardList,
  FlaskConical,
  IdCard,
  PhoneCall,
  Pill,
  Sparkles,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { fetchHmsDashboard, hmsKeys } from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { useSiteConfig } from '@/lib/siteConfig';

function HmsDashboardInner() {
  const { money } = useSiteConfig();
  const q = useQuery({ queryKey: hmsKeys.dashboard, queryFn: fetchHmsDashboard });
  const k = q.data?.kpis;
  const maxOpd = Math.max(1, ...(q.data?.trend ?? []).map((t) => t.opd));

  return (
    <AppShell title="Hospital Dashboard" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Hospital Operations Dashboard"
          subtitle="Live overview of patients in & out, OPD queue, IPD beds, lab alerts, ward indents, and housekeeping"
          actions={
            <div className="flex flex-wrap gap-2">
              <Link
                to="/business/hms/patients"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-500"
              >
                <UserPlus className="h-3.5 w-3.5" /> Register Patient
              </Link>
              <Link
                to="/business/hms/opd"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <Stethoscope className="h-3.5 w-3.5" /> OPD Queue
              </Link>
              <Link
                to="/business/hms/ipd"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <BedDouble className="h-3.5 w-3.5" /> Beds Board
              </Link>
            </div>
          }
        />

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-semibold uppercase tracking-wide">Patients Today / Total</span>
              <Users className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              +{k?.patients_today ?? 0}{' '}
              <span className="text-sm font-medium text-slate-400">/ {k?.total_patients ?? 0}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">{k?.active_doctors ?? 0} active doctors</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-semibold uppercase tracking-wide">OPD Visits Today</span>
              <Activity className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-sky-600">{k?.opd_total_today ?? 0}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {k?.opd_waiting ?? 0} waiting · {k?.opd_in_consult ?? 0} consulting · {k?.opd_completed ?? 0} done
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-semibold uppercase tracking-wide">IPD &amp; Bed Occupancy</span>
              <BedDouble className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-rose-600">
              {k?.occupancy_pct ?? 0}%{' '}
              <span className="text-sm font-medium text-slate-400">
                ({k?.occupied_beds ?? 0}/{k?.total_beds ?? 0})
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {k?.available_beds ?? 0} free · {k?.discharged_today ?? 0} discharged today
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-semibold uppercase tracking-wide">OPD Fees Collected</span>
              <ClipboardList className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-600">{money(k?.opd_fees_today ?? 0)}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Today&apos;s consultations</p>
          </div>
        </div>

        {/* Operations Status Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            to="/business/hms/lab"
            className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-teal-500 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500">Lab &amp; Diagnostics</p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {k?.lab_pending ?? 0} pending
              </p>
              {(k?.lab_abnormal ?? 0) > 0 && (
                <Badge tone="rose">{k?.lab_abnormal} abnormal alert(s)</Badge>
              )}
            </div>
            <FlaskConical className="h-7 w-7 text-indigo-500 opacity-80" />
          </Link>

          <Link
            to="/business/hms/indents"
            className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-teal-500 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500">Ward Indents Queue</p>
              <p className="mt-0.5 text-lg font-extrabold text-amber-600">
                {k?.pending_indents ?? 0} awaiting issue
              </p>
              <p className="text-[11px] text-slate-400">Hospital Pharmacy</p>
            </div>
            <Pill className="h-7 w-7 text-amber-500 opacity-80" />
          </Link>

          <Link
            to="/business/hms/housekeeping"
            className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-teal-500 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500">Housekeeping &amp; Cleaning</p>
              <p className="mt-0.5 text-lg font-extrabold text-teal-600">
                {k?.hk_pending ?? 0} pending · {k?.hk_in_progress ?? 0} active
              </p>
              <p className="text-[11px] text-slate-400">{k?.hk_completed_today ?? 0} completed today</p>
            </div>
            <Sparkles className="h-7 w-7 text-teal-500 opacity-80" />
          </Link>
        </div>

        {/* Front Office Live Alerts */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            to="/business/hms/visitors"
            className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-teal-500 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Visitors Inside Now</p>
              <p className="mt-0.5 text-2xl font-extrabold text-emerald-600">{k?.visitors_inside ?? 0}</p>
              <p className="text-[11px] text-slate-500">{k?.visitors_today ?? 0} passes given today</p>
            </div>
            <IdCard className="h-8 w-8 text-emerald-500 opacity-80" />
          </Link>

          <Link
            to="/business/hms/helpdesk"
            className={`flex items-center justify-between rounded-2xl border bg-white p-4 hover:border-teal-500 dark:bg-slate-900 ${
              (k?.urgent_open_logs ?? 0) > 0
                ? 'border-rose-300 bg-rose-50/40 dark:border-rose-900/60'
                : 'border-slate-200/80 dark:border-slate-800'
            }`}
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Open Calls &amp; Complaints</p>
              <p className="mt-0.5 text-2xl font-extrabold text-amber-600">
                {k?.open_complaints ?? 0} <span className="text-sm font-medium text-slate-400">complaints</span>
              </p>
              <p className="text-[11px] text-slate-500">
                {(k?.urgent_open_logs ?? 0) > 0 ? (
                  <span className="font-semibold text-rose-600">{k?.urgent_open_logs} urgent note(s) waiting!</span>
                ) : (
                  'No urgent pending items'
                )}
              </p>
            </div>
            <PhoneCall className="h-8 w-8 text-rose-500 opacity-80" />
          </Link>
        </div>

        {(q.data?.urgent_logs ?? []).length > 0 && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Open Front Desk Notes</h3>
              <Link to="/business/hms/helpdesk" className="text-xs font-semibold text-teal-600 hover:underline">
                View All
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(q.data?.urgent_logs ?? []).slice(0, 3).map((lg) => (
                <div
                  key={lg.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{lg.subject}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {lg.name} {lg.assigned_to ? `→ ${lg.assigned_to}` : ''}
                    </p>
                  </div>
                  <Badge tone={lg.priority === 'urgent' ? 'rose' : 'amber'}>
                    {lg.priority === 'urgent' ? 'Urgent' : lg.log_type}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7-Day Trend + Queue & Admissions */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">7-Day OPD Footfall</h3>
            <div className="flex h-40 items-end justify-between gap-2">
              {(q.data?.trend ?? []).map((t) => (
                <div key={t.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">{t.opd}</span>
                  <div
                    className="w-full rounded-t-lg bg-teal-500/85 transition-all"
                    style={{ height: `${Math.max(8, (t.opd / maxOpd) * 110)}px` }}
                  />
                  <span className="whitespace-nowrap text-[10px] text-slate-400">{t.date}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Today&apos;s OPD Queue</h3>
              <Link to="/business/hms/opd" className="text-xs font-semibold text-teal-600 hover:underline">
                View All
              </Link>
            </div>
            {(q.data?.today_queue ?? []).length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No OPD tokens today.</p>
            ) : (
              <div className="space-y-2">
                {(q.data?.today_queue ?? []).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-600 font-bold text-white">
                        {a.token_no}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{a.patient?.name}</p>
                        <p className="text-[10px] text-slate-500">{a.doctor?.name}</p>
                      </div>
                    </div>
                    <Badge tone={a.status === 'completed' ? 'emerald' : a.status === 'in_consultation' ? 'sky' : 'amber'}>
                      {a.status.replace('_', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active IPD Patients</h3>
              <Link to="/business/hms/ipd" className="text-xs font-semibold text-teal-600 hover:underline">
                Beds Board
              </Link>
            </div>
            {(q.data?.recent_admissions ?? []).length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No patients currently admitted.</p>
            ) : (
              <div className="space-y-2">
                {(q.data?.recent_admissions ?? []).map((adm) => (
                  <div
                    key={adm.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{adm.patient?.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {adm.admission_no} · {adm.doctor?.name}
                      </p>
                    </div>
                    <Badge tone="rose">
                      {adm.bed?.bed_no}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export function HmsDashboardPage() {
  return (
    <HospitalModeGate moduleKey="hms-dashboard">
      <HmsDashboardInner />
    </HospitalModeGate>
  );
}
