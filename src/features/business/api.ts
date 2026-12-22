import { api } from '@/lib/api';
import type {
  BusinessDashboardResponse,
  BusinessInvoiceInfo,
  BusinessInvoiceSettings,
  CatalogMeta,
  NearExpiryItem,
  NearExpirySummary,
  Paginated,
  PurchaseReturnSummary,
  StockBatch,
  StoreParty,
  StoreProduct,
  StorePurchase,
  StoreSale,
} from './types';

export const bizKeys = {
  dashboard: (year: number) => ['business', 'dashboard', year] as const,
  catalogMeta: ['business', 'catalog', 'meta'] as const,
  products: (params: { page: number; search: string }) => ['business', 'products', params] as const,
  stocks: (params: { page: number; search: string; expired: boolean }) =>
    ['business', 'stocks', params] as const,
  attributes: (type: string, page: number, search: string) =>
    ['business', 'attributes', type, page, search] as const,
  posInit: ['business', 'pos', 'init'] as const,
  sales: (params: { page: number; search: string }) => ['business', 'sales', params] as const,
  saleReturns: (page: number) => ['business', 'sale-returns', page] as const,
  purchasesInit: ['business', 'purchases', 'init'] as const,
  purchases: (params: { page: number; search: string }) => ['business', 'purchases', params] as const,
  nearExpiry: (params: { page: number; search: string; bucket: string }) =>
    ['business', 'near-expiry', params] as const,
  purchaseReturns: (params: { page: number; search: string; settlement_status: string }) =>
    ['business', 'purchase-returns', params] as const,
  parties: (params: { page: number; search: string; type: string }) =>
    ['business', 'parties', params] as const,
  dues: (search: string) => ['business', 'dues', search] as const,
  incomes: (params: { page: number; search: string }) => ['business', 'incomes', params] as const,
  expenses: (params: { page: number; search: string }) => ['business', 'expenses', params] as const,
  accCategories: (kind: 'income' | 'expense') => ['business', 'acc-categories', kind] as const,
  lossProfit: (params: { from_date: string; to_date: string }) =>
    ['business', 'loss-profit', params] as const,
  report: (
    type: string,
    params: {
      page: number;
      search: string;
      from_date: string;
      to_date: string;
      gst_filter?: string;
      schedule?: string;
    },
  ) => ['business', 'report', type, params] as const,
  liveAudit: (params: { from_date: string; to_date: string }) =>
    ['business', 'audit-live', params] as const,
  shifts: (page: number) => ['business', 'shifts', page] as const,
  refills: (params: { page: number; search: string; bucket: string }) =>
    ['business', 'refills', params] as const,
  staff: ['business', 'staff'] as const,
  branches: ['business', 'branches'] as const,
  paymentTypes: ['business', 'payment-types'] as const,
  taxes: ['business', 'taxes'] as const,
  settings: ['business', 'settings'] as const,
  subscriptions: ['business', 'subscriptions'] as const,
  notifications: ['business', 'notifications'] as const,
};

export async function fetchBusinessDashboard(year: number) {
  const { data } = await api.get<BusinessDashboardResponse>('/spa/business/dashboard', {
    params: { year },
  });
  return data;
}

// Multi-Branch / Multi-Store
export interface BranchItem {
  id: number;
  companyName: string;
  app_mode: 'pharmacy' | 'hospital';
  address: string | null;
  phoneNumber: string | null;
  tax_no: string | null;
  dl_number: string | null;
  pictureUrl?: string | null;
  role: string;
  is_default: boolean;
  is_active: boolean;
}

export async function fetchBranches() {
  const { data } = await api.get<{
    active_business_id: number;
    data: BranchItem[];
  }>('/spa/business/branches');
  return data;
}

export async function createBranch(payload: {
  companyName: string;
  app_mode: 'pharmacy' | 'hospital';
  phoneNumber?: string | null;
  address?: string | null;
  tax_no?: string | null;
  dl_number?: string | null;
}) {
  const { data } = await api.post<{ message: string; data: BranchItem }>(
    '/spa/business/branches',
    payload,
  );
  return data;
}

export async function switchBranch(businessId: number) {
  const { data } = await api.post<{
    message: string;
    active_business_id: number;
    business: { id: number; companyName: string; app_mode: 'pharmacy' | 'hospital'; dl_number: string | null };
  }>('/spa/business/branches/switch', { business_id: businessId });
  return data;
}

export interface BranchOverviewData {
  totals: {
    total_branches: number;
    hospital_count: number;
    store_count: number;
    sales_today: number;
    sales_month: number;
    stock_qty: number;
    opd_today: number;
    active_ipd: number;
    total_beds: number;
    occupied_beds: number;
  };
  branches: {
    id: number;
    companyName: string;
    app_mode: 'pharmacy' | 'hospital';
    is_active: boolean;
    sales_today: number;
    sales_month: number;
    stock_qty: number;
    opd_today: number;
    active_ipd: number;
    total_beds: number;
    occupied_beds: number;
    occupancy_pct: number;
  }[];
}

export async function fetchBranchesOverview() {
  const { data } = await api.get<BranchOverviewData>('/spa/business/branches/overview');
  return data;
}

// Catalog
export async function fetchCatalogMeta() {
  const { data } = await api.get<CatalogMeta>('/spa/business/catalog/meta');
  return data;
}

export async function fetchProducts(params: { page: number; search: string }) {
  const { data } = await api.get<Paginated<StoreProduct>>('/spa/business/products', { params });
  return data;
}

export async function createProduct(payload: FormData | Record<string, unknown>) {
  const { data } = await api.post('/spa/business/products', payload, {
    headers: payload instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  });
  return data;
}

export async function updateProduct(id: number, payload: FormData | Record<string, unknown>) {
  if (payload instanceof FormData) {
    payload.append('_method', 'PUT');
    const { data } = await api.post(`/spa/business/products/${id}`, payload, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }
  const { data } = await api.put(`/spa/business/products/${id}`, payload);
  return data;
}

export async function addProductStock(id: number, payload: Record<string, unknown>) {
  const { data } = await api.post(`/spa/business/products/${id}/stock`, payload);
  return data;
}

export async function deleteProduct(id: number) {
  const { data } = await api.delete(`/spa/business/products/${id}`);
  return data;
}

export async function fetchProductSubstitutes(productId: number) {
  const { data } = await api.get<{
    composition_salt: string | null;
    data: StoreProduct[];
  }>(`/spa/business/products/${productId}/substitutes`);
  return data;
}

export async function fetchStocks(params: { page: number; search: string; expired: boolean }) {
  const { data } = await api.get<Paginated<StockBatch>>('/spa/business/stocks', {
    params: { ...params, expired: params.expired ? 1 : 0 },
  });
  return data;
}

export async function fetchAttributes(type: string, page: number, search: string) {
  const { data } = await api.get<Paginated<Record<string, unknown>>>(
    `/spa/business/attributes/${type}`,
    { params: { page, search } },
  );
  return data;
}

export async function saveAttribute(
  type: string,
  id: number | null,
  payload: { name: string; description?: string; status: boolean },
) {
  if (id) {
    const { data } = await api.put(`/spa/business/attributes/${type}/${id}`, payload);
    return data;
  }
  const { data } = await api.post(`/spa/business/attributes/${type}`, payload);
  return data;
}

export async function toggleAttribute(type: string, id: number) {
  const { data } = await api.patch(`/spa/business/attributes/${type}/${id}/status`);
  return data;
}

export async function deleteAttribute(type: string, id: number) {
  const { data } = await api.delete(`/spa/business/attributes/${type}/${id}`);
  return data;
}

export async function generateBarcodes(payload: {
  barcode_type?: string;
  items: { product_id: number; qty: number; packing_date?: string }[];
}) {
  const { data } = await api.post<{
    labels: {
      product_id: number;
      product_name: string;
      product_code: string;
      sales_price: number;
      packing_date: string | null;
      barcode_svg: string;
    }[];
    barcode_types: string[];
  }>('/spa/business/barcodes/generate', payload);
  return data;
}

export async function bulkUploadProducts(file: File) {
  const fd = new FormData();
  fd.append('file', file);
  const { data } = await api.post<{ message: string; imported: number }>(
    '/spa/business/bulk-upload/products',
    fd,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

export async function bulkUploadParties(file: File) {
  const fd = new FormData();
  fd.append('file', file);
  const { data } = await api.post<{ message: string; imported: number }>(
    '/spa/business/bulk-upload/parties',
    fd,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

// POS & Sales
export async function fetchPosInit() {
  const { data } = await api.get<{
    business?: BusinessInvoiceInfo | null;
    business_settings?: BusinessInvoiceSettings | null;
    products: StoreProduct[];
    customers: StoreParty[];
    categories: { id: number; categoryName: string }[];
    manufacturers: { id: number; name: string }[];
    taxes: { id: number; name: string; rate: number }[];
    payment_types: { id: number; name: string }[];
    next_invoice: string;
  }>('/spa/business/pos/init');
  return data;
}

export async function fetchSales(params: { page: number; search: string }) {
  const { data } = await api.get<
    Paginated<StoreSale> & { business_settings?: BusinessInvoiceSettings | null }
  >('/spa/business/sales', { params });
  return data;
}

export async function createSale(payload: Record<string, unknown>) {
  const { data } = await api.post<{
    message: string;
    data: StoreSale;
    business_settings?: BusinessInvoiceSettings | null;
  }>('/spa/business/sales', payload);
  return data;
}

export async function deleteSale(id: number) {
  const { data } = await api.delete(`/spa/business/sales/${id}`);
  return data;
}

export async function fetchSaleReturns(page: number) {
  const { data } = await api.get<Paginated<Record<string, unknown>>>('/spa/business/sale-returns', {
    params: { page },
  });
  return data;
}

export async function createSaleReturn(payload: {
  sale_id: number;
  items: { sale_detail_id: number; return_qty: number }[];
}) {
  const { data } = await api.post('/spa/business/sale-returns', payload);
  return data;
}

// Purchases
export async function fetchPurchasesInit() {
  const { data } = await api.get<{
    business?: { id: number; companyName: string; address?: string | null; phoneNumber?: string | null } | null;
    suppliers: StoreParty[];
    products: StoreProduct[];
    taxes: { id: number; name: string; rate: number }[];
    payment_types: { id: number; name: string }[];
  }>('/spa/business/purchases/init');
  return data;
}

export async function fetchPurchases(params: { page: number; search: string }) {
  const { data } = await api.get<Paginated<StorePurchase>>('/spa/business/purchases', { params });
  return data;
}

export async function createPurchase(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/purchases', payload);
  return data;
}

export async function deletePurchase(id: number) {
  const { data } = await api.delete(`/spa/business/purchases/${id}`);
  return data;
}

export async function fetchNearExpiry(params: {
  page: number;
  search: string;
  bucket: string;
}) {
  const { data } = await api.get<Paginated<NearExpiryItem> & { summary: NearExpirySummary }>(
    '/spa/business/purchases/near-expiry',
    { params },
  );
  return data;
}

export async function fetchPurchaseReturns(params: {
  page: number;
  search?: string;
  settlement_status?: string;
}) {
  const { data } = await api.get<
    Paginated<Record<string, unknown>> & { summary?: PurchaseReturnSummary }
  >('/spa/business/purchase-returns', { params });
  return data;
}

export async function updatePurchaseReturnSettlement(
  id: number,
  payload: {
    credit_note_no?: string;
    credit_note_date?: string;
    credit_note_amount?: number;
    settlement_status: 'pending' | 'settled' | 'adjusted';
    settlement_note?: string;
  },
) {
  const { data } = await api.patch(`/spa/business/purchase-returns/${id}/settlement`, payload);
  return data;
}

export async function createPurchaseReturn(payload: {
  purchase_id: number;
  items: { purchase_detail_id: number; return_qty: number }[];
}) {
  const { data } = await api.post('/spa/business/purchase-returns', payload);
  return data;
}

// Parties & Dues
export async function fetchParties(params: { page: number; search: string; type: string }) {
  const { data } = await api.get<Paginated<StoreParty>>('/spa/business/parties', { params });
  return data;
}

export async function saveParty(id: number | null, payload: Record<string, unknown>) {
  if (id) {
    const { data } = await api.put(`/spa/business/parties/${id}`, payload);
    return data;
  }
  const { data } = await api.post('/spa/business/parties', payload);
  return data;
}

export async function deleteParty(id: number) {
  const { data } = await api.delete(`/spa/business/parties/${id}`);
  return data;
}

export async function fetchDues(search: string) {
  const { data } = await api.get<{
    total_supplier_due: number;
    total_customer_due: number;
    party_dues: StoreParty[];
    walk_in_dues: StoreSale[];
    payment_types: { id: number; name: string }[];
  }>('/spa/business/dues', { params: { search } });
  return data;
}

export async function collectDue(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/dues/collect', payload);
  return data;
}

// Accounting
export async function fetchAccountingCategories(kind: 'income' | 'expense') {
  const { data } = await api.get<{
    data: { id: number; categoryName: string; categoryDescription: string | null; status: boolean }[];
  }>(`/spa/business/accounting/categories/${kind}`);
  return data.data;
}

export async function createAccountingCategory(
  kind: 'income' | 'expense',
  payload: { categoryName: string; categoryDescription?: string },
) {
  const { data } = await api.post(`/spa/business/accounting/categories/${kind}`, payload);
  return data;
}

export async function deleteAccountingCategory(kind: 'income' | 'expense', id: number) {
  const { data } = await api.delete(`/spa/business/accounting/categories/${kind}/${id}`);
  return data;
}

export async function fetchIncomes(params: { page: number; search: string }) {
  const { data } = await api.get<
    Paginated<Record<string, unknown>> & {
      total_amount: number;
      categories: { id: number; categoryName: string }[];
      payment_types: { id: number; name: string }[];
    }
  >('/spa/business/incomes', { params });
  return data;
}

export async function createIncome(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/incomes', payload);
  return data;
}

export async function deleteIncome(id: number) {
  const { data } = await api.delete(`/spa/business/incomes/${id}`);
  return data;
}

export async function fetchExpenses(params: { page: number; search: string }) {
  const { data } = await api.get<
    Paginated<Record<string, unknown>> & {
      total_amount: number;
      categories: { id: number; categoryName: string }[];
      payment_types: { id: number; name: string }[];
    }
  >('/spa/business/expenses', { params });
  return data;
}

export async function createExpense(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/expenses', payload);
  return data;
}

export async function deleteExpense(id: number) {
  const { data } = await api.delete(`/spa/business/expenses/${id}`);
  return data;
}

export async function fetchLossProfit(params: { from_date: string; to_date: string }) {
  const { data } = await api.get<
    Paginated<StoreSale> & { total_profit: number; total_loss: number; net: number }
  >('/spa/business/loss-profit', { params });
  return data;
}

// Reports
export async function fetchBusinessReport(
  type: string,
  params: {
    page: number;
    search: string;
    from_date: string;
    to_date: string;
    gst_filter?: string;
    schedule?: string;
  },
) {
  const { data } = await api.get<
    Paginated<Record<string, unknown>> & { type: string; summary: Record<string, number> }
  >(`/spa/business/reports/${type}`, { params });
  return data;
}

export async function fetchLiveAudit(params: { from_date: string; to_date: string }) {
  const { data } = await api.get<{
    metadata: {
      facilityName: string;
      dlNumber: string;
      gstin: string;
      address: string;
      phone: string;
    };
    section_a_inventory: Array<Record<string, unknown>>;
    section_b_billing: Array<Record<string, unknown>>;
    section_c_cancelled: Array<Record<string, unknown>>;
    section_d_expiry: Array<Record<string, unknown>>;
  }>('/spa/business/reports/audit-live', { params });
  return data;
}

// Cash Shifts & Day-End Handover
export interface CashShiftRecord {
  id: number;
  user_id: number;
  opened_at: string;
  closed_at: string | null;
  opening_cash: number;
  cash_sales: number;
  upi_sales: number;
  card_sales: number;
  other_sales: number;
  cash_returns: number;
  expected_cash: number;
  counted_cash: number | null;
  variance: number;
  status: 'open' | 'closed';
  notes: string | null;
  bill_count?: number;
  user?: { id: number; name: string } | null;
}

export async function fetchCashShifts(page: number) {
  const { data } = await api.get<
    Paginated<CashShiftRecord> & {
      current_shift: CashShiftRecord | null;
      summary: { closed_shifts: number; net_variance: number };
    }
  >('/spa/business/shifts', { params: { page } });
  return data;
}

export async function openCashShift(payload: { opening_cash: number; notes?: string }) {
  const { data } = await api.post('/spa/business/shifts/open', payload);
  return data;
}

export async function closeCashShift(id: number, payload: { counted_cash: number; notes?: string }) {
  const { data } = await api.post(`/spa/business/shifts/${id}/close`, payload);
  return data;
}

// Distributor CSV Purchase Import
export async function importPurchaseCsv(partyId: number, file: File) {
  const fd = new FormData();
  fd.append('party_id', String(partyId));
  fd.append('file', file);
  const { data } = await api.post<{ message: string }>('/spa/business/purchases/import-csv', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

// Chronic Refill Reminders
export interface RefillReminderRecord {
  id: number;
  customer_name: string;
  phone: string;
  medicine_summary: string;
  refill_interval_days: number;
  next_refill_date: string;
  last_reminded_at: string | null;
  status: string;
  notes: string | null;
}

export async function fetchRefillReminders(params: { page: number; search: string; bucket: string }) {
  const { data } = await api.get<
    Paginated<RefillReminderRecord> & {
      summary: { overdue: number; due_today: number; upcoming_7d: number; active_total: number };
    }
  >('/spa/business/refills', { params });
  return data;
}

export async function createRefillReminder(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/refills', payload);
  return data;
}

export async function markRefillReminded(id: number, advance = false) {
  const { data } = await api.patch(`/spa/business/refills/${id}/mark-reminded`, { advance });
  return data;
}

export async function deleteRefillReminder(id: number) {
  const { data } = await api.delete(`/spa/business/refills/${id}`);
  return data;
}

// Store Settings
export interface StaffMember {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  hms_doctor_id?: number | null;
  staff_preset?: string | null;
  visibility: Record<string, Record<string, string>> | null;
  created_at: string;
}

export async function fetchStaff() {
  const { data } = await api.get<{
    data: StaffMember[];
    hms_doctors?: { id: number; name: string; specialization: string | null }[];
    app_mode?: 'pharmacy' | 'hospital';
  }>('/spa/business/staff');
  return data;
}

export async function createStaff(payload: Record<string, unknown>) {
  const { data } = await api.post('/spa/business/staff', payload);
  return data;
}

export async function updateStaff(id: number, payload: Record<string, unknown>) {
  const { data } = await api.put(`/spa/business/staff/${id}`, payload);
  return data;
}

export async function deleteStaff(id: number) {
  const { data } = await api.delete(`/spa/business/staff/${id}`);
  return data;
}

export async function fetchPaymentTypes() {
  const { data } = await api.get<{ data: { id: number; name: string; status: boolean }[] }>(
    '/spa/business/payment-types',
  );
  return data.data;
}

export async function createPaymentType(name: string) {
  const { data } = await api.post('/spa/business/payment-types', { name, status: true });
  return data;
}

export async function togglePaymentType(id: number) {
  const { data } = await api.patch(`/spa/business/payment-types/${id}/status`);
  return data;
}

export async function deletePaymentType(id: number) {
  const { data } = await api.delete(`/spa/business/payment-types/${id}`);
  return data;
}

export async function fetchTaxes() {
  const { data } = await api.get<{ data: { id: number; name: string; rate: number; status: boolean }[] }>(
    '/spa/business/taxes',
  );
  return data.data;
}

export async function createTax(payload: { name: string; rate: number }) {
  const { data } = await api.post('/spa/business/taxes', { ...payload, status: true });
  return data;
}

export async function updateTax(id: number, payload: { name: string; rate: number }) {
  const { data } = await api.put(`/spa/business/taxes/${id}`, payload);
  return data;
}

export async function toggleTax(id: number) {
  const { data } = await api.patch(`/spa/business/taxes/${id}/status`);
  return data;
}

export async function deleteTax(id: number) {
  const { data } = await api.delete(`/spa/business/taxes/${id}`);
  return data;
}

export async function fetchStoreSettings() {
  const { data } = await api.get<{
    business: {
      id: number;
      companyName: string;
      phoneNumber: string | null;
      address: string | null;
      business_category_id: number;
      app_mode?: 'pharmacy' | 'hospital';
      enabled_modules?: Record<string, boolean> | null;
      tax_name: string | null;
      tax_no: string | null;
      dl_number?: string | null;
    };
    business_settings?: Record<string, unknown>;
    categories: { id: number; name: string }[];
    invoice_size: 'a4' | '3_inch_80mm';
    product_settings: Record<string, boolean | string>;
  }>('/spa/business/settings');
  return data;
}

export async function updateStoreSettings(payload: Record<string, unknown>) {
  const { data } = await api.put('/spa/business/settings', payload);
  return data;
}

export async function updateBusinessProfile(payload: {
  name: string;
  email: string;
  phone?: string;
  current_password?: string;
  password?: string;
  password_confirmation?: string;
}) {
  const { data } = await api.put('/spa/business/profile', payload);
  return data;
}

export async function updateInvoiceSettings(invoice_size: 'a4' | '3_inch_80mm') {
  const { data } = await api.put('/spa/business/settings/invoice', { invoice_size });
  return data;
}

export async function updateProductSettings(modules: Record<string, boolean>) {
  const { data } = await api.put('/spa/business/settings/product', { modules });
  return data;
}

export async function fetchStoreSubscriptions() {
  const { data } = await api.get<{
    plans: {
      id: number;
      subscriptionName: string;
      duration: string;
      subscriptionPrice: number;
      offerPrice: number | null;
    }[];
    gateways: { id: number; name: string; is_manual: number; instructions: string | null }[];
    history: {
      id: number;
      price: number;
      duration: string;
      payment_status: string;
      created_at: string;
      plan?: { subscriptionName: string } | null;
      gateway?: { name: string } | null;
    }[];
  }>('/spa/business/subscriptions');
  return data;
}

export async function subscribePlan(payload: {
  plan_id: number;
  gateway_id?: number | null;
  notes?: string;
}) {
  const { data } = await api.post('/spa/business/subscriptions/subscribe', payload);
  return data;
}

export async function fetchBusinessNotifications() {
  const { data } = await api.get<{
    data: { id: string; data: { message?: string }; read_at: string | null; created_at: string }[];
    unread_count: number;
  }>('/spa/business/notifications');
  return data;
}

export async function readAllBusinessNotifications() {
  const { data } = await api.post('/spa/business/notifications/read-all');
  return data;
}
