import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowUpCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  adminKeys,
  createBusiness,
  deleteBusiness,
  fetchBusinesses,
  updateBusiness,
  upgradeBusinessPlan,
} from '@/features/admin/api';
import type { AdminBusiness } from '@/features/admin/types';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';

type StatusTab = 'all' | 'active' | 'expired';

export function BusinessesPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<StatusTab>('all');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Create/Edit Business Modal
  const [bizModal, setBizModal] = useState(false);
  const [editingBiz, setEditingBiz] = useState<AdminBusiness | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [planId, setPlanId] = useState<number | ''>('');

  // Upgrade Plan Modal
  const [upgradeTarget, setUpgradeTarget] = useState<AdminBusiness | null>(null);
  const [upPlanId, setUpPlanId] = useState<number | ''>('');
  const [upGatewayId, setUpGatewayId] = useState<number | ''>('');
  const [upPrice, setUpPrice] = useState('');
  const [upNotes, setUpNotes] = useState('Upgraded by Super Admin');

  const query = useQuery({
    queryKey: adminKeys.businesses({ page, search, status }),
    queryFn: () => fetchBusinesses({ page, search, status }),
  });

  const saveMut = useMutation({
    mutationFn: async () => {
      if (editingBiz) {
        return updateBusiness(editingBiz.id, {
          companyName,
          email,
          password: password || undefined,
          phoneNumber,
          address,
          shopOpeningBalance: openingBalance,
          business_category_id: Number(categoryId),
        });
      }
      return createBusiness({
        companyName,
        email,
        password,
        phoneNumber,
        address,
        shopOpeningBalance: openingBalance,
        business_category_id: Number(categoryId),
        plan_id: planId ? Number(planId) : undefined,
      });
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setBizModal(false);
      qc.invalidateQueries({ queryKey: ['admin', 'businesses'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const upgradeMut = useMutation({
    mutationFn: async () => {
      if (!upgradeTarget) return;
      return upgradeBusinessPlan(upgradeTarget.id, {
        plan_id: Number(upPlanId),
        gateway_id: upGatewayId ? Number(upGatewayId) : undefined,
        price: upPrice || undefined,
        notes: upNotes,
      });
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res?.message ?? 'Plan upgraded.');
      setUpgradeTarget(null);
      qc.invalidateQueries({ queryKey: ['admin', 'businesses'] });
      qc.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const deleteMut = useMutation({
    mutationFn: deleteBusiness,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'businesses'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const openCreate = () => {
    setEditingBiz(null);
    setCompanyName('');
    setEmail('');
    setPassword('');
    setPhoneNumber('');
    setAddress('');
    setOpeningBalance('0');
    setCategoryId(query.data?.categories[0]?.id ?? '');
    setPlanId('');
    setBizModal(true);
  };

  const openEdit = (b: AdminBusiness) => {
    setEditingBiz(b);
    setCompanyName(b.companyName);
    setEmail(b.users?.[0]?.email ?? '');
    setPassword('');
    setPhoneNumber(b.phoneNumber ?? '');
    setAddress(b.address ?? '');
    setOpeningBalance(String(b.shopOpeningBalance ?? 0));
    setCategoryId(b.business_category_id);
    setBizModal(true);
  };

  const openUpgrade = (b: AdminBusiness) => {
    setUpgradeTarget(b);
    const firstPlan = query.data?.plans[0];
    setUpPlanId(firstPlan?.id ?? '');
    setUpPrice(firstPlan ? String(firstPlan.offerPrice ?? firstPlan.subscriptionPrice) : '');
    setUpGatewayId('');
    setUpNotes('Upgraded by Super Admin');
  };

  const columns = useMemo<ColumnDef<AdminBusiness, unknown>[]>(
    () => [
      {
        header: 'Business / Store',
        accessorKey: 'companyName',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">{row.original.companyName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {row.original.users?.[0]?.email || row.original.phoneNumber || '—'}
            </p>
          </div>
        ),
      },
      {
        header: 'Category',
        cell: ({ row }) => row.original.category?.name ?? '—',
      },
      {
        header: 'Current Plan',
        cell: ({ row }) => (
          <Badge tone="teal">
            {row.original.enrolled_plan?.plan?.subscriptionName ?? 'No Plan'}
          </Badge>
        ),
      },
      {
        header: 'Status / Expiry',
        cell: ({ row }) => {
          const exp = row.original.will_expire;
          const isExpired = exp ? new Date(exp) < new Date() : true;
          return (
            <div className="space-y-0.5">
              <Badge tone={isExpired ? 'rose' : 'emerald'}>
                {isExpired ? 'Expired' : 'Active'}
              </Badge>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {exp ? exp.slice(0, 10) : 'Not subscribed'}
              </p>
            </div>
          );
        },
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              title="Upgrade Plan"
              onClick={() => openUpgrade(row.original)}
            >
              <ArrowUpCircle className="h-3.5 w-3.5 text-teal-600" />
              Upgrade
            </Button>
            <Button size="sm" variant="secondary" onClick={() => openEdit(row.original)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (window.confirm(`Delete store "${row.original.companyName}"?`)) {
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
    [query.data],
  );

  return (
    <AppShell title="Businesses & Stores" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Pharmacy Businesses"
          subtitle="Manage registered stores, active/expired status, and subscription upgrades"
          actions={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Business
            </Button>
          }
        />

        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { id: 'all', label: 'All Stores' },
              { id: 'active', label: 'Active Stores' },
              { id: 'expired', label: 'Expired Stores' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setStatus(t.id);
                setPage(1);
              }}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                status === t.id
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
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
          searchPlaceholder="Search by store name, phone, category, or plan..."
          meta={query.data?.meta}
          onPageChange={setPage}
        />
      </div>

      {/* Create / Edit Business Modal */}
      <Modal
        open={bizModal}
        onClose={() => setBizModal(false)}
        title={editingBiz ? 'Edit Business' : 'Create New Business'}
        maxWidth="lg"
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Store / Company Name"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Category
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {query.data?.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Owner Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label={editingBiz ? 'New Password (Optional)' : 'Password'}
              type="password"
              required={!editingBiz}
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Phone Number"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
            <Input
              label="Opening Balance"
              type="number"
              step="0.01"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
            />
          </div>

          <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />

          {!editingBiz && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Initial Plan (Optional)
              </label>
              <select
                value={planId}
                onChange={(e) => setPlanId(e.target.value ? Number(e.target.value) : '')}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">No initial plan</option>
                {query.data?.plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.subscriptionName} (${p.offerPrice ?? p.subscriptionPrice} / {p.duration}d)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setBizModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMut.isPending}>
              {editingBiz ? 'Save Business' : 'Create Business'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Upgrade Plan Modal */}
      <Modal
        open={Boolean(upgradeTarget)}
        onClose={() => setUpgradeTarget(null)}
        title={`Upgrade Plan — ${upgradeTarget?.companyName ?? ''}`}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            upgradeMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Select Plan
            </label>
            <select
              required
              value={upPlanId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setUpPlanId(id);
                const found = query.data?.plans.find((p) => p.id === id);
                if (found) setUpPrice(String(found.offerPrice ?? found.subscriptionPrice));
              }}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              {query.data?.plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.subscriptionName} ({p.duration} days)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Price"
              type="number"
              step="0.01"
              value={upPrice}
              onChange={(e) => setUpPrice(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Gateway (Optional)
              </label>
              <select
                value={upGatewayId}
                onChange={(e) => setUpGatewayId(e.target.value ? Number(e.target.value) : '')}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Manual / Direct</option>
                {query.data?.gateways.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input label="Notes" required value={upNotes} onChange={(e) => setUpNotes(e.target.value)} />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setUpgradeTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={upgradeMut.isPending}>
              Confirm Upgrade
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
