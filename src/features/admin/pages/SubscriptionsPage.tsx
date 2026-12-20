import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, X } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  adminKeys,
  approveSubscription,
  fetchSubscriptions,
  rejectSubscription,
} from '@/features/admin/api';
import type { SubscriptionItem } from '@/features/admin/types';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';

export function SubscriptionsPage() {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const [type, setType] = useState<'all' | 'manual'>('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [actionTarget, setActionTarget] = useState<{
    item: SubscriptionItem;
    mode: 'approve' | 'reject';
  } | null>(null);
  const [notes, setNotes] = useState('');

  const query = useQuery({
    queryKey: adminKeys.subscriptions({ page, search, type, payment_status: paymentStatus }),
    queryFn: () => fetchSubscriptions({ page, search, type, payment_status: paymentStatus }),
  });

  const actionMut = useMutation({
    mutationFn: async () => {
      if (!actionTarget) return;
      if (actionTarget.mode === 'approve') {
        return approveSubscription(actionTarget.item.id, notes);
      }
      return rejectSubscription(actionTarget.item.id, notes);
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res?.message ?? 'Updated');
      setActionTarget(null);
      qc.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
      qc.invalidateQueries({ queryKey: ['admin', 'businesses'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const columns = useMemo<ColumnDef<SubscriptionItem, unknown>[]>(
    () => [
      {
        header: 'Business',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              {row.original.business?.companyName ?? '—'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {row.original.business?.category?.name ?? '—'}
            </p>
          </div>
        ),
      },
      {
        header: 'Plan',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-slate-800 dark:text-slate-200">
              {row.original.plan?.subscriptionName ?? '—'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {row.original.duration} days
            </p>
          </div>
        ),
      },
      {
        header: 'Gateway',
        cell: ({ row }) => row.original.gateway?.name ?? 'Direct / Trial',
      },
      {
        header: 'Amount',
        cell: ({ row }) => (
          <span className="font-semibold text-slate-900 dark:text-white">
            {money(row.original.price)}
          </span>
        ),
      },
      {
        header: 'Status',
        cell: ({ row }) => {
          const st = row.original.payment_status;
          const tone =
            st === 'paid' ? 'emerald' : st === 'rejected' ? 'rose' : 'amber';
          return <Badge tone={tone}>{st}</Badge>;
        },
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) =>
          row.original.payment_status === 'pending' ? (
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                onClick={() => {
                  setActionTarget({ item: row.original, mode: 'approve' });
                  setNotes('Approved by Admin');
                }}
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  setActionTarget({ item: row.original, mode: 'reject' });
                  setNotes('');
                }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <span className="text-xs text-slate-400">
              {row.original.created_at?.slice(0, 10)}
            </span>
          ),
      },
    ],
    [money],
  );

  return (
    <AppShell title="Subscriptions & Payments" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Subscriptions & Manual Payments"
          subtitle="Monitor store subscriptions and approve or reject manual gateway requests"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            {(
              [
                { id: 'all', label: 'All Subscriptions' },
                { id: 'manual', label: 'Manual Payments' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setType(t.id);
                  setPage(1);
                }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  type === t.id
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {msg && <Alert variant="success">{msg}</Alert>}
        {err && <Alert variant="error">{err}</Alert>}

        <DataTable
          columns={columns}
          data={query.data?.data ?? []}
          isLoading={query.isLoading}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search business, plan, or gateway..."
          meta={query.data?.meta}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        title={
          actionTarget?.mode === 'approve'
            ? 'Approve Subscription Payment'
            : 'Reject Subscription Payment'
        }
        subtitle={actionTarget?.item.business?.companyName}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            actionMut.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Admin Notes / Reason"
            required
            placeholder={
              actionTarget?.mode === 'approve' ? 'Verified bank transfer...' : 'Reason for rejection...'
            }
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setActionTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={actionTarget?.mode === 'reject' ? 'danger' : 'primary'}
              loading={actionMut.isPending}
            >
              {actionTarget?.mode === 'approve' ? 'Approve & Activate' : 'Reject Payment'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
