import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BedDouble,
  ClipboardList,
  FlaskConical,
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

const DEFAULT_ORDER = [
  'patients',
  'opd_visits',
  'ipd_occupancy',
  'opd_fees',
  'lab',
  'indents',
  'housekeeping',
  'helpdesk',
];

function HmsDashboardInner() {
  const { money } = useSiteConfig();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: hmsKeys.dashboard, queryFn: fetchHmsDashboard });
  const k = q.data?.kpis;
  const maxOpd = Math.max(1, ...(q.data?.trend ?? []).map((t) => t.opd));

  const [cardOrder, setCardOrder] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('medstack:hms-dashboard:card-order');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_ORDER;
  });
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const kpiCards = useMemo<
    {
      id: string;
      title: string;
      to: string;
      icon: ReactNode;
      value: ReactNode;
      sub: ReactNode;
      highlight?: boolean;
    }[]
  >(
    () => [
      {
        id: 'patients',
        title: 'Patients Today / Total',
        to: '/business/hms/patients',
        icon: <Users className="h-5 w-5 text-teal-600" />,
        value: (
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            +{k?.patients_today ?? 0}{' '}
            <span className="text-sm font-medium text-slate-400">/ {k?.total_patients ?? 0}</span>
          </p>
        ),
        sub: `${k?.active_doctors ?? 0} active doctors`,
      },
      {
        id: 'opd_visits',
        title: 'OPD Visits Today',
        to: '/business/hms/opd',
        icon: <Activity className="h-5 w-5 text-sky-600" />,
        value: <p className="text-2xl font-extrabold text-sky-600">{k?.opd_total_today ?? 0}</p>,
        sub: `${k?.opd_waiting ?? 0} waiting · ${k?.opd_in_consult ?? 0} consulting · ${k?.opd_completed ?? 0} done`,
      },
      {
        id: 'ipd_occupancy',
        title: 'IPD & Bed Occupancy',
        to: '/business/hms/ipd',
        icon: <BedDouble className="h-5 w-5 text-rose-600" />,
        value: (
          <p className="text-2xl font-extrabold text-rose-600">
            {k?.occupancy_pct ?? 0}%{' '}
            <span className="text-sm font-medium text-slate-400">
              ({k?.occupied_beds ?? 0}/{k?.total_beds ?? 0})
            </span>
          </p>
        ),
        sub: `${k?.available_beds ?? 0} free · ${k?.discharged_today ?? 0} discharged today`,
      },
      {
        id: 'opd_fees',
        title: 'OPD Fees Collected',
        to: '/business/hms/appointments',
        icon: <ClipboardList className="h-5 w-5 text-emerald-600" />,
        value: <p className="text-2xl font-extrabold text-emerald-600">{money(k?.opd_fees_today ?? 0)}</p>,
        sub: "Today's consultations",
      },
      {
        id: 'lab',
        title: 'Lab & Diagnostics',
        to: '/business/hms/lab',
        icon: <FlaskConical className="h-5 w-5 text-indigo-600" />,
        value: <p className="text-2xl font-extrabold text-indigo-600">{k?.lab_pending ?? 0} pending</p>,
        sub:
          (k?.lab_abnormal ?? 0) > 0 ? (
            <Badge tone="rose">{k?.lab_abnormal} abnormal alert(s)</Badge>
          ) : (
            'No abnormal alerts'
          ),
      },
      {
        id: 'indents',
        title: 'Ward Indents Queue',
        to: '/business/hms/indents',
        icon: <Pill className="h-5 w-5 text-amber-600" />,
        value: <p className="text-2xl font-extrabold text-amber-600">{k?.pending_indents ?? 0} waiting</p>,
        sub: 'Hospital Pharmacy',
      },
      {
        id: 'housekeeping',
        title: 'Housekeeping & Cleaning',
        to: '/business/hms/housekeeping',
        icon: <Sparkles className="h-5 w-5 text-teal-600" />,
        value: (
          <p className="text-2xl font-extrabold text-teal-600">
            {k?.hk_pending ?? 0} pending · {k?.hk_in_progress ?? 0} active
          </p>
        ),
        sub: `${k?.hk_completed_today ?? 0} completed today`,
      },
      {
        id: 'helpdesk',
        title: 'Open Calls & Complaints',
        to: '/business/hms/helpdesk',
        icon: <PhoneCall className="h-5 w-5 text-rose-600" />,
        value: (
          <p className="text-2xl font-extrabold text-amber-600">
            {k?.open_complaints ?? 0}{' '}
            <span className="text-sm font-medium text-slate-400">complaints</span>
          </p>
        ),
        sub:
          (k?.urgent_open_logs ?? 0) > 0 ? (
            <span className="font-semibold text-rose-600">{k?.urgent_open_logs} urgent note(s) waiting!</span>
          ) : (
            'No urgent pending items'
          ),
        highlight: (k?.urgent_open_logs ?? 0) > 0,
      },
    ],
    [k, money],
  );

  const orderedCards = useMemo(() => {
    const map = new Map(kpiCards.map((c) => [c.id, c]));
    const result = cardOrder
      .map((id) => map.get(id))
      .filter((c): c is (typeof kpiCards)[number] => Boolean(c));
    kpiCards.forEach((c) => {
      if (!cardOrder.includes(c.id)) result.push(c);
    });
    return result;
  }, [kpiCards, cardOrder]);

  const handleDrop = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const current = orderedCards.map((c) => c.id);
    const fromIdx = current.indexOf(draggedId);
    const toIdx = current.indexOf(targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      const next = [...current];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      setCardOrder(next);
      try {
        localStorage.setItem('medstack:hms-dashboard:card-order', JSON.stringify(next));
      } catch {}
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  return (
    <AppShell title="Hospital Dashboard" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Hospital Operations Dashboard"
          subtitle="Drag any card to reorder — live patients, OPD, IPD beds, lab, pharmacy indents, housekeeping & front desk"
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

        {/* Uniform 4×2 Draggable KPI Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {orderedCards.map((card) => (
            <div
              key={card.id}
              draggable
              onDragStart={(e) => {
                setDraggedId(card.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', card.id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverId !== card.id) setDragOverId(card.id);
              }}
              onDragLeave={() => {
                if (dragOverId === card.id) setDragOverId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(card.id);
              }}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              onClick={() => navigate({ to: card.to })}
              title="Click to open · Drag to reorder"
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 transition-all cursor-grab active:cursor-grabbing select-none dark:bg-slate-900 ${
                draggedId === card.id
                  ? 'opacity-50 scale-[0.98] border-teal-400'
                  : dragOverId === card.id
                  ? 'border-teal-500 ring-2 ring-teal-500/40'
                  : card.highlight
                  ? 'border-rose-300 bg-rose-50/40 hover:border-rose-400 dark:border-rose-900/60'
                  : 'border-slate-200/80 hover:border-teal-500 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold tracking-tight text-slate-900 dark:text-white">
                  {card.title}
                </span>
                <div className="shrink-0 rounded-xl bg-slate-50 p-2 dark:bg-slate-800">{card.icon}</div>
              </div>
              <div className="mt-2">{card.value}</div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.sub}</div>
            </div>
          ))}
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
                {(q.data?.today_queue ?? []).slice(0, 3).map((a) => (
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
                {(q.data?.recent_admissions ?? []).slice(0, 3).map((adm) => (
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
