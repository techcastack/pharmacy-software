import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  adminKeys,
  createPlan,
  deletePlan,
  fetchPlans,
  togglePlanStatus,
  updatePlan,
} from '@/features/admin/api';
import type { AdminPlan } from '@/features/admin/types';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';

export function PlansPage() {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPlan | null>(null);
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('30');
  const [price, setPrice] = useState('0');
  const [offerPrice, setOfferPrice] = useState('');
  const [status, setStatus] = useState(true);

  const query = useQuery({
    queryKey: adminKeys.plans({ page, search }),
    queryFn: () => fetchPlans({ page, search }),
  });

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload = {
        subscriptionName: name,
        duration: Number(duration),
        subscriptionPrice: Number(price),
        offerPrice: offerPrice === '' ? null : Number(offerPrice),
        status,
      };
      if (editing) return updatePlan(editing.id, payload);
      return createPlan(payload);
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'plans'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const toggleMut = useMutation({
    mutationFn: togglePlanStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'plans'] }),
    onError: (e) => setErr(extractApiError(e)),
  });

  const deleteMut = useMutation({
    mutationFn: deletePlan,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'plans'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDuration('30');
    setPrice('0');
    setOfferPrice('');
    setStatus(true);
    setModalOpen(true);
  };

  const openEdit = (p: AdminPlan) => {
    setEditing(p);
    setName(p.subscriptionName);
    setDuration(String(p.duration));
    setPrice(String(p.subscriptionPrice));
    setOfferPrice(p.offerPrice !== null ? String(p.offerPrice) : '');
    setStatus(Boolean(p.status));
    setModalOpen(true);
  };

  const columns = useMemo<ColumnDef<AdminPlan, unknown>[]>(
    () => [
      {
        header: 'Plan Name',
        accessorKey: 'subscriptionName',
        cell: ({ row }) => (
          <span className="font-semibold text-slate-900 dark:text-white">
            {row.original.subscriptionName}
          </span>
        ),
      },
      {
        header: 'Duration',
        cell: ({ row }) => `${row.original.duration} days`,
      },
      {
        header: 'Price',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-900 dark:text-white">
              {money(row.original.offerPrice ?? row.original.subscriptionPrice)}
            </span>
            {row.original.offerPrice !== null && (
              <span className="text-xs text-slate-400 line-through">
                {money(row.original.subscriptionPrice)}
              </span>
            )}
          </div>
        ),
      },
      {
        header: 'Status',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => toggleMut.mutate(row.original.id)}
            className="cursor-pointer"
          >
            <Badge tone={row.original.status ? 'emerald' : 'slate'}>
              {row.original.status ? 'Active' : 'Inactive'}
            </Badge>
          </button>
        ),
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => openEdit(row.original)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (window.confirm(`Delete plan "${row.original.subscriptionName}"?`)) {
                  deleteMut.mutate(row.original.id);
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [money],
  );

  return (
    <AppShell title="Subscription Plans" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Subscription Plans"
          subtitle="Configure SaaS pricing tiers, durations, and promotional offer prices"
          actions={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Plan
            </Button>
          }
        />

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
          searchPlaceholder="Search plans..."
          meta={query.data?.meta}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Subscription Plan' : 'Create Subscription Plan'}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Plan Name"
            required
            placeholder="e.g. Premium"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Duration (Days)"
              type="number"
              min={1}
              required
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
            <Input
              label="Regular Price"
              type="number"
              min={0}
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
            <Input
              label="Offer Price"
              type="number"
              min={0}
              step="0.01"
              placeholder="Optional"
              value={offerPrice}
              onChange={(e) => setOfferPrice(e.target.value)}
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={status}
              onChange={(e) => setStatus(e.target.checked)}
              className="rounded border-slate-300 text-teal-600"
            />
            Active Plan
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMut.isPending}>
              {editing ? 'Update Plan' : 'Create Plan'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
