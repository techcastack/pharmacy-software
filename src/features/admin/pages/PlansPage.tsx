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
import { StatusToggle } from '@/components/ui/StatusToggle';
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

interface PlanFeatureRow {
  label: string;
  enabled: boolean;
}

const DEFAULT_PLAN_FEATURES: PlanFeatureRow[] = [
  { label: 'Lifetime Free Update', enabled: true },
  { label: 'POS Billing & GST Invoices', enabled: true },
  { label: 'Batch & Expiry Tracking', enabled: true },
  { label: 'Purchase & Supplier Management', enabled: true },
  { label: 'Reports & Audit Log', enabled: true },
  { label: 'WhatsApp & Email Alerts', enabled: false },
  { label: 'Multi-Branch Support', enabled: false },
  { label: 'Hospital (HMS) Module', enabled: false },
];

function parsePlanFeatures(raw: unknown): PlanFeatureRow[] {
  if (!raw || typeof raw !== 'object') return [];
  const entries = Array.isArray(raw) ? raw : Object.values(raw);
  return entries
    .map((entry) => {
      if (Array.isArray(entry) && entry[0]) {
        return { label: String(entry[0]), enabled: String(entry[1] ?? '0') === '1' };
      }
      if (entry && typeof entry === 'object' && 'label' in entry) {
        const obj = entry as { label?: unknown; enabled?: unknown };
        return { label: String(obj.label ?? ''), enabled: Boolean(obj.enabled) };
      }
      if (typeof entry === 'string' && entry.trim()) {
        return { label: entry.trim(), enabled: true };
      }
      return null;
    })
    .filter((item): item is PlanFeatureRow => Boolean(item && item.label.trim()));
}

function serializePlanFeatures(rows: PlanFeatureRow[]): Record<string, [string, string]> {
  const out: Record<string, [string, string]> = {};
  let idx = 0;
  for (const row of rows) {
    const label = row.label.trim();
    if (!label) continue;
    out[`features_${idx}`] = [label, row.enabled ? '1' : '0'];
    idx += 1;
  }
  return out;
}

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
  const [features, setFeatures] = useState<PlanFeatureRow[]>([]);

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
        features: serializePlanFeatures(features),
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
    setFeatures(DEFAULT_PLAN_FEATURES.map((f) => ({ ...f })));
    setModalOpen(true);
  };

  const openEdit = (p: AdminPlan) => {
    setEditing(p);
    setName(p.subscriptionName);
    setDuration(String(p.duration));
    setPrice(String(p.subscriptionPrice));
    setOfferPrice(p.offerPrice !== null ? String(p.offerPrice) : '');
    setStatus(Boolean(p.status));
    setFeatures(parsePlanFeatures(p.features));
    setModalOpen(true);
  };

  const updateFeatureRow = (index: number, patch: Partial<PlanFeatureRow>) => {
    setFeatures((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const removeFeatureRow = (index: number) => {
    setFeatures((prev) => prev.filter((_, i) => i !== index));
  };

  const addFeatureRow = () => {
    setFeatures((prev) => [...prev, { label: '', enabled: true }]);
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
        header: 'Features',
        cell: ({ row }) => {
          const parsed = parsePlanFeatures(row.original.features);
          const enabledCount = parsed.filter((f) => f.enabled).length;
          return (
            <Badge tone={enabledCount > 0 ? 'teal' : 'slate'}>
              {parsed.length > 0 ? `${enabledCount} / ${parsed.length} included` : 'No features'}
            </Badge>
          );
        },
      },
      {
        header: 'Status',
        cell: ({ row }) => (
          <StatusToggle
            checked={Boolean(row.original.status)}
            disabled={toggleMut.isPending}
            label={row.original.subscriptionName}
            onChange={() => toggleMut.mutate(row.original.id)}
          />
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
    [money, toggleMut.isPending],
  );

  return (
    <AppShell title="Subscription Plans" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Subscription Plans"
          subtitle="Configure SaaS pricing tiers, durations, promotional offer prices, and included features"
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
        maxWidth="lg"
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

          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                  Plan Features
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Toggle ON to include a feature (✓) or OFF to show it as excluded (✕)
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {features.length === 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setFeatures(DEFAULT_PLAN_FEATURES.map((f) => ({ ...f })))}
                  >
                    Load Defaults
                  </Button>
                )}
                <Button type="button" size="sm" variant="secondary" onClick={addFeatureRow}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Feature
                </Button>
              </div>
            </div>

            {features.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-400">
                No features added yet. Click &ldquo;Add Feature&rdquo; or &ldquo;Load Defaults&rdquo;.
              </p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {features.map((feat, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <StatusToggle
                      checked={feat.enabled}
                      label={feat.label || `Feature ${idx + 1}`}
                      activeText="Included"
                      inactiveText="Excluded"
                      onChange={() => updateFeatureRow(idx, { enabled: !feat.enabled })}
                    />
                    <input
                      type="text"
                      value={feat.label}
                      onChange={(e) => updateFeatureRow(idx, { label: e.target.value })}
                      placeholder="e.g. Lifetime Free Update"
                      className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:text-slate-100 dark:focus:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => removeFeatureRow(idx)}
                      title="Remove feature"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Active Plan
            </span>
            <StatusToggle
              checked={status}
              label="Active Plan"
              onChange={() => setStatus((prev) => !prev)}
            />
          </div>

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
