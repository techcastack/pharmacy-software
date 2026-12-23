import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Play, Plus, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  createHmsHousekeeping,
  deleteHmsHousekeeping,
  fetchHmsHousekeeping,
  hmsKeys,
  updateHmsHousekeepingStatus,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsHousekeepingTask } from '@/features/hms/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';

function HmsHousekeepingInner() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [modal, setModal] = useState(false);
  const [wardId, setWardId] = useState<number | ''>('');
  const [bedId, setBedId] = useState<number | ''>('');
  const [areaName, setAreaName] = useState('');
  const [taskType, setTaskType] = useState('cleaning');
  const [priority, setPriority] = useState('routine');
  const [assignedTo, setAssignedTo] = useState('');
  const [notes, setNotes] = useState('');

  const query = useQuery({
    queryKey: hmsKeys.housekeeping({ page, search, status: statusFilter }),
    queryFn: () => fetchHmsHousekeeping({ page, search, status: statusFilter }),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['hms', 'housekeeping'] });
    qc.invalidateQueries({ queryKey: hmsKeys.dashboard });
  };

  const saveMut = useMutation({
    mutationFn: () =>
      createHmsHousekeeping({
        ward_id: wardId || null,
        bed_id: bedId || null,
        area_name: areaName,
        task_type: taskType,
        priority,
        assigned_to: assignedTo || null,
        notes: notes || null,
      }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setModal(false); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'pending' | 'in_progress' | 'completed' }) =>
      updateHmsHousekeepingStatus(id, status),
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const delMut = useMutation({
    mutationFn: deleteHmsHousekeeping,
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
  });

  const selectedWard = (query.data?.wards ?? []).find((w) => w.id === wardId);
  const summary = query.data?.summary;

  return (
    <AppShell title="Housekeeping & Maintenance" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Housekeeping & Facility Tasks"
          subtitle="Track post-discharge bed sanitization, linen change, biomedical waste, and ward maintenance"
          actions={
            <Button
              onClick={() => {
                setWardId(''); setBedId(''); setAreaName(''); setTaskType('cleaning');
                setPriority('routine'); setAssignedTo(''); setNotes('');
                setModal(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add Housekeeping Task
            </Button>
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/20">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Pending</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700">{summary?.pending ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 dark:border-sky-900 dark:bg-sky-950/20">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">In Progress</p>
            <p className="mt-1 text-2xl font-extrabold text-sky-700">{summary?.in_progress ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Completed Today</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">{summary?.completed_today ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total Logged</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{summary?.total ?? 0}</p>
          </div>
        </div>

        <DataTable<HmsHousekeepingTask>
          columns={[
            {
              header: 'Area / Bed',
              cell: ({ row }) => (
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{row.original.area_name}</div>
                  {(row.original.ward || row.original.bed) && (
                    <div className="text-[11px] text-slate-500">
                      {row.original.ward?.name ?? ''} {row.original.bed ? `· Bed ${row.original.bed.bed_no}` : ''}
                    </div>
                  )}
                </div>
              ),
            },
            { header: 'Type', cell: ({ row }) => <Badge tone="slate">{row.original.task_type}</Badge> },
            { header: 'Priority', cell: ({ row }) => <Badge tone={row.original.priority === 'urgent' ? 'rose' : 'slate'}>{row.original.priority}</Badge> },
            { header: 'Assigned To', cell: ({ row }) => row.original.assigned_to || 'Unassigned' },
            {
              header: 'Status',
              cell: ({ row }) => (
                <Badge tone={row.original.status === 'completed' ? 'emerald' : row.original.status === 'in_progress' ? 'sky' : 'amber'}>
                  {row.original.status.replace('_', ' ')}
                </Badge>
              ),
            },
            {
              header: 'Actions',
              id: 'hk_actions',
              cell: ({ row }) => {
                const t = row.original;
                return (
                  <div className="flex flex-wrap gap-1.5">
                    {t.status === 'pending' && (
                      <Button size="sm" variant="secondary" onClick={() => statusMut.mutate({ id: t.id, status: 'in_progress' })}>
                        <Play className="h-3.5 w-3.5" /> Start
                      </Button>
                    )}
                    {t.status !== 'completed' && (
                      <Button size="sm" onClick={() => statusMut.mutate({ id: t.id, status: 'completed' })}>
                        <Check className="h-3.5 w-3.5" /> Done
                      </Button>
                    )}
                    <Button size="sm" variant="danger" onClick={() => delMut.mutate(t.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              },
            },
          ]}
          data={query.data?.data ?? []}
          isLoading={query.isLoading}
          search={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          meta={query.data?.meta}
          onPageChange={setPage}
          toolbarExtra={
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950">
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          }
          emptyMessage="No housekeeping tasks logged yet."
        />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Add Housekeeping / Maintenance Task">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); saveMut.mutate(); }} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Ward (Optional)</label>
              <select value={wardId} onChange={(e) => { const id = e.target.value ? Number(e.target.value) : ''; setWardId(id); setBedId(''); const w = query.data?.wards.find((x) => x.id === id); if (w && !areaName) setAreaName(w.name); }} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Common Area / OT / Lobby</option>
                {(query.data?.wards ?? []).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Bed (Optional)</label>
              <select value={bedId} onChange={(e) => setBedId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Entire Ward / Area</option>
                {(selectedWard?.beds ?? []).map((b) => <option key={b.id} value={b.id}>{b.bed_no}</option>)}
              </select>
            </div>
          </div>
          <Input label="Area / Room Description" required placeholder="e.g., ICU Bed 02 / OPD Lobby" value={areaName} onChange={(e) => setAreaName(e.target.value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Task Type</label>
              <select value={taskType} onChange={(e) => setTaskType(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="cleaning">Cleaning</option>
                <option value="sanitization">Sanitization</option>
                <option value="linen">Linen Change</option>
                <option value="waste">Biomedical Waste</option>
                <option value="maintenance">Maintenance / Repair</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="routine">Routine</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <Input label="Assigned Staff" placeholder="e.g., Ramesh Kumar" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} />
          <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit" loading={saveMut.isPending}>Create Task</Button></div>
        </form>
      </Modal>
    </AppShell>
  );
}

export function HmsHousekeepingPage() {
  return (
    <HospitalModeGate moduleKey="hms-housekeeping">
      <HmsHousekeepingInner />
    </HospitalModeGate>
  );
}
