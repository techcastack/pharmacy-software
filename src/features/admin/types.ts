import type { PaginationMeta } from '@/components/ui/DataTable';

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface DashboardResponse {
  year: number;
  kpis: {
    total_businesses: number;
    active_businesses: number;
    expired_businesses: number;
    plan_subscribes: number;
    business_categories: number;
    total_plans: number;
    total_staffs: number;
    total_revenue: number;
  };
  recent_businesses: AdminBusiness[];
  yearly_subscriptions: {
    month: string;
    total_amount: number;
    total_count: number;
  }[];
  plans_overview: {
    plan_id: number;
    name: string;
    plan_count: number;
    total_amount: number;
  }[];
}

export interface StaffUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  created_at: string;
}

export interface PermissionItem {
  id: number;
  name: string;
}

export interface RoleItem {
  id: number;
  name: string;
  users_count: number;
  permissions: PermissionItem[];
}

export interface RolesResponse {
  data: RoleItem[];
  permission_groups: Record<string, PermissionItem[]>;
  assignable_users: { id: number; name: string; email: string; role: string }[];
}

export interface AdminPlan {
  id: number;
  subscriptionName: string;
  duration: string;
  subscriptionPrice: string | number;
  offerPrice: string | number | null;
  status: number;
  features?: Record<string, unknown> | unknown[];
  created_at?: string;
}

export interface AdminCategory {
  id: number;
  name: string;
  description: string | null;
  status: number;
  created_at?: string;
}

export interface AdminGateway {
  id: number;
  name: string;
  mode: string | null;
  charge: string | number | null;
  status: number;
  is_manual: number;
  currency_id: number | null;
  instructions: string | null;
  data: Record<string, string> | null;
  currency?: { id: number; name: string; code: string; symbol: string } | null;
}

export interface AdminBusiness {
  id: number;
  companyName: string;
  phoneNumber: string | null;
  address: string | null;
  will_expire: string | null;
  subscriptionDate: string | null;
  shopOpeningBalance: string | number | null;
  remainingShopBalance: string | number | null;
  business_category_id: number;
  plan_subscribe_id: number | null;
  category?: { id: number; name: string } | null;
  enrolled_plan?: {
    id: number;
    plan_id: number;
    payment_status?: string;
    price?: string | number;
    plan?: { id: number; subscriptionName: string } | null;
  } | null;
  users?: { id: number; business_id: number; email: string; name: string }[];
}

export interface BusinessesListResponse extends PaginatedResponse<AdminBusiness> {
  plans: AdminPlan[];
  categories: { id: number; name: string }[];
  gateways: { id: number; name: string }[];
}

export interface SubscriptionItem {
  id: number;
  price: string | number;
  duration: string | number;
  payment_status: string;
  notes: string | Record<string, unknown> | null;
  created_at: string;
  plan?: { id: number; subscriptionName: string; duration?: string } | null;
  business?: {
    id: number;
    companyName: string;
    category?: { id: number; name: string } | null;
  } | null;
  gateway?: { id: number; name: string } | null;
}

export interface AdminCurrency {
  id: number;
  name: string;
  country_name: string | null;
  code: string;
  rate: string | number | null;
  symbol: string | null;
  position: string | null;
  status: number;
  is_default: number;
}

export interface GeneralSettings {
  title?: string;
  copy_right?: string;
  admin_footer_text?: string;
  admin_footer_link_text?: string;
  admin_footer_link?: string;
}

export interface AdminNotification {
  id: string;
  data: { message?: string; url?: string };
  read_at: string | null;
  created_at: string;
}
