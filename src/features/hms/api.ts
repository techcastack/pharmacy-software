import { api } from '@/lib/api';
import type { Paginated } from '@/features/business/types';
import type { HmsDepartment, HmsDoctor, HmsOverview, HmsPatient } from './types';

export const hmsKeys = {
  overview: ['hms', 'overview'] as const,
  departments: (params: { page: number; search: string }) => ['hms', 'departments', params] as const,
  doctors: (params: { page: number; search: string; department_id?: number | '' }) =>
    ['hms', 'doctors', params] as const,
  patients: (params: { page: number; search: string }) => ['hms', 'patients', params] as const,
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
