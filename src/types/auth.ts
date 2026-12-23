export type UserRole = 'superadmin' | 'admin' | 'manager' | 'shop-owner' | 'staff' | string;

export type AppMode = 'pharmacy' | 'hospital';

export interface BusinessSummary {
  id: number;
  companyName: string;
  will_expire: string | null;
  app_mode?: AppMode;
  enabled_modules?: Record<string, boolean> | null;
  dl_number?: string | null;
}

export interface BranchOption {
  id: number;
  companyName: string;
  app_mode: AppMode;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_admin: boolean;
  image: string | null;
  lang: string;
  business_id: number | null;
  hms_doctor_id?: number | null;
  staff_preset?: string | null;
  business: BusinessSummary | null;
  branches_count?: number;
  branches?: BranchOption[];
  visibility: Record<string, unknown> | null;
  permissions: string[];
}

export interface BusinessCategory {
  id: number;
  name: string;
}

export interface AuthTokenResponse {
  message: string;
  token: string;
  user: AuthUser;
}

export interface OtpPendingResponse {
  message: string;
  needs_otp: true;
  email: string;
  otp_expiration: number;
}

export type LoginResponse = AuthTokenResponse | OtpPendingResponse;

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  companyName: string;
  business_category_id: number | '';
  phoneNumber: string;
  email: string;
  password: string;
  address?: string;
  shopOpeningBalance?: string;
}
