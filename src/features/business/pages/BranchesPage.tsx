import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, CheckCircle2, Hospital, MapPin, Phone, Pill, Plus } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { authKeys, useAuth } from '@/features/auth/useAuth';
import { bizKeys, createBranch, fetchBranches, fetchBranchesOverview, switchBranch } from '@/features/business/api';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';

export function BranchesPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { money } = useSiteConfig();
  const isOwner = user?.role === 'shop-owner';

  const [modal, setModal] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [appMode, setAppMode] = useState<'pharmacy' | 'hospital'>('hospital');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [taxNo, setTaxNo] = useState('');
  const [dlNumber, setDlNumber] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [switchingId, setSwitchingId] = useState<number | null>(null);

  const query = useQuery({ queryKey: bizKeys.branches, queryFn: fetchBranches });
  const overviewQuery = useQuery({
    queryKey: ['business', 'branches', 'overview'],
    queryFn: fetchBranchesOverview,
  });
  const totals = overviewQuery.data?.totals;

  const createMut = useMutation({
    mutationFn: () =>
      createBranch({
        companyName: companyName.trim(),
        app_mode: appMode,
        phoneNumber: phoneNumber.trim() || null,
        address: address.trim() || null,
        tax_no: taxNo.trim() || null,
        dl_number: dlNumber.trim() || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setModal(false);
      setCompanyName('');
      setPhoneNumber('');
      setAddress('');
      setTaxNo('');
      setDlNumber('');
      qc.invalidateQueries({ queryKey: bizKeys.branches });
      qc.invalidateQueries({ queryKey: ['business', 'branches', 'overview'] });
      qc.invalidateQueries({ queryKey: authKeys.me });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const handleSwitch = async (branchId: number, mode: 'pharmacy' | 'hospital') => {
    setSwitchingId(branchId);
    setErr(null);
    try {
      await switchBranch(branchId);
      qc.clear();
      await qc.invalidateQueries({ queryKey: authKeys.me });
      await navigate({ to: mode === 'hospital' ? '/business/hms' : '/business' });
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <AppShell title="My Branches" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-6xl space-y-5">
        <PageHeader
          title="My Hospitals &amp; Pharmacy Stores"
          subtitle="Manage all your hospitals and retail medical stores from one login and switch instantly"
          actions={
            isOwner ? (
              <Button onClick={() => setModal(true)}>
                <Plus className="h-4 w-4" />
                Add Hospital / Store
              </Button>
            ) : undefined
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        {/* Group Owner Combined Summary (shown when 2+ branches) */}
        {(totals?.total_branches ?? 0) >= 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Total Branches</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{totals?.total_branches ?? 0}</p>
                <p className="text-[11px] text-slate-500">
                  {totals?.hospital_count ?? 0} Hospital(s) · {totals?.store_count ?? 0} Store(s)
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Combined Sales Today</p>
                <p className="mt-1 text-2xl font-extrabold text-teal-600">{money(totals?.sales_today ?? 0)}</p>
                <p className="text-[11px] text-slate-500">This month: {money(totals?.sales_month ?? 0)}</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Combined Stock Qty</p>
                <p className="mt-1 text-2xl font-extrabold text-indigo-600">{totals?.stock_qty ?? 0}</p>
                <p className="text-[11px] text-slate-500">Across all branches</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">Hospital Load Today</p>
                <p className="mt-1 text-2xl font-extrabold text-rose-600">
                  {totals?.opd_today ?? 0} <span className="text-sm font-medium text-slate-400">OPD</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  {totals?.active_ipd ?? 0} IPD · {totals?.occupied_beds ?? 0}/{totals?.total_beds ?? 0} beds
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
                  <tr>
                    <th className="px-4 py-3">Branch / Store</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Sales Today</th>
                    <th className="px-4 py-3 text-right">Sales Month</th>
                    <th className="px-4 py-3 text-right">Stock Qty</th>
                    <th className="px-4 py-3 text-right">OPD Today</th>
                    <th className="px-4 py-3 text-right">IPD / Beds</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(overviewQuery.data?.branches ?? []).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                        {r.companyName}{' '}
                        {r.is_active && <Badge tone="emerald">Open</Badge>}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge tone={r.app_mode === 'hospital' ? 'sky' : 'teal'}>
                          {r.app_mode === 'hospital' ? 'Hospital' : 'Store'}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">{money(r.sales_today)}</td>
                      <td className="px-4 py-2.5 text-right">{money(r.sales_month)}</td>
                      <td className="px-4 py-2.5 text-right">{r.stock_qty}</td>
                      <td className="px-4 py-2.5 text-right">{r.app_mode === 'hospital' ? r.opd_today : '—'}</td>
                      <td className="px-4 py-2.5 text-right">
                        {r.app_mode === 'hospital' ? `${r.active_ipd} (${r.occupancy_pct}%)` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {query.isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(query.data?.data ?? []).map((b) => (
              <div
                key={b.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition dark:bg-slate-900 ${
                  b.is_active
                    ? 'border-teal-500 ring-2 ring-teal-500/20'
                    : 'border-slate-200/80 hover:border-teal-400 dark:border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          b.app_mode === 'hospital'
                            ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400'
                            : 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400'
                        }`}
                      >
                        {b.app_mode === 'hospital' ? <Hospital className="h-5 w-5" /> : <Pill className="h-5 w-5" />}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-900 dark:text-white">{b.companyName}</h3>
                        <Badge tone={b.app_mode === 'hospital' ? 'sky' : 'teal'}>
                          {b.app_mode === 'hospital' ? 'Hospital + Pharmacy' : 'Pharmacy Store'}
                        </Badge>
                      </div>
                    </div>
                    {b.is_active && (
                      <Badge tone="emerald">
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Active
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {b.phoneNumber && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0" /> {b.phoneNumber}
                      </p>
                    )}
                    {b.address && (
                      <p className="flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0" /> {b.address}
                      </p>
                    )}
                    {b.dl_number && <p className="font-mono text-[11px]">DL: {b.dl_number}</p>}
                    {b.tax_no && <p className="font-mono text-[11px]">GSTIN: {b.tax_no}</p>}
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {b.is_active ? (
                    <span className="inline-flex h-9 w-full items-center justify-center rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                      Currently Open
                    </span>
                  ) : (
                    <Button
                      className="w-full"
                      size="sm"
                      loading={switchingId === b.id}
                      onClick={() => handleSwitch(b.id, b.app_mode)}
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      Switch Here
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Add New Hospital / Pharmacy Store">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); createMut.mutate(); }} className="space-y-4">
          <Input
            label="Branch / Hospital / Store Name"
            required
            placeholder="e.g., Castack Hospital — Cuttack"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Type / Operating Mode
            </label>
            <select
              value={appMode}
              onChange={(e) => setAppMode(e.target.value as 'pharmacy' | 'hospital')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="hospital">Hospital + Pharmacy (HMS Mode)</option>
              <option value="pharmacy">Standalone Pharmacy Store</option>
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Phone Number" placeholder="Mobile / Landline" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
            <Input label="Drug Licence (DL) No." placeholder="Optional" value={dlNumber} onChange={(e) => setDlNumber(e.target.value)} />
          </div>
          <Input label="GSTIN / Tax No." placeholder="Optional" value={taxNo} onChange={(e) => setTaxNo(e.target.value)} />
          <Input label="Address" placeholder="Street, City, PIN" value={address} onChange={(e) => setAddress(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" loading={createMut.isPending}>Create Branch</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
