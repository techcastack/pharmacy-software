import type { PaginationMeta } from '@/components/ui/DataTable';

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface BusinessDashboardResponse {
  year: number;
  business: {
    id: number;
    companyName: string;
    remainingShopBalance: number;
    will_expire: string | null;
    enrolled_plan?: { plan?: { subscriptionName: string } | null } | null;
  } | null;
  kpis: {
    total_sales: number;
    total_purchase: number;
    total_income: number;
    total_expense: number;
    total_customer: number;
    total_supplier: number;
    total_stock: number;
    expired_count: number;
    customer_due: number;
    supplier_due: number;
    remaining_balance: number;
  };
  low_stocks: StockBatch[];
  expired_stocks: StockBatch[];
  top_products: {
    id: number;
    productName: string;
    batch_no: string | null;
    price: number;
    total_quantity: number;
  }[];
  chart: { month: string; sales: number; purchases: number }[];
}

export interface StockBatch {
  id: number;
  product_id: number;
  batch_no: string;
  productStock: number;
  purchase_without_tax: number;
  purchase_with_tax: number;
  sales_price: number;
  wholesale_price: number;
  dealer_price: number;
  mfg_date: string | null;
  expire_date: string | null;
  product?: { id: number; productName: string; productCode?: string; alert_qty?: number } | null;
}

export interface StoreProduct {
  id: number;
  productName: string;
  composition_salt?: string | null;
  productCode: string | null;
  hsn_code?: string | null;
  drug_schedule?: 'General' | 'H' | 'H1' | 'X' | string | null;
  rack_location?: string | null;
  pack_size?: number;
  loose_unit_name?: string | null;
  allow_loose_sale?: boolean;
  category_id: number | null;
  unit_id: number | null;
  type_id: number | null;
  manufacturer_id: number | null;
  box_size_id: number | null;
  tax_id: number | null;
  tax_type: string | null;
  alert_qty: number | null;
  purchase_without_tax: number;
  purchase_with_tax: number;
  profit_percent?: number;
  sales_price: number;
  wholesale_price: number;
  dealer_price?: number;
  images?: string[] | null;
  stocks_sum_product_stock?: number;
  category?: { id: number; categoryName: string } | null;
  unit?: { id: number; unitName: string } | null;
  tax?: { id: number; name: string; rate: number } | null;
  manufacterer?: { id: number; name: string } | null;
  stocks?: StockBatch[];
}

export interface CatalogMeta {
  categories: { id: number; categoryName: string }[];
  units: { id: number; unitName: string }[];
  medicine_types: { id: number; name: string }[];
  manufacturers: { id: number; name: string }[];
  box_sizes: { id: number; name: string }[];
  taxes: { id: number; name: string; rate: number }[];
  suggested_code: string;
  barcode_types?: string[];
}

export interface StoreParty {
  id: number;
  name: string;
  type: 'Retailer' | 'Dealer' | 'Wholesaler' | 'Supplier' | string;
  phone: string | null;
  email: string | null;
  address: string | null;
  due: number;
  opening_balance?: number;
  sales_dues?: { id: number; invoiceNumber: string; dueAmount: number }[];
  purchases_dues?: { id: number; invoiceNumber: string; dueAmount: number }[];
}

export interface BusinessInvoiceInfo {
  id: number;
  companyName: string;
  address?: string | null;
  phoneNumber?: string | null;
  tax_name?: string | null;
  tax_no?: string | null;
  dl_number?: string | null;
  app_mode?: 'pharmacy' | 'hospital';
  pictureUrl?: string | null;
}

export interface BusinessInvoiceSettings {
  invoice_logo?: string | null;
  email?: string | null;
  dl_no?: string | null;
  invoice_note?: string | null;
}

export interface StoreSaleDetail {
  id: number;
  product_id: number;
  stock_id: number;
  batch_no: string;
  expire_date?: string | null;
  price: number;
  net_price?: number;
  discount_amount?: number;
  gst_rate?: number;
  tax_type?: 'cgst_sgst' | 'igst' | string;
  cgst_percent?: number;
  cgst_amount?: number;
  sgst_percent?: number;
  sgst_amount?: number;
  igst_percent?: number;
  igst_amount?: number;
  quantities: number;
  sale_unit_type?: 'strip' | 'loose' | string;
  pack_size?: number;
  product?: { id: number; productName: string; productCode?: string | null } | null;
}

export interface StoreSale {
  id: number;
  invoiceNumber: string;
  saleDate: string;
  created_at?: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  discountAmount: number;
  tax_amount: number;
  shipping_charge: number;
  lossProfit: number;
  isPaid: boolean;
  sale_returns_count?: number;
  meta?: {
    note?: string | null;
    tax_type?: 'cgst_sgst' | 'igst' | string;
    gst_inclusive?: boolean;
    taxable_subtotal?: number;
    total_cgst?: number;
    total_sgst?: number;
    total_igst?: number;
    line_discount?: number;
    final_discount?: number;
    doctor_name?: string | null;
    age_gender?: string | null;
  } | null;
  business?: BusinessInvoiceInfo | null;
  party?: { id: number; name: string; phone?: string | null; address?: string | null; type?: string } | null;
  payment_type?: { id: number; name: string } | null;
  tax?: { id: number; name: string; rate: number } | null;
  details?: StoreSaleDetail[];
}

export interface StorePurchase {
  id: number;
  invoiceNumber: string;
  purchaseDate: string;
  created_at?: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  discountAmount: number;
  tax_id?: number | null;
  tax_amount: number;
  shipping_charge?: number;
  isPaid: boolean;
  purchase_returns_count?: number;
  party?: { id: number; name: string; phone?: string } | null;
  payment_type?: { id: number; name: string } | null;
  tax?: { id: number; name: string; rate: number } | null;
  details?: {
    id: number;
    product_id: number;
    batch_no: string;
    quantities: number;
    free_qty?: number;
    scheme_discount_pct?: number;
    effective_landed_cost?: number;
    purchase_without_tax?: number;
    purchase_with_tax: number;
    sales_price: number;
    product?: { id: number; productName: string } | null;
  }[];
}

export interface NearExpirySummary {
  expired_count: number;
  expired_value: number;
  days_30_count: number;
  days_30_value: number;
  days_60_count: number;
  days_60_value: number;
  days_90_count: number;
  days_90_value: number;
}

export interface NearExpiryItem {
  id: number;
  product_id: number;
  batch_no: string;
  expire_date: string;
  days_to_expiry: number;
  productStock: number;
  purchase_with_tax: number;
  sales_price: number;
  stock_value: number;
  product?: {
    id: number;
    productName: string;
    productCode?: string | null;
    rack_location?: string | null;
    drug_schedule?: string | null;
    unit?: { id: number; unitName: string } | null;
  } | null;
  last_vendor?: {
    purchase_id: number;
    invoiceNumber: string;
    party_id: number | null;
    name: string | null;
    phone: string | null;
  } | null;
}

export interface PurchaseReturnSummary {
  total_return_amount: number;
  pending_count: number;
  pending_amount: number;
  settled_count: number;
  settled_amount: number;
  adjusted_count: number;
  adjusted_amount: number;
}
