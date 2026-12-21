import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FlaskConical, Plus, Printer, Receipt, ShieldCheck, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  createHmsDischargeBill,
  createHmsInsurance,
  createHmsLabOrder,
  createHmsLabTest,
  deleteHmsInsurance,
  deleteHmsLabTest,
  fetchHmsBillingPreview,
  fetchHmsBills,
  fetchHmsInsurance,
  fetchHmsLabBillingMeta,
  fetchHmsLabOrders,
  fetchHmsLabTests,
  hmsKeys,
  updateHmsLabOrderResult,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsDischargeBill, HmsLabOrder } from '@/features/hms/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

type Tab = 'lab' | 'billing' | 'insurance';

function HmsLabBillingInner({ initialTab = 'lab' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [labStatus, setLabStatus] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Lab test catalog modal
  const [testModal, setTestModal] = useState(false);
  const [tName, setTName] = useState('');
  const [tCode, setTCode] = useState('');
  const [tCat, setTCat] = useState('Pathology');
  const [tSample, setTSample] = useState('Blood');
  const [tPrice, setTPrice] = useState('300');
  const [tRange, setTRange] = useState('');
  const [tUnit, setTUnit] = useState('');

  // Order Lab Test modal
  const [orderModal, setOrderModal] = useState(false);
  const [oPatientId, setOPatientId] = useState<number | ''>('');
  const [oDoctorId, setODoctorId] = useState<number | ''>('');
  const [oAdmissionId, setOAdmissionId] = useState<number | ''>('');
  const [oTestId, setOTestId] = useState<number | ''>('');

  // Lab Result modal
  const [resOrder, setResOrder] = useState<HmsLabOrder | null>(null);
  const [rStatus, setRStatus] = useState<'ordered' | 'sample_collected' | 'completed' | 'cancelled'>('completed');
  const [rVal, setRVal] = useState('');
  const [rNotes, setRNotes] = useState('');
  const [rAbnormal, setRAbnormal] = useState(false);

  // Insurance modal
  const [insModal, setInsModal] = useState(false);
  const [iName, setIName] = useState('');
  const [iCode, setICode] = useState('');
  const [iContact, setIContact] = useState('');
  const [iPhone, setIPhone] = useState('');
  const [iEmail, setIEmail] = useState('');

  // Consolidated Billing modal
  const [billModal, setBillModal] = useState(false);
  const [bAdmId, setBAdmId] = useState<number | ''>('');
  const [bRoomDays, setBRoomDays] = useState('1');
  const [bRoomCharges, setBRoomCharges] = useState('0');
  const [bPharmCharges, setBPharmCharges] = useState('0');
  const [bLabCharges, setBLabCharges] = useState('0');
  const [bDocFees, setBDocFees] = useState('0');
  const [bOtherCharges, setBOtherCharges] = useState('0');
  const [bDisc, setBDisc] = useState('0');
  const [bTpaName, setBTpaName] = useState('');
  const [bTpaClaim, setBTpaClaim] = useState('');
  const [bTpaAmt, setBTpaAmt] = useState('0');
  const [bAdvance, setBAdvance] = useState('0');
  const [bPaid, setBPaid] = useState('0');
  const [viewBill, setViewBill] = useState<HmsDischargeBill | null>(null);

  const metaQuery = useQuery({ queryKey: hmsKeys.labBillingMeta, queryFn: fetchHmsLabBillingMeta });
  const testsQuery = useQuery({ queryKey: hmsKeys.labTests, queryFn: fetchHmsLabTests, enabled: tab === 'lab' });
  const ordersQuery = useQuery({
    queryKey: hmsKeys.labOrders({ page, search, status: labStatus }),
    queryFn: () => fetchHmsLabOrders({ page, search, status: labStatus }),
    enabled: tab === 'lab',
  });
  const insQuery = useQuery({ queryKey: hmsKeys.insurance, queryFn: fetchHmsInsurance, enabled: tab === 'insurance' });
  const billsQuery = useQuery({
    queryKey: hmsKeys.bills({ page, search }),
    queryFn: () => fetchHmsBills({ page, search }),
    enabled: tab === 'billing',
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['hms', 'lab'] });
    qc.invalidateQueries({ queryKey: ['hms', 'lab-billing'] });
    qc.invalidateQueries({ queryKey: ['hms', 'insurance'] });
    qc.invalidateQueries({ queryKey: ['hms', 'billing'] });
  };

  const addTestMut = useMutation({
    mutationFn: () => createHmsLabTest({ name: tName, code: tCode || null, category: tCat, sample_type: tSample || null, price: Number(tPrice || 0), normal_range: tRange || null, unit: tUnit || null }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setTestModal(false); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });
  const delTestMut = useMutation({ mutationFn: deleteHmsLabTest, onSuccess: (r) => { setMsg(r.message); invalidate(); } });

  const addOrderMut = useMutation({
    mutationFn: () => createHmsLabOrder({ patient_id: Number(oPatientId), doctor_id: oDoctorId || null, admission_id: oAdmissionId || null, test_id: Number(oTestId) }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setOrderModal(false); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveResMut = useMutation({
    mutationFn: () => updateHmsLabOrderResult(resOrder!.id, { status: rStatus, result_value: rVal || null, result_notes: rNotes || null, is_abnormal: rAbnormal }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setResOrder(null); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const addInsMut = useMutation({
    mutationFn: () => createHmsInsurance({ name: iName, tpa_code: iCode || null, contact_person: iContact || null, phone: iPhone || null, email: iEmail || null }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setInsModal(false); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });
  const delInsMut = useMutation({ mutationFn: deleteHmsInsurance, onSuccess: (r) => { setMsg(r.message); invalidate(); } });

  const saveBillMut = useMutation({
    mutationFn: () =>
      createHmsDischargeBill({
        admission_id: Number(bAdmId),
        room_days: Number(bRoomDays || 1),
        room_charges: Number(bRoomCharges || 0),
        pharmacy_charges: Number(bPharmCharges || 0),
        lab_charges: Number(bLabCharges || 0),
        doctor_fees: Number(bDocFees || 0),
        other_charges: Number(bOtherCharges || 0),
        discount_amount: Number(bDisc || 0),
        tpa_provider: bTpaName || null,
        tpa_claim_no: bTpaClaim || null,
        tpa_approved_amount: Number(bTpaAmt || 0),
        advance_paid: Number(bAdvance || 0),
        paid_amount: Number(bPaid || 0),
      }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setBillModal(false); setViewBill(res.data); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const loadAdmissionPreview = async (admId: number) => {
    setBAdmId(admId);
    try {
      const p = await fetchHmsBillingPreview(admId);
      setBRoomDays(String(p.room_days));
      setBRoomCharges(String(p.room_charges));
      setBPharmCharges(String(p.pharmacy_charges));
      setBLabCharges(String(p.lab_charges));
      setBDocFees(String(p.doctor_fees));
      setBAdvance(String(p.advance_paid));
      setBTpaName(p.admission.patient?.insurance_provider ?? '');
      setBTpaClaim(p.admission.patient?.insurance_policy_no ?? '');
      setBPaid(String(p.net_payable));
    } catch (e) {
      setErr(extractApiError(e));
    }
  };

  const billSubtotal =
    Number(bRoomCharges || 0) +
    Number(bPharmCharges || 0) +
    Number(bLabCharges || 0) +
    Number(bDocFees || 0) +
    Number(bOtherCharges || 0);
  const billNetPayable = Math.max(0, billSubtotal - Number(bDisc || 0) - Number(bTpaAmt || 0) - Number(bAdvance || 0));

  return (
    <AppShell title="Lab, TPA & IPD Billing" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Lab / Diagnostics, Insurance & Discharge Billing"
          subtitle="Pathology orders, TPA/insurance directory, and consolidated final IPD bills (Room + Pharmacy + Lab + Doctor)"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant={tab === 'lab' ? 'primary' : 'secondary'} onClick={() => setTab('lab')}>
                <FlaskConical className="h-3.5 w-3.5" /> Lab &amp; Diagnostics
              </Button>
              <Button size="sm" variant={tab === 'billing' ? 'primary' : 'secondary'} onClick={() => setTab('billing')}>
                <Receipt className="h-3.5 w-3.5" /> IPD Discharge Bills
              </Button>
              <Button size="sm" variant={tab === 'insurance' ? 'primary' : 'secondary'} onClick={() => setTab('insurance')}>
                <ShieldCheck className="h-3.5 w-3.5" /> Insurance / TPA
              </Button>
            </div>
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        {tab === 'lab' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                { label: 'Ordered', val: ordersQuery.data?.summary.ordered ?? 0, tone: 'text-amber-600' },
                { label: 'Sample Collected', val: ordersQuery.data?.summary.sample_collected ?? 0, tone: 'text-sky-600' },
                { label: 'Completed', val: ordersQuery.data?.summary.completed ?? 0, tone: 'text-emerald-600' },
                { label: 'Abnormal Flag', val: ordersQuery.data?.summary.abnormal ?? 0, tone: 'text-rose-600' },
                { label: 'Lab Revenue', val: money(ordersQuery.data?.summary.revenue ?? 0), tone: 'text-teal-600' },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
                  <p className={`mt-1 text-2xl font-extrabold ${k.tone}`}>{k.val}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => { setTName(''); setTCode(''); setTPrice('300'); setTRange(''); setTUnit(''); setTestModal(true); }}>
                <Plus className="h-3.5 w-3.5" /> Add Lab Test
              </Button>
              <Button size="sm" onClick={() => { setOPatientId(''); setODoctorId(''); setOAdmissionId(''); setOTestId(''); setOrderModal(true); }}>
                <Plus className="h-3.5 w-3.5" /> Order Lab Test
              </Button>
            </div>

            <DataTable<HmsLabOrder>
              columns={[
                { header: 'Order #', cell: ({ row }) => <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{row.original.order_no}</span> },
                { header: 'Patient', cell: ({ row }) => <div><div className="font-semibold">{row.original.patient?.name}</div><div className="font-mono text-[11px] text-slate-500">{row.original.patient?.uhid}{row.original.admission ? ` · ${row.original.admission.admission_no}` : ''}</div></div> },
                { header: 'Test', cell: ({ row }) => <div><div className="font-semibold">{row.original.test?.name}</div><div className="text-[11px] text-slate-500">{row.original.test?.category}</div></div> },
                { header: 'Fee', cell: ({ row }) => money(row.original.price) },
                {
                  header: 'Result',
                  cell: ({ row }) =>
                    row.original.result_value ? (
                      <div className={`text-xs font-bold ${row.original.is_abnormal ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {row.original.result_value} {row.original.test?.unit ?? ''} {row.original.is_abnormal && '(!)'}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Pending</span>
                    ),
                },
                {
                  header: 'Status',
                  cell: ({ row }) => <Badge tone={row.original.status === 'completed' ? 'emerald' : row.original.status === 'sample_collected' ? 'sky' : row.original.status === 'cancelled' ? 'rose' : 'amber'}>{row.original.status.replace('_', ' ')}</Badge>,
                },
                {
                  header: 'Action',
                  id: 'lab_act',
                  cell: ({ row }) => (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const o = row.original;
                        setResOrder(o);
                        setRStatus((o.status === 'completed' ? 'completed' : 'completed') as 'completed');
                        setRVal(o.result_value ?? '');
                        setRNotes(o.result_notes ?? '');
                        setRAbnormal(Boolean(o.is_abnormal));
                      }}
                    >
                      Enter Result
                    </Button>
                  ),
                },
              ]}
              data={ordersQuery.data?.data ?? []}
              isLoading={ordersQuery.isLoading}
              search={search}
              onSearchChange={(v) => { setSearch(v); setPage(1); }}
              meta={ordersQuery.data?.meta}
              onPageChange={setPage}
              toolbarExtra={
                <select value={labStatus} onChange={(e) => { setLabStatus(e.target.value); setPage(1); }} className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950">
                  <option value="">All Status</option>
                  <option value="ordered">Ordered</option>
                  <option value="sample_collected">Sample Collected</option>
                  <option value="completed">Completed</option>
                </select>
              }
              emptyMessage="No lab orders placed yet."
            />

            {(testsQuery.data ?? []).length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Lab Test Catalog ({testsQuery.data?.length})</h4>
                <div className="flex flex-wrap gap-2">
                  {(testsQuery.data ?? []).map((t) => (
                    <div key={t.id} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950">
                      <span className="font-semibold">{t.name}</span>
                      <span className="text-teal-600 font-bold">{money(t.price)}</span>
                      <button type="button" onClick={() => delTestMut.mutate(t.id)} className="text-rose-500 hover:text-rose-700 cursor-pointer"><Trash2 className="h-3 w-3" /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'billing' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: 'Total IPD Billed', val: money(billsQuery.data?.summary.total_billed ?? 0), tone: 'text-slate-900 dark:text-white' },
                { label: 'TPA / Insurance Approved', val: money(billsQuery.data?.summary.tpa_approved ?? 0), tone: 'text-sky-600' },
                { label: 'Amount Collected', val: money(billsQuery.data?.summary.collected ?? 0), tone: 'text-emerald-600' },
                { label: 'Balance Due', val: money(billsQuery.data?.summary.pending_balance ?? 0), tone: 'text-rose-600' },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
                  <p className={`mt-1 text-2xl font-extrabold ${k.tone}`}>{k.val}</p>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <Button size="sm" onClick={() => { setBAdmId(''); setBRoomCharges('0'); setBPharmCharges('0'); setBLabCharges('0'); setBDocFees('0'); setBOtherCharges('0'); setBDisc('0'); setBTpaAmt('0'); setBAdvance('0'); setBPaid('0'); setBillModal(true); }}>
                <Plus className="h-3.5 w-3.5" /> Generate Consolidated IPD Bill
              </Button>
            </div>

            <DataTable<HmsDischargeBill>
              columns={[
                { header: 'Bill #', cell: ({ row }) => <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{row.original.bill_no}</span> },
                { header: 'Date', cell: ({ row }) => formatDateDMY(row.original.billed_at) },
                { header: 'Patient / IPD', cell: ({ row }) => <div><div className="font-semibold">{row.original.patient?.name}</div><div className="font-mono text-[11px] text-slate-500">{row.original.admission?.admission_no}</div></div> },
                { header: 'Room', cell: ({ row }) => money(row.original.room_charges) },
                { header: 'Pharmacy', cell: ({ row }) => money(row.original.pharmacy_charges) },
                { header: 'Lab', cell: ({ row }) => money(row.original.lab_charges) },
                { header: 'TPA Claim', cell: ({ row }) => row.original.tpa_approved_amount > 0 ? <span className="text-sky-600 font-semibold">{money(row.original.tpa_approved_amount)}</span> : '—' },
                { header: 'Total', cell: ({ row }) => <span className="font-bold">{money(row.original.subtotal)}</span> },
                { header: 'Status', cell: ({ row }) => <Badge tone={row.original.payment_status === 'paid' ? 'emerald' : row.original.payment_status === 'partial' ? 'amber' : 'rose'}>{row.original.payment_status}</Badge> },
                { header: 'Slip', id: 'bill_slip', cell: ({ row }) => <Button size="sm" variant="secondary" onClick={() => setViewBill(row.original)}><Printer className="h-3.5 w-3.5" /> Print</Button> },
              ]}
              data={billsQuery.data?.data ?? []}
              isLoading={billsQuery.isLoading}
              search={search}
              onSearchChange={(v) => { setSearch(v); setPage(1); }}
              meta={billsQuery.data?.meta}
              onPageChange={setPage}
              emptyMessage="No consolidated IPD discharge bills generated yet."
            />
          </div>
        )}

        {tab === 'insurance' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => { setIName(''); setICode(''); setIContact(''); setIPhone(''); setIEmail(''); setInsModal(true); }}>
                <Plus className="h-3.5 w-3.5" /> Add Insurance / TPA
              </Button>
            </div>
            <DataTable
              columns={[
                { header: 'Provider / TPA Name', cell: ({ row }) => <span className="font-semibold">{row.original.name}</span> },
                { header: 'Code', cell: ({ row }) => <span className="font-mono text-xs">{row.original.tpa_code || '—'}</span> },
                { header: 'Contact Person', cell: ({ row }) => row.original.contact_person || '—' },
                { header: 'Phone', cell: ({ row }) => row.original.phone || '—' },
                { header: 'Email', cell: ({ row }) => row.original.email || '—' },
                { header: 'Action', id: 'ins_del', cell: ({ row }) => <Button size="sm" variant="danger" onClick={() => delInsMut.mutate(row.original.id)}><Trash2 className="h-3.5 w-3.5" /></Button> },
              ]}
              data={insQuery.data ?? []}
              isLoading={insQuery.isLoading}
              emptyMessage="No insurance / TPA providers added yet."
            />
          </div>
        )}
      </div>

      {/* Add Lab Test Modal */}
      <Modal open={testModal} onClose={() => setTestModal(false)} title="Add Lab / Diagnostic Test">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); addTestMut.mutate(); }} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Test Name" required placeholder="e.g., Complete Blood Count (CBC)" value={tName} onChange={(e) => setTName(e.target.value)} />
            <Input label="Code" placeholder="CBC" value={tCode} onChange={(e) => setTCode(e.target.value)} />
            <Input label="Category" required value={tCat} onChange={(e) => setTCat(e.target.value)} />
            <Input label="Sample Type" value={tSample} onChange={(e) => setTSample(e.target.value)} />
            <Input label="Price" type="number" step="0.01" required value={tPrice} onChange={(e) => setTPrice(e.target.value)} />
            <Input label="Unit" placeholder="g/dL" value={tUnit} onChange={(e) => setTUnit(e.target.value)} />
          </div>
          <Input label="Normal Range" placeholder="e.g., 12.0 - 16.0" value={tRange} onChange={(e) => setTRange(e.target.value)} />
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setTestModal(false)}>Cancel</Button><Button type="submit" loading={addTestMut.isPending}>Save Test</Button></div>
        </form>
      </Modal>

      {/* Order Lab Test Modal */}
      <Modal open={orderModal} onClose={() => setOrderModal(false)} title="Order Lab / Diagnostic Test">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); addOrderMut.mutate(); }} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Patient *</label>
            <select required value={oPatientId} onChange={(e) => setOPatientId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
              <option value="">Select Patient</option>
              {(metaQuery.data?.patients ?? []).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Lab Test *</label>
            <select required value={oTestId} onChange={(e) => setOTestId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
              <option value="">Select Test</option>
              {(metaQuery.data?.tests ?? []).map((t) => <option key={t.id} value={t.id}>{t.name} ({money(t.price)})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Ordering Doctor</label>
              <select value={oDoctorId} onChange={(e) => setODoctorId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Optional</option>
                {(metaQuery.data?.doctors ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Link IPD Admission</label>
              <select value={oAdmissionId} onChange={(e) => setOAdmissionId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">OPD / Direct</option>
                {(metaQuery.data?.admissions ?? []).map((a) => <option key={a.id} value={a.id}>{a.admission_no} — {a.patient?.name}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOrderModal(false)}>Cancel</Button><Button type="submit" loading={addOrderMut.isPending}>Place Order</Button></div>
        </form>
      </Modal>

      {/* Lab Result Modal */}
      <Modal open={Boolean(resOrder)} onClose={() => setResOrder(null)} title={`Lab Result — ${resOrder?.order_no ?? ''}`} subtitle={resOrder?.test?.name}>
        {resOrder && (
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); saveResMut.mutate(); }} className="space-y-3">
            <select value={rStatus} onChange={(e) => setRStatus(e.target.value as 'completed')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
              <option value="ordered">Ordered</option>
              <option value="sample_collected">Sample Collected</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <Input label={`Result Value (${resOrder.test?.unit || 'value'}) — Normal: ${resOrder.test?.normal_range || '—'}`} value={rVal} onChange={(e) => setRVal(e.target.value)} />
            <label className="flex items-center gap-2 text-xs font-semibold text-rose-600 cursor-pointer">
              <input type="checkbox" checked={rAbnormal} onChange={(e) => setRAbnormal(e.target.checked)} className="h-4 w-4 accent-rose-600" />
              Flag as Abnormal / Critical Value
            </label>
            <Input label="Pathologist Notes" value={rNotes} onChange={(e) => setRNotes(e.target.value)} />
            <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setResOrder(null)}>Cancel</Button><Button type="submit" loading={saveResMut.isPending}>Save Result</Button></div>
          </form>
        )}
      </Modal>

      {/* Add Insurance / TPA Modal */}
      <Modal open={insModal} onClose={() => setInsModal(false)} title="Add Insurance / TPA Provider">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); addInsMut.mutate(); }} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="TPA / Insurer Name" required value={iName} onChange={(e) => setIName(e.target.value)} />
            <Input label="TPA Code" value={iCode} onChange={(e) => setICode(e.target.value)} />
            <Input label="Contact Person" value={iContact} onChange={(e) => setIContact(e.target.value)} />
            <Input label="Phone" value={iPhone} onChange={(e) => setIPhone(e.target.value)} />
          </div>
          <Input label="Email" type="email" value={iEmail} onChange={(e) => setIEmail(e.target.value)} />
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setInsModal(false)}>Cancel</Button><Button type="submit" loading={addInsMut.isPending}>Save Provider</Button></div>
        </form>
      </Modal>

      {/* Generate Consolidated Discharge Bill Modal */}
      <Modal open={billModal} onClose={() => setBillModal(false)} title="Generate Consolidated IPD Discharge Bill" maxWidth="xl">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); saveBillMut.mutate(); }} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Select IPD Admission (auto-pulls Room + Pharmacy + Lab + Advance) *</label>
            <select
              required
              value={bAdmId}
              onChange={(e) => { if (e.target.value) loadAdmissionPreview(Number(e.target.value)); }}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Select Admission...</option>
              {(metaQuery.data?.admissions ?? []).map((a) => (
                <option key={a.id} value={a.id}>{a.admission_no} — {a.patient?.name} ({a.ward?.name})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Input label="Room Days" type="number" min={1} value={bRoomDays} onChange={(e) => setBRoomDays(e.target.value)} />
            <Input label="Room / Bed Charges" type="number" step="0.01" value={bRoomCharges} onChange={(e) => setBRoomCharges(e.target.value)} />
            <Input label="Pharmacy (Net of Returns)" type="number" step="0.01" value={bPharmCharges} onChange={(e) => setBPharmCharges(e.target.value)} />
            <Input label="Lab / Diagnostics" type="number" step="0.01" value={bLabCharges} onChange={(e) => setBLabCharges(e.target.value)} />
            <Input label="Doctor / OT Fees" type="number" step="0.01" value={bDocFees} onChange={(e) => setBDocFees(e.target.value)} />
            <Input label="Other Charges" type="number" step="0.01" value={bOtherCharges} onChange={(e) => setBOtherCharges(e.target.value)} />
            <Input label="Discount" type="number" step="0.01" value={bDisc} onChange={(e) => setBDisc(e.target.value)} />
            <Input label="Advance Paid" type="number" step="0.01" value={bAdvance} onChange={(e) => setBAdvance(e.target.value)} />
            <Input label="TPA Approved Claim" type="number" step="0.01" value={bTpaAmt} onChange={(e) => setBTpaAmt(e.target.value)} />
            <Input label="TPA / Insurer" value={bTpaName} onChange={(e) => setBTpaName(e.target.value)} />
            <Input label="Claim / Policy No" value={bTpaClaim} onChange={(e) => setBTpaClaim(e.target.value)} />
            <Input label="Collected Now" type="number" step="0.01" value={bPaid} onChange={(e) => setBPaid(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-teal-50 px-4 py-3 text-sm font-bold text-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
            <span>Subtotal: {money(billSubtotal)}</span>
            <span className="text-lg">Net Patient Payable: {money(billNetPayable)}</span>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setBillModal(false)}>Cancel</Button><Button type="submit" loading={saveBillMut.isPending}>Generate Final Bill</Button></div>
        </form>
      </Modal>

      {/* Printable Consolidated Discharge Bill */}
      <Modal open={Boolean(viewBill)} onClose={() => setViewBill(null)} title={`Final Discharge Bill — ${viewBill?.bill_no ?? ''}`} maxWidth="lg">
        {viewBill && (
          <div className="space-y-4">
            <div className="print-area space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-900">
              <div className="flex items-start justify-between border-b border-slate-300 pb-3">
                <div>
                  <h3 className="text-base font-extrabold">CONSOLIDATED IPD DISCHARGE BILL</h3>
                  <p className="font-mono text-[11px] text-slate-500">Admission: {viewBill.admission?.admission_no}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-teal-700">{viewBill.bill_no}</p>
                  <p>{formatDateDMY(viewBill.billed_at)}</p>
                </div>
              </div>
              <div className="flex justify-between rounded bg-slate-50 px-3 py-2">
                <span><strong>Patient:</strong> {viewBill.patient?.name} ({viewBill.patient?.uhid})</span>
                <span><strong>Status:</strong> {viewBill.payment_status.toUpperCase()}</span>
              </div>
              <div className="space-y-1.5 border-t border-slate-200 pt-2">
                <div className="flex justify-between"><span>Room / Bed Charges ({viewBill.room_days} day(s))</span><strong>{money(viewBill.room_charges)}</strong></div>
                <div className="flex justify-between"><span>Pharmacy &amp; Ward Indents (net of returns)</span><strong>{money(viewBill.pharmacy_charges)}</strong></div>
                <div className="flex justify-between"><span>Lab &amp; Diagnostics</span><strong>{money(viewBill.lab_charges)}</strong></div>
                <div className="flex justify-between"><span>Doctor / Consultation Fees</span><strong>{money(viewBill.doctor_fees)}</strong></div>
                {viewBill.other_charges > 0 && <div className="flex justify-between"><span>Other Charges</span><strong>{money(viewBill.other_charges)}</strong></div>}
                <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold"><span>Gross Subtotal</span><span>{money(viewBill.subtotal)}</span></div>
                {viewBill.discount_amount > 0 && <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-{money(viewBill.discount_amount)}</span></div>}
                {viewBill.tpa_approved_amount > 0 && <div className="flex justify-between text-sky-700"><span>TPA Approved ({viewBill.tpa_provider} · {viewBill.tpa_claim_no})</span><span>-{money(viewBill.tpa_approved_amount)}</span></div>}
                {viewBill.advance_paid > 0 && <div className="flex justify-between"><span>Advance Deposit Adjusted</span><span>-{money(viewBill.advance_paid)}</span></div>}
                <div className="flex justify-between border-t border-slate-300 pt-1.5 text-sm font-extrabold"><span>Net Payable</span><span>{money(viewBill.net_payable)}</span></div>
                <div className="flex justify-between"><span>Paid</span><span>{money(viewBill.paid_amount)}</span></div>
                <div className="flex justify-between text-rose-600 font-bold"><span>Balance Due</span><span>{money(viewBill.balance_due)}</span></div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Bill</Button>
              <Button onClick={() => setViewBill(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}

export function HmsLabBillingPage({ initialTab = 'lab' }: { initialTab?: Tab }) {
  const moduleKey =
    initialTab === 'lab'
      ? 'hms-lab'
      : initialTab === 'insurance'
      ? 'hms-insurance'
      : 'hms-billing';
  return (
    <HospitalModeGate moduleKey={moduleKey}>
      <HmsLabBillingInner initialTab={initialTab} />
    </HospitalModeGate>
  );
}
