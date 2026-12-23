import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, BedDouble, ChevronDown, ClipboardCheck, ClipboardList, LogOut, Plus, Trash2, Wrench } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  admitHmsPatient,
  createHmsNursingNote,
  createHmsWard,
  deleteHmsWard,
  dischargeHmsAdmission,
  fetchHmsAdmissions,
  fetchHmsIpdBoard,
  fetchHmsNursingNotes,
  hmsKeys,
  toggleHmsBedStatus,
  transferHmsAdmission,
  updateHmsAdmissionChecklist,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsBed, HmsIpdAdmission } from '@/features/hms/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

type Tab = 'board' | 'admissions';

function daysStayed(admittedAt: string, dischargedAt?: string | null) {
  const start = new Date(admittedAt).getTime();
  const end = dischargedAt ? new Date(dischargedAt).getTime() : Date.now();
  return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
}

function HmsIpdInner({ initialTab = 'board' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [admStatus, setAdmStatus] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Add Ward modal
  const [wardModal, setWardModal] = useState(false);
  const [wName, setWName] = useState('');
  const [wType, setWType] = useState('General');
  const [wTypeOpen, setWTypeOpen] = useState(false);
  const [wFloor, setWFloor] = useState('');
  const [wRate, setWRate] = useState('1500');
  const [wPrefix, setWPrefix] = useState('GEN');
  const [wBeds, setWBeds] = useState('6');

  // Admit modal
  const [admitBed, setAdmitBed] = useState<HmsBed | null>(null);
  const [aPatientId, setAPatientId] = useState<number | ''>('');
  const [aDoctorId, setADoctorId] = useState<number | ''>('');
  const [aReason, setAReason] = useState('');
  const [aDiag, setADiag] = useState('');
  const [aAdvance, setAAdvance] = useState('0');
  const [aChecklist, setAChecklist] = useState({
    id_proof: false,
    consent_signed: false,
    attendant_phone: false,
    advance_paid: false,
  });
  const [aInsStatus, setAInsStatus] = useState<'none' | 'pending' | 'verified' | 'rejected'>('none');

  // Selected admission actions (notes, checklist, transfer, discharge)
  const [activeAdm, setActiveAdm] = useState<HmsIpdAdmission | null>(null);
  const [editChecklist, setEditChecklist] = useState({
    id_proof: false,
    consent_signed: false,
    attendant_phone: false,
    advance_paid: false,
  });
  const [editInsStatus, setEditInsStatus] = useState<'none' | 'pending' | 'verified' | 'rejected'>('none');
  const [transferBedId, setTransferBedId] = useState<number | ''>('');
  const [transferReason, setTransferReason] = useState('');
  const [dischargeSummary, setDischargeSummary] = useState('');
  const [noteType, setNoteType] = useState<'vital' | 'progress' | 'medication' | 'round'>('progress');
  const [noteText, setNoteText] = useState('');
  const [nBp, setNBp] = useState('');
  const [nPulse, setNPulse] = useState('');
  const [nTemp, setNTemp] = useState('');
  const [nSpo2, setNSpo2] = useState('');
  const [admPanel, setAdmPanel] = useState<'notes' | 'checklist' | 'transfer' | 'discharge'>('notes');

  const boardQuery = useQuery({ queryKey: hmsKeys.ipdBoard, queryFn: fetchHmsIpdBoard });
  const admissionsQuery = useQuery({
    queryKey: hmsKeys.admissions({ page, search, status: admStatus }),
    queryFn: () => fetchHmsAdmissions({ page, search, status: admStatus }),
    enabled: tab === 'admissions',
  });
  const notesQuery = useQuery({
    queryKey: hmsKeys.admissionNotes(activeAdm?.id ?? 0),
    queryFn: () => fetchHmsNursingNotes(activeAdm!.id),
    enabled: Boolean(activeAdm),
  });

  const wardTypeOptions = useMemo(() => {
    const base = ['General', 'Semi-Private', 'Private', 'ICU', 'NICU', 'Emergency'];
    const seen = new Set(base.map((t) => t.toLowerCase()));
    const result = [...base];
    for (const w of boardQuery.data?.wards ?? []) {
      const t = (w.ward_type ?? '').trim();
      if (t && !seen.has(t.toLowerCase())) {
        seen.add(t.toLowerCase());
        result.push(t);
      }
    }
    return result;
  }, [boardQuery.data?.wards]);

  const filteredWardTypes = useMemo(() => {
    const q = wType.trim().toLowerCase();
    if (!q) return wardTypeOptions;
    return wardTypeOptions.filter((t) => t.toLowerCase().includes(q));
  }, [wardTypeOptions, wType]);

  const hasExactWardType = wardTypeOptions.some(
    (t) => t.toLowerCase() === wType.trim().toLowerCase(),
  );

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['hms', 'ipd'] });
    qc.invalidateQueries({ queryKey: ['hms', 'admissions'] });
  };

  const wardMut = useMutation({
    mutationFn: () =>
      createHmsWard({
        name: wName,
        ward_type: wType,
        floor: wFloor || null,
        daily_rate: Number(wRate || 0),
        bed_prefix: wPrefix || undefined,
        bed_count: Number(wBeds || 0),
      }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setWardModal(false); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const delWardMut = useMutation({
    mutationFn: deleteHmsWard,
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const bedToggleMut = useMutation({
    mutationFn: toggleHmsBedStatus,
    onSuccess: (res) => { setMsg(res.message); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const admitMut = useMutation({
    mutationFn: () =>
      admitHmsPatient({
        patient_id: Number(aPatientId),
        doctor_id: Number(aDoctorId),
        bed_id: admitBed!.id,
        admission_reason: aReason || null,
        diagnosis: aDiag || null,
        advance_amount: Number(aAdvance || 0),
        checklist_json: aChecklist,
        insurance_status: aInsStatus,
      }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setAdmitBed(null); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const checklistMut = useMutation({
    mutationFn: () =>
      updateHmsAdmissionChecklist(activeAdm!.id, {
        checklist_json: editChecklist,
        insurance_status: editInsStatus,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setActiveAdm((prev) =>
        prev ? { ...prev, checklist_json: editChecklist, insurance_status: editInsStatus } : prev,
      );
      invalidate();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const transferMut = useMutation({
    mutationFn: () => transferHmsAdmission(activeAdm!.id, { new_bed_id: Number(transferBedId), reason: transferReason || undefined }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setActiveAdm(null); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const dischargeMut = useMutation({
    mutationFn: () => dischargeHmsAdmission(activeAdm!.id, { discharge_summary: dischargeSummary || undefined }),
    onSuccess: (res) => { setErr(null); setMsg(res.message); setActiveAdm(null); invalidate(); },
    onError: (e) => setErr(extractApiError(e)),
  });

  const noteMut = useMutation({
    mutationFn: () =>
      createHmsNursingNote(activeAdm!.id, {
        note_type: noteType,
        note: noteText,
        bp: nBp || undefined,
        pulse: nPulse || undefined,
        temp: nTemp || undefined,
        spo2: nSpo2 || undefined,
      }),
    onSuccess: (res) => {
      setErr(null); setMsg(res.message); setNoteText(''); setNBp(''); setNPulse(''); setNTemp(''); setNSpo2('');
      qc.invalidateQueries({ queryKey: hmsKeys.admissionNotes(activeAdm!.id) });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const availableBedsList = (boardQuery.data?.wards ?? []).flatMap((w) =>
    w.beds.filter((b) => b.status === 'available').map((b) => ({ ...b, wardName: w.name })),
  );

  return (
    <AppShell title="IPD & Beds Board" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title="IPD Wards, Beds Board & Admissions"
          subtitle="Live bed occupancy, admissions, transfers, discharges, and nursing notes"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant={tab === 'board' ? 'primary' : 'secondary'} size="sm" onClick={() => setTab('board')}>
                Beds Board
              </Button>
              <Button variant={tab === 'admissions' ? 'primary' : 'secondary'} size="sm" onClick={() => setTab('admissions')}>
                Admissions Register
              </Button>
              <Button
                size="sm"
                onClick={() => { setWName(''); setWFloor(''); setWRate('1500'); setWPrefix('GEN'); setWBeds('6'); setWardModal(true); }}
              >
                <Plus className="h-4 w-4" />
                Add Ward
              </Button>
            </div>
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: 'Total Beds', val: boardQuery.data?.summary.total_beds ?? 0, tone: 'text-slate-900 dark:text-white' },
            { label: 'Available', val: boardQuery.data?.summary.available_beds ?? 0, tone: 'text-emerald-600' },
            { label: 'Occupied', val: boardQuery.data?.summary.occupied_beds ?? 0, tone: 'text-rose-600' },
            { label: 'Maintenance', val: boardQuery.data?.summary.maintenance_beds ?? 0, tone: 'text-amber-600' },
            { label: 'Occupancy', val: `${boardQuery.data?.summary.occupancy_pct ?? 0}%`, tone: 'text-teal-600' },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
              <p className={`mt-1 text-2xl font-extrabold ${k.tone}`}>{k.val}</p>
            </div>
          ))}
        </div>

        {tab === 'board' && (
          <div className="space-y-4">
            {(boardQuery.data?.wards ?? []).length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                No wards created yet. Click <strong>Add Ward</strong> to create your first ward and auto-generate beds.
              </div>
            ) : (
              (boardQuery.data?.wards ?? []).map((ward) => (
                <section key={ward.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">{ward.name}</h3>
                        <Badge tone="teal">{ward.ward_type}</Badge>
                        {ward.floor && <span className="text-xs text-slate-500">{ward.floor}</span>}
                      </div>
                      <p className="text-xs text-slate-500">
                        Daily Tariff: <strong className="text-slate-700 dark:text-slate-300">{money(ward.daily_rate)}/day</strong>
                        {' · '}{ward.beds.filter((b) => b.status === 'available').length} / {ward.beds.length} free
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => { if (window.confirm(`Delete ward "${ward.name}"?`)) delWardMut.mutate(ward.id); }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {ward.beds.map((bed) => {
                      const adm = bed.current_admission;
                      const isOcc = bed.status === 'occupied';
                      const isMaint = bed.status === 'maintenance';
                      return (
                        <div
                          key={bed.id}
                          onClick={() => {
                            if (isOcc && adm) {
                              setActiveAdm(adm);
                              setEditChecklist({
                                id_proof: Boolean(adm.checklist_json?.id_proof),
                                consent_signed: Boolean(adm.checklist_json?.consent_signed),
                                attendant_phone: Boolean(adm.checklist_json?.attendant_phone),
                                advance_paid: Boolean(adm.checklist_json?.advance_paid),
                              });
                              setEditInsStatus((adm.insurance_status as 'none' | 'pending' | 'verified' | 'rejected') || 'none');
                              setAdmPanel('notes');
                              setTransferBedId('');
                              setDischargeSummary('');
                            } else if (!isMaint) {
                              setAdmitBed(bed);
                              setAPatientId(''); setADoctorId(''); setAReason(''); setADiag(''); setAAdvance('0');
                              setAChecklist({ id_proof: false, consent_signed: false, attendant_phone: false, advance_paid: false });
                              setAInsStatus('none');
                            }
                          }}
                          className={`group relative rounded-xl border p-3 transition ${
                            isOcc
                              ? 'cursor-pointer border-rose-300 bg-rose-50/70 hover:shadow-md dark:border-rose-900 dark:bg-rose-950/30'
                              : isMaint
                              ? 'border-amber-300 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30'
                              : 'cursor-pointer border-emerald-300 bg-emerald-50/60 hover:border-teal-500 hover:shadow-md dark:border-emerald-900 dark:bg-emerald-950/25'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                              <BedDouble className="h-3.5 w-3.5" />
                              {bed.bed_no}
                            </span>
                            {!isOcc && (
                              <button
                                type="button"
                                title={isMaint ? 'Mark Available' : 'Mark Maintenance'}
                                onClick={(e) => { e.stopPropagation(); bedToggleMut.mutate(bed.id); }}
                                className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-800 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Wrench className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                          {isOcc && adm ? (
                            <div className="mt-2 space-y-0.5 text-[11px]">
                              <p className="truncate font-bold text-rose-800 dark:text-rose-200">{adm.patient?.name}</p>
                              <p className="truncate font-mono text-[10px] text-rose-600 dark:text-rose-300">
                                {adm.admission_no} · D{daysStayed(adm.admitted_at)}
                              </p>
                            </div>
                          ) : (
                            <p className={`mt-2 text-[11px] font-semibold ${isMaint ? 'text-amber-700' : 'text-emerald-700'}`}>
                              {isMaint ? 'Maintenance' : 'Available — Click to Admit'}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        )}

        {tab === 'admissions' && (
          <DataTable<HmsIpdAdmission>
            columns={[
              { header: 'IPD #', cell: ({ row }) => <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{row.original.admission_no}</span> },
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
              { header: 'Ward / Bed', cell: ({ row }) => `${row.original.ward?.name ?? '—'} (${row.original.bed?.bed_no ?? '—'})` },
              { header: 'Admitted', cell: ({ row }) => formatDateDMY(row.original.admitted_at) },
              { header: 'Days', cell: ({ row }) => <Badge tone="slate">{daysStayed(row.original.admitted_at, row.original.discharged_at)}d</Badge> },
              { header: 'Advance', cell: ({ row }) => money(row.original.advance_amount) },
              {
                header: 'Paperwork / Ins.',
                cell: ({ row }) => {
                  const c = row.original.checklist_json;
                  const done = [c?.id_proof, c?.consent_signed, c?.attendant_phone, c?.advance_paid].filter(Boolean).length;
                  const ins = row.original.insurance_status || 'none';
                  return (
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={done === 4 ? 'emerald' : done > 0 ? 'amber' : 'slate'}>{done}/4 Done</Badge>
                      {ins !== 'none' && (
                        <Badge tone={ins === 'verified' ? 'emerald' : ins === 'rejected' ? 'rose' : 'amber'}>
                          Ins: {ins}
                        </Badge>
                      )}
                    </div>
                  );
                },
              },
              { header: 'Status', cell: ({ row }) => <Badge tone={row.original.status === 'admitted' ? 'rose' : 'emerald'}>{row.original.status}</Badge> },
              {
                header: 'Action',
                id: 'adm_action',
                cell: ({ row }) => (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const adm = row.original;
                      setActiveAdm(adm);
                      setEditChecklist({
                        id_proof: Boolean(adm.checklist_json?.id_proof),
                        consent_signed: Boolean(adm.checklist_json?.consent_signed),
                        attendant_phone: Boolean(adm.checklist_json?.attendant_phone),
                        advance_paid: Boolean(adm.checklist_json?.advance_paid),
                      });
                      setEditInsStatus((adm.insurance_status as 'none' | 'pending' | 'verified' | 'rejected') || 'none');
                      setAdmPanel('notes');
                      setTransferBedId('');
                      setDischargeSummary('');
                    }}
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    Manage
                  </Button>
                ),
              },
            ]}
            data={admissionsQuery.data?.data ?? []}
            isLoading={admissionsQuery.isLoading}
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            searchPlaceholder="Search IPD #, patient, UHID, diagnosis..."
            meta={admissionsQuery.data?.meta}
            onPageChange={setPage}
            toolbarExtra={
              <select value={admStatus} onChange={(e) => { setAdmStatus(e.target.value); setPage(1); }} className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950">
                <option value="">All Status</option>
                <option value="admitted">Currently Admitted</option>
                <option value="discharged">Discharged</option>
              </select>
            }
            emptyMessage="No IPD admissions recorded yet."
          />
        )}
      </div>

      {/* Add Ward Modal */}
      <Modal open={wardModal} onClose={() => { setWardModal(false); setWTypeOpen(false); }} title="Add Ward & Auto-Generate Beds">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); wardMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Ward Name" required placeholder="e.g., General Ward A" value={wName} onChange={(e) => setWName(e.target.value)} />
            <div className="relative">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Ward Type</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={40}
                  placeholder="Select or type ward type..."
                  value={wType}
                  onFocus={() => setWTypeOpen(true)}
                  onBlur={() => setTimeout(() => setWTypeOpen(false), 150)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setWTypeOpen(false);
                  }}
                  onChange={(e) => {
                    setWType(e.target.value);
                    setWTypeOpen(true);
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-3 pr-9 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Toggle ward type options"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setWTypeOpen((prev) => !prev);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <ChevronDown className={`h-4 w-4 transition-transform ${wTypeOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
              {wTypeOpen && (
                <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  {filteredWardTypes.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setWType(t);
                        setWTypeOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition cursor-pointer ${
                        wType.trim().toLowerCase() === t.toLowerCase()
                          ? 'bg-teal-600 font-semibold text-white'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{t}</span>
                    </button>
                  ))}
                  {wType.trim() && !hasExactWardType && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setWType(wType.trim());
                        setWTypeOpen(false);
                      }}
                      className="flex w-full items-center gap-1.5 rounded-lg border-t border-slate-100 px-3 py-2 text-left text-xs font-semibold text-teal-700 hover:bg-teal-50 dark:border-slate-800 dark:text-teal-400 dark:hover:bg-teal-950/40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Use custom type: &ldquo;{wType.trim()}&rdquo;</span>
                    </button>
                  )}
                </div>
              )}
            </div>
            <Input label="Floor / Wing" placeholder="e.g., 2nd Floor" value={wFloor} onChange={(e) => setWFloor(e.target.value)} />
            <Input label="Daily Bed Rate" type="number" step="0.01" min={0} value={wRate} onChange={(e) => setWRate(e.target.value)} />
            <Input label="Bed Prefix" placeholder="GEN" value={wPrefix} onChange={(e) => setWPrefix(e.target.value)} />
            <Input label="Number of Beds" type="number" min={0} max={100} value={wBeds} onChange={(e) => setWBeds(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setWardModal(false)}>Cancel</Button>
            <Button type="submit" loading={wardMut.isPending}>Create Ward</Button>
          </div>
        </form>
      </Modal>

      {/* Admit Patient Modal */}
      <Modal open={Boolean(admitBed)} onClose={() => setAdmitBed(null)} title={`Admit Patient — Bed ${admitBed?.bed_no ?? ''}`}>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); admitMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Patient *</label>
              <select required value={aPatientId} onChange={(e) => setAPatientId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Select Patient</option>
                {(boardQuery.data?.patients ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Attending Doctor *</label>
              <select required value={aDoctorId} onChange={(e) => setADoctorId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Select Doctor</option>
                {(boardQuery.data?.doctors ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>
          <Input label="Admission Reason" value={aReason} onChange={(e) => setAReason(e.target.value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Provisional Diagnosis" value={aDiag} onChange={(e) => setADiag(e.target.value)} />
            <Input label="Advance Deposit" type="number" step="0.01" min={0} value={aAdvance} onChange={(e) => {
              const val = e.target.value;
              setAAdvance(val);
              if (Number(val) > 0) setAChecklist((p) => ({ ...p, advance_paid: true }));
            }} />
          </div>
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">Paperwork Checklist</p>
              <select
                value={aInsStatus}
                onChange={(e) => setAInsStatus(e.target.value as 'none' | 'pending' | 'verified' | 'rejected')}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="none">No Insurance (Self-Pay)</option>
                <option value="pending">Insurance: Pending Check</option>
                <option value="verified">Insurance: Verified</option>
                <option value="rejected">Insurance: Rejected</option>
              </select>
            </div>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              {([
                { key: 'id_proof', label: 'ID Proof Collected' },
                { key: 'consent_signed', label: 'Consent Form Signed' },
                { key: 'attendant_phone', label: 'Family Phone Saved' },
                { key: 'advance_paid', label: 'Advance Deposit Paid' },
              ] as const).map((item) => (
                <label key={item.key} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aChecklist[item.key]}
                    onChange={(e) => setAChecklist((p) => ({ ...p, [item.key]: e.target.checked }))}
                    className="h-4 w-4 accent-teal-600"
                  />
                  <span className="font-medium">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAdmitBed(null)}>Cancel</Button>
            <Button type="submit" loading={admitMut.isPending}>Confirm Admission</Button>
          </div>
        </form>
      </Modal>

      {/* Manage Active Admission Modal */}
      <Modal
        open={Boolean(activeAdm)}
        onClose={() => setActiveAdm(null)}
        title={`${activeAdm?.admission_no ?? ''} — ${activeAdm?.patient?.name ?? ''}`}
        subtitle={activeAdm ? `${activeAdm.patient?.uhid} · ${activeAdm.doctor?.name ?? ''} · Day ${daysStayed(activeAdm.admitted_at, activeAdm.discharged_at)}` : undefined}
        maxWidth="xl"
      >
        {activeAdm && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <Button size="sm" variant={admPanel === 'notes' ? 'primary' : 'secondary'} onClick={() => setAdmPanel('notes')}>
                <ClipboardList className="h-3.5 w-3.5" /> Nursing Notes &amp; Vitals
              </Button>
              <Button size="sm" variant={admPanel === 'checklist' ? 'primary' : 'secondary'} onClick={() => setAdmPanel('checklist')}>
                <ClipboardCheck className="h-3.5 w-3.5" /> Paperwork &amp; Insurance
              </Button>
              {activeAdm.status === 'admitted' && (
                <>
                  <Button size="sm" variant={admPanel === 'transfer' ? 'primary' : 'secondary'} onClick={() => setAdmPanel('transfer')}>
                    <ArrowLeftRight className="h-3.5 w-3.5" /> Transfer Bed
                  </Button>
                  <Button size="sm" variant={admPanel === 'discharge' ? 'danger' : 'secondary'} onClick={() => setAdmPanel('discharge')}>
                    <LogOut className="h-3.5 w-3.5" /> Discharge
                  </Button>
                </>
              )}
            </div>

            {admPanel === 'notes' && (
              <div className="space-y-4">
                <form onSubmit={(e: FormEvent) => { e.preventDefault(); noteMut.mutate(); }} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <select value={noteType} onChange={(e) => setNoteType(e.target.value as 'vital' | 'progress' | 'medication' | 'round')} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                      <option value="progress">Progress</option>
                      <option value="vital">Vitals</option>
                      <option value="medication">Medication</option>
                      <option value="round">Dr. Round</option>
                    </select>
                    <input placeholder="BP (120/80)" value={nBp} onChange={(e) => setNBp(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                    <input placeholder="Pulse" value={nPulse} onChange={(e) => setNPulse(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                    <input placeholder="Temp (°F)" value={nTemp} onChange={(e) => setNTemp(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                    <input placeholder="SpO₂ (%)" value={nSpo2} onChange={(e) => setNSpo2(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                  </div>
                  <div className="flex gap-2">
                    <input required placeholder="Enter nursing note / observation..." value={noteText} onChange={(e) => setNoteText(e.target.value)} className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900" />
                    <Button type="submit" size="sm" loading={noteMut.isPending}>Add Note</Button>
                  </div>
                </form>

                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {(notesQuery.data ?? []).length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">No nursing notes recorded yet.</p>
                  ) : (
                    (notesQuery.data ?? []).map((n) => (
                      <div key={n.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                        <div className="flex items-center justify-between">
                          <Badge tone={n.note_type === 'vital' ? 'teal' : n.note_type === 'medication' ? 'amber' : 'slate'}>
                            {n.note_type}
                          </Badge>
                          <span className="text-[11px] text-slate-400">
                            {n.recorded_by} · {new Date(n.recorded_at).toLocaleString()}
                          </span>
                        </div>
                        {n.vitals && (
                          <p className="mt-1 font-mono text-[11px] text-teal-700 dark:text-teal-400">
                            {[n.vitals.bp && `BP ${n.vitals.bp}`, n.vitals.pulse && `PR ${n.vitals.pulse}`, n.vitals.temp && `${n.vitals.temp}°F`, n.vitals.spo2 && `SpO₂ ${n.vitals.spo2}%`]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                        <p className="mt-1 text-slate-800 dark:text-slate-200">{n.note}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {admPanel === 'checklist' && (
              <form onSubmit={(e: FormEvent) => { e.preventDefault(); checklistMut.mutate(); }} className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
                  {([
                    { key: 'id_proof', label: 'ID Proof Collected' },
                    { key: 'consent_signed', label: 'Consent Form Signed' },
                    { key: 'attendant_phone', label: 'Family Phone Saved' },
                    { key: 'advance_paid', label: 'Advance Deposit Paid' },
                  ] as const).map((item) => (
                    <label key={item.key} className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editChecklist[item.key]}
                        onChange={(e) => setEditChecklist((p) => ({ ...p, [item.key]: e.target.checked }))}
                        className="h-4 w-4 accent-teal-600"
                      />
                      <span className="font-medium">{item.label}</span>
                    </label>
                  ))}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Insurance Check Status</label>
                  <select
                    value={editInsStatus}
                    onChange={(e) => setEditInsStatus(e.target.value as 'none' | 'pending' | 'verified' | 'rejected')}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="none">No Insurance (Self-Pay)</option>
                    <option value="pending">Pending Check</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" loading={checklistMut.isPending}>Save Paperwork &amp; Insurance</Button>
                </div>
              </form>
            )}

            {admPanel === 'transfer' && (
              <form onSubmit={(e: FormEvent) => { e.preventDefault(); transferMut.mutate(); }} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Target Available Bed *</label>
                  <select required value={transferBedId} onChange={(e) => setTransferBedId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                    <option value="">Select New Bed</option>
                    {availableBedsList.map((b) => (
                      <option key={b.id} value={b.id}>{b.wardName} — Bed {b.bed_no}</option>
                    ))}
                  </select>
                </div>
                <Input label="Transfer Reason" placeholder="e.g., Shifted to Private room" value={transferReason} onChange={(e) => setTransferReason(e.target.value)} />
                <div className="flex justify-end">
                  <Button type="submit" loading={transferMut.isPending}>Confirm Bed Transfer</Button>
                </div>
              </form>
            )}

            {admPanel === 'discharge' && (
              <form onSubmit={(e: FormEvent) => { e.preventDefault(); dischargeMut.mutate(); }} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Discharge Summary</label>
                  <textarea
                    rows={4}
                    placeholder="Condition at discharge, medications, follow-up instructions..."
                    value={dischargeSummary}
                    onChange={(e) => setDischargeSummary(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="danger" loading={dischargeMut.isPending}>
                    Confirm Discharge &amp; Release Bed
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </AppShell>
  );
}

export function HmsIpdPage({ initialTab = 'board' }: { initialTab?: Tab }) {
  return (
    <HospitalModeGate moduleKey="hms-ipd">
      <HmsIpdInner initialTab={initialTab} />
    </HospitalModeGate>
  );
}
