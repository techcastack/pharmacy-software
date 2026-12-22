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

export interface HmsVitals {
  bp?: string | null;
  pulse?: string | null;
  temp?: string | null;
  spo2?: string | null;
  weight?: string | null;
  height?: string | null;
  recorded_at?: string;
}

export interface HmsAppointment {
  id: number;
  business_id: number;
  patient_id: number;
  doctor_id: number;
  department_id: number | null;
  appointment_date: string;
  token_no: number;
  visit_type: 'new' | 'follow_up' | 'emergency' | string;
  consultation_fee: number;
  payment_status: 'pending' | 'paid' | string;
  status: 'waiting' | 'in_consultation' | 'completed' | 'cancelled' | string;
  chief_complaint: string | null;
  vitals: HmsVitals | null;
  cancel_reason?: string | null;
  notes: string | null;
  patient?: { id: number; uhid: string; name: string; phone: string | null; gender: string; age: number | null; blood_group?: string | null; allergies?: string | null } | null;
  doctor?: { id: number; name: string; specialization: string | null; reg_no: string | null; department_id?: number | null } | null;
  department?: { id: number; name: string } | null;
  prescription?: { id: number; appointment_id: number; rx_no: string; status: string } | null;
}

export interface HmsPrescriptionItem {
  id?: number;
  product_id?: number | null;
  medicine_name: string;
  dosage?: string | null;
  duration?: string | null;
  qty: number;
  instructions?: string | null;
  product?: { id: number; productName: string; composition_salt?: string | null; drug_schedule?: string | null } | null;
}

export interface HmsPrescription {
  id: number;
  business_id: number;
  appointment_id: number | null;
  patient_id: number;
  doctor_id: number;
  rx_no: string;
  diagnosis: string | null;
  advice: string | null;
  follow_up_date: string | null;
  dispensed_sale_id: number | null;
  status: 'active' | 'dispensed' | 'cancelled' | string;
  created_at?: string;
  patient?: { id: number; uhid: string; name: string; phone: string | null; gender: string; age: number | null; allergies?: string | null } | null;
  doctor?: { id: number; name: string; qualification?: string | null; specialization?: string | null; reg_no?: string | null } | null;
  appointment?: { id: number; token_no: number; appointment_date: string; vitals: HmsVitals | null } | null;
  items: HmsPrescriptionItem[];
  dispensed_sale?: { id: number; invoiceNumber: string; totalAmount: number } | null;
}

export interface HmsOpdMeta {
  departments: { id: number; name: string; code: string | null }[];
  doctors: { id: number; name: string; department_id: number | null; specialization: string | null; reg_no: string | null; consultation_fee: number; department?: { id: number; name: string } | null }[];
  patients: { id: number; uhid: string; name: string; phone: string | null; gender: string; age: number | null }[];
  products: { id: number; productName: string; composition_salt: string | null; productCode: string | null; sales_price: number; drug_schedule: string | null; pack_size: number; loose_unit_name: string | null; allow_loose_sale: boolean; stocks_sum_product_stock?: number }[];
}

export interface HmsIpdAdmission {
  id: number;
  business_id: number;
  admission_no: string;
  patient_id: number;
  doctor_id: number;
  ward_id: number;
  bed_id: number;
  admitted_at: string;
  discharged_at: string | null;
  admission_reason: string | null;
  diagnosis: string | null;
  advance_amount: number;
  checklist_json?: {
    id_proof?: boolean;
    consent_signed?: boolean;
    attendant_phone?: boolean;
    advance_paid?: boolean;
  } | null;
  insurance_status?: 'none' | 'pending' | 'verified' | 'rejected' | string;
  status: 'admitted' | 'discharged' | string;
  discharge_summary: string | null;
  patient?: { id: number; uhid: string; name: string; phone?: string | null; gender: string; age: number | null; blood_group?: string | null; allergies?: string | null; insurance_provider?: string | null; insurance_policy_no?: string | null } | null;
  doctor?: { id: number; name: string; specialization?: string | null } | null;
  ward?: { id: number; name: string; ward_type?: string; daily_rate?: number } | null;
  bed?: { id: number; bed_no: string } | null;
}

export interface HmsBed {
  id: number;
  business_id: number;
  ward_id: number;
  bed_no: string;
  status: 'available' | 'occupied' | 'maintenance' | string;
  current_admission_id: number | null;
  current_admission?: HmsIpdAdmission | null;
}

export interface HmsWard {
  id: number;
  business_id: number;
  name: string;
  ward_type: string;
  floor: string | null;
  daily_rate: number;
  status: boolean;
  beds: HmsBed[];
}

export interface HmsNursingNote {
  id: number;
  admission_id: number;
  note_type: 'vital' | 'progress' | 'medication' | 'round' | string;
  vitals: { bp?: string | null; pulse?: string | null; temp?: string | null; spo2?: string | null } | null;
  note: string;
  recorded_by: string | null;
  recorded_at: string;
}

export interface HmsWardIndentItem {
  id: number;
  indent_id: number;
  product_id: number;
  medicine_name: string;
  requested_qty: number;
  issued_qty: number;
  returned_qty: number;
  stock_id: number | null;
  batch_no: string | null;
  unit_price: number;
}

export interface HmsWardIndent {
  id: number;
  indent_no: string;
  admission_id: number | null;
  ward_id: number | null;
  requested_by: string | null;
  priority: 'routine' | 'urgent' | 'stat' | string;
  status: 'pending' | 'issued' | 'partially_returned' | 'returned' | 'cancelled' | string;
  issued_sale_id: number | null;
  notes: string | null;
  issued_at: string | null;
  created_at?: string;
  admission?: {
    id: number;
    admission_no: string;
    patient?: { id: number; uhid: string; name: string } | null;
    bed?: { id: number; bed_no: string } | null;
  } | null;
  ward?: { id: number; name: string; ward_type: string } | null;
  items: HmsWardIndentItem[];
  issued_sale?: { id: number; invoiceNumber: string; totalAmount: number; dueAmount: number } | null;
}

export interface HmsIndentMeta {
  admissions: {
    id: number;
    admission_no: string;
    patient?: { id: number; uhid: string; name: string } | null;
    ward?: { id: number; name: string } | null;
    bed?: { id: number; bed_no: string } | null;
  }[];
  wards: { id: number; name: string; ward_type: string }[];
  products: {
    id: number;
    productName: string;
    productCode: string | null;
    sales_price: number;
    rack_location: string | null;
    drug_schedule: string | null;
    stocks_sum_product_stock?: number;
  }[];
}

export interface HmsLabTest {
  id: number;
  name: string;
  code: string | null;
  category: string;
  sample_type: string | null;
  price: number;
  normal_range: string | null;
  unit: string | null;
  status: boolean;
}

export interface HmsLabOrder {
  id: number;
  order_no: string;
  patient_id: number;
  doctor_id: number | null;
  admission_id: number | null;
  test_id: number;
  price: number;
  result_value: string | null;
  result_notes: string | null;
  is_abnormal: boolean;
  status: 'ordered' | 'sample_collected' | 'completed' | 'cancelled' | string;
  ordered_at: string;
  completed_at: string | null;
  patient?: { id: number; uhid: string; name: string; gender?: string; age?: number | null } | null;
  doctor?: { id: number; name: string } | null;
  admission?: { id: number; admission_no: string } | null;
  test?: HmsLabTest | null;
}

export interface HmsInsuranceProvider {
  id: number;
  name: string;
  tpa_code: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  status: boolean;
}

export interface HmsDischargeBill {
  id: number;
  bill_no: string;
  admission_id: number;
  patient_id: number;
  room_days: number;
  room_charges: number;
  pharmacy_charges: number;
  lab_charges: number;
  doctor_fees: number;
  other_charges: number;
  subtotal: number;
  discount_amount: number;
  tpa_provider: string | null;
  tpa_claim_no: string | null;
  tpa_approved_amount: number;
  advance_paid: number;
  net_payable: number;
  paid_amount: number;
  balance_due: number;
  payment_status: 'pending' | 'partial' | 'paid' | string;
  notes: string | null;
  billed_at: string;
  patient?: { id: number; uhid: string; name: string; gender?: string; age?: number | null; phone?: string | null } | null;
  admission?: { id: number; admission_no: string; admitted_at?: string; discharged_at?: string | null } | null;
}

export interface HmsDashboardData {
  kpis: {
    total_patients: number;
    patients_today: number;
    active_doctors: number;
    opd_total_today: number;
    opd_waiting: number;
    opd_in_consult: number;
    opd_completed: number;
    opd_fees_today: number;
    active_ipd: number;
    discharged_today: number;
    total_beds: number;
    available_beds: number;
    occupied_beds: number;
    maintenance_beds: number;
    occupancy_pct: number;
    pending_indents: number;
    lab_pending: number;
    lab_abnormal: number;
    hk_pending: number;
    hk_in_progress: number;
    hk_completed_today: number;
    visitors_inside?: number;
    visitors_today?: number;
    open_complaints?: number;
    urgent_open_logs?: number;
  };
  trend: { date: string; opd: number }[];
  recent_admissions: HmsIpdAdmission[];
  today_queue: HmsAppointment[];
  urgent_logs?: HmsFrontdeskLog[];
}

export interface HmsHousekeepingTask {
  id: number;
  ward_id: number | null;
  bed_id: number | null;
  area_name: string;
  task_type: 'cleaning' | 'sanitization' | 'linen' | 'waste' | 'maintenance' | string;
  priority: 'routine' | 'urgent' | string;
  assigned_to: string | null;
  status: 'pending' | 'in_progress' | 'completed' | string;
  notes: string | null;
  completed_at: string | null;
  created_at?: string;
  ward?: { id: number; name: string } | null;
  bed?: { id: number; bed_no: string } | null;
}

export interface HmsVisitorPass {
  id: number;
  pass_no: string;
  patient_id: number | null;
  bed_id: number | null;
  visitor_name: string;
  phone: string | null;
  relation: string | null;
  purpose: string;
  in_time: string;
  out_time: string | null;
  status: 'inside' | 'left' | string;
  notes: string | null;
  patient?: { id: number; uhid: string; name: string } | null;
  bed?: { id: number; bed_no: string; ward?: { id: number; name: string } | null } | null;
  issuer?: { id: number; name: string } | null;
}

export interface HmsFrontdeskLog {
  id: number;
  log_type: 'call' | 'message' | 'complaint' | string;
  name: string;
  phone: string | null;
  assigned_to: string | null;
  subject: string;
  notes: string | null;
  priority: 'normal' | 'urgent' | string;
  status: 'open' | 'done' | string;
  resolved_at: string | null;
  created_at?: string;
  logger?: { id: number; name: string } | null;
}
