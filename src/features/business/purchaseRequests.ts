import { api } from '@/lib/api';
import type { StorePurchase } from './types';

export interface PurchaseRequestItem {
  id?: number;
  purchase_request_id?: number;
  product_id: number;
  product_name: string;
  qty: number;
}

export interface PurchaseRequest {
  id: number;
  business_id: number;
  party_id: number | null;
  purchase_id?: number | null;
  vendor_name: string | null;
  party?: { id: number; name: string; email?: string | null; phone?: string | null } | null;
  purchase?: StorePurchase | null;
  request_no: string;
  request_date: string;
  status: 'Pending' | 'Accepted' | 'Cancelled';
  items: PurchaseRequestItem[];
}

export interface PurchaseRequestPayload {
  party_id: number | null;
  vendor_name?: string;
  items: { product_id: number; product_name?: string; qty: number }[];
}

export async function fetchPurchaseRequests(search = '') {
  const { data } = await api.get<{ data: PurchaseRequest[] }>('/spa/business/purchase-requests', {
    params: search ? { search } : undefined,
  });
  return data.data;
}

export async function fetchPurchaseRequest(id: number) {
  const { data } = await api.get<{ data: PurchaseRequest }>(`/spa/business/purchase-requests/${id}`);
  return data.data;
}

export function buildPurchaseRequestWaLink(pr: PurchaseRequest, storeName = 'Store'): string | null {
  const raw = pr.party?.phone ?? '';
  let digits = raw.replace(/\D+/g, '');
  if (!digits) return null;
  if (digits.length === 10) digits = `91${digits}`;
  else if (digits.length === 11 && digits.startsWith('0')) digits = `91${digits.slice(1)}`;

  const vendorName = pr.party?.name ?? pr.vendor_name ?? 'Vendor';
  const lines = pr.items.map((it) => `• ${it.product_name} × ${it.qty}`);
  const text =
    `Hello ${vendorName},\n` +
    `New Purchase Request *${pr.request_no}* from *${storeName}* (Date: ${pr.request_date}).\n\n` +
    `${lines.join('\n')}\n\n` +
    'Please confirm availability, batch details & pricing.';
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export async function createPurchaseRequest(payload: PurchaseRequestPayload) {
  const { data } = await api.post<{
    message: string;
    mail_sent?: boolean;
    whatsapp_sent?: boolean;
    whatsapp_url?: string | null;
    data: PurchaseRequest;
  }>('/spa/business/purchase-requests', payload);
  return data;
}

export async function updatePurchaseRequest(id: number, payload: PurchaseRequestPayload) {
  const { data } = await api.put<{ message: string; data: PurchaseRequest }>(
    `/spa/business/purchase-requests/${id}`,
    payload,
  );
  return data;
}

export async function updatePurchaseRequestStatus(
  id: number,
  status: 'Pending' | 'Accepted' | 'Cancelled',
) {
  const { data } = await api.patch<{ message: string; data: PurchaseRequest }>(
    `/spa/business/purchase-requests/${id}/status`,
    { status },
  );
  return data;
}

export async function deletePurchaseRequest(id: number) {
  const { data } = await api.delete<{ message: string }>(`/spa/business/purchase-requests/${id}`);
  return data;
}
