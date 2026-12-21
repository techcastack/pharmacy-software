import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCircle2, MessageCircle, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  bizKeys,
  createRefillReminder,
  deleteRefillReminder,
  fetchRefillReminders,
  markRefillReminded,
  type RefillReminderRecord,
} from '@/features/business/api';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

export function RefillRemindersPage() {
  const qc = useQueryClient();
  const { general } = useSiteConfig();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [bucket, setBucket] = useState<'all' | 'overdue' | 'today' | 'upcoming'>('all');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [modal, setModal] = useState(false);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [meds, setMeds] = useState('');
  const [intervalDays, setIntervalDays] = useState('30');
  const [nextDate, setNextDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState('');

  const query = useQuery({
    queryKey: bizKeys.refills({ page, search, bucket }),
    queryFn: () => fetchRefillReminders({ page, search, bucket }),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['business', 'refills'] });

  const saveMut = useMutation({
    mutationFn: () =>
      createRefillReminder({
        customer_name: cName,
        phone: cPhone,
        medicine_summary: meds,
        refill_interval_days: Number(intervalDays || 30),
        next_refill_date: nextDate,
        notes: notes.trim() || null,
      }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setModal(false); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const remindMut = useMutation({
    mutationFn: ({ id, advance }: { id: number; advance: boolean }) => markRefillReminded(id, advance),
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const delMut = useMutation({
    mutationFn: deleteRefillReminder,
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const buildWaLink = (r: RefillReminderRecord) => {
    const digits = r.phone.replace(/\D/g, '');
    const full = digits.length === 10 ? `91${digits}` : digits;
    const store = general.title || 'Pharmacy Store';
    const text = `Hello ${r.customer_name}, friendly reminder from *${store}*: your regular medicine refill (*${r.medicine_summary}*) is due on *${formatDateDMY(r.next_refill_date)}*. Reply to reserve your stock!`;
    return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
  };

  return (
    <AppShell title="Chronic Refill Reminders" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Chronic Patient Refill Reminders"
          subtitle="Track recurring BP, Diabetes, Cardiac, and Thyroid medicine refills with 1-click WhatsApp reminders"
          actions={
            <Button onClick={() => { setCName(''); setCPhone(''); setMeds(''); setIntervalDays('30'); setNotes(''); setModal(true); }}>
              <Plus className="h-4 w-4" /> Add Refill Reminder
            </Button>
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {([
            { id: 'overdue' as const, label: 'Overdue', val: query.data?.summary.overdue ?? 0, tone: 'border-rose-300 bg-rose-50/60 text-rose-700' },
            { id: 'today' as const, label: 'Due Today', val: query.data?.summary.due_today ?? 0, tone: 'border-amber-300 bg-amber-50/60 text-amber-700' },
            { id: 'upcoming' as const, label: 'Next 7 Days', val: query.data?.summary.upcoming_7d ?? 0, tone: 'border-sky-300 bg-sky-50/60 text-sky-700' },
            { id: 'all' as const, label: 'All Active', val: query.data?.summary.active_total ?? 0, tone: 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white' },
          ]).map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => { setBucket(k.id); setPage(1); }}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${k.tone} ${bucket === k.id ? 'ring-2 ring-teal-500' : ''}`}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{k.label}</p>
              <p className="mt-1 text-2xl font-extrabold">{k.val}</p>
            </button>
          ))}
        </div>

        <DataTable<RefillReminderRecord>
          columns={[
            { header: 'Customer', cell: ({ row }) => <div><div className="font-semibold text-slate-900 dark:text-white">{row.original.customer_name}</div><div className="text-xs text-slate-500">{row.original.phone}</div></div> },
            { header: 'Regular Medicines', cell: ({ row }) => <span className="text-xs font-medium">{row.original.medicine_summary}</span> },
            { header: 'Cycle', cell: ({ row }) => <Badge tone="slate">Every {row.original.refill_interval_days}d</Badge> },
            {
              header: 'Next Refill Date',
              cell: ({ row }) => {
                const d = row.original.next_refill_date.slice(0, 10);
                return (
                  <Badge tone={d < todayStr ? 'rose' : d === todayStr ? 'amber' : 'teal'}>
                    {formatDateDMY(row.original.next_refill_date)}
                  </Badge>
                );
              },
            },
            { header: 'Last Reminded', cell: ({ row }) => row.original.last_reminded_at ? formatDateDMY(row.original.last_reminded_at) : <span className="text-xs text-slate-400">Never</span> },
            {
              header: 'Actions',
              id: 'refill_actions',
              cell: ({ row }) => (
                <div className="flex flex-wrap gap-1.5">
                  <a
                    href={buildWaLink(row.original)}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => remindMut.mutate({ id: row.original.id, advance: false })}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    title="Send WhatsApp Reminder"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => remindMut.mutate({ id: row.original.id, advance: false })}
                    title="Mark Reminded"
                  >
                    <Bell className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => remindMut.mutate({ id: row.original.id, advance: true })}
                    title={`Refill Completed — advance +${row.original.refill_interval_days} days`}
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Done (+{row.original.refill_interval_days}d)
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => delMut.mutate(row.original.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ),
            },
          ]}
          data={query.data?.data ?? []}
          isLoading={query.isLoading}
          search={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Search customer, phone, or medicine..."
          meta={query.data?.meta}
          onPageChange={setPage}
          emptyMessage="No chronic refill reminders scheduled yet."
        />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Add Chronic Refill Reminder">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); saveMut.mutate(); }} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Patient / Customer Name" required value={cName} onChange={(e) => setCName(e.target.value)} />
            <Input label="WhatsApp / Mobile Number" required value={cPhone} onChange={(e) => setCPhone(e.target.value)} />
          </div>
          <Input label="Regular Medicines" required placeholder="e.g., Telma 40 (1 strip), Metformin 500 (2 strips)" value={meds} onChange={(e) => setMeds(e.target.value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Refill Cycle (Days)" type="number" min={1} max={365} required value={intervalDays} onChange={(e) => setIntervalDays(e.target.value)} />
            <Input label="Next Refill Date" type="date" required value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
          </div>
          <Input label="Notes (Optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" loading={saveMut.isPending}><CheckCircle2 className="h-4 w-4" /> Save Reminder</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
