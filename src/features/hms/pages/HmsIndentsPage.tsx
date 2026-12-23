import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  cancelHmsIndent,
  createHmsIndent,
  fetchHmsIndentMeta,
  fetchHmsIndents,
  hmsKeys,
  issueHmsIndent,
  returnHmsIndentItems,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsWardIndent } from '@/features/hms/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

function HmsIndentsInner() {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Raise Indent modal
  const [createModal, setCreateModal] = useState(false);
  const [admissionId, setAdmissionId] = useState<number | ''>('');
  const [wardId, setWardId] = useState<number | ''>('');
  const [priority, setPriority] = useState<'routine' | 'urgent' | 'stat'>('routine');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<{ product_id: number | ''; qty: string }[]>([{ product_id: '', qty: '1' }]);

  // Discharge Return modal
  const [returnTarget, setReturnTarget] = useState<HmsWardIndent | null>(null);
  const [returnQtys, setReturnQtys] = useState<Record<number, string>>({});

  const metaQuery = useQuery({ queryKey: hmsKeys.indentMeta, queryFn: fetchHmsIndentMeta });
  const indentsQuery = useQuery({
    queryKey: hmsKeys.indents({ page, search, status: statusFilter }),
    queryFn: () => fetchHmsIndents({ page, search, status: statusFilter }),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['hms', 'indents'] });
    qc.invalidateQueries({ queryKey: ['business', 'stocks'] });
    qc.invalidateQueries({ queryKey: ['business', 'sales'] });
  };

  const createMut = useMutation({
    mutationFn: () =>
      createHmsIndent({
        admission_id: admissionId || null,
        ward_id: wardId || null,
        priority,
        notes: notes.trim() || null,
        items: lines
          .filter((l) => l.product_id && Number(l.qty) > 0)
          .map((l) => ({ product_id: Number(l.product_id), qty: Number(l.qty) })),
      }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setCreateModal(false); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const issueMut = useMutation({
    mutationFn: issueHmsIndent,
    onSuccess: (res) => { setErr(null); setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const returnMut = useMutation({
    mutationFn: () => {
      const items = Object.entries(returnQtys)
        .filter(([, q]) => Number(q) > 0)
        .map(([itemId, q]) => ({ indent_item_id: Number(itemId), return_qty: Number(q) }));
      return returnHmsIndentItems(returnTarget!.id, items);
    },
    onSuccess: (res) => { setErr(null); setMsg(res.message); setReturnTarget(null); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const cancelMut = useMutation({
    mutationFn: cancelHmsIndent,
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const summary = indentsQuery.data?.summary;

  return (
    <AppShell title="Ward Indents & Returns" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Ward Indents & Discharge Returns"
          subtitle="Hospital pharmacy requisitions from wards/IPD beds, FEFO auto-issue, and exact-batch unused medicine returns"
          actions={
            <Button
              onClick={() => {
                setAdmissionId(''); setWardId(''); setPriority('routine'); setNotes('');
                setLines([{ product_id: '', qty: '1' }]);
                setCreateModal(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Raise Ward Indent
            </Button>
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/20">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">Pending Indents</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700 dark:text-amber-300">{summary?.pending ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Issued Indents</p>
            <p className="mt-1 text-2xl font-extrabold text-teal-600">{summary?.issued ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Discharge Returns Credit</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600">{money(summary?.returned_value ?? 0)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Net IPD Medicines</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{money(summary?.net_value ?? 0)}</p>
          </div>
        </div>

        <DataTable<HmsWardIndent>
          columns={[
            { header: 'Indent #', cell: ({ row }) => <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{row.original.indent_no}</span> },
            { header: 'Date', cell: ({ row }) => formatDateDMY(row.original.created_at ?? '') },
            {
              header: 'Patient / Ward',
              cell: ({ row }) => (
                <div className="text-xs">
                  {row.original.admission?.patient ? (
                    <>
                      <div className="font-semibold text-slate-900 dark:text-white">{row.original.admission.patient.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {row.original.admission.admission_no} · {row.original.ward?.name ?? ''} ({row.original.admission.bed?.bed_no ?? ''})
                      </div>
                    </>
                  ) : (
                    <div className="font-semibold">{row.original.ward?.name ?? 'General Ward'}</div>
                  )}
                </div>
              ),
            },
            {
              header: 'Priority',
              cell: ({ row }) => {
                const p = row.original.priority;
                return <Badge tone={p === 'stat' ? 'rose' : p === 'urgent' ? 'amber' : 'slate'}>{p.toUpperCase()}</Badge>;
              },
            },
            {
              header: 'Medicines',
              cell: ({ row }) => (
                <div className="space-y-0.5 text-xs">
                  {row.original.items.map((it) => (
                    <div key={it.id}>
                      {it.medicine_name}{' '}
                      <span className="text-slate-500">
                        (Req {it.requested_qty}
                        {it.issued_qty > 0 ? ` · Iss ${it.issued_qty}` : ''}
                        {it.returned_qty > 0 ? ` · Ret ${it.returned_qty}` : ''})
                      </span>
                      {it.batch_no && <span className="ml-1 font-mono text-[10px] text-teal-600">[{it.batch_no}]</span>}
                    </div>
                  ))}
                </div>
              ),
            },
            {
              header: 'Status / Bill',
              cell: ({ row }) => {
                const s = row.original.status;
                return (
                  <div className="space-y-0.5">
                    <Badge tone={s === 'issued' ? 'teal' : s === 'returned' ? 'emerald' : s === 'cancelled' ? 'rose' : s === 'partially_returned' ? 'sky' : 'amber'}>
                      {s.replace('_', ' ')}
                    </Badge>
                    {row.original.issued_sale && (
                      <div className="font-mono text-[10px] text-slate-500">
                        {row.original.issued_sale.invoiceNumber} · {money(row.original.issued_sale.totalAmount)}
                      </div>
                    )}
                  </div>
                );
              },
            },
            {
              header: 'Actions',
              id: 'indent_actions',
              cell: ({ row }) => {
                const ind = row.original;
                return (
                  <div className="flex flex-wrap gap-1.5">
                    {ind.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          loading={issueMut.isPending}
                          onClick={() => issueMut.mutate(ind.id)}
                          title="Auto-issue from FEFO non-expired pharmacy stock"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Issue (FEFO)
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => cancelMut.mutate(ind.id)}
                          title="Cancel Indent"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                    {(ind.status === 'issued' || ind.status === 'partially_returned') && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setReturnTarget(ind);
                          setReturnQtys({});
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Return Unused
                      </Button>
                    )}
                  </div>
                );
              },
            },
          ]}
          data={indentsQuery.data?.data ?? []}
          isLoading={indentsQuery.isLoading}
          search={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Search indent #, patient, UHID..."
          meta={indentsQuery.data?.meta}
          onPageChange={setPage}
          toolbarExtra={
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950">
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="issued">Issued</option>
              <option value="partially_returned">Partially Returned</option>
              <option value="returned">Fully Returned</option>
              <option value="cancelled">Cancelled</option>
            </select>
          }
          emptyMessage="No ward indents raised yet."
        />
      </div>

      {/* Raise Ward Indent Modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Raise Ward / IPD Medicine Indent" maxWidth="lg">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); createMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">IPD Patient (Optional)</label>
              <select value={admissionId} onChange={(e) => setAdmissionId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">General Ward Requisition</option>
                {(metaQuery.data?.admissions ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.patient?.name} ({a.admission_no} · {a.bed?.bed_no})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Ward</label>
              <select value={wardId} onChange={(e) => setWardId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Auto from Patient / Select Ward</option>
                {(metaQuery.data?.wards ?? []).map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.ward_type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as 'routine' | 'urgent' | 'stat')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="routine">Routine</option>
                <option value="urgent">Urgent</option>
                <option value="stat">STAT (Emergency)</option>
              </select>
            </div>
            <Input label="Nursing Notes" placeholder="e.g., For morning IV round" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Requested Medicines</span>
              <Button type="button" size="sm" variant="secondary" onClick={() => setLines((p) => [...p, { product_id: '', qty: '1' }])}>
                <Plus className="h-3.5 w-3.5" /> Add Item
              </Button>
            </div>
            {lines.map((line, idx) => (
              <div key={idx} className="flex gap-2">
                <select
                  required
                  value={line.product_id}
                  onChange={(e) => setLines((p) => p.map((l, i) => (i === idx ? { ...l, product_id: e.target.value ? Number(e.target.value) : '' } : l)))}
                  className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">Select Medicine...</option>
                  {(metaQuery.data?.products ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productName} (Stock: {parseFloat(Number(p.stocks_sum_product_stock ?? 0).toFixed(2))})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  min={0.01}
                  required
                  value={line.qty}
                  onChange={(e) => setLines((p) => p.map((l, i) => (i === idx ? { ...l, qty: e.target.value } : l)))}
                  className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  disabled={lines.length === 1}
                  onClick={() => setLines((p) => p.filter((_, i) => i !== idx))}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-600 disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateModal(false)}>Cancel</Button>
            <Button type="submit" loading={createMut.isPending}>Raise Indent</Button>
          </div>
        </form>
      </Modal>

      {/* Discharge / Unused Medicine Return Modal */}
      <Modal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title={`IPD Medicine Return — ${returnTarget?.indent_no ?? ''}`}
        subtitle={returnTarget?.admission?.patient ? `${returnTarget.admission.patient.name} (${returnTarget.admission.admission_no})` : undefined}
      >
        {returnTarget && (
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); returnMut.mutate(); }} className="space-y-4">
            <div className="space-y-2">
              {returnTarget.items.map((it) => {
                const maxRet = Math.max(0, Number(it.issued_qty) - Number(it.returned_qty));
                return (
                  <div key={it.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{it.medicine_name}</p>
                      <p className="text-slate-500">
                        Batch <span className="font-mono">{it.batch_no}</span> · Issued {it.issued_qty} · Already Returned {it.returned_qty} · Max {maxRet}
                      </p>
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      max={maxRet}
                      disabled={maxRet <= 0}
                      value={returnQtys[it.id] ?? '0'}
                      onChange={(e) => setReturnQtys((p) => ({ ...p, [it.id]: e.target.value }))}
                      className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setReturnTarget(null)}>Cancel</Button>
              <Button type="submit" loading={returnMut.isPending}>Restock &amp; Credit IPD Bill</Button>
            </div>
          </form>
        )}
      </Modal>
    </AppShell>
  );
}

export function HmsIndentsPage() {
  return (
    <HospitalModeGate moduleKey="hms-indents">
      <HmsIndentsInner />
    </HospitalModeGate>
  );
}
