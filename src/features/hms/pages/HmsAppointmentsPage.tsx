import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, MessageCircle, Phone, Plus, Printer, X } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  createHmsAppointment,
  fetchHmsAppointments,
  fetchHmsOpdMeta,
  hmsKeys,
  rescheduleHmsAppointment,
  updateHmsAppointmentStatus,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsAppointment } from '@/features/hms/types';
import { useAuth } from '@/features/auth/useAuth';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

function buildReminderLink(appt: HmsAppointment, hospitalName: string, mode: 'whatsapp' | 'sms' | 'call') {
  const rawPhone = (appt.patient?.phone ?? '').replace(/\D/g, '');
  if (!rawPhone) return null;
  if (mode === 'call') return `tel:${rawPhone}`;

  const intlPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
  const msg = `Hello ${appt.patient?.name ?? ''}, reminder from ${hospitalName}: your visit with Dr. ${appt.doctor?.name ?? ''} is booked for ${formatDateDMY(appt.appointment_date)} (Token #${appt.token_no}).`;
  if (mode === 'whatsapp') {
    return `https://wa.me/${intlPhone}?text=${encodeURIComponent(msg)}`;
  }
  return `sms:${rawPhone}?body=${encodeURIComponent(msg)}`;
}

function HmsAppointmentsInner() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { money } = useSiteConfig();
  const hospitalName = user?.business?.companyName || 'Hospital';

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [doctorFilter, setDoctorFilter] = useState<number | ''>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Book modal
  const [bookModal, setBookModal] = useState(false);
  const [bPatientId, setBPatientId] = useState<number | ''>('');
  const [bDoctorId, setBDoctorId] = useState<number | ''>('');
  const [bDate, setBDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bVisitType, setBVisitType] = useState<'new' | 'follow_up' | 'emergency'>('new');
  const [bFee, setBFee] = useState('0');
  const [bPaid, setBPaid] = useState(true);
  const [bComplaint, setBComplaint] = useState('');

  // Reschedule modal
  const [reschTarget, setReschTarget] = useState<HmsAppointment | null>(null);
  const [rDate, setRDate] = useState('');
  const [rDoctorId, setRDoctorId] = useState<number | ''>('');
  const [rNotes, setRNotes] = useState('');

  // Cancel modal
  const [cancelTarget, setCancelTarget] = useState<HmsAppointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Print token slip
  const [slipTarget, setSlipTarget] = useState<HmsAppointment | null>(null);

  const metaQuery = useQuery({ queryKey: hmsKeys.opdMeta, queryFn: fetchHmsOpdMeta });
  const apptsQuery = useQuery({
    queryKey: hmsKeys.appointments({ date, doctor_id: doctorFilter, status: statusFilter, search, scope: 'all' }),
    queryFn: () => fetchHmsAppointments({ date, doctor_id: doctorFilter, status: statusFilter, search, scope: 'all' }),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['hms', 'appointments'] });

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
      setDate(bDate);
      invalidate();
      if (res.data) setSlipTarget(res.data);
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const reschMut = useMutation({
    mutationFn: () =>
      rescheduleHmsAppointment(reschTarget!.id, {
        appointment_date: rDate,
        doctor_id: Number(rDoctorId),
        notes: rNotes.trim() || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setReschTarget(null);
      invalidate();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status, payment_status, cancel_reason }: { id: number; status?: string; payment_status?: string; cancel_reason?: string | null }) =>
      updateHmsAppointmentStatus(id, { status, payment_status, cancel_reason }),
    onSuccess: (res) => {
      setMsg(res.message);
      setCancelTarget(null);
      setCancelReason('');
      invalidate();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  return (
    <AppShell title="Book Appointment" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="Book Appointment"
          subtitle="Book new visits, change date/doctor, cancel with reason, and send reminders"
          actions={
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
              Book Visit
            </Button>
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: 'Total Visits', val: apptsQuery.data?.summary.total ?? 0, tone: 'text-slate-900 dark:text-white' },
            { label: 'Waiting', val: apptsQuery.data?.summary.waiting ?? 0, tone: 'text-amber-600' },
            { label: 'With Doctor', val: apptsQuery.data?.summary.in_consultation ?? 0, tone: 'text-sky-600' },
            { label: 'Done', val: apptsQuery.data?.summary.completed ?? 0, tone: 'text-emerald-600' },
            { label: 'Fees Paid', val: money(apptsQuery.data?.summary.fees_collected ?? 0), tone: 'text-teal-600' },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white">{k.label}</p>
              <p className={`mt-1 text-2xl font-extrabold ${k.tone}`}>{k.val}</p>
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
                  <div className="font-semibold text-slate-900 dark:text-white">{row.original.patient?.name ?? '—'}</div>
                  <div className="text-[11px] text-slate-500">
                    {row.original.patient?.uhid} · {row.original.patient?.phone || 'No phone'}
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
              header: 'Visit Type / Problem',
              cell: ({ row }) => (
                <div className="text-xs">
                  <div className="font-semibold capitalize">{row.original.visit_type.replace('_', ' ')}</div>
                  <div className="text-[11px] text-slate-500">
                    {row.original.cancel_reason ? `Cancelled: ${row.original.cancel_reason}` : row.original.chief_complaint || '—'}
                  </div>
                </div>
              ),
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
                      {row.original.payment_status === 'paid' ? 'Paid' : 'Pending'}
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
                    {s === 'in_consultation' ? 'With Doctor' : s === 'completed' ? 'Done' : s === 'cancelled' ? 'Cancelled' : 'Waiting'}
                  </Badge>
                );
              },
            },
            {
              header: 'Remind',
              id: 'remind_actions',
              cell: ({ row }) => {
                const wa = buildReminderLink(row.original, hospitalName, 'whatsapp');
                const tel = buildReminderLink(row.original, hospitalName, 'call');
                if (!wa || !tel) return <span className="text-[11px] text-slate-400">No phone</span>;
                return (
                  <div className="flex items-center gap-1.5">
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
                      title="Send WhatsApp Reminder"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={tel}
                      title="Call Patient"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-300"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  </div>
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
                    <Button size="sm" variant="secondary" title="Print Token Slip" onClick={() => setSlipTarget(a)}>
                      <Printer className="h-3.5 w-3.5" />
                    </Button>
                    {a.status !== 'completed' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        title="Change Date / Doctor"
                        onClick={() => {
                          setReschTarget(a);
                          setRDate(a.appointment_date.slice(0, 10));
                          setRDoctorId(a.doctor_id);
                          setRNotes(a.notes ?? '');
                        }}
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Change
                      </Button>
                    )}
                    {a.status !== 'completed' && a.status !== 'cancelled' && (
                      <Button
                        size="sm"
                        variant="danger"
                        title="Cancel Visit"
                        onClick={() => {
                          setCancelTarget(a);
                          setCancelReason('');
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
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
          searchPlaceholder="Search patient, UHID, phone..."
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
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
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">All Status</option>
                <option value="waiting">Waiting</option>
                <option value="in_consultation">With Doctor</option>
                <option value="completed">Done</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          }
          emptyMessage="No visits booked for this date. Click Book Visit to add one."
        />
      </div>

      {/* Book Visit Modal */}
      <Modal open={bookModal} onClose={() => setBookModal(false)} title="Book New Visit" maxWidth="lg">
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
            <Input label="Visit Date" type="date" required value={bDate} onChange={(e) => setBDate(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Visit Type</label>
              <select value={bVisitType} onChange={(e) => setBVisitType(e.target.value as 'new' | 'follow_up' | 'emergency')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="new">New Visit</option>
                <option value="follow_up">Follow-up Visit</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>
            <Input label="Doctor Fee" type="number" step="0.01" min={0} value={bFee} onChange={(e) => setBFee(e.target.value)} />
            <label className="flex items-center gap-2 self-end rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 cursor-pointer">
              <input type="checkbox" checked={bPaid} onChange={(e) => setBPaid(e.target.checked)} className="h-4 w-4 accent-teal-600" />
              Fee Collected (Paid)
            </label>
          </div>
          <Input label="Problem / Reason (Optional)" placeholder="e.g., Fever, BP checkup" value={bComplaint} onChange={(e) => setBComplaint(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setBookModal(false)}>Cancel</Button>
            <Button type="submit" loading={bookMut.isPending}>Book &amp; Print Token</Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal open={Boolean(reschTarget)} onClose={() => setReschTarget(null)} title="Change Date / Doctor" subtitle={reschTarget ? `${reschTarget.patient?.name} (${reschTarget.patient?.uhid})` : undefined}>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); reschMut.mutate(); }} className="space-y-4">
          <Input label="New Date" type="date" required value={rDate} onChange={(e) => setRDate(e.target.value)} />
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Doctor *</label>
            <select required value={rDoctorId} onChange={(e) => setRDoctorId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
              <option value="">Select Doctor</option>
              {(metaQuery.data?.doctors ?? []).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <Input label="Note (Optional)" placeholder="Reason for change" value={rNotes} onChange={(e) => setRNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setReschTarget(null)}>Close</Button>
            <Button type="submit" loading={reschMut.isPending}>Save New Date</Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal open={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} title="Cancel Visit" subtitle={cancelTarget ? `Token #${cancelTarget.token_no} · ${cancelTarget.patient?.name}` : undefined} maxWidth="sm">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!cancelTarget) return;
            statusMut.mutate({ id: cancelTarget.id, status: 'cancelled', cancel_reason: cancelReason.trim() || null });
          }}
          className="space-y-4"
        >
          <Input label="Why cancelling? (Optional)" placeholder="e.g., Patient did not come, asked to cancel" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCancelTarget(null)}>Keep Visit</Button>
            <Button type="submit" variant="danger" loading={statusMut.isPending}>Cancel Visit</Button>
          </div>
        </form>
      </Modal>

      {/* Print Token Slip Modal */}
      <Modal open={Boolean(slipTarget)} onClose={() => setSlipTarget(null)} title={`Token Slip #${slipTarget?.token_no ?? ''}`} maxWidth="sm">
        {slipTarget && (
          <div className="space-y-4">
            <div className="print-area space-y-2 rounded-xl border-2 border-dashed border-slate-300 bg-white p-5 text-sm text-slate-900">
              <div className="border-b border-slate-200 pb-2 text-center">
                <p className="text-base font-extrabold uppercase">{hospitalName}</p>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">OPD Token Slip</p>
              </div>
              <div className="py-2 text-center">
                <p className="text-[11px] font-semibold uppercase text-slate-500">Token Number</p>
                <p className="text-4xl font-black text-teal-700">#{slipTarget.token_no}</p>
              </div>
              <div className="flex justify-between text-xs"><span className="text-slate-500">Date:</span><span className="font-semibold">{formatDateDMY(slipTarget.appointment_date)}</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-500">Patient:</span><span className="font-bold">{slipTarget.patient?.name}</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-500">UHID:</span><span className="font-mono">{slipTarget.patient?.uhid}</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-500">Doctor:</span><span className="font-semibold">{slipTarget.doctor?.name}</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-500">Fee:</span><span className="font-bold">{money(slipTarget.consultation_fee)} ({slipTarget.payment_status === 'paid' ? 'Paid' : 'Pending'})</span></div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setSlipTarget(null)}>Close</Button>
              <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Slip</Button>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}

export function HmsAppointmentsPage() {
  return (
    <HospitalModeGate moduleKey={['hms-opd', 'hms-patients']}>
      <HmsAppointmentsInner />
    </HospitalModeGate>
  );
}
