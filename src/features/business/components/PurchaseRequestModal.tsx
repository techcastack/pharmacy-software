import { useEffect, useState, type FormEvent } from 'react';
import { Mail, Plus, Printer, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import type { StoreParty, StoreProduct } from '@/features/business/types';
import type {
  PurchaseRequest,
  PurchaseRequestItem,
} from '@/features/business/purchaseRequests';

interface PurchaseRequestModalProps {
  open: boolean;
  onClose: () => void;
  products: StoreProduct[];
  suppliers: StoreParty[];
  initialRequest?: PurchaseRequest | null;
  initialItems?: PurchaseRequestItem[];
  loading?: boolean;
  onSave: (data: {
    id?: number;
    party_id: number | null;
    vendor_name: string;
    items: PurchaseRequestItem[];
    print?: boolean;
  }) => void;
}

export function printPurchaseRequestSheet(pr: PurchaseRequest) {
  const rowsHtml = pr.items
    .map(
      (item, idx) => `
      <tr>
        <td style="border:1px solid #475569;padding:6px 8px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #475569;padding:6px 8px;font-weight:600;">${item.product_name}</td>
        <td style="border:1px solid #475569;padding:6px 8px;text-align:center;font-weight:700;">${item.qty}</td>
      </tr>`,
    )
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>Purchase Request ${pr.request_no}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 24px; }
    h2 { margin: 0 0 4px; }
    .meta { display: flex; justify-content: space-between; margin: 16px 0; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { border: 1px solid #475569; background: #f1f5f9; padding: 8px; text-align: left; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <h2>Purchase Request — ${pr.request_no}</h2>
  <div class="meta">
    <div>
      <strong>Vendor:</strong> ${pr.party?.name ?? pr.vendor_name ?? 'Any Vendor'}<br/>
      ${pr.party?.phone ? `<strong>Phone:</strong> ${pr.party.phone}<br/>` : ''}
      ${pr.party?.email ? `<strong>Email:</strong> ${pr.party.email}` : ''}
    </div>
    <div style="text-align:right;">
      <strong>Date:</strong> ${pr.request_date}<br/>
      <strong>Status:</strong> ${pr.status}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:50px;text-align:center;">SL</th>
        <th>Product Name</th>
        <th style="width:90px;text-align:center;">Qty</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=800,height=600');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}

export function PurchaseRequestModal({
  open,
  onClose,
  products,
  suppliers,
  initialRequest,
  initialItems,
  loading = false,
  onSave,
}: PurchaseRequestModalProps) {
  const [partyId, setPartyId] = useState<number | ''>('');
  const [rows, setRows] = useState<Array<{ product_id: number | ''; qty: string }>>([
    { product_id: '', qty: '10' },
  ]);

  useEffect(() => {
    if (!open) return;
    if (initialRequest) {
      setPartyId(initialRequest.party_id ?? '');
      setRows(
        initialRequest.items.length > 0
          ? initialRequest.items.map((i) => ({ product_id: i.product_id, qty: String(i.qty) }))
          : [{ product_id: '', qty: '10' }],
      );
    } else if (initialItems && initialItems.length > 0) {
      setPartyId('');
      setRows(initialItems.map((i) => ({ product_id: i.product_id, qty: String(i.qty) })));
    } else {
      setPartyId('');
      setRows([{ product_id: '', qty: '10' }]);
    }
  }, [open, initialRequest, initialItems]);

  const selectedVendor = suppliers.find((s) => s.id === Number(partyId));

  const submitWithMode = (shouldPrint: boolean) => {
    const validItems: PurchaseRequestItem[] = [];
    for (const r of rows) {
      if (!r.product_id) continue;
      const prod = products.find((p) => p.id === Number(r.product_id));
      validItems.push({
        product_id: Number(r.product_id),
        product_name: prod?.productName ?? 'Product',
        qty: Math.max(1, Number(r.qty) || 1),
      });
    }
    if (validItems.length === 0) return;
    onSave({
      id: initialRequest?.id,
      party_id: partyId ? Number(partyId) : null,
      vendor_name: selectedVendor?.name ?? 'Any Vendor',
      items: validItems,
      print: shouldPrint,
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitWithMode(false);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        initialRequest
          ? `Edit Purchase Request — ${initialRequest.request_no}`
          : 'Create Purchase Request'
      }
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Vendor
          </label>
          <SearchableSelect
            value={partyId}
            onChange={(v) => setPartyId(v ? Number(v) : '')}
            placeholder="Select Vendor..."
            searchPlaceholder="Search vendor & press Enter..."
            options={[
              { value: '', label: 'Select Vendor...' },
              ...suppliers.map((s) => ({
                value: s.id,
                label: `${s.name}${s.email ? ` — ${s.email}` : s.phone ? ` (${s.phone})` : ''}`,
              })),
            ]}
          />
          {selectedVendor && selectedVendor.email && !initialRequest && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Mail className="h-3.5 w-3.5" />
              Purchase request email will be sent automatically to <strong>{selectedVendor.email}</strong>
            </p>
          )}
          {selectedVendor && !selectedVendor.email && !initialRequest && (
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
              This vendor has no email saved. Add their email under Vendors to send mail automatically.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Products &amp; Quantities
            </label>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setRows((prev) => [...prev, { product_id: '', qty: '10' }])}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Another Product
            </Button>
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {rows.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <SearchableSelect
                  value={row.product_id}
                  onChange={(v) =>
                    setRows((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, product_id: v ? Number(v) : '' } : item,
                      ),
                    )
                  }
                  placeholder="Choose Product..."
                  searchPlaceholder="Search product & press Enter..."
                  options={[
                    { value: '', label: 'Choose Product...' },
                    ...products.map((p) => ({
                      value: p.id,
                      label: `${p.productName}${p.productCode ? ` (${p.productCode})` : ''}`,
                    })),
                  ]}
                />
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Qty"
                  value={row.qty}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, qty: e.target.value } : item)),
                    )
                  }
                  className="h-10 w-24 shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                {rows.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                    className="h-10 w-10 shrink-0 !p-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            loading={loading}
            onClick={() => submitWithMode(true)}
          >
            <Printer className="h-4 w-4" />
            Save &amp; Print
          </Button>
          <Button type="submit" loading={loading}>
            {initialRequest ? 'Update Request' : 'Save Purchase Request'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
