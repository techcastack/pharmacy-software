import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  createHmsFrontdeskLog,
  deleteHmsFrontdeskLog,
  fetchHmsFrontdeskLogs,
  hmsKeys,
  updateHmsFrontdeskLogStatus,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsFrontdeskLog } from '@/features/hms/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';

const TYPE_LABEL: Record<string, string> = {
  call: 'Phone Call',
  message: 'Message',
  complaint: 'Complaint',
};

function formatDateTime(iso?: string | null) {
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

function HmsHelpdeskLogsInner() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [typeTab, setTypeTab] = useState<'all' | 'call' | 'message' | 'complaint'>('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [modal, setModal] = useState(false);
  const [logType, setLogType] = useState<'call' | 'message' | 'complaint'>('call');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');

  const query = useQuery({
    queryKey: hmsKeys.frontdeskLogs({
      page,
      search,
      log_type: typeTab === 'all' ? '' : typeTab,
      status: statusFilter,
    }),
    queryFn: () =>
      fetchHmsFrontdeskLogs({
        page,
        search,
        log_type: typeTab === 'all' ? '' : typeTab,
        status: statusFilter,
      }),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['hms', 'frontdesk-logs'] });

  const createMut = useMutation({
    mutationFn: () =>
      createHmsFrontdeskLog({
        log_type: logType,
        name,
        phone: phone || null,
        assigned_to: assignedTo || null,
        subject,
        notes: notes || null,
        priority,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setModal(false);
      setName('');
      setPhone('');
      setAssignedTo('');
      setSubject('');
      setNotes('');
      setPriority('normal');
      invalidate();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'open' | 'done' }) =>
      updateHmsFrontdeskLogStatus(id, status),
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const delMut = useMutation({
    mutationFn: deleteHmsFrontdeskLog,
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const summary = query.data?.summary;

  return (
    <AppShell title="Call & Complaint Log" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Call & Complaint Log"
          subtitle="Note incoming phone calls, messages for doctors/staff, and patient complaints"
          actions={
            <Button
              onClick={() => {
                setLogType(typeTab === 'all' ? 'call' : typeTab);
                setModal(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Note
            </Button>
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Open Calls</p>
            <p className="mt-1 text-2xl font-extrabold text-sky-600">{summary?.open_calls ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Open Messages</p>
            <p className="mt-1 text-2xl font-extrabold text-teal-600">{summary?.open_messages ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Open Complaints</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">{summary?.open_complaints ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">Urgent Pending</p>
            <p className="mt-1 text-2xl font-extrabold text-rose-600">{summary?.urgent_open ?? 0}</p>
          </div>
        </div>

        {/* Simple Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'All Notes' },
              { id: 'call', label: 'Phone Calls' },
              { id: 'message', label: 'Messages for Staff' },
              { id: 'complaint', label: 'Complaints' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setTypeTab(t.id); setPage(1); }}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                typeTab === t.id
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <DataTable<HmsFrontdeskLog>
          columns={[
            {
              header: 'Type',
              cell: ({ row }) => (
                <Badge
                  tone={
                    row.original.log_type === 'complaint'
                      ? 'rose'
                      : row.original.log_type === 'message'
                      ? 'teal'
                      : 'sky'
                  }
                >
                  {TYPE_LABEL[row.original.log_type] ?? row.original.log_type}
                </Badge>
              ),
            },
            {
              header: 'Caller / Patient',
              cell: ({ row }) => (
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{row.original.name}</div>
                  <div className="text-[11px] text-slate-500">{row.original.phone || 'No phone'}</div>
                </div>
              ),
            },
            {
              header: 'Message / Issue',
              cell: ({ row }) => (
                <div className="max-w-xs text-xs">
                  <div className="font-semibold text-slate-900 dark:text-white">{row.original.subject}</div>
                  {row.original.notes && <div className="truncate text-[11px] text-slate-500">{row.original.notes}</div>}
                </div>
              ),
            },
            {
              header: 'For Whom',
              cell: ({ row }) => <span className="text-xs">{row.original.assigned_to || 'Front Desk'}</span>,
            },
            {
              header: 'Priority',
              cell: ({ row }) => (
                <Badge tone={row.original.priority === 'urgent' ? 'rose' : 'slate'}>
                  {row.original.priority === 'urgent' ? 'Urgent' : 'Normal'}
                </Badge>
              ),
            },
            {
              header: 'Time',
              cell: ({ row }) => <span className="text-xs">{formatDateTime(row.original.created_at)}</span>,
            },
            {
              header: 'Status',
              cell: ({ row }) => (
                <Badge tone={row.original.status === 'done' ? 'emerald' : 'amber'}>
                  {row.original.status === 'done' ? 'Done' : 'Open'}
                </Badge>
              ),
            },
            {
              header: 'Actions',
              id: 'fd_actions',
              cell: ({ row }) => (
                <div className="flex flex-wrap gap-1.5">
                  {row.original.status === 'open' ? (
                    <Button
                      size="sm"
                      title="Mark Done"
                      onClick={() => statusMut.mutate({ id: row.original.id, status: 'done' })}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Done
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      title="Reopen"
                      onClick={() => statusMut.mutate({ id: row.original.id, status: 'open' })}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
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
          searchPlaceholder="Search name, phone, message..."
          meta={query.data?.meta}
          onPageChange={setPage}
          toolbarExtra={
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="done">Done</option>
            </select>
          }
          emptyMessage="No calls, messages, or complaints logged yet."
        />
      </div>

      {/* Add Log Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Add Call / Message / Complaint">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); createMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Type</label>
              <select
                value={logType}
                onChange={(e) => setLogType(e.target.value as 'call' | 'message' | 'complaint')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="call">Phone Call</option>
                <option value="message">Message for Staff</option>
                <option value="complaint">Patient Complaint</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'normal' | 'urgent')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <Input label="Name (Caller / Patient)" required placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Phone Number" placeholder="10-digit mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Input label="For Whom (Doctor / Lab / Pharmacy / Admin)" placeholder="e.g., Dr. Sharma, Lab Desk, Admin" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} />
          <Input label="Short Summary" required placeholder="e.g., Wants report status, AC not working in Ward 2" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Full Details (Optional)</label>
            <textarea
              rows={3}
              placeholder="Write any extra details here..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" loading={createMut.isPending}>Save Note</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

export function HmsHelpdeskLogsPage() {
  return (
    <HospitalModeGate moduleKey={['hms-helpdesk', 'hms-patients']}>
      <HmsHelpdeskLogsInner />
    </HospitalModeGate>
  );
}
