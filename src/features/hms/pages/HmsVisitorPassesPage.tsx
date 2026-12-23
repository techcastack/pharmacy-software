import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, Plus, Printer, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  createHmsVisitorPass,
  deleteHmsVisitorPass,
  fetchHmsVisitors,
  hmsKeys,
  markHmsVisitorOut,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsVisitorPass } from '@/features/hms/types';
import { useAuth } from '@/features/auth/useAuth';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';

function formatTime(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function HmsVisitorPassesInner() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [modal, setModal] = useState(false);
  const [printPass, setPrintPass] = useState<HmsVisitorPass | null>(null);
  const [visitorName, setVisitorName] = useState('');
  const [phone, setPhone] = useState('');
  const [patientId, setPatientId] = useState<number | ''>('');
  const [bedId, setBedId] = useState<number | ''>('');
  const [relation, setRelation] = useState('');
  const [purpose, setPurpose] = useState('Family');
  const [notes, setNotes] = useState('');

  const query = useQuery({
    queryKey: hmsKeys.visitors({ page, search, status: statusFilter }),
    queryFn: () => fetchHmsVisitors({ page, search, status: statusFilter }),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['hms', 'visitors'] });

  const createMut = useMutation({
    mutationFn: () =>
      createHmsVisitorPass({
        visitor_name: visitorName,
        phone: phone || null,
        patient_id: patientId || null,
        bed_id: bedId || null,
        relation: relation || null,
        purpose,
        notes: notes || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setModal(false);
      setVisitorName('');
      setPhone('');
      setPatientId('');
      setBedId('');
      setRelation('');
      setPurpose('Family');
      setNotes('');
      invalidate();
      if (res.data) setPrintPass(res.data);
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const outMut = useMutation({
    mutationFn: markHmsVisitorOut,
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const delMut = useMutation({
    mutationFn: deleteHmsVisitorPass,
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const summary = query.data?.summary;

  return (
    <AppShell title="Visitor Passes" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Visitor Passes"
          subtitle="Give passes to visitors, print slips, and mark when they leave"
          actions={
            <Button onClick={() => setModal(true)}>
              <Plus className="h-4 w-4" />
              Give New Pass
            </Button>
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Inside Now</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600">{summary?.inside_now ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Passes Today</p>
            <p className="mt-1 text-2xl font-extrabold text-teal-600">{summary?.issued_today ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Left Today</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-700 dark:text-slate-200">{summary?.left_today ?? 0}</p>
          </div>
        </div>

        <DataTable<HmsVisitorPass>
          columns={[
            {
              header: 'Pass No',
              cell: ({ row }) => (
                <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
                  {row.original.pass_no}
                </span>
              ),
            },
            {
              header: 'Visitor',
              cell: ({ row }) => (
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{row.original.visitor_name}</div>
                  <div className="text-[11px] text-slate-500">
                    {row.original.phone || 'No phone'}
                    {row.original.relation ? ` · ${row.original.relation}` : ''}
                  </div>
                </div>
              ),
            },
            {
              header: 'Visiting Patient / Bed',
              cell: ({ row }) => (
                <div className="text-xs">
                  <div className="font-medium">{row.original.patient?.name || '—'}</div>
                  <div className="text-[11px] text-slate-500">
                    {row.original.bed ? `${row.original.bed.ward?.name ?? ''} · ${row.original.bed.bed_no}` : row.original.purpose}
                  </div>
                </div>
              ),
            },
            {
              header: 'In Time',
              cell: ({ row }) => <span className="text-xs">{formatTime(row.original.in_time)}</span>,
            },
            {
              header: 'Out Time',
              cell: ({ row }) => <span className="text-xs">{formatTime(row.original.out_time)}</span>,
            },
            {
              header: 'Status',
              cell: ({ row }) => (
                <Badge tone={row.original.status === 'inside' ? 'emerald' : 'slate'}>
                  {row.original.status === 'inside' ? 'Inside' : 'Left'}
                </Badge>
              ),
            },
            {
              header: 'Actions',
              id: 'vp_actions',
              cell: ({ row }) => (
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="secondary" title="Print Pass" onClick={() => setPrintPass(row.original)}>
                    <Printer className="h-3.5 w-3.5" />
                  </Button>
                  {row.original.status === 'inside' && (
                    <Button size="sm" title="Mark Left" onClick={() => outMut.mutate(row.original.id)}>
                      <LogOut className="h-3.5 w-3.5" />
                      Mark Out
                    </Button>
                  )}
                  <Button size="sm" variant="danger" title="Delete" onClick={() => delMut.mutate(row.original.id)}>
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
          searchPlaceholder="Search pass no, visitor, patient..."
          meta={query.data?.meta}
          onPageChange={setPage}
          toolbarExtra={
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">All Visitors</option>
              <option value="inside">Inside Now</option>
              <option value="left">Already Left</option>
            </select>
          }
          emptyMessage="No visitor passes yet. Click Give New Pass to create one."
        />
      </div>

      {/* Create Pass Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Give Visitor Pass">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); createMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Visitor Name" required placeholder="Full name" value={visitorName} onChange={(e) => setVisitorName(e.target.value)} />
            <Input label="Phone Number" placeholder="10-digit mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Visiting Patient</label>
              <select
                value={patientId}
                onChange={(e) => setPatientId(e.target.value ? Number(e.target.value) : '')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">Optional — Select Patient</option>
                {(query.data?.patients ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Room / Bed</label>
              <select
                value={bedId}
                onChange={(e) => setBedId(e.target.value ? Number(e.target.value) : '')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">Optional — Select Bed</option>
                {(query.data?.beds ?? []).map((b) => (
                  <option key={b.id} value={b.id}>{b.ward?.name ? `${b.ward.name} — ` : ''}{b.bed_no}</option>
                ))}
              </select>
            </div>
            <Input label="Relation" placeholder="e.g., Son, Wife, Friend" value={relation} onChange={(e) => setRelation(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Reason</label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="Family">Family Visit</option>
                <option value="Attendant">Patient Attendant</option>
                <option value="Delivery">Delivery</option>
                <option value="Vendor">Vendor / Supplier</option>
                <option value="Official">Official</option>
              </select>
            </div>
          </div>
          <Input label="Note (Optional)" placeholder="Any short note" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" loading={createMut.isPending}>Save &amp; Print Pass</Button>
          </div>
        </form>
      </Modal>

      {/* Printable Visitor Pass Slip */}
      <Modal open={Boolean(printPass)} onClose={() => setPrintPass(null)} title={`Visitor Pass — ${printPass?.pass_no ?? ''}`} maxWidth="sm">
        {printPass && (
          <div className="space-y-4">
            <div className="print-area space-y-2 rounded-xl border-2 border-dashed border-slate-300 bg-white p-5 text-sm text-slate-900">
              <div className="border-b border-slate-200 pb-2 text-center">
                <p className="text-base font-extrabold uppercase">{user?.business?.companyName || 'Hospital'}</p>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Visitor Pass</p>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-500">Pass No:</span>
                <span className="font-mono font-bold">{printPass.pass_no}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-500">Visitor:</span>
                <span className="font-bold">{printPass.visitor_name}</span>
              </div>
              {printPass.phone && (
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-500">Phone:</span>
                  <span>{printPass.phone}</span>
                </div>
              )}
              {printPass.patient && (
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-500">Patient:</span>
                  <span>{printPass.patient.name} ({printPass.patient.uhid})</span>
                </div>
              )}
              {printPass.bed && (
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-500">Ward / Bed:</span>
                  <span>{printPass.bed.ward?.name ? `${printPass.bed.ward.name} · ` : ''}{printPass.bed.bed_no}</span>
                </div>
              )}
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-500">Reason:</span>
                <span>{printPass.purpose}{printPass.relation ? ` (${printPass.relation})` : ''}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-500">In Time:</span>
                <span>{formatTime(printPass.in_time)}</span>
              </div>
              <p className="pt-2 text-center text-[10px] text-slate-500">
                Please return this pass at the front desk when leaving.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPrintPass(null)}>Close</Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print Slip
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}

export function HmsVisitorPassesPage() {
  return (
    <HospitalModeGate moduleKey={['hms-visitors', 'hms-patients']}>
      <HmsVisitorPassesInner />
    </HospitalModeGate>
  );
}
