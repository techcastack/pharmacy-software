import { api } from '@/lib/api';
import type { Paginated } from '@/features/business/types';
import type {
  HmsAppointment,
  HmsDepartment,
  HmsDoctor,
  HmsOpdMeta,
  HmsOverview,
  HmsPatient,
  HmsPrescription,
} from './types';

export const hmsKeys = {
  overview: ['hms', 'overview'] as const,
  opdMeta: ['hms', 'opd', 'meta'] as const,
  departments: (params: { page: number; search: string }) => ['hms', 'departments', params] as const,
  doctors: (params: { page: number; search: string; department_id?: number | '' }) =>
    ['hms', 'doctors', params] as const,
  patients: (params: { page: number; search: string }) => ['hms', 'patients', params] as const,
  appointments: (params: { date: string; doctor_id?: number | ''; status?: string; search: string }) =>
    ['hms', 'appointments', params] as const,
  prescriptions: (params: { page: number; search: string; status?: string }) =>
    ['hms', 'prescriptions', params] as const,
};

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
  payload: { status?: string; payment_status?: string },
) {
  const { data } = await api.patch(`/spa/business/hms/appointments/${id}/status`, payload);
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
}) {
  const { data } = await api.get<Paginated<HmsPrescription>>('/spa/business/hms/prescriptions', {
    params: { ...params, status: params.status || undefined },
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
