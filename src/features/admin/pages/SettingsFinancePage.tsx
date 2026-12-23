import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, CreditCard, Pencil, Plus, Star, Trash2 } from 'lucide-react';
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
  createCurrency,
  deleteCurrency,
  fetchCurrencies,
  fetchGateways,
  fetchGeneralSettings,
  setDefaultCurrency,
  updateAdminProfile,
  updateCurrency,
  updateGateway,
  updateGeneralSettings,
} from '@/features/admin/api';
import type { AdminCurrency, AdminGateway } from '@/features/admin/types';
import { authKeys, useAuth } from '@/features/auth/useAuth';
import { ADMIN_NAV, AppShell } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { siteConfigKeys } from '@/lib/siteConfig';

type Tab = 'general' | 'currencies' | 'gateways' | 'profile';

export function SettingsFinancePage({ initialTab = 'general' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const tab = initialTab;
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // General Settings
  const settingsQuery = useQuery({ queryKey: adminKeys.settings, queryFn: fetchGeneralSettings });
  const [title, setTitle] = useState('');
  const [copyright, setCopyright] = useState('');
  const [footerText, setFooterText] = useState('');
  const [footerLinkText, setFooterLinkText] = useState('');
  const [footerLink, setFooterLink] = useState('');

  useEffect(() => {
    if (settingsQuery.data) {
      setTitle(settingsQuery.data.title ?? '');
      setCopyright(settingsQuery.data.copy_right ?? '');
      setFooterText(settingsQuery.data.admin_footer_text ?? '');
      setFooterLinkText(settingsQuery.data.admin_footer_link_text ?? '');
      setFooterLink(settingsQuery.data.admin_footer_link ?? '');
    }
  }, [settingsQuery.data]);

  const saveSettingsMut = useMutation({
    mutationFn: () =>
      updateGeneralSettings({
        title,
        copy_right: copyright,
        admin_footer_text: footerText,
        admin_footer_link_text: footerLinkText,
        admin_footer_link: footerLink,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: adminKeys.settings });
      qc.invalidateQueries({ queryKey: siteConfigKeys.all });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  // Currencies
  const [curPage, setCurPage] = useState(1);
  const [curSearch, setCurSearch] = useState('');
  const currenciesQuery = useQuery({
    queryKey: adminKeys.currencies({ page: curPage, search: curSearch }),
    queryFn: () => fetchCurrencies({ page: curPage, search: curSearch }),
  });

  const [curModal, setCurModal] = useState(false);
  const [editingCur, setEditingCur] = useState<AdminCurrency | null>(null);
  const [cName, setCName] = useState('');
  const [cCountry, setCCountry] = useState('');
  const [cCode, setCCode] = useState('');
  const [cSymbol, setCSymbol] = useState('');
  const [cRate, setCRate] = useState('1');
  const [cPos, setCPos] = useState<'left' | 'right'>('left');
  const [cStatus, setCStatus] = useState(true);

  const saveCurMut = useMutation({
    mutationFn: async () => {
      const payload = {
        name: cName,
        country_name: cCountry || undefined,
        code: cCode,
        symbol: cSymbol || undefined,
        rate: Number(cRate),
        position: cPos,
        status: cStatus,
      };
      return editingCur ? updateCurrency(editingCur.id, payload) : createCurrency(payload);
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setCurModal(false);
      qc.invalidateQueries({ queryKey: ['admin', 'currencies'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const defaultCurMut = useMutation({
    mutationFn: setDefaultCurrency,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'currencies'] });
      qc.invalidateQueries({ queryKey: siteConfigKeys.all });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const deleteCurMut = useMutation({
    mutationFn: deleteCurrency,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['admin', 'currencies'] });
      qc.invalidateQueries({ queryKey: siteConfigKeys.all });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  // Gateways
  const gatewaysQuery = useQuery({ queryKey: adminKeys.gateways, queryFn: fetchGateways });
  const [editingGw, setEditingGw] = useState<AdminGateway | null>(null);
  const [gwName, setGwName] = useState('');
  const [gwMode, setGwMode] = useState('Sandbox');
  const [gwCharge, setGwCharge] = useState('0');
  const [gwCurrencyId, setGwCurrencyId] = useState<number | ''>('');
  const [gwStatus, setGwStatus] = useState(true);
  const [gwInstructions, setGwInstructions] = useState('');

  const toggleGwMut = useMutation({
    mutationFn: (gw: AdminGateway) =>
      updateGateway(gw.id, {
        name: gw.name,
        mode: gw.mode || 'Sandbox',
        charge: Number(gw.charge ?? 0),
        currency_id: gw.currency_id ?? null,
        status: !gw.status,
        instructions: gw.instructions ?? undefined,
      }),
    onSuccess: () => {
      setErr(null);
      qc.invalidateQueries({ queryKey: adminKeys.gateways });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveGwMut = useMutation({
    mutationFn: async () => {
      if (!editingGw) return;
      return updateGateway(editingGw.id, {
        name: gwName,
        mode: gwMode,
        charge: Number(gwCharge),
        currency_id: gwCurrencyId ? Number(gwCurrencyId) : null,
        status: gwStatus,
        instructions: gwInstructions || undefined,
      });
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res?.message ?? 'Gateway updated.');
      setEditingGw(null);
      qc.invalidateQueries({ queryKey: adminKeys.gateways });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  // Profile
  const [pName, setPName] = useState(user?.name ?? '');
  const [pEmail, setPEmail] = useState(user?.email ?? '');
  const [pPhone, setPPhone] = useState(user?.phone ?? '');
  const [pCurPass, setPCurPass] = useState('');
  const [pPass, setPPass] = useState('');
  const [pPassConf, setPPassConf] = useState('');

  useEffect(() => {
    if (user) {
      setPName(user.name);
      setPEmail(user.email);
      setPPhone(user.phone ?? '');
    }
  }, [user]);

  const saveProfileMut = useMutation({
    mutationFn: () =>
      updateAdminProfile({
        name: pName,
        email: pEmail,
        phone: pPhone || undefined,
        ...(pPass
          ? { current_password: pCurPass, password: pPass, password_confirmation: pPassConf }
          : {}),
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setPCurPass('');
      setPPass('');
      setPPassConf('');
      qc.invalidateQueries({ queryKey: authKeys.me });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const curColumns = useMemo<ColumnDef<AdminCurrency, unknown>[]>(
    () => [
      {
        header: 'Currency',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              {row.original.name} ({row.original.code})
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {row.original.country_name || '—'}
            </p>
          </div>
        ),
      },
      {
        header: 'Symbol',
        cell: ({ row }) => <Badge tone="slate">{row.original.symbol || '—'}</Badge>,
      },
      {
        header: 'Rate',
        accessorKey: 'rate',
      },
      {
        header: 'Default',
        cell: ({ row }) =>
          row.original.is_default ? (
            <Badge tone="emerald">
              <Check className="h-3 w-3" /> Default
            </Badge>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => defaultCurMut.mutate(row.original.id)}
            >
              <Star className="h-3.5 w-3.5" />
              Set Default
            </Button>
          ),
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditingCur(row.original);
                setCName(row.original.name);
                setCCountry(row.original.country_name ?? '');
                setCCode(row.original.code);
                setCSymbol(row.original.symbol ?? '');
                setCRate(String(row.original.rate ?? 1));
                setCPos(row.original.position === 'right' ? 'right' : 'left');
                setCStatus(Boolean(row.original.status));
                setCurModal(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            {!row.original.is_default && (
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  if (window.confirm(`Delete currency "${row.original.code}"?`)) {
                    deleteCurMut.mutate(row.original.id);
                  }
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <AppShell title="Settings & Finance" navItems={ADMIN_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Settings & Finance"
          subtitle="Platform branding, multi-currency configuration, payment gateways, and your profile"
          actions={
            tab === 'currencies' ? (
              <Button
                onClick={() => {
                  setEditingCur(null);
                  setCName('');
                  setCCountry('');
                  setCCode('');
                  setCSymbol('');
                  setCRate('1');
                  setCPos('left');
                  setCStatus(true);
                  setCurModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Currency
              </Button>
            ) : undefined
          }
        />

        {msg && <Alert variant="success">{msg}</Alert>}
        {err && <Alert variant="error">{err}</Alert>}

        {tab === 'general' && (
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              saveSettingsMut.mutate();
            }}
            className="max-w-2xl space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <Input
              label="Application Title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              label="Copyright Text"
              value={copyright}
              onChange={(e) => setCopyright(e.target.value)}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Admin Footer Text"
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
              />
              <Input
                label="Footer Link Text"
                value={footerLinkText}
                onChange={(e) => setFooterLinkText(e.target.value)}
              />
            </div>
            <Input
              label="Footer Link URL"
              value={footerLink}
              onChange={(e) => setFooterLink(e.target.value)}
            />
            <Button type="submit" loading={saveSettingsMut.isPending}>
              Save General Settings
            </Button>
          </form>
        )}

        {tab === 'currencies' && (
          <DataTable
            columns={curColumns}
            data={currenciesQuery.data?.data ?? []}
            isLoading={currenciesQuery.isLoading}
            search={curSearch}
            onSearchChange={(val) => {
              setCurSearch(val);
              setCurPage(1);
            }}
            searchPlaceholder="Search currency name or code..."
            meta={currenciesQuery.data?.meta}
            onPageChange={setCurPage}
          />
        )}

        {tab === 'gateways' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {gatewaysQuery.data?.data.map((gw) => (
              <div
                key={gw.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                        <CreditCard className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">{gw.name}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {gw.mode || 'Standard'} &bull; Charge: {gw.charge ?? 0}
                        </p>
                      </div>
                    </div>
                    <StatusToggle
                      checked={Boolean(gw.status)}
                      disabled={toggleGwMut.isPending}
                      label={gw.name}
                      activeText="Enabled"
                      inactiveText="Disabled"
                      onChange={() => toggleGwMut.mutate(gw)}
                    />
                  </div>
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    Currency: {gw.currency?.code ?? 'Default'}
                  </p>
                </div>

                <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingGw(gw);
                      setGwName(gw.name);
                      setGwMode(gw.mode || 'Sandbox');
                      setGwCharge(String(gw.charge ?? 0));
                      setGwCurrencyId(gw.currency_id ?? '');
                      setGwStatus(Boolean(gw.status));
                      setGwInstructions(gw.instructions ?? '');
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Configure
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              saveProfileMut.mutate();
            }}
            className="max-w-2xl space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Name" required value={pName} onChange={(e) => setPName(e.target.value)} />
              <Input
                label="Email"
                type="email"
                required
                value={pEmail}
                onChange={(e) => setPEmail(e.target.value)}
              />
            </div>
            <Input label="Phone" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
            <hr className="border-slate-200 dark:border-slate-800" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Change Password (Optional)
            </p>
            <Input
              label="Current Password"
              type="password"
              value={pCurPass}
              onChange={(e) => setPCurPass(e.target.value)}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="New Password"
                type="password"
                minLength={6}
                value={pPass}
                onChange={(e) => setPPass(e.target.value)}
              />
              <Input
                label="Confirm New Password"
                type="password"
                minLength={6}
                value={pPassConf}
                onChange={(e) => setPPassConf(e.target.value)}
              />
            </div>
            <Button type="submit" loading={saveProfileMut.isPending}>
              Update Profile
            </Button>
          </form>
        )}
      </div>

      {/* Currency Modal */}
      <Modal
        open={curModal}
        onClose={() => setCurModal(false)}
        title={editingCur ? 'Edit Currency' : 'Add Currency'}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveCurMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Name" required value={cName} onChange={(e) => setCName(e.target.value)} />
            <Input
              label="Country"
              value={cCountry}
              onChange={(e) => setCCountry(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Code"
              required
              placeholder="USD"
              value={cCode}
              onChange={(e) => setCCode(e.target.value)}
            />
            <Input
              label="Symbol"
              placeholder="$"
              value={cSymbol}
              onChange={(e) => setCSymbol(e.target.value)}
            />
            <Input
              label="Rate"
              type="number"
              step="0.0001"
              value={cRate}
              onChange={(e) => setCRate(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between">
            <select
              value={cPos}
              onChange={(e) => setCPos(e.target.value as 'left' | 'right')}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="left">Symbol Left ($10)</option>
              <option value="right">Symbol Right (10$)</option>
            </select>
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={cStatus}
                onChange={(e) => setCStatus(e.target.checked)}
                className="rounded border-slate-300 text-teal-600"
              />
              Active
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCurModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveCurMut.isPending}>
              Save Currency
            </Button>
          </div>
        </form>
      </Modal>

      {/* Gateway Modal */}
      <Modal
        open={Boolean(editingGw)}
        onClose={() => setEditingGw(null)}
        title={`Configure ${editingGw?.name ?? ''}`}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveGwMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Gateway Name" required value={gwName} onChange={(e) => setGwName(e.target.value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={gwMode}
              onChange={(e) => setGwMode(e.target.value)}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Sandbox">Sandbox</option>
              <option value="Live">Live</option>
            </select>
            <Input
              label="Charge"
              type="number"
              step="0.01"
              value={gwCharge}
              onChange={(e) => setGwCharge(e.target.value)}
            />
            <select
              value={gwCurrencyId}
              onChange={(e) => setGwCurrencyId(e.target.value ? Number(e.target.value) : '')}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">Default Currency</option>
              {gatewaysQuery.data?.currencies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Instructions
            </label>
            <textarea
              rows={3}
              value={gwInstructions}
              onChange={(e) => setGwInstructions(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Gateway Enabled
            </span>
            <StatusToggle
              checked={gwStatus}
              label="Gateway Enabled"
              activeText="Enabled"
              inactiveText="Disabled"
              onChange={() => setGwStatus((prev) => !prev)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditingGw(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveGwMut.isPending}>
              Update Gateway
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
