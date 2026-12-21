import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Lock, Unlock, Wallet } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  bizKeys,
  closeCashShift,
  fetchCashShifts,
  openCashShift,
  type CashShiftRecord,
} from '@/features/business/api';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

export function ShiftHandoverPage() {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [openModal, setOpenModal] = useState(false);
  const [openingCash, setOpeningCash] = useState('0');
  const [openNotes, setOpenNotes] = useState('');

  const [closeModal, setCloseModal] = useState(false);
  const [countedCash, setCountedCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');

  const shiftsQuery = useQuery({
    queryKey: bizKeys.shifts(page),
    queryFn: () => fetchCashShifts(page),
  });

  const current = shiftsQuery.data?.current_shift ?? null;
  const countedNum = countedCash === '' ? null : Number(countedCash);
  const liveVariance =
    current && countedNum !== null && Number.isFinite(countedNum)
      ? Math.round((countedNum - current.expected_cash) * 100) / 100
      : null;

  const openMut = useMutation({
    mutationFn: () =>
      openCashShift({ opening_cash: Number(openingCash || 0), notes: openNotes.trim() || undefined }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setOpenModal(false);
      setOpeningCash('0');
      setOpenNotes('');
      qc.invalidateQueries({ queryKey: ['business', 'shifts'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const closeMut = useMutation({
    mutationFn: () =>
      closeCashShift(current!.id, {
        counted_cash: Number(countedCash || 0),
        notes: closeNotes.trim() || undefined,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setCloseModal(false);
      setCountedCash('');
      setCloseNotes('');
      qc.invalidateQueries({ queryKey: ['business', 'shifts'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  return (
    <AppShell title="Cash Shifts & Handover" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Cash Shifts & Day-End Handover"
          subtitle="Track opening float, live Cash/UPI/Card collections, returns, and drawer variance"
          actions={
            current ? (
              <Button
                variant="danger"
                onClick={() => {
                  setCountedCash(String(current.expected_cash));
                  setCloseModal(true);
                }}
              >
                <Lock className="h-4 w-4" />
                Close Shift &amp; Handover
              </Button>
            ) : (
              <Button onClick={() => setOpenModal(true)}>
                <Unlock className="h-4 w-4" />
                Open New Shift
              </Button>
            )
          }
        />

        {msg && (
          <Alert variant="success" onClose={() => setMsg(null)}>
            {msg}
          </Alert>
        )}
        {err && (
          <Alert variant="error" onClose={() => setErr(null)}>
            {err}
          </Alert>
        )}

        {current ? (
          <div className="space-y-4 rounded-2xl border border-teal-200 bg-white p-5 dark:border-teal-900 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Badge tone="emerald">OPEN SHIFT</Badge>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Opened by {current.user?.name ?? 'Staff'}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(current.opened_at).toLocaleString()}
                </span>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Bills in shift: <strong className="text-slate-900 dark:text-white">{current.bill_count ?? 0}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {[
                { label: 'Opening Float', val: current.opening_cash, tone: 'text-slate-900 dark:text-white' },
                { label: 'Cash Sales', val: current.cash_sales, tone: 'text-emerald-600' },
                { label: 'UPI / QR Sales', val: current.upi_sales, tone: 'text-sky-600' },
                { label: 'Card Sales', val: current.card_sales, tone: 'text-indigo-600' },
                { label: 'Cash Returns', val: current.cash_returns, tone: 'text-rose-600' },
                { label: 'Expected Drawer Cash', val: current.expected_cash, tone: 'text-teal-600 font-extrabold' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {kpi.label}
                  </p>
                  <p className={`mt-1 text-lg font-bold ${kpi.tone}`}>{money(kpi.val)}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">No Active Shift Open</h3>
                <p className="text-xs text-slate-500">
                  Open a shift with your opening drawer float to automatically track Cash, UPI, Card, and handover variance.
                </p>
              </div>
            </div>
            <Button onClick={() => setOpenModal(true)}>
              <Unlock className="h-4 w-4" />
              Open Shift
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Closed Shift History</h3>
            {shiftsQuery.data?.summary && (
              <span className="text-xs font-semibold text-slate-500">
                Closed: <strong className="text-slate-900 dark:text-white">{shiftsQuery.data.summary.closed_shifts}</strong>
                {' · '}Net Variance:{' '}
                <strong
                  className={
                    shiftsQuery.data.summary.net_variance < 0
                      ? 'text-rose-600'
                      : shiftsQuery.data.summary.net_variance > 0
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }
                >
                  {money(shiftsQuery.data.summary.net_variance)}
                </strong>
              </span>
            )}
          </div>

          <DataTable<CashShiftRecord>
            columns={[
              { header: 'Opened', cell: ({ row }) => formatDateDMY(row.original.opened_at) },
              { header: 'Closed', cell: ({ row }) => (row.original.closed_at ? formatDateDMY(row.original.closed_at) : '—') },
              { header: 'Cashier', cell: ({ row }) => row.original.user?.name ?? 'Staff' },
              { header: 'Opening', cell: ({ row }) => money(row.original.opening_cash) },
              { header: 'Cash', cell: ({ row }) => money(row.original.cash_sales) },
              { header: 'UPI', cell: ({ row }) => money(row.original.upi_sales) },
              { header: 'Card', cell: ({ row }) => money(row.original.card_sales) },
              { header: 'Expected', cell: ({ row }) => <span className="font-semibold">{money(row.original.expected_cash)}</span> },
              { header: 'Counted', cell: ({ row }) => money(row.original.counted_cash ?? 0) },
              {
                header: 'Variance',
                cell: ({ row }) => {
                  const v = Number(row.original.variance ?? 0);
                  return (
                    <Badge tone={v < 0 ? 'rose' : v > 0 ? 'amber' : 'emerald'}>
                      {v === 0 ? 'Matched' : `${v > 0 ? '+' : ''}${money(v)}`}
                    </Badge>
                  );
                },
              },
              { header: 'Notes', cell: ({ row }) => <span className="text-xs text-slate-500">{row.original.notes || '—'}</span> },
            ]}
            data={shiftsQuery.data?.data ?? []}
            isLoading={shiftsQuery.isLoading}
            meta={shiftsQuery.data?.meta}
            onPageChange={setPage}
            emptyMessage="No closed shifts recorded yet."
          />
        </div>
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Open New Cash Shift">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            openMut.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Opening Drawer Cash (Float)"
            type="number"
            step="0.01"
            min={0}
            required
            value={openingCash}
            onChange={(e) => setOpeningCash(e.target.value)}
          />
          <Input
            label="Notes (Optional)"
            placeholder="e.g., Morning shift counter 1"
            value={openNotes}
            onChange={(e) => setOpenNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit" loading={openMut.isPending}>Open Shift</Button>
          </div>
        </form>
      </Modal>

      <Modal open={closeModal} onClose={() => setCloseModal(false)} title="Close Shift & Cash Handover">
        {current && (
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              closeMut.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
              <div><span className="text-slate-500">Opening Float:</span> <strong className="block">{money(current.opening_cash)}</strong></div>
              <div><span className="text-slate-500">Cash Sales:</span> <strong className="block text-emerald-600">{money(current.cash_sales)}</strong></div>
              <div><span className="text-slate-500">Cash Returns:</span> <strong className="block text-rose-600">{money(current.cash_returns)}</strong></div>
              <div><span className="text-slate-500">Expected Cash:</span> <strong className="block text-teal-600">{money(current.expected_cash)}</strong></div>
            </div>
            <Input
              label="Physical Counted Cash in Drawer"
              type="number"
              step="0.01"
              min={0}
              required
              value={countedCash}
              onChange={(e) => setCountedCash(e.target.value)}
            />
            {liveVariance !== null && (
              <div
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  liveVariance < 0
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : liveVariance > 0
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                }`}
              >
                {liveVariance === 0
                  ? 'Exact Match — Zero Drawer Variance!'
                  : liveVariance < 0
                  ? `Cash Shortage: ${money(Math.abs(liveVariance))}`
                  : `Cash Surplus: +${money(liveVariance)}`}
              </div>
            )}
            <Input
              label="Handover Remarks (Optional)"
              placeholder="e.g., Handed over to evening cashier"
              value={closeNotes}
              onChange={(e) => setCloseNotes(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setCloseModal(false)}>Cancel</Button>
              <Button type="submit" variant="danger" loading={closeMut.isPending}>
                Confirm &amp; Close Shift
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </AppShell>
  );
}
