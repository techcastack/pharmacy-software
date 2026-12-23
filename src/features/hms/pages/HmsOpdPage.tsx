import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Check, FileText, Play, Plus, Printer, ShoppingCart, Trash2, X } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  createHmsAppointment,
  createHmsPrescription,
  fetchHmsAppointments,
  fetchHmsOpdMeta,
  fetchHmsPrescriptions,
  fetchHmsRxPosPayload,
  hmsKeys,
  updateHmsAppointmentStatus,
  updateHmsVitals,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsAppointment, HmsPrescription } from '@/features/hms/types';
import { useAuth } from '@/features/auth/useAuth';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

type Tab = 'appointments' | 'prescriptions';

interface RxDraftLine {
  product_id: number | '';
  medicine_name: string;
  dosage: string;
  duration: string;
  qty: string;
  instructions: string;
}

function HmsOpdInner({ initialTab = 'appointments' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { money } = useSiteConfig();
  const tab = initialTab;
  const linkedDoctorId = user?.hms_doctor_id ?? null;

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [queueScope, setQueueScope] = useState<'mine' | 'all'>(() => (linkedDoctorId ? 'mine' : 'all'));
  const [doctorFilter, setDoctorFilter] = useState<number | ''>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Book appointment modal
  const [bookModal, setBookModal] = useState(false);
  const [bPatientId, setBPatientId] = useState<number | ''>('');
  const [bDoctorId, setBDoctorId] = useState<number | ''>('');
  const [bDate, setBDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bVisitType, setBVisitType] = useState<'new' | 'follow_up' | 'emergency'>('new');
  const [bFee, setBFee] = useState('0');
  const [bPaid, setBPaid] = useState(true);
  const [bComplaint, setBComplaint] = useState('');

  // Vitals modal
  const [vitalsTarget, setVitalsTarget] = useState<HmsAppointment | null>(null);
  const [vBp, setVBp] = useState('');
  const [vPulse, setVPulse] = useState('');
  const [vTemp, setVTemp] = useState('');
  const [vSpo2, setVSpo2] = useState('');
  const [vWeight, setVWeight] = useState('');
  const [vHeight, setVHeight] = useState('');
  const [vComplaint, setVComplaint] = useState('');

  // Write e-Rx modal
  const [rxModal, setRxModal] = useState(false);
  const [rxApptId, setRxApptId] = useState<number | null>(null);
  const [rxPatientId, setRxPatientId] = useState<number | ''>('');
  const [rxDoctorId, setRxDoctorId] = useState<number | ''>('');
  const [rxDiagnosis, setRxDiagnosis] = useState('');
  const [rxAdvice, setRxAdvice] = useState('');
  const [rxFollowUp, setRxFollowUp] = useState('');
  const [rxLines, setRxLines] = useState<RxDraftLine[]>([
    { product_id: '', medicine_name: '', dosage: '1-0-1', duration: '5 days', qty: '1', instructions: 'After food' },
  ]);

  // View / print Rx modal
  const [viewRx, setViewRx] = useState<HmsPrescription | null>(null);
  const [sendingRxId, setSendingRxId] = useState<number | null>(null);

  const metaQuery = useQuery({ queryKey: hmsKeys.opdMeta, queryFn: fetchHmsOpdMeta });
  const effectiveDoctorFilter = queueScope === 'mine' && linkedDoctorId ? linkedDoctorId : doctorFilter;
  const apptsQuery = useQuery({
    queryKey: hmsKeys.appointments({ date, doctor_id: effectiveDoctorFilter, status: statusFilter, search, scope: queueScope }),
    queryFn: () => fetchHmsAppointments({ date, doctor_id: effectiveDoctorFilter, status: statusFilter, search, scope: queueScope }),
    enabled: tab === 'appointments',
  });
  const rxQuery = useQuery({
    queryKey: hmsKeys.prescriptions({ page, search, status: statusFilter, scope: queueScope }),
    queryFn: () => fetchHmsPrescriptions({ page, search, status: statusFilter, scope: queueScope }),
    enabled: tab === 'prescriptions',
  });

  const bookMut = useMutation({
    mutationFn: () =>
      createHmsAppointment({
        patient_id: Number(bPatientId),
        doctor_id: Number(bDoctorId),
        appointment_date: bDate,
        visit_type: bVisitType,
        consultation_fee: Number(bFee || 0),
        payment_status: bPaid ? 'paid' : 'pending',
        chief_complaint: bComplaint.trim() || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setBookModal(false);
      qc.invalidateQueries({ queryKey: ['hms', 'appointments'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status, payment_status }: { id: number; status?: string; payment_status?: string }) =>
      updateHmsAppointmentStatus(id, { status, payment_status }),
    onSuccess: (res) => {
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['hms', 'appointments'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const vitalsMut = useMutation({
    mutationFn: () =>
      updateHmsVitals(vitalsTarget!.id, {
        chief_complaint: vComplaint.trim() || null,
        bp: vBp.trim() || null,
        pulse: vPulse.trim() || null,
        temp: vTemp.trim() || null,
        spo2: vSpo2.trim() || null,
        weight: vWeight.trim() || null,
        height: vHeight.trim() || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setVitalsTarget(null);
      qc.invalidateQueries({ queryKey: ['hms', 'appointments'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveRxMut = useMutation({
    mutationFn: () =>
      createHmsPrescription({
        appointment_id: rxApptId,
        patient_id: Number(rxPatientId),
        doctor_id: Number(rxDoctorId),
        diagnosis: rxDiagnosis.trim() || null,
        advice: rxAdvice.trim() || null,
        follow_up_date: rxFollowUp || null,
        complete_appointment: Boolean(rxApptId),
        items: rxLines
          .filter((l) => l.medicine_name.trim() !== '')
          .map((l) => ({
            product_id: l.product_id || null,
            medicine_name: l.medicine_name.trim(),
            dosage: l.dosage.trim() || null,
            duration: l.duration.trim() || null,
            qty: Math.max(1, Number(l.qty || 1)),
            instructions: l.instructions.trim() || null,
          })),
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setRxModal(false);
      qc.invalidateQueries({ queryKey: ['hms', 'prescriptions'] });
      qc.invalidateQueries({ queryKey: ['hms', 'appointments'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const openVitals = (a: HmsAppointment) => {
    setVitalsTarget(a);
    setVComplaint(a.chief_complaint ?? '');
    setVBp(a.vitals?.bp ?? '');
    setVPulse(a.vitals?.pulse ?? '');
    setVTemp(a.vitals?.temp ?? '');
    setVSpo2(a.vitals?.spo2 ?? '');
    setVWeight(a.vitals?.weight ?? '');
    setVHeight(a.vitals?.height ?? '');
  };

  const openWriteRx = (appt?: HmsAppointment) => {
    setRxApptId(appt?.id ?? null);
    setRxPatientId(appt?.patient_id ?? '');
    setRxDoctorId(appt?.doctor_id ?? linkedDoctorId ?? '');
    setRxDiagnosis(appt?.chief_complaint ?? '');
    setRxAdvice('');
    setRxFollowUp('');
    setRxLines([
      { product_id: '', medicine_name: '', dosage: '1-0-1', duration: '5 days', qty: '1', instructions: 'After food' },
    ]);
    setRxModal(true);
  };

  const handleSendToPos = async (rxId: number) => {
    setSendingRxId(rxId);
    try {
      const payload = await fetchHmsRxPosPayload(rxId);
      sessionStorage.setItem('medstack:hms:rx-draft', JSON.stringify(payload));
      navigate({ to: '/business/pos' });
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setSendingRxId(null);
    }
  };

  return (
    <AppShell title="OPD & e-Prescriptions" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title={tab === 'prescriptions' ? 'e-Prescriptions' : 'OPD Appointments & Token Queue'}
          subtitle={
            tab === 'prescriptions'
              ? 'Digital prescriptions with 1-click dispensing directly into Pharmacy Sale Bill'
              : 'Live doctor token queue, consultation fees, and patient vitals capture'
          }
          actions={
            tab === 'appointments' ? (
              <Button
                onClick={() => {
                  setBPatientId('');
                  setBDoctorId('');
                  setBDate(date);
                  setBVisitType('new');
                  setBFee('0');
                  setBPaid(true);
                  setBComplaint('');
                  setBookModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Book OPD Token
              </Button>
            ) : (
              <Button onClick={() => openWriteRx()}>
                <Plus className="h-4 w-4" />
                New e-Prescription
              </Button>
            )
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        {tab === 'appointments' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                { label: 'Total Tokens', val: apptsQuery.data?.summary.total ?? 0, tone: 'text-slate-900 dark:text-white' },
                { label: 'Waiting', val: apptsQuery.data?.summary.waiting ?? 0, tone: 'text-amber-600' },
                { label: 'In Consultation', val: apptsQuery.data?.summary.in_consultation ?? 0, tone: 'text-sky-600' },
                { label: 'Completed', val: apptsQuery.data?.summary.completed ?? 0, tone: 'text-emerald-600' },
                { label: 'OPD Fees Paid', val: money(apptsQuery.data?.summary.fees_collected ?? 0), tone: 'text-teal-600' },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{kpi.label}</p>
                  <p className={`mt-1 text-2xl font-extrabold ${kpi.tone}`}>{kpi.val}</p>
                </div>
              ))}
            </div>

            <DataTable<HmsAppointment>
              columns={[
                {
                  header: 'Token',
                  cell: ({ row }) => (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-sm font-extrabold text-white">
                      {row.original.token_no}
                    </span>
                  ),
                },
                {
                  header: 'Patient',
                  cell: ({ row }) => (
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {row.original.patient?.name ?? '—'}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {row.original.patient?.uhid} · {row.original.patient?.gender}/{row.original.patient?.age ?? '—'}y
                      </div>
                    </div>
                  ),
                },
                {
                  header: 'Doctor',
                  cell: ({ row }) => (
                    <div>
                      <div className="font-semibold">{row.original.doctor?.name ?? '—'}</div>
                      <div className="text-[11px] text-slate-500">{row.original.department?.name ?? ''}</div>
                    </div>
                  ),
                },
                {
                  header: 'Vitals / Complaint',
                  cell: ({ row }) => {
                    const v = row.original.vitals;
                    return (
                      <div className="text-xs">
                        {row.original.chief_complaint && <div className="font-medium">{row.original.chief_complaint}</div>}
                        {v ? (
                          <div className="text-[11px] text-teal-700 dark:text-teal-400">
                            {[v.bp && `BP ${v.bp}`, v.pulse && `PR ${v.pulse}`, v.temp && `${v.temp}°F`, v.spo2 && `SpO₂ ${v.spo2}%`]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">No vitals</span>
                        )}
                      </div>
                    );
                  },
                },
                {
                  header: 'Fee',
                  cell: ({ row }) => (
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold">{money(row.original.consultation_fee)}</div>
                      <button
                        type="button"
                        onClick={() =>
                          statusMut.mutate({
                            id: row.original.id,
                            payment_status: row.original.payment_status === 'paid' ? 'pending' : 'paid',
                          })
                        }
                        className="cursor-pointer"
                      >
                        <Badge tone={row.original.payment_status === 'paid' ? 'emerald' : 'amber'}>
                          {row.original.payment_status}
                        </Badge>
                      </button>
                    </div>
                  ),
                },
                {
                  header: 'Status',
                  cell: ({ row }) => {
                    const s = row.original.status;
                    return (
                      <Badge tone={s === 'completed' ? 'emerald' : s === 'in_consultation' ? 'sky' : s === 'cancelled' ? 'rose' : 'amber'}>
                        {s.replace('_', ' ')}
                      </Badge>
                    );
                  },
                },
                {
                  header: 'Actions',
                  id: 'appt_actions',
                  cell: ({ row }) => {
                    const a = row.original;
                    return (
                      <div className="flex flex-wrap gap-1.5">
                        <Button size="sm" variant="secondary" title="Record Vitals" onClick={() => openVitals(a)}>
                          <Activity className="h-3.5 w-3.5" />
                        </Button>
                        {a.status === 'waiting' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            title="Call In for Consultation"
                            onClick={() => statusMut.mutate({ id: a.id, status: 'in_consultation' })}
                          >
                            <Play className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {a.status !== 'cancelled' && (
                          <Button size="sm" title="Write e-Prescription" onClick={() => openWriteRx(a)}>
                            <FileText className="h-3.5 w-3.5" />
                            e-Rx
                          </Button>
                        )}
                        {a.status !== 'completed' && a.status !== 'cancelled' && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              title="Mark Completed"
                              onClick={() => statusMut.mutate({ id: a.id, status: 'completed' })}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              title="Cancel Token"
                              onClick={() => statusMut.mutate({ id: a.id, status: 'cancelled' })}
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    );
                  },
                },
              ]}
              data={apptsQuery.data?.data ?? []}
              isLoading={apptsQuery.isLoading}
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search patient name, UHID, phone..."
              toolbarExtra={
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {linkedDoctorId && (
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => setQueueScope('mine')}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                          queueScope === 'mine' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        My Queue
                      </button>
                      <button
                        type="button"
                        onClick={() => setQueueScope('all')}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                          queueScope === 'all' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        All Doctors
                      </button>
                    </div>
                  )}
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  {queueScope === 'all' && (
                    <select
                      value={doctorFilter}
                      onChange={(e) => setDoctorFilter(e.target.value ? Number(e.target.value) : '')}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="">All Doctors</option>
                      {(metaQuery.data?.doctors ?? []).map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  )}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="">All Status</option>
                    <option value="waiting">Waiting</option>
                    <option value="in_consultation">In Consultation</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              }
              emptyMessage="No OPD appointments for this date. Click Book OPD Token to issue the first token."
            />
          </div>
        )}

        {tab === 'prescriptions' && (
          <DataTable<HmsPrescription>
            columns={[
              { header: 'Rx No', cell: ({ row }) => <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{row.original.rx_no}</span> },
              { header: 'Date', cell: ({ row }) => formatDateDMY(row.original.created_at ?? '') },
              {
                header: 'Patient',
                cell: ({ row }) => (
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{row.original.patient?.name ?? '—'}</div>
                    <div className="font-mono text-[11px] text-slate-500">{row.original.patient?.uhid}</div>
                  </div>
                ),
              },
              { header: 'Doctor', cell: ({ row }) => row.original.doctor?.name ?? '—' },
              { header: 'Diagnosis', cell: ({ row }) => row.original.diagnosis || '—' },
              {
                header: 'Medicines',
                cell: ({ row }) => (
                  <div className="text-xs">
                    {row.original.items.slice(0, 2).map((it, i) => (
                      <div key={i}>{it.medicine_name} <span className="text-slate-500">× {it.qty}</span></div>
                    ))}
                    {row.original.items.length > 2 && (
                      <span className="text-[11px] text-slate-400">+{row.original.items.length - 2} more</span>
                    )}
                  </div>
                ),
              },
              {
                header: 'Status',
                cell: ({ row }) => (
                  <div className="space-y-0.5">
                    <Badge tone={row.original.status === 'dispensed' ? 'emerald' : 'amber'}>
                      {row.original.status}
                    </Badge>
                    {row.original.dispensed_sale && (
                      <div className="text-[10px] font-mono text-slate-500">{row.original.dispensed_sale.invoiceNumber}</div>
                    )}
                  </div>
                ),
              },
              {
                header: 'Actions',
                id: 'rx_actions',
                cell: ({ row }) => (
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => setViewRx(row.original)}>
                      <Printer className="h-3.5 w-3.5" />
                      Slip
                    </Button>
                    {row.original.status !== 'dispensed' && (
                      <Button
                        size="sm"
                        loading={sendingRxId === row.original.id}
                        onClick={() => handleSendToPos(row.original.id)}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Send to Sale Bill
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
            data={rxQuery.data?.data ?? []}
            isLoading={rxQuery.isLoading}
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            searchPlaceholder="Search Rx #, patient, UHID, doctor..."
            meta={rxQuery.data?.meta}
            onPageChange={setPage}
            toolbarExtra={
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {linkedDoctorId && (
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => { setQueueScope('mine'); setPage(1); }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        queueScope === 'mine' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      My Patients
                    </button>
                    <button
                      type="button"
                      onClick={() => { setQueueScope('all'); setPage(1); }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        queueScope === 'all' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      All Doctors
                    </button>
                  </div>
                )}
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">All Status</option>
                  <option value="active">Active (Pending Dispense)</option>
                  <option value="dispensed">Dispensed</option>
                </select>
              </div>
            }
            emptyMessage="No e-Prescriptions written yet."
          />
        )}
      </div>

      {/* Book Appointment Modal */}
      <Modal open={bookModal} onClose={() => setBookModal(false)} title="Book OPD Appointment & Token" maxWidth="lg">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); bookMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Patient *</label>
              <select required value={bPatientId} onChange={(e) => setBPatientId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Select Patient</option>
                {(metaQuery.data?.patients ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Doctor *</label>
              <select
                required
                value={bDoctorId}
                onChange={(e) => {
                  const id = e.target.value ? Number(e.target.value) : '';
                  setBDoctorId(id);
                  const doc = metaQuery.data?.doctors.find((d) => d.id === id);
                  if (doc) setBFee(String(doc.consultation_fee ?? 0));
                }}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">Select Doctor</option>
                {(metaQuery.data?.doctors ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.department?.name || d.specialization || 'OPD'})</option>
                ))}
              </select>
            </div>
            <Input label="Appointment Date" type="date" required value={bDate} onChange={(e) => setBDate(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Visit Type</label>
              <select value={bVisitType} onChange={(e) => setBVisitType(e.target.value as 'new' | 'follow_up' | 'emergency')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="new">New Consultation</option>
                <option value="follow_up">Follow-up</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>
            <Input label="Consultation Fee" type="number" step="0.01" min={0} value={bFee} onChange={(e) => setBFee(e.target.value)} />
            <label className="flex items-center gap-2 self-end rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 cursor-pointer">
              <input type="checkbox" checked={bPaid} onChange={(e) => setBPaid(e.target.checked)} className="h-4 w-4 accent-teal-600" />
              Mark Consultation Fee as Paid
            </label>
          </div>
          <Input label="Chief Complaint" placeholder="e.g., Fever & headache since 2 days" value={bComplaint} onChange={(e) => setBComplaint(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setBookModal(false)}>Cancel</Button>
            <Button type="submit" loading={bookMut.isPending}>Book &amp; Generate Token</Button>
          </div>
        </form>
      </Modal>

      {/* Vitals Modal */}
      <Modal open={Boolean(vitalsTarget)} onClose={() => setVitalsTarget(null)} title={`Record Vitals — ${vitalsTarget?.patient?.name ?? ''}`} subtitle={vitalsTarget ? `Token #${vitalsTarget.token_no} · ${vitalsTarget.patient?.uhid}` : undefined}>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); vitalsMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Input label="BP (mmHg)" placeholder="120/80" value={vBp} onChange={(e) => setVBp(e.target.value)} />
            <Input label="Pulse (bpm)" placeholder="78" value={vPulse} onChange={(e) => setVPulse(e.target.value)} />
            <Input label="Temp (°F)" placeholder="98.6" value={vTemp} onChange={(e) => setVTemp(e.target.value)} />
            <Input label="SpO₂ (%)" placeholder="99" value={vSpo2} onChange={(e) => setVSpo2(e.target.value)} />
            <Input label="Weight (kg)" placeholder="68" value={vWeight} onChange={(e) => setVWeight(e.target.value)} />
            <Input label="Height (cm)" placeholder="172" value={vHeight} onChange={(e) => setVHeight(e.target.value)} />
          </div>
          <Input label="Chief Complaint" value={vComplaint} onChange={(e) => setVComplaint(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setVitalsTarget(null)}>Cancel</Button>
            <Button type="submit" loading={vitalsMut.isPending}>Save Vitals</Button>
          </div>
        </form>
      </Modal>

      {/* Write e-Prescription Modal */}
      <Modal open={rxModal} onClose={() => setRxModal(false)} title="Write e-Prescription" maxWidth="2xl">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); saveRxMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Patient *</label>
              <select required value={rxPatientId} onChange={(e) => setRxPatientId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Select Patient</option>
                {(metaQuery.data?.patients ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Doctor *</label>
              <select required value={rxDoctorId} onChange={(e) => setRxDoctorId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Select Doctor</option>
                {(metaQuery.data?.doctors ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <Input label="Diagnosis" placeholder="e.g., Acute Viral Fever" value={rxDiagnosis} onChange={(e) => setRxDiagnosis(e.target.value)} />
            <Input label="Follow-Up Date" type="date" value={rxFollowUp} onChange={(e) => setRxFollowUp(e.target.value)} />
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Rx Medicines</h4>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setRxLines((prev) => [
                    ...prev,
                    { product_id: '', medicine_name: '', dosage: '1-0-1', duration: '5 days', qty: '1', instructions: 'After food' },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Medicine
              </Button>
            </div>
            <div className="space-y-2">
              {rxLines.map((line, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <select
                      value={line.product_id}
                      onChange={(e) => {
                        const id = e.target.value ? Number(e.target.value) : '';
                        const prod = metaQuery.data?.products.find((p) => p.id === id);
                        setRxLines((prev) =>
                          prev.map((l, i) =>
                            i === idx ? { ...l, product_id: id, medicine_name: prod ? prod.productName : l.medicine_name } : l,
                          ),
                        );
                      }}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="">Pick from Pharmacy Catalog (or type below)</option>
                      {(metaQuery.data?.products ?? []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.productName} {p.composition_salt ? `(${p.composition_salt})` : ''}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Medicine name"
                      value={line.medicine_name}
                      onChange={(e) => setRxLines((prev) => prev.map((l, i) => (i === idx ? { ...l, medicine_name: e.target.value } : l)))}
                      className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <input
                    placeholder="Dosage (1-0-1)"
                    value={line.dosage}
                    onChange={(e) => setRxLines((prev) => prev.map((l, i) => (i === idx ? { ...l, dosage: e.target.value } : l)))}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900 sm:col-span-2"
                  />
                  <input
                    placeholder="Duration"
                    value={line.duration}
                    onChange={(e) => setRxLines((prev) => prev.map((l, i) => (i === idx ? { ...l, duration: e.target.value } : l)))}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900 sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Qty"
                    value={line.qty}
                    onChange={(e) => setRxLines((prev) => prev.map((l, i) => (i === idx ? { ...l, qty: e.target.value } : l)))}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900 sm:col-span-1"
                  />
                  <input
                    placeholder="Notes"
                    value={line.instructions}
                    onChange={(e) => setRxLines((prev) => prev.map((l, i) => (i === idx ? { ...l, instructions: e.target.value } : l)))}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900 sm:col-span-2"
                  />
                  <button
                    type="button"
                    disabled={rxLines.length === 1}
                    onClick={() => setRxLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="flex h-9 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 sm:col-span-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <Input label="General Advice / Investigations" placeholder="e.g., Rest, hydration, CBC test" value={rxAdvice} onChange={(e) => setRxAdvice(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRxModal(false)}>Cancel</Button>
            <Button type="submit" loading={saveRxMut.isPending}>Save e-Prescription</Button>
          </div>
        </form>
      </Modal>

      {/* Printable e-Rx Slip Modal */}
      <Modal open={Boolean(viewRx)} onClose={() => setViewRx(null)} title={`Prescription ${viewRx?.rx_no ?? ''}`} maxWidth="lg">
        {viewRx && (
          <div className="space-y-4">
            <div className="print-area space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-900">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-extrabold">{viewRx.doctor?.name}</h3>
                  <p className="text-slate-600">{viewRx.doctor?.qualification || viewRx.doctor?.specialization}</p>
                  {viewRx.doctor?.reg_no && <p className="text-[11px] font-mono">Reg: {viewRx.doctor.reg_no}</p>}
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-teal-700">{viewRx.rx_no}</p>
                  <p className="text-slate-500">{formatDateDMY(viewRx.created_at ?? '')}</p>
                </div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                <span><strong>Patient:</strong> {viewRx.patient?.name} ({viewRx.patient?.uhid})</span>
                <span><strong>Age/Sex:</strong> {viewRx.patient?.age ?? '—'} / {viewRx.patient?.gender}</span>
              </div>
              {viewRx.diagnosis && <p><strong>Diagnosis:</strong> {viewRx.diagnosis}</p>}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[440px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-300 text-[11px] uppercase text-slate-600">
                      <th className="py-1.5">Medicine</th>
                      <th className="py-1.5">Dosage</th>
                      <th className="py-1.5">Duration</th>
                      <th className="py-1.5 text-center">Qty</th>
                      <th className="py-1.5">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewRx.items.map((it, i) => (
                      <tr key={i}>
                        <td className="py-1.5 font-semibold">{it.medicine_name}</td>
                        <td className="py-1.5">{it.dosage || '—'}</td>
                        <td className="py-1.5">{it.duration || '—'}</td>
                        <td className="py-1.5 text-center font-bold">{it.qty}</td>
                        <td className="py-1.5">{it.instructions || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {viewRx.advice && <p className="pt-1"><strong>Advice:</strong> {viewRx.advice}</p>}
              {viewRx.follow_up_date && <p><strong>Follow-up:</strong> {formatDateDMY(viewRx.follow_up_date)}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Rx</Button>
              {viewRx.status !== 'dispensed' && (
                <Button type="button" onClick={() => { setViewRx(null); handleSendToPos(viewRx.id); }}>
                  <ShoppingCart className="h-4 w-4" /> Send to Sale Bill
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}

export function HmsOpdPage({ initialTab = 'appointments' }: { initialTab?: Tab }) {
  const moduleKey = initialTab === 'prescriptions' ? 'hms-rx' : 'hms-opd';
  return (
    <HospitalModeGate moduleKey={moduleKey}>
      <HmsOpdInner initialTab={initialTab} />
    </HospitalModeGate>
  );
}
