import { api } from '@/lib/api';
import type {
  AdminBusiness,
  AdminCategory,
  AdminCurrency,
  AdminGateway,
  AdminNotification,
  AdminPlan,
  BusinessesListResponse,
  DashboardResponse,
  GeneralSettings,
  PaginatedResponse,
  RoleItem,
  RolesResponse,
  StaffUser,
  SubscriptionItem,
} from './types';

export const adminKeys = {
  dashboard: (year: number) => ['admin', 'dashboard', year] as const,
  users: (params: { page: number; search: string }) => ['admin', 'users', params] as const,
  roles: ['admin', 'roles'] as const,
  businesses: (params: { page: number; search: string; status: string }) =>
    ['admin', 'businesses', params] as const,
  categories: (params: { page: number; search: string }) => ['admin', 'categories', params] as const,
  plans: (params: { page: number; search: string }) => ['admin', 'plans', params] as const,
  subscriptions: (params: { page: number; search: string; type: string; payment_status: string }) =>
    ['admin', 'subscriptions', params] as const,
  currencies: (params: { page: number; search: string }) => ['admin', 'currencies', params] as const,
  gateways: ['admin', 'gateways'] as const,
  settings: ['admin', 'settings'] as const,
  notifications: ['admin', 'notifications'] as const,
};

export async function fetchAdminDashboard(year: number): Promise<DashboardResponse> {
  const { data } = await api.get<DashboardResponse>('/spa/admin/dashboard', { params: { year } });
  return data;
}

// Users
export async function fetchStaffUsers(params: { page: number; search: string }) {
  const { data } = await api.get<
    PaginatedResponse<StaffUser> & { roles: { id: number; name: string }[] }
  >('/spa/admin/users', { params });
  return data;
}

export async function createStaffUser(payload: {
  name: string;
  email: string;
  phone?: string;
  role: string;
  password: string;
  password_confirmation: string;
}) {
  const { data } = await api.post('/spa/admin/users', payload);
  return data;
}

export async function updateStaffUser(
  id: number,
  payload: {
    name: string;
    email: string;
    phone?: string;
    role: string;
    password?: string;
    password_confirmation?: string;
  },
) {
  const { data } = await api.put(`/spa/admin/users/${id}`, payload);
  return data;
}

export async function deleteStaffUser(id: number) {
  const { data } = await api.delete(`/spa/admin/users/${id}`);
  return data;
}

// Roles
export async function fetchRoles(): Promise<RolesResponse> {
  const { data } = await api.get<RolesResponse>('/spa/admin/roles');
  return data;
}

export async function createRole(payload: { name: string; permissions: number[] }) {
  const { data } = await api.post<{ message: string; data: RoleItem }>('/spa/admin/roles', payload);
  return data;
}

export async function updateRole(id: number, payload: { name: string; permissions: number[] }) {
  const { data } = await api.put<{ message: string; data: RoleItem }>(
    `/spa/admin/roles/${id}`,
    payload,
  );
  return data;
}

export async function deleteRole(id: number) {
  const { data } = await api.delete(`/spa/admin/roles/${id}`);
  return data;
}

export async function assignRoleToUser(payload: { user_id: number; role_id: number }) {
  const { data } = await api.post('/spa/admin/roles/assign', payload);
  return data;
}

// Businesses
export async function fetchBusinesses(params: { page: number; search: string; status: string }) {
  const { data } = await api.get<BusinessesListResponse>('/spa/admin/businesses', { params });
  return data;
}

export async function createBusiness(payload: {
  companyName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  address?: string;
  shopOpeningBalance?: number | string;
  business_category_id: number;
  plan_id?: number | '';
  gateway_id?: number | '';
  notes?: string;
}) {
  const { data } = await api.post<{ message: string; data: AdminBusiness }>(
    '/spa/admin/businesses',
    payload,
  );
  return data;
}

export async function updateBusiness(
  id: number,
  payload: {
    companyName: string;
    email: string;
    password?: string;
    phoneNumber?: string;
    address?: string;
    shopOpeningBalance?: number | string;
    business_category_id: number;
  },
) {
  const { data } = await api.put<{ message: string; data: AdminBusiness }>(
    `/spa/admin/businesses/${id}`,
    payload,
  );
  return data;
}

export async function upgradeBusinessPlan(
  id: number,
  payload: { plan_id: number; gateway_id?: number | ''; price?: number | string; notes?: string },
) {
  const { data } = await api.post(`/spa/admin/businesses/${id}/upgrade-plan`, payload);
  return data;
}

export async function deleteBusiness(id: number) {
  const { data } = await api.delete(`/spa/admin/businesses/${id}`);
  return data;
}

// Categories
export async function fetchCategories(params: { page: number; search: string }) {
  const { data } = await api.get<PaginatedResponse<AdminCategory>>('/spa/admin/business-categories', {
    params,
  });
  return data;
}

export async function createCategory(payload: {
  name: string;
  description?: string;
  status: boolean;
}) {
  const { data } = await api.post('/spa/admin/business-categories', payload);
  return data;
}

export async function updateCategory(
  id: number,
  payload: { name: string; description?: string; status: boolean },
) {
  const { data } = await api.put(`/spa/admin/business-categories/${id}`, payload);
  return data;
}

export async function toggleCategoryStatus(id: number) {
  const { data } = await api.patch(`/spa/admin/business-categories/${id}/status`);
  return data;
}

export async function deleteCategory(id: number) {
  const { data } = await api.delete(`/spa/admin/business-categories/${id}`);
  return data;
}

// Plans
export async function fetchPlans(params: { page: number; search: string }) {
  const { data } = await api.get<PaginatedResponse<AdminPlan>>('/spa/admin/plans', { params });
  return data;
}

export async function createPlan(payload: {
  subscriptionName: string;
  duration: number;
  subscriptionPrice: number;
  offerPrice?: number | null;
  status: boolean;
  features?: Record<string, [string, string]>;
}) {
  const { data } = await api.post('/spa/admin/plans', payload);
  return data;
}

export async function updatePlan(
  id: number,
  payload: {
    subscriptionName: string;
    duration: number;
    subscriptionPrice: number;
    offerPrice?: number | null;
    status: boolean;
    features?: Record<string, [string, string]>;
  },
) {
  const { data } = await api.put(`/spa/admin/plans/${id}`, payload);
  return data;
}

export async function togglePlanStatus(id: number) {
  const { data } = await api.patch(`/spa/admin/plans/${id}/status`);
  return data;
}

export async function deletePlan(id: number) {
  const { data } = await api.delete(`/spa/admin/plans/${id}`);
  return data;
}

// Subscriptions
export async function fetchSubscriptions(params: {
  page: number;
  search: string;
  type: string;
  payment_status: string;
}) {
  const { data } = await api.get<PaginatedResponse<SubscriptionItem>>('/spa/admin/subscriptions', {
    params,
  });
  return data;
}

export async function approveSubscription(id: number, notes: string) {
  const { data } = await api.post(`/spa/admin/subscriptions/${id}/approve`, { notes });
  return data;
}

export async function rejectSubscription(id: number, notes: string) {
  const { data } = await api.post(`/spa/admin/subscriptions/${id}/reject`, { notes });
  return data;
}

// Currencies, Gateways, Settings, Profile, Notifications
export async function fetchCurrencies(params: { page: number; search: string }) {
  const { data } = await api.get<PaginatedResponse<AdminCurrency>>('/spa/admin/currencies', {
    params,
  });
  return data;
}

export async function createCurrency(payload: {
  name: string;
  country_name?: string;
  code: string;
  rate: number;
  symbol?: string;
  position: 'left' | 'right';
  status: boolean;
}) {
  const { data } = await api.post('/spa/admin/currencies', payload);
  return data;
}

export async function updateCurrency(
  id: number,
  payload: {
    name: string;
    country_name?: string;
    code: string;
    rate: number;
    symbol?: string;
    position: 'left' | 'right';
    status: boolean;
  },
) {
  const { data } = await api.put(`/spa/admin/currencies/${id}`, payload);
  return data;
}

export async function setDefaultCurrency(id: number) {
  const { data } = await api.patch(`/spa/admin/currencies/${id}/default`);
  return data;
}

export async function deleteCurrency(id: number) {
  const { data } = await api.delete(`/spa/admin/currencies/${id}`);
  return data;
}

export async function fetchGateways() {
  const { data } = await api.get<{
    data: AdminGateway[];
    currencies: { id: number; name: string; code: string; symbol: string }[];
  }>('/spa/admin/gateways');
  return data;
}

export async function updateGateway(
  id: number,
  payload: {
    name: string;
    currency_id?: number | null;
    charge?: number;
    mode?: string;
    status: boolean;
    instructions?: string;
    data?: Record<string, string>;
  },
) {
  const { data } = await api.put(`/spa/admin/gateways/${id}`, payload);
  return data;
}

export async function fetchGeneralSettings() {
  const { data } = await api.get<{ data: GeneralSettings }>('/spa/admin/settings');
  return data.data;
}

export async function updateGeneralSettings(payload: GeneralSettings) {
  const { data } = await api.put('/spa/admin/settings', payload);
  return data;
}

export async function updateAdminProfile(payload: {
  name: string;
  email: string;
  phone?: string;
  current_password?: string;
  password?: string;
  password_confirmation?: string;
}) {
  const { data } = await api.put('/spa/admin/profile', payload);
  return data;
}

export async function fetchNotifications() {
  const { data } = await api.get<{ data: AdminNotification[]; unread_count: number }>(
    '/spa/admin/notifications',
  );
  return data;
}

export async function readAllNotifications() {
  const { data } = await api.post('/spa/admin/notifications/read-all');
  return data;
}
