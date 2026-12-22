import { api } from '@/lib/api';
import type { Paginated } from '@/features/business/types';
import type {
  HmsAppointment,
  HmsDashboardData,
  HmsDepartment,
  HmsDischargeBill,
  HmsDoctor,
  HmsFrontdeskLog,
  HmsHousekeepingTask,
  HmsIndentMeta,
  HmsInsuranceProvider,
  HmsIpdAdmission,
  HmsLabOrder,
  HmsLabTest,
  HmsNursingNote,
  HmsOpdMeta,
  HmsOverview,
  HmsPatient,
  HmsPrescription,
  HmsVisitorPass,
  HmsWard,
  HmsWardIndent,
} from './types';

export const hmsKeys = {
  dashboard: ['hms', 'dashboard'] as const,
  housekeeping: (params: { page: number; search: string; status?: string }) =>
    ['hms', 'housekeeping', params] as const,
  visitors: (params: { page: number; search: string; status?: string }) =>
    ['hms', 'visitors', params] as const,
  frontdeskLogs: (params: { page: number; search: string; log_type?: string; status?: string; priority?: string }) =>
    ['hms', 'frontdesk-logs', params] as const,
  overview: ['hms', 'overview'] as const,
  opdMeta: ['hms', 'opd', 'meta'] as const,
  ipdBoard: ['hms', 'ipd', 'board'] as const,
  indentMeta: ['hms', 'indents', 'meta'] as const,
  labBillingMeta: ['hms', 'lab-billing', 'meta'] as const,
  labTests: ['hms', 'lab', 'tests'] as const,
  labOrders: (params: { page: number; search: string; status?: string }) =>
    ['hms', 'lab', 'orders', params] as const,
  insurance: ['hms', 'insurance'] as const,
  bills: (params: { page: number; search: string }) => ['hms', 'billing', params] as const,
  indents: (params: { page: number; search: string; status?: string }) =>
    ['hms', 'indents', params] as const,
  admissions: (params: { page: number; search: string; status?: string }) =>
    ['hms', 'admissions', params] as const,
  admissionNotes: (id: number) => ['hms', 'admissions', id, 'notes'] as const,
  departments: (params: { page: number; search: string }) => ['hms', 'departments', params] as const,
  doctors: (params: { page: number; search: string; department_id?: number | '' }) =>
    ['hms', 'doctors', params] as const,
  patients: (params: { page: number; search: string }) => ['hms', 'patients', params] as const,
  appointments: (params: { date: string; doctor_id?: number | ''; status?: string; search: string; scope?: string }) =>
    ['hms', 'appointments', params] as const,
  prescriptions: (params: { page: number; search: string; status?: string; scope?: string }) =>
    ['hms', 'prescriptions', params] as const,
};

export async function fetchHmsDashboard() {
  const { data } = await api.get<HmsDashboardData>('/spa/business/hms/dashboard');
  return data;
}

export async function fetchHmsHousekeeping(params: { page: number; search: string; status?: string }) {
  const { data } = await api.get<
    Paginated<HmsHousekeepingTask> & {
      summary: { pending: number; in_progress: number; completed_today: number; total: number };
      wards: { id: number; name: string; beds: { id: number; ward_id: number; bed_no: string }[] }[];
    }
  >('/spa/business/hms/housekeeping', { params: { ...params, status: params.status || undefined } });
  return data;
}

export async function createHmsHousekeeping(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/housekeeping', payload);
  return data;
}

export async function updateHmsHousekeepingStatus(id: number, status: 'pending' | 'in_progress' | 'completed') {
  const { data } = await api.patch(`/spa/business/hms/housekeeping/${id}/status`, { status });
  return data;
}

export async function deleteHmsHousekeeping(id: number) {
  const { data } = await api.delete(`/spa/business/hms/housekeeping/${id}`);
  return data;
}

// Front Office: Visitor Passes
export async function fetchHmsVisitors(params: { page: number; search: string; status?: string }) {
  const { data } = await api.get<
    Paginated<HmsVisitorPass> & {
      summary: { inside_now: number; issued_today: number; left_today: number };
      patients: { id: number; uhid: string; name: string }[];
      beds: { id: number; ward_id: number; bed_no: string; status: string; ward?: { id: number; name: string } | null }[];
    }
  >('/spa/business/hms/visitors', { params: { ...params, status: params.status || undefined } });
  return data;
}

export async function createHmsVisitorPass(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/visitors', payload);
  return data;
}

export async function markHmsVisitorOut(id: number) {
  const { data } = await api.patch(`/spa/business/hms/visitors/${id}/out`);
  return data;
}

export async function deleteHmsVisitorPass(id: number) {
  const { data } = await api.delete(`/spa/business/hms/visitors/${id}`);
  return data;
}

// Front Office: Calls, Messages & Complaints
export async function fetchHmsFrontdeskLogs(params: {
  page: number;
  search: string;
  log_type?: string;
  status?: string;
  priority?: string;
}) {
  const { data } = await api.get<
    Paginated<HmsFrontdeskLog> & {
      summary: { open_calls: number; open_messages: number; open_complaints: number; urgent_open: number };
    }
  >('/spa/business/hms/frontdesk-logs', {
    params: {
      ...params,
      log_type: params.log_type || undefined,
      status: params.status || undefined,
      priority: params.priority || undefined,
    },
  });
  return data;
}

export async function createHmsFrontdeskLog(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/frontdesk-logs', payload);
  return data;
}

export async function updateHmsFrontdeskLogStatus(id: number, status: 'open' | 'done') {
  const { data } = await api.patch(`/spa/business/hms/frontdesk-logs/${id}/status`, { status });
  return data;
}

export async function deleteHmsFrontdeskLog(id: number) {
  const { data } = await api.delete(`/spa/business/hms/frontdesk-logs/${id}`);
  return data;
}

export async function fetchHmsOverview() {
  const { data } = await api.get<HmsOverview>('/spa/business/hms/overview');
  return data;
}

// Departments
export async function fetchHmsDepartments(params: { page: number; search: string; per_page?: number }) {
  const { data } = await api.get<Paginated<HmsDepartment>>('/spa/business/hms/departments', { params });
  return data;
}

export async function saveHmsDepartment(id: number | null, payload: Record<string, unknown>) {
  if (id) {
    const { data } = await api.put(`/spa/business/hms/departments/${id}`, payload);
    return data;
  }
  const { data } = await api.post('/spa/business/hms/departments', payload);
  return data;
}

export async function toggleHmsDepartment(id: number) {
  const { data } = await api.patch(`/spa/business/hms/departments/${id}/status`);
  return data;
}

export async function deleteHmsDepartment(id: number) {
  const { data } = await api.delete(`/spa/business/hms/departments/${id}`);
  return data;
}

// Doctors
export async function fetchHmsDoctors(params: {
  page: number;
  search: string;
  department_id?: number | '';
  per_page?: number;
}) {
  const { data } = await api.get<Paginated<HmsDoctor>>('/spa/business/hms/doctors', {
    params: { ...params, department_id: params.department_id || undefined },
  });
  return data;
}

export async function saveHmsDoctor(id: number | null, payload: Record<string, unknown>) {
  if (id) {
    const { data } = await api.put(`/spa/business/hms/doctors/${id}`, payload);
    return data;
  }
  const { data } = await api.post('/spa/business/hms/doctors', payload);
  return data;
}

export async function toggleHmsDoctor(id: number) {
  const { data } = await api.patch(`/spa/business/hms/doctors/${id}/status`);
  return data;
}

export async function deleteHmsDoctor(id: number) {
  const { data } = await api.delete(`/spa/business/hms/doctors/${id}`);
  return data;
}

// Patients (UHID)
export async function fetchHmsPatients(params: { page: number; search: string; per_page?: number }) {
  const { data } = await api.get<Paginated<HmsPatient>>('/spa/business/hms/patients', { params });
  return data;
}

export async function saveHmsPatient(id: number | null, payload: Record<string, unknown>) {
  if (id) {
    const { data } = await api.put(`/spa/business/hms/patients/${id}`, payload);
    return data;
  }
  const { data } = await api.post('/spa/business/hms/patients', payload);
  return data;
}

export async function deleteHmsPatient(id: number) {
  const { data } = await api.delete(`/spa/business/hms/patients/${id}`);
  return data;
}

// OPD Appointments, Queue, Vitals & e-Prescriptions
export async function fetchHmsOpdMeta() {
  const { data } = await api.get<HmsOpdMeta>('/spa/business/hms/opd/meta');
  return data;
}

export async function fetchHmsAppointments(params: {
  date: string;
  doctor_id?: number | '';
  status?: string;
  search: string;
  scope?: string;
}) {
  const { data } = await api.get<{
    date: string;
    summary: {
      total: number;
      waiting: number;
      in_consultation: number;
      completed: number;
      cancelled: number;
      fees_collected: number;
    };
    data: HmsAppointment[];
  }>('/spa/business/hms/appointments', {
    params: {
      date: params.date,
      doctor_id: params.doctor_id || undefined,
      status: params.status || undefined,
      search: params.search || undefined,
      scope: params.scope || undefined,
    },
  });
  return data;
}

export async function createHmsAppointment(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/appointments', payload);
  return data;
}

export async function updateHmsAppointmentStatus(
  id: number,
  payload: { status?: string; payment_status?: string; cancel_reason?: string | null },
) {
  const { data } = await api.patch(`/spa/business/hms/appointments/${id}/status`, payload);
  return data;
}

export async function rescheduleHmsAppointment(
  id: number,
  payload: { appointment_date: string; doctor_id: number; notes?: string | null },
) {
  const { data } = await api.patch(`/spa/business/hms/appointments/${id}/reschedule`, payload);
  return data;
}

export async function updateHmsVitals(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch(`/spa/business/hms/appointments/${id}/vitals`, payload);
  return data;
}

export async function fetchHmsPrescriptions(params: {
  page: number;
  search: string;
  status?: string;
  scope?: string;
}) {
  const { data } = await api.get<Paginated<HmsPrescription>>('/spa/business/hms/prescriptions', {
    params: { ...params, status: params.status || undefined, scope: params.scope || undefined },
  });
  return data;
}

export async function createHmsPrescription(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/prescriptions', payload);
  return data;
}

export async function fetchHmsRxPosPayload(rxId: number) {
  const { data } = await api.get<{
    rx_id: number;
    rx_no: string;
    patient_id: number;
    patient_name: string | null;
    age_gender: string;
    doctor_id: number;
    doctor_name: string | null;
    doctor_reg_no: string | null;
    matched_items: Array<Record<string, unknown>>;
    unmatched_items: Array<{ medicine_name: string; qty: number; reason: string }>;
  }>(`/spa/business/hms/prescriptions/${rxId}/pos-payload`);
  return data;
}

// IPD Wards, Beds Board, Admissions & Nursing Notes
export async function fetchHmsIpdBoard() {
  const { data } = await api.get<{
    summary: {
      total_wards: number;
      total_beds: number;
      available_beds: number;
      occupied_beds: number;
      maintenance_beds: number;
      occupancy_pct: number;
    };
    wards: HmsWard[];
    patients: { id: number; uhid: string; name: string; gender: string; age: number | null }[];
    doctors: { id: number; name: string; specialization: string | null }[];
  }>('/spa/business/hms/ipd/board');
  return data;
}

export async function createHmsWard(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/wards', payload);
  return data;
}

export async function deleteHmsWard(id: number) {
  const { data } = await api.delete(`/spa/business/hms/wards/${id}`);
  return data;
}

export async function createHmsBed(payload: { ward_id: number; bed_no: string }) {
  const { data } = await api.post('/spa/business/hms/beds', payload);
  return data;
}

export async function toggleHmsBedStatus(id: number) {
  const { data } = await api.patch(`/spa/business/hms/beds/${id}/status`);
  return data;
}

export async function fetchHmsAdmissions(params: { page: number; search: string; status?: string }) {
  const { data } = await api.get<Paginated<HmsIpdAdmission>>('/spa/business/hms/admissions', {
    params: { ...params, status: params.status || undefined },
  });
  return data;
}

export async function admitHmsPatient(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/admissions', payload);
  return data;
}

export async function updateHmsAdmissionChecklist(
  id: number,
  payload: {
    checklist_json: {
      id_proof: boolean;
      consent_signed: boolean;
      attendant_phone: boolean;
      advance_paid: boolean;
    };
    insurance_status: 'none' | 'pending' | 'verified' | 'rejected';
  },
) {
  const { data } = await api.patch(`/spa/business/hms/admissions/${id}/checklist`, payload);
  return data;
}

export async function transferHmsAdmission(id: number, payload: { new_bed_id: number; reason?: string }) {
  const { data } = await api.post(`/spa/business/hms/admissions/${id}/transfer`, payload);
  return data;
}

export async function dischargeHmsAdmission(id: number, payload: { discharge_summary?: string }) {
  const { data } = await api.post(`/spa/business/hms/admissions/${id}/discharge`, payload);
  return data;
}

export async function fetchHmsNursingNotes(admissionId: number) {
  const { data } = await api.get<{ data: HmsNursingNote[] }>(`/spa/business/hms/admissions/${admissionId}/notes`);
  return data.data;
}

export async function createHmsNursingNote(admissionId: number, payload: Record<string, unknown>) {
  const { data } = await api.post(`/spa/business/hms/admissions/${admissionId}/notes`, payload);
  return data;
}

// Ward Indents & IPD Discharge Medicine Returns
export async function fetchHmsIndentMeta() {
  const { data } = await api.get<HmsIndentMeta>('/spa/business/hms/indents/meta');
  return data;
}

export async function fetchHmsIndents(params: { page: number; search: string; status?: string }) {
  const { data } = await api.get<
    Paginated<HmsWardIndent> & {
      summary: {
        pending: number;
        issued: number;
        returned: number;
        returned_value: number;
        net_value: number;
      };
    }
  >('/spa/business/hms/indents', { params: { ...params, status: params.status || undefined } });
  return data;
}

export async function createHmsIndent(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/indents', payload);
  return data;
}

export async function issueHmsIndent(id: number) {
  const { data } = await api.post(`/spa/business/hms/indents/${id}/issue`);
  return data;
}

export async function returnHmsIndentItems(
  id: number,
  items: { indent_item_id: number; return_qty: number }[],
) {
  const { data } = await api.post(`/spa/business/hms/indents/${id}/return`, { items });
  return data;
}

export async function cancelHmsIndent(id: number) {
  const { data } = await api.patch(`/spa/business/hms/indents/${id}/cancel`);
  return data;
}

// Lab/Diagnostics, Insurance/TPA & Consolidated Discharge Billing
export async function fetchHmsLabBillingMeta() {
  const { data } = await api.get<{
    tests: HmsLabTest[];
    patients: { id: number; uhid: string; name: string; insurance_provider: string | null; insurance_policy_no: string | null }[];
    doctors: { id: number; name: string; consultation_fee: number }[];
    admissions: HmsIpdAdmission[];
    insurance_providers: HmsInsuranceProvider[];
  }>('/spa/business/hms/lab-billing/meta');
  return data;
}

export async function fetchHmsLabTests() {
  const { data } = await api.get<{ data: HmsLabTest[] }>('/spa/business/hms/lab/tests');
  return data.data;
}

export async function createHmsLabTest(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/lab/tests', payload);
  return data;
}

export async function deleteHmsLabTest(id: number) {
  const { data } = await api.delete(`/spa/business/hms/lab/tests/${id}`);
  return data;
}

export async function fetchHmsLabOrders(params: { page: number; search: string; status?: string }) {
  const { data } = await api.get<
    Paginated<HmsLabOrder> & {
      summary: { ordered: number; sample_collected: number; completed: number; abnormal: number; revenue: number };
    }
  >('/spa/business/hms/lab/orders', { params: { ...params, status: params.status || undefined } });
  return data;
}

export async function createHmsLabOrder(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/lab/orders', payload);
  return data;
}

export async function updateHmsLabOrderResult(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch(`/spa/business/hms/lab/orders/${id}/result`, payload);
  return data;
}

export async function fetchHmsInsurance() {
  const { data } = await api.get<{ data: HmsInsuranceProvider[] }>('/spa/business/hms/insurance');
  return data.data;
}

export async function createHmsInsurance(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/insurance', payload);
  return data;
}

export async function deleteHmsInsurance(id: number) {
  const { data } = await api.delete(`/spa/business/hms/insurance/${id}`);
  return data;
}

export async function fetchHmsBillingPreview(admissionId: number) {
  const { data } = await api.get<{
    admission: HmsIpdAdmission;
    room_days: number;
    daily_rate: number;
    room_charges: number;
    pharmacy_charges: number;
    lab_charges: number;
    doctor_fees: number;
    advance_paid: number;
    subtotal: number;
    net_payable: number;
  }>(`/spa/business/hms/billing/preview/${admissionId}`);
  return data;
}

export async function fetchHmsBills(params: { page: number; search: string }) {
  const { data } = await api.get<
    Paginated<HmsDischargeBill> & {
      summary: { total_billed: number; tpa_approved: number; collected: number; pending_balance: number };
    }
  >('/spa/business/hms/billing', { params });
  return data;
}

export async function createHmsDischargeBill(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/hms/billing', payload);
  return data;
}
