export interface HmsOverview {
  total_patients: number;
  total_doctors: number;
  active_doctors: number;
  active_departments: number;
}

export interface HmsDepartment {
  id: number;
  business_id: number;
  name: string;
  code: string | null;
  floor_room: string | null;
  description: string | null;
  status: boolean;
  doctors_count?: number;
}

export interface HmsDoctor {
  id: number;
  business_id: number;
  department_id: number | null;
  name: string;
  qualification: string | null;
  specialization: string | null;
  reg_no: string | null;
  phone: string | null;
  email: string | null;
  consultation_fee: number;
  schedule_days: string | null;
  schedule_time: string | null;
  status: boolean;
  department?: { id: number; name: string; code: string | null } | null;
}

export interface HmsPatient {
  id: number;
  business_id: number;
  uhid: string;
  name: string;
  phone: string | null;
  alt_phone: string | null;
  gender: 'Male' | 'Female' | 'Other' | string;
  dob: string | null;
  age: number | null;
  blood_group: string | null;
  address: string | null;
  emergency_contact: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  insurance_provider: string | null;
  insurance_policy_no: string | null;
  notes: string | null;
  created_at?: string;
}
