import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  deleteHmsDepartment,
  deleteHmsDoctor,
  deleteHmsPatient,
  fetchHmsDepartments,
  fetchHmsDoctors,
  fetchHmsOverview,
  fetchHmsPatients,
  hmsKeys,
  saveHmsDepartment,
  saveHmsDoctor,
  saveHmsPatient,
  toggleHmsDepartment,
  toggleHmsDoctor,
} from '@/features/hms/api';
import { HospitalModeGate } from '@/features/hms/components/HospitalModeGate';
import type { HmsDepartment, HmsDoctor, HmsPatient } from '@/features/hms/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { extractApiError } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

type Tab = 'patients' | 'doctors' | 'departments';

function HmsCoreInner({ initialTab = 'patients' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const tab = initialTab;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [docDeptFilter, setDocDeptFilter] = useState<number | ''>('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Patient form
  const [patModal, setPatModal] = useState(false);
  const [viewPat, setViewPat] = useState<HmsPatient | null>(null);
  const [editPatId, setEditPatId] = useState<number | null>(null);
  const [pName, setPName] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pGender, setPGender] = useState('Male');
  const [pAge, setPAge] = useState('');
  const [pDob, setPDob] = useState('');
  const [pBlood, setPBlood] = useState('');
  const [pAddress, setPAddress] = useState('');
  const [pEmergency, setPEmergency] = useState('');
  const [pAllergies, setPAllergies] = useState('');
  const [pChronic, setPChronic] = useState('');
  const [pInsProvider, setPInsProvider] = useState('');
  const [pInsPolicy, setPInsPolicy] = useState('');

  // Doctor form
  const [docModal, setDocModal] = useState(false);
  const [editDocId, setEditDocId] = useState<number | null>(null);
  const [dName, setDName] = useState('');
  const [dDept, setDDept] = useState<number | ''>('');
  const [dQual, setDQual] = useState('');
  const [dSpec, setDSpec] = useState('');
  const [dReg, setDReg] = useState('');
  const [dPhone, setDPhone] = useState('');
  const [dEmail, setDEmail] = useState('');
  const [dFee, setDFee] = useState('0');
  const [dDays, setDDays] = useState('Mon - Sat');
  const [dTime, setDTime] = useState('09:00 AM - 05:00 PM');

  // Department form
  const [deptModal, setDeptModal] = useState(false);
  const [editDeptId, setEditDeptId] = useState<number | null>(null);
  const [dpName, setDpName] = useState('');
  const [dpCode, setDpCode] = useState('');
  const [dpFloor, setDpFloor] = useState('');
  const [dpDesc, setDpDesc] = useState('');

  const overviewQuery = useQuery({ queryKey: hmsKeys.overview, queryFn: fetchHmsOverview });
  const deptsAllQuery = useQuery({
    queryKey: ['hms', 'departments', 'all'],
    queryFn: () => fetchHmsDepartments({ page: 1, search: '', per_page: 100 }),
  });
  const patientsQuery = useQuery({
    queryKey: hmsKeys.patients({ page, search }),
    queryFn: () => fetchHmsPatients({ page, search }),
    enabled: tab === 'patients',
  });
  const doctorsQuery = useQuery({
    queryKey: hmsKeys.doctors({ page, search, department_id: docDeptFilter }),
    queryFn: () => fetchHmsDoctors({ page, search, department_id: docDeptFilter }),
    enabled: tab === 'doctors',
  });
  const deptsQuery = useQuery({
    queryKey: hmsKeys.departments({ page, search }),
    queryFn: () => fetchHmsDepartments({ page, search }),
    enabled: tab === 'departments',
  });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['hms'] });
  };

  const savePatMut = useMutation({
    mutationFn: () =>
      saveHmsPatient(editPatId, {
        name: pName,
        phone: pPhone || null,
        gender: pGender,
        age: pAge !== '' ? Number(pAge) : null,
        dob: pDob || null,
        blood_group: pBlood || null,
        address: pAddress || null,
        emergency_contact: pEmergency || null,
        allergies: pAllergies || null,
        chronic_conditions: pChronic || null,
        insurance_provider: pInsProvider || null,
        insurance_policy_no: pInsPolicy || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setPatModal(false);
      invalidateAll();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const delPatMut = useMutation({
    mutationFn: deleteHmsPatient,
    onSuccess: (res) => {
      setMsg(res.message);
      invalidateAll();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveDocMut = useMutation({
    mutationFn: () =>
      saveHmsDoctor(editDocId, {
        department_id: dDept || null,
        name: dName,
        qualification: dQual || null,
        specialization: dSpec || null,
        reg_no: dReg || null,
        phone: dPhone || null,
        email: dEmail || null,
        consultation_fee: Number(dFee || 0),
        schedule_days: dDays || null,
        schedule_time: dTime || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setDocModal(false);
      invalidateAll();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const toggleDocMut = useMutation({
    mutationFn: toggleHmsDoctor,
    onSuccess: () => invalidateAll(),
  });

  const delDocMut = useMutation({
    mutationFn: deleteHmsDoctor,
    onSuccess: (res) => {
      setMsg(res.message);
      invalidateAll();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveDeptMut = useMutation({
    mutationFn: () =>
      saveHmsDepartment(editDeptId, {
        name: dpName,
        code: dpCode || null,
        floor_room: dpFloor || null,
        description: dpDesc || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setDeptModal(false);
      invalidateAll();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const toggleDeptMut = useMutation({
    mutationFn: toggleHmsDepartment,
    onSuccess: () => invalidateAll(),
  });

  const delDeptMut = useMutation({
    mutationFn: deleteHmsDepartment,
    onSuccess: (res) => {
      setMsg(res.message);
      invalidateAll();
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const openNewPatient = () => {
    setEditPatId(null);
    setPName(''); setPPhone(''); setPGender('Male'); setPAge(''); setPDob('');
    setPBlood(''); setPAddress(''); setPEmergency(''); setPAllergies('');
    setPChronic(''); setPInsProvider(''); setPInsPolicy('');
    setPatModal(true);
  };

  const openEditPatient = (p: HmsPatient) => {
    setEditPatId(p.id);
    setPName(p.name); setPPhone(p.phone ?? ''); setPGender(p.gender);
    setPAge(p.age !== null ? String(p.age) : ''); setPDob(p.dob ?? '');
    setPBlood(p.blood_group ?? ''); setPAddress(p.address ?? '');
    setPEmergency(p.emergency_contact ?? ''); setPAllergies(p.allergies ?? '');
    setPChronic(p.chronic_conditions ?? ''); setPInsProvider(p.insurance_provider ?? '');
    setPInsPolicy(p.insurance_policy_no ?? '');
    setPatModal(true);
  };

  const openNewDoctor = () => {
    setEditDocId(null);
    setDName(''); setDDept(''); setDQual(''); setDSpec(''); setDReg('');
    setDPhone(''); setDEmail(''); setDFee('500'); setDDays('Mon - Sat'); setDTime('09:00 AM - 05:00 PM');
    setDocModal(true);
  };

  const openEditDoctor = (d: HmsDoctor) => {
    setEditDocId(d.id);
    setDName(d.name); setDDept(d.department_id ?? ''); setDQual(d.qualification ?? '');
    setDSpec(d.specialization ?? ''); setDReg(d.reg_no ?? ''); setDPhone(d.phone ?? '');
    setDEmail(d.email ?? ''); setDFee(String(d.consultation_fee ?? 0));
    setDDays(d.schedule_days ?? ''); setDTime(d.schedule_time ?? '');
    setDocModal(true);
  };

  const openNewDept = () => {
    setEditDeptId(null);
    setDpName(''); setDpCode(''); setDpFloor(''); setDpDesc('');
    setDeptModal(true);
  };

  const openEditDept = (dp: HmsDepartment) => {
    setEditDeptId(dp.id);
    setDpName(dp.name); setDpCode(dp.code ?? ''); setDpFloor(dp.floor_room ?? ''); setDpDesc(dp.description ?? '');
    setDeptModal(true);
  };

  return (
    <AppShell title="Hospital Core (HMS)" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-5">
        <PageHeader
          title={
            tab === 'doctors' ? 'Doctors Directory' : tab === 'departments' ? 'Hospital Departments' : 'Patients (UHID Registry)'
          }
          subtitle="Core hospital master records — patients, doctors, and departments"
          actions={
            tab === 'patients' ? (
              <Button onClick={openNewPatient}>
                <Plus className="h-4 w-4" />
                Register Patient
              </Button>
            ) : tab === 'doctors' ? (
              <Button onClick={openNewDoctor}>
                <Plus className="h-4 w-4" />
                Add Doctor
              </Button>
            ) : (
              <Button onClick={openNewDept}>
                <Plus className="h-4 w-4" />
                Add Department
              </Button>
            )
          }
        />

        {msg && <Alert variant="success" onClose={() => setMsg(null)}>{msg}</Alert>}
        {err && <Alert variant="error" onClose={() => setErr(null)}>{err}</Alert>}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Registered Patients</p>
            <p className="mt-1 text-2xl font-extrabold text-teal-600">{overviewQuery.data?.total_patients ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Doctors</p>
            <p className="mt-1 text-2xl font-extrabold text-indigo-600">
              {overviewQuery.data?.active_doctors ?? 0}
              <span className="ml-1 text-xs font-medium text-slate-400">/ {overviewQuery.data?.total_doctors ?? 0}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Departments</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600">{overviewQuery.data?.active_departments ?? 0}</p>
          </div>
        </div>

        {tab === 'patients' && (
          <DataTable<HmsPatient>
            columns={[
              { header: 'UHID', cell: ({ row }) => <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{row.original.uhid}</span> },
              {
                header: 'Patient Name',
                cell: ({ row }) => (
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{row.original.name}</div>
                    {row.original.allergies && (
                      <div className="text-[11px] font-medium text-rose-600">Allergy: {row.original.allergies}</div>
                    )}
                  </div>
                ),
              },
              { header: 'Gender / Age', cell: ({ row }) => `${row.original.gender}${row.original.age !== null ? ` / ${row.original.age}y` : ''}` },
              { header: 'Blood', cell: ({ row }) => row.original.blood_group ? <Badge tone="rose">{row.original.blood_group}</Badge> : '—' },
              { header: 'Phone', cell: ({ row }) => row.original.phone || '—' },
              { header: 'Insurance / TPA', cell: ({ row }) => row.original.insurance_provider || 'Self-Pay' },
              { header: 'Registered', cell: ({ row }) => formatDateDMY(row.original.created_at ?? '') },
              {
                header: 'Actions',
                id: 'pat_actions',
                cell: ({ row }) => (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => setViewPat(row.original)} title="View UHID Card">
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => openEditPatient(row.original)} title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        if (window.confirm(`Delete patient ${row.original.name} (${row.original.uhid})?`)) {
                          delPatMut.mutate(row.original.id);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ),
              },
            ]}
            data={patientsQuery.data?.data ?? []}
            isLoading={patientsQuery.isLoading}
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            searchPlaceholder="Search UHID, patient name, phone, blood group..."
            meta={patientsQuery.data?.meta}
            onPageChange={setPage}
            emptyMessage="No patients registered yet. Click Register Patient to issue the first UHID."
          />
        )}

        {tab === 'doctors' && (
          <DataTable<HmsDoctor>
            columns={[
              {
                header: 'Doctor Name',
                cell: ({ row }) => (
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{row.original.name}</div>
                    <div className="text-[11px] text-slate-500">{row.original.qualification || row.original.specialization || '—'}</div>
                  </div>
                ),
              },
              { header: 'Department', cell: ({ row }) => row.original.department?.name || '—' },
              { header: 'Reg. No', cell: ({ row }) => <span className="font-mono text-xs">{row.original.reg_no || '—'}</span> },
              { header: 'Phone', cell: ({ row }) => row.original.phone || '—' },
              { header: 'OPD Fee', cell: ({ row }) => <span className="font-semibold">{money(row.original.consultation_fee)}</span> },
              { header: 'Schedule', cell: ({ row }) => <span className="text-xs">{row.original.schedule_days || '—'} {row.original.schedule_time ? `(${row.original.schedule_time})` : ''}</span> },
              {
                header: 'Status',
                cell: ({ row }) => (
                  <button
                    type="button"
                    onClick={() => toggleDocMut.mutate(row.original.id)}
                    className="inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Badge tone={row.original.status ? 'emerald' : 'slate'}>
                      {row.original.status ? 'Active' : 'Inactive'}
                    </Badge>
                  </button>
                ),
              },
              {
                header: 'Actions',
                id: 'doc_actions',
                cell: ({ row }) => (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => openEditDoctor(row.original)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        if (window.confirm(`Delete ${row.original.name}?`)) delDocMut.mutate(row.original.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ),
              },
            ]}
            data={doctorsQuery.data?.data ?? []}
            isLoading={doctorsQuery.isLoading}
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            searchPlaceholder="Search doctor, specialization, reg no..."
            meta={doctorsQuery.data?.meta}
            onPageChange={setPage}
            toolbarExtra={
              <select
                value={docDeptFilter}
                onChange={(e) => { setDocDeptFilter(e.target.value ? Number(e.target.value) : ''); setPage(1); }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">All Departments</option>
                {(deptsAllQuery.data?.data ?? []).map((dp) => (
                  <option key={dp.id} value={dp.id}>{dp.name}</option>
                ))}
              </select>
            }
            emptyMessage="No doctors added yet."
          />
        )}

        {tab === 'departments' && (
          <DataTable<HmsDepartment>
            columns={[
              { header: 'Code', cell: ({ row }) => <span className="font-mono text-xs font-bold">{row.original.code || '—'}</span> },
              { header: 'Department Name', cell: ({ row }) => <span className="font-semibold text-slate-900 dark:text-white">{row.original.name}</span> },
              { header: 'Floor / Wing', cell: ({ row }) => row.original.floor_room || '—' },
              { header: 'Doctors', cell: ({ row }) => <Badge tone="teal">{row.original.doctors_count ?? 0}</Badge> },
              {
                header: 'Status',
                cell: ({ row }) => (
                  <button type="button" onClick={() => toggleDeptMut.mutate(row.original.id)} className="cursor-pointer">
                    <Badge tone={row.original.status ? 'emerald' : 'slate'}>{row.original.status ? 'Active' : 'Inactive'}</Badge>
                  </button>
                ),
              },
              {
                header: 'Actions',
                id: 'dept_actions',
                cell: ({ row }) => (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => openEditDept(row.original)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        if (window.confirm(`Delete department "${row.original.name}"?`)) delDeptMut.mutate(row.original.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ),
              },
            ]}
            data={deptsQuery.data?.data ?? []}
            isLoading={deptsQuery.isLoading}
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            searchPlaceholder="Search department..."
            meta={deptsQuery.data?.meta}
            onPageChange={setPage}
            emptyMessage="No departments created yet."
          />
        )}
      </div>

      {/* Patient Modal */}
      <Modal open={patModal} onClose={() => setPatModal(false)} title={editPatId ? 'Edit Patient' : 'Register New Patient (Auto UHID)'} maxWidth="xl">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); savePatMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input label="Full Name" required value={pName} onChange={(e) => setPName(e.target.value)} />
            <Input label="Mobile Number" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Gender</label>
              <select value={pGender} onChange={(e) => setPGender(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <Input label="Age (Years)" type="number" min={0} max={150} value={pAge} onChange={(e) => setPAge(e.target.value)} />
            <Input label="Date of Birth" type="date" value={pDob} onChange={(e) => setPDob(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Blood Group</label>
              <select value={pBlood} onChange={(e) => setPBlood(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Unknown</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <Input label="Address" value={pAddress} onChange={(e) => setPAddress(e.target.value)} />
            </div>
            <Input label="Emergency Contact" placeholder="Name & Phone" value={pEmergency} onChange={(e) => setPEmergency(e.target.value)} />
            <Input label="Known Allergies" placeholder="e.g., Penicillin" value={pAllergies} onChange={(e) => setPAllergies(e.target.value)} />
            <Input label="Chronic Conditions" placeholder="e.g., Diabetes, HTN" value={pChronic} onChange={(e) => setPChronic(e.target.value)} />
            <Input label="Insurance / TPA Provider" value={pInsProvider} onChange={(e) => setPInsProvider(e.target.value)} />
            <Input label="Policy / Card No" value={pInsPolicy} onChange={(e) => setPInsPolicy(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPatModal(false)}>Cancel</Button>
            <Button type="submit" loading={savePatMut.isPending}>{editPatId ? 'Save Changes' : 'Register & Issue UHID'}</Button>
          </div>
        </form>
      </Modal>

      {/* Printable UHID Card Modal */}
      <Modal open={Boolean(viewPat)} onClose={() => setViewPat(null)} title="Patient UHID Card" maxWidth="lg">
        {viewPat && (
          <div className="space-y-4">
            <div className="print-area rounded-2xl border-2 border-teal-600 bg-white p-5 text-slate-900">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Patient Health Card</p>
                  <h3 className="text-xl font-extrabold">{viewPat.name}</h3>
                </div>
                <span className="rounded-lg bg-teal-600 px-3 py-1 font-mono text-sm font-bold text-white">
                  {viewPat.uhid}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                <div><span className="text-slate-500">Gender / Age:</span> <strong className="block">{viewPat.gender} / {viewPat.age ?? '—'} yrs</strong></div>
                <div><span className="text-slate-500">Blood Group:</span> <strong className="block text-rose-600">{viewPat.blood_group || '—'}</strong></div>
                <div><span className="text-slate-500">Phone:</span> <strong className="block">{viewPat.phone || '—'}</strong></div>
                <div className="sm:col-span-2"><span className="text-slate-500">Address:</span> <strong className="block">{viewPat.address || '—'}</strong></div>
                <div><span className="text-slate-500">Insurance:</span> <strong className="block">{viewPat.insurance_provider || 'Self-Pay'}</strong></div>
                {viewPat.allergies && <div className="sm:col-span-3 rounded bg-rose-50 px-2 py-1 text-rose-700"><strong>Allergies:</strong> {viewPat.allergies}</div>}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Card</Button>
              <Button type="button" onClick={() => setViewPat(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Doctor Modal */}
      <Modal open={docModal} onClose={() => setDocModal(false)} title={editDocId ? 'Edit Doctor' : 'Add Doctor'} maxWidth="lg">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); saveDocMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Doctor Name" required placeholder="Dr. ..." value={dName} onChange={(e) => setDName(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Department</label>
              <select value={dDept} onChange={(e) => setDDept(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Select Department</option>
                {(deptsAllQuery.data?.data ?? []).map((dp) => (
                  <option key={dp.id} value={dp.id}>{dp.name}</option>
                ))}
              </select>
            </div>
            <Input label="Qualification" placeholder="MBBS, MD" value={dQual} onChange={(e) => setDQual(e.target.value)} />
            <Input label="Specialization" placeholder="Cardiology, General Medicine" value={dSpec} onChange={(e) => setDSpec(e.target.value)} />
            <Input label="Medical Reg. No" placeholder="e.g., OD/MED/12345" value={dReg} onChange={(e) => setDReg(e.target.value)} />
            <Input label="OPD Consultation Fee" type="number" step="0.01" min={0} value={dFee} onChange={(e) => setDFee(e.target.value)} />
            <Input label="Phone" value={dPhone} onChange={(e) => setDPhone(e.target.value)} />
            <Input label="Email" type="email" value={dEmail} onChange={(e) => setDEmail(e.target.value)} />
            <Input label="Schedule Days" value={dDays} onChange={(e) => setDDays(e.target.value)} />
            <Input label="OPD Timings" value={dTime} onChange={(e) => setDTime(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDocModal(false)}>Cancel</Button>
            <Button type="submit" loading={saveDocMut.isPending}>Save Doctor</Button>
          </div>
        </form>
      </Modal>

      {/* Department Modal */}
      <Modal open={deptModal} onClose={() => setDeptModal(false)} title={editDeptId ? 'Edit Department' : 'Add Department'}>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); saveDeptMut.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Department Name" required placeholder="e.g., General Medicine" value={dpName} onChange={(e) => setDpName(e.target.value)} />
            <Input label="Code" placeholder="e.g., GEN" value={dpCode} onChange={(e) => setDpCode(e.target.value)} />
          </div>
          <Input label="Floor / Wing / Room" placeholder="e.g., Ground Floor, Wing A" value={dpFloor} onChange={(e) => setDpFloor(e.target.value)} />
          <Input label="Description" value={dpDesc} onChange={(e) => setDpDesc(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDeptModal(false)}>Cancel</Button>
            <Button type="submit" loading={saveDeptMut.isPending}>Save Department</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

export function HmsCorePage({ initialTab = 'patients' }: { initialTab?: Tab }) {
  const moduleKey = initialTab === 'patients' ? 'hms-patients' : 'hms-setup';
  return (
    <HospitalModeGate moduleKey={moduleKey}>
      <HmsCoreInner initialTab={initialTab} />
    </HospitalModeGate>
  );
}
