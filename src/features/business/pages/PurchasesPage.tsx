import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Calculator, Check, Download, Eye, FileText, MessageCircle, Minus, MoreVertical, Package, Pencil, Plus, Printer, RotateCcw, Search, Trash2, Upload, UserPlus, X } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CalculatorModal } from '@/components/ui/CalculatorModal';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { PageHeader } from '@/components/ui/PageHeader';
import { PurchaseRequestModal, printPurchaseRequestSheet } from '@/features/business/components/PurchaseRequestModal';
import {
  buildPurchaseRequestWaLink,
  createPurchaseRequest,
  fetchPurchaseRequest,
  fetchPurchaseRequests,
  updatePurchaseRequest,
  updatePurchaseRequestStatus,
  type PurchaseRequest,
  type PurchaseRequestPayload,
} from '@/features/business/purchaseRequests';
import {
  bizKeys,
  createPurchase,
  createPurchaseReturn,
  deletePurchase,
  fetchNearExpiry,
  fetchPurchaseReturns,
  fetchPurchases,
  fetchPurchasesInit,
  importPurchaseCsv,
  saveParty,
  updatePurchaseReturnSettlement,
} from '@/features/business/api';
import type { NearExpiryItem, StoreProduct, StorePurchase } from '@/features/business/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { assetUrl, extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';
import { formatDateDMY } from '@/lib/format';

type Tab = 'new' | 'requests' | 'list' | 'returns' | 'near-expiry';

interface PurchaseLine {
  product_id: number;
  name: string;
  image?: string | null;
  batch_no: string;
  qty: number;
  free_qty: number;
  scheme_discount_pct: number;
  purchase_without_tax: number;
  purchase_with_tax: number;
  profit_percent: number;
  sales_price: number;
  wholesale_price: number;
  dealer_price: number;
  mfg_date: string;
  expire_date: string;
}

const fmtQty = (n: number | string | null | undefined) => parseFloat(Number(n || 0).toFixed(2));

export function PurchasesPage({ initialTab = 'list' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { money, general } = useSiteConfig();
  const tab = initialTab;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [partyId, setPartyId] = useState<number | ''>('');
  const [draftModal, setDraftModal] = useState(false);
  const [purchaseDrafts, setPurchaseDrafts] = useState<
    Array<{
      id: string;
      savedAt: string;
      partyId: number | '';
      partyName: string;
      lines: typeof lines;
      taxId: number | '';
      customTaxRate: string;
      discountType: 'flat' | 'percent';
      discountVal: string;
      shipping: string;
      received: string;
      billDate: string;
    }>
  >(() => {
    try {
      const raw = localStorage.getItem('medstack:purchase:drafts');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [paymentTypeId, setPaymentTypeId] = useState<number | ''>('');
  const [taxId, setTaxId] = useState<number | ''>('');
  const [customTaxRate, setCustomTaxRate] = useState('0');
  const [discountVal, setDiscountVal] = useState('0');
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [shipping, setShipping] = useState('0');
  const [received, setReceived] = useState('');
  const [billDate, setBillDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [printAfterSave, setPrintAfterSave] = useState(false);
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const [posSearch, setPosSearch] = useState('');
  const [calcOpen, setCalcOpen] = useState(false);

  // Add Items Modal (POS-style)
  const [addProd, setAddProd] = useState<StoreProduct | null>(null);
  const [editingLineIdx, setEditingLineIdx] = useState<number | null>(null);
  const [mQty, setMQty] = useState('1');
  const [mFreeQty, setMFreeQty] = useState('0');
  const [mSchemeDisc, setMSchemeDisc] = useState('0');
  const [mPurExcl, setMPurExcl] = useState('0');
  const [mTaxId, setMTaxId] = useState<string>('');
  const [mTaxRate, setMTaxRate] = useState('0');
  const [mPurIncl, setMPurIncl] = useState('0');
  const [mProfit, setMProfit] = useState('0');
  const [mSale, setMSale] = useState('0');
  const [mWholesale, setMWholesale] = useState('0');
  const [mDealer, setMDealer] = useState('0');
  const [mBatch, setMBatch] = useState('');
  const [mMfgDate, setMMfgDate] = useState('');
  const [mExpire, setMExpire] = useState('');

  const [invoicePurchase, setInvoicePurchase] = useState<StorePurchase | null>(null);
  const [openActionPurchase, setOpenActionPurchase] = useState<{ id: number; top: number; left: number } | null>(null);
  const [paymentsPurchase, setPaymentsPurchase] = useState<StorePurchase | null>(null);
  const [retPurchase, setRetPurchase] = useState<StorePurchase | null>(null);
  const [retQtys, setRetQtys] = useState<Record<number, number>>({});
  const [retStatusFilter, setRetStatusFilter] = useState('');
  const [expiryBucket, setExpiryBucket] = useState<'all' | 'expired' | '30' | '60' | '90'>('all');
  const [cnTarget, setCnTarget] = useState<Record<string, unknown> | null>(null);
  const [cnNo, setCnNo] = useState('');
  const [cnDate, setCnDate] = useState('');
  const [cnAmount, setCnAmount] = useState('');
  const [cnStatus, setCnStatus] = useState<'pending' | 'settled' | 'adjusted'>('pending');
  const [cnNote, setCnNote] = useState('');
  const [csvModal, setCsvModal] = useState(false);
  const [csvPartyId, setCsvPartyId] = useState<number | ''>('');
  const [csvFile, setCsvFile] = useState<File | null>(null);

  const csvMut = useMutation({
    mutationFn: () => importPurchaseCsv(Number(csvPartyId), csvFile!),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setCsvModal(false);
      setCsvFile(null);
      qc.invalidateQueries({ queryKey: ['business', 'purchases'] });
      qc.invalidateQueries({ queryKey: ['business', 'stocks'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const downloadSamplePurchaseCsv = () => {
    const csv =
      'product_name,batch_no,qty,free_qty,scheme_discount_pct,purchase_price,sales_price,expire_date,mfg_date,hsn_code\nParacetamol 650mg,D-201,10,1,0,20.00,32.00,2027-12-31,2026-01-15,30049099\n';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'distributor-purchase-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };
  const [supModal, setSupModal] = useState(false);
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [printPrAfterSave, setPrintPrAfterSave] = useState(false);
  const searchParams = useSearch({ strict: false }) as { request_id?: number };
  const activeRequestId = searchParams?.request_id ? Number(searchParams.request_id) : null;
  const [prModal, setPrModal] = useState(false);
  const [editingPr, setEditingPr] = useState<PurchaseRequest | null>(null);
  const [requestedQtyMap, setRequestedQtyMap] = useState<Record<number, number> | null>(null);
  const [activeRequestNo, setActiveRequestNo] = useState<string | null>(null);

  const requestsQuery = useQuery({
    queryKey: ['business', 'purchase-requests', search],
    queryFn: () => fetchPurchaseRequests(search),
    enabled: tab === 'requests',
  });

  const acceptedRequestQuery = useQuery({
    queryKey: ['business', 'purchase-request', activeRequestId],
    queryFn: () => fetchPurchaseRequest(activeRequestId!),
    enabled: tab === 'new' && Boolean(activeRequestId),
  });

  useEffect(() => {
    const req = acceptedRequestQuery.data;
    if (tab === 'new' && req) {
      setPartyId(req.party_id ?? '');
      const qtyMap: Record<number, number> = {};
      req.items.forEach((it) => {
        qtyMap[it.product_id] = it.qty;
      });
      setRequestedQtyMap(qtyMap);
      setActiveRequestNo(req.request_no);
      setLines([]);
      setMsg(`Loaded Purchase Request ${req.request_no}. Showing only requested products.`);
    }
  }, [tab, acceptedRequestQuery.data]);

  const createPrMut = useMutation({
    mutationFn: createPurchaseRequest,
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['business', 'purchase-requests'] });
      setPrModal(false);
      setEditingPr(null);
      setMsg(res.message);
      if (printPrAfterSave && res.data) {
        printPurchaseRequestSheet(res.data);
      }
      setPrintPrAfterSave(false);
    },
    onError: (e) => {
      setPrintPrAfterSave(false);
      setErr(extractApiError(e));
    },
  });

  const updatePrMut = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: PurchaseRequestPayload }) =>
      updatePurchaseRequest(id, payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['business', 'purchase-requests'] });
      setPrModal(false);
      setEditingPr(null);
      setMsg(res.message);
      if (printPrAfterSave && res.data) {
        printPurchaseRequestSheet(res.data);
      }
      setPrintPrAfterSave(false);
    },
    onError: (e) => {
      setPrintPrAfterSave(false);
      setErr(extractApiError(e));
    },
  });

  const statusPrMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'Pending' | 'Accepted' | 'Cancelled' }) =>
      updatePurchaseRequestStatus(id, status),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['business', 'purchase-requests'] });
      setMsg(res.message);
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const quickSupMut = useMutation({
    mutationFn: () =>
      saveParty(null, {
        name: supName,
        type: 'Supplier',
        phone: supPhone || null,
        email: supEmail.trim(),
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setSupModal(false);
      setSupName('');
      setSupPhone('');
      setSupEmail('');
      if (res.data?.id) setPartyId(res.data.id);
      qc.invalidateQueries({ queryKey: bizKeys.purchasesInit });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const initQuery = useQuery({ queryKey: bizKeys.purchasesInit, queryFn: fetchPurchasesInit });
  const listQuery = useQuery({
    queryKey: bizKeys.purchases({ page, search }),
    queryFn: () => fetchPurchases({ page, search }),
    enabled: tab === 'list',
  });
  const returnsQuery = useQuery({
    queryKey: bizKeys.purchaseReturns({ page, search, settlement_status: retStatusFilter }),
    queryFn: () =>
      fetchPurchaseReturns({ page, search, settlement_status: retStatusFilter || undefined }),
    enabled: tab === 'returns',
  });
  const nearExpiryQuery = useQuery({
    queryKey: bizKeys.nearExpiry({ page, search, bucket: expiryBucket }),
    queryFn: () => fetchNearExpiry({ page, search, bucket: expiryBucket }),
    enabled: tab === 'near-expiry',
  });
  const cnMut = useMutation({
    mutationFn: () =>
      updatePurchaseReturnSettlement(Number(cnTarget!.id), {
        credit_note_no: cnNo.trim() || undefined,
        credit_note_date: cnDate || undefined,
        credit_note_amount: cnAmount !== '' ? Number(cnAmount) : undefined,
        settlement_status: cnStatus,
        settlement_note: cnNote.trim() || undefined,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setCnTarget(null);
      qc.invalidateQueries({ queryKey: ['business', 'purchase-returns'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveMut = useMutation({
    mutationFn: () =>
      createPurchase({
        party_id: Number(partyId),
        purchase_request_id: activeRequestId ?? undefined,
        payment_type_id: Number(paymentTypeId || initQuery.data?.payment_types[0]?.id),
        tax_id: taxId || null,
        tax_rate: Number(customTaxRate || 0),
        discountAmount: Number(discountVal || 0),
        discount_type: discountType,
        shipping_charge: Number(shipping || 0),
        receive_amount: received === '' ? total : Number(received),
        purchaseDate: billDate,
        items: lines,
      } as never),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setLines([]);
      setReceived('');
      setRequestedQtyMap(null);
      setActiveRequestNo(null);
      qc.invalidateQueries({ queryKey: ['business', 'purchases'] });
      qc.invalidateQueries({ queryKey: ['business', 'purchase-requests'] });
      qc.invalidateQueries({ queryKey: bizKeys.purchasesInit });
      qc.invalidateQueries({ queryKey: ['business', 'stocks'] });
      qc.invalidateQueries({ queryKey: ['business', 'dashboard'] });
      if (printAfterSave && res.data) {
        setInvoicePurchase(res.data);
      } else {
        void navigate({ to: '/business/purchases' });
      }
      setPrintAfterSave(false);
    },
    onError: (e) => {
      setPrintAfterSave(false);
      setErr(extractApiError(e));
    },
  });

  const delMut = useMutation({
    mutationFn: deletePurchase,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['business', 'purchases'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const retMut = useMutation({
    mutationFn: () => {
      const items = Object.entries(retQtys)
        .filter(([, q]) => q > 0)
        .map(([id, qty]) => ({ purchase_detail_id: Number(id), return_qty: qty }));
      return createPurchaseReturn({ purchase_id: retPurchase!.id, items });
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setRetPurchase(null);
      qc.invalidateQueries({ queryKey: ['business', 'purchases'] });
      qc.invalidateQueries({ queryKey: ['business', 'purchase-returns'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const openAddItemModal = (p: StoreProduct) => {
    setEditingLineIdx(null);
    setAddProd(p);
    setMQty(requestedQtyMap?.[p.id] ? String(requestedQtyMap[p.id]) : '1');
    setMFreeQty('0');
    setMSchemeDisc('0');
    const exclNum = Number(p.purchase_without_tax ?? 0);
    const inclNum = Number(p.purchase_with_tax ?? 0);
    setMPurExcl(String(exclNum > 0 ? exclNum : inclNum));
    setMPurIncl(String(inclNum > 0 ? inclNum : exclNum));
    const taxesList = initQuery.data?.taxes ?? [];
    const prodTax = p.tax;
    let matchedTaxId = prodTax?.id ? String(prodTax.id) : '';
    let matchedRate = Number(prodTax?.rate ?? 0);
    if (!matchedRate && exclNum > 0 && inclNum > exclNum) {
      const inferred = ((inclNum - exclNum) / exclNum) * 100;
      const closest = taxesList.find((t) => Math.abs(Number(t.rate) - inferred) <= 0.6);
      if (closest) {
        matchedTaxId = String(closest.id);
        matchedRate = Number(closest.rate);
      } else {
        matchedRate = Number(inferred.toFixed(2));
      }
    }
    setMTaxId(matchedTaxId);
    setMTaxRate(String(matchedRate));
    setMProfit(String(p.profit_percent ?? 0));
    setMSale(String(p.sales_price ?? 0));
    setMWholesale(String(p.wholesale_price ?? p.sales_price ?? 0));
    setMDealer(String(p.dealer_price ?? p.sales_price ?? 0));
    setMBatch(`P-${Date.now().toString().slice(-4)}`);
    setMMfgDate('');
    setMExpire('');
  };

  const openEditLineModal = (item: PurchaseLine, idx: number) => {
    const prod = initQuery.data?.products.find((p) => p.id === item.product_id);
    setEditingLineIdx(idx);
    setAddProd(
      prod ?? ({
        id: item.product_id,
        productName: item.name,
        images: item.image ? [item.image] : [],
        sales_price: item.sales_price,
        purchase_without_tax: item.purchase_without_tax,
        purchase_with_tax: item.purchase_with_tax,
        wholesale_price: item.wholesale_price,
      } as StoreProduct),
    );
    setMQty(String(item.qty));
    setMFreeQty(String(item.free_qty ?? 0));
    setMSchemeDisc(String(item.scheme_discount_pct ?? 0));
    setMPurExcl(String(item.purchase_without_tax));
    setMPurIncl(String(item.purchase_with_tax));
    setMProfit(String(item.profit_percent));
    setMSale(String(item.sales_price));
    setMWholesale(String(item.wholesale_price));
    setMDealer(String(item.dealer_price));
    setMBatch(item.batch_no);
    setMMfgDate(item.mfg_date ?? '');
    setMExpire(item.expire_date);
    setMTaxId('');
    const computedRate =
      item.purchase_without_tax > 0 && item.purchase_with_tax > item.purchase_without_tax
        ? (((item.purchase_with_tax - item.purchase_without_tax) / item.purchase_without_tax) * 100).toFixed(2).replace(/\.00$/, '')
        : '0';
    setMTaxRate(computedRate);
  };

  const resetAddItemModal = () => {
    if (!addProd) return;
    openAddItemModal(addProd);
  };

  const confirmAddItem = (e: FormEvent) => {
    e.preventDefault();
    if (!addProd) return;
    const newLine: PurchaseLine = {
      product_id: addProd.id,
      name: addProd.productName,
      image: addProd.images?.[0] ?? null,
      batch_no: mBatch || `P-${Date.now().toString().slice(-4)}`,
      qty: Number(mQty || 1),
      free_qty: Math.max(0, Number(mFreeQty || 0)),
      scheme_discount_pct: Math.min(100, Math.max(0, Number(mSchemeDisc || 0))),
      purchase_without_tax: Number(mPurExcl || 0),
      purchase_with_tax: Number(mPurIncl || 0),
      profit_percent: Number(mProfit || 0),
      sales_price: Number(mSale || 0),
      wholesale_price: Number(mWholesale || 0),
      dealer_price: Number(mDealer || 0),
      mfg_date: mMfgDate,
      expire_date: mExpire,
    };
    setLines((prev) =>
      editingLineIdx !== null
        ? prev.map((l, i) => (i === editingLineIdx ? newLine : l))
        : [...prev, newLine],
    );
    setEditingLineIdx(null);
    setAddProd(null);
  };

  const filteredProducts = useMemo(() => {
    const q = posSearch.toLowerCase().trim();
    return (initQuery.data?.products ?? []).filter((p) => {
      if (requestedQtyMap && !Object.prototype.hasOwnProperty.call(requestedQtyMap, p.id)) {
        return false;
      }
      return (
        !q ||
        p.productName.toLowerCase().includes(q) ||
        (p.productCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [initQuery.data, posSearch, requestedQtyMap]);

  const subtotal = lines.reduce((sum, l) => {
    const gross = l.purchase_with_tax * l.qty;
    const disc = Math.min(100, Math.max(0, Number(l.scheme_discount_pct || 0)));
    return sum + gross * (1 - disc / 100);
  }, 0);
  const itemIncludedTax = lines.reduce((sum, l) => {
    const disc = Math.min(100, Math.max(0, Number(l.scheme_discount_pct || 0)));
    const diff = Math.max(0, Number(l.purchase_with_tax || 0) - Number(l.purchase_without_tax || 0));
    return sum + diff * l.qty * (1 - disc / 100);
  }, 0);
  const taxAmt = (subtotal * Number(customTaxRate || 0)) / 100;
  const subPlusTax = subtotal + taxAmt;
  const rawDisc = Number(discountVal || 0);
  const discAmt = discountType === 'percent' ? (subPlusTax * rawDisc) / 100 : rawDisc;
  const total = Math.max(0, subPlusTax - discAmt + Number(shipping || 0));
  const receiveNum = Number(received || 0);
  const changeAmt = Math.max(0, receiveNum - total);
  const dueAmt = Math.max(0, total - receiveNum);

  const resetPurchase = () => {
    setLines([]);
    setPartyId('');
    setTaxId('');
    setCustomTaxRate('0');
    setDiscountVal('0');
    setShipping('0');
    setReceived('');
    setBillDate(new Date().toISOString().slice(0, 10));
    setRequestedQtyMap(null);
    setActiveRequestNo(null);
  };

  const handleDraftClick = () => {
    if (lines.length > 0) {
      const supName =
        initQuery.data?.suppliers.find((s) => s.id === partyId)?.name ?? 'No Vendor Selected';
      const entry = {
        id: String(Date.now()),
        savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        partyId,
        partyName: supName,
        lines,
        taxId,
        customTaxRate,
        discountType,
        discountVal,
        shipping,
        received,
        billDate,
      };
      const next = [entry, ...purchaseDrafts];
      setPurchaseDrafts(next);
      try {
        localStorage.setItem('medstack:purchase:drafts', JSON.stringify(next));
      } catch {}
      resetPurchase();
      setMsg('Purchase saved to drafts.');
    } else {
      setDraftModal(true);
    }
  };

  const cols = useMemo<ColumnDef<StorePurchase, unknown>[]>(
    () => [
      {
        header: 'Date',
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatDateDMY(
              (row.original as StorePurchase & { created_at?: string }).created_at ?? row.original.purchaseDate,
            )}
          </span>
        ),
      },
      {
        header: 'Bill Date',
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatDateDMY(row.original.purchaseDate)}
          </span>
        ),
      },
      {
        header: 'Invoice No',
        cell: ({ row }) => <span>{row.original.invoiceNumber}</span>,
      },
      { header: 'Party Name', cell: ({ row }) => row.original.party?.name ?? '-' },
      { header: 'Total', cell: ({ row }) => money(row.original.totalAmount) },
      {
        header: 'Discount',
        cell: ({ row }) => money((row.original as StorePurchase & { discountAmount?: number }).discountAmount ?? 0),
      },
      { header: 'Paid', cell: ({ row }) => money(row.original.paidAmount) },
      {
        header: 'Due',
        cell: ({ row }) => (
          <span className={row.original.dueAmount > 0 ? 'text-rose-600' : ''}>
            {money(row.original.dueAmount)}
          </span>
        ),
      },
      {
        header: 'Payment',
        cell: ({ row }) =>
          (row.original as StorePurchase & { payment_type?: { name?: string } | null }).payment_type?.name ?? 'Cash',
      },
      {
        header: 'Status',
        cell: ({ row }) => (
          <Badge tone={row.original.dueAmount > 0 ? 'amber' : 'emerald'}>
            {row.original.dueAmount > 0 ? 'Partial Paid' : 'Paid'}
          </Badge>
        ),
      },
      {
        header: 'Actions',
        id: 'purchase_actions',
        cell: ({ row }) => {
          const p = row.original;
          const isOpen = openActionPurchase?.id === p.id;
          return (
            <div className="relative flex justify-center">
              <button
                type="button"
                onClick={(e) => {
                  if (isOpen) {
                    setOpenActionPurchase(null);
                  } else {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const menuH = 190;
                    const top = rect.bottom + menuH > window.innerHeight ? Math.max(8, rect.top - menuH) : rect.bottom + 4;
                    setOpenActionPurchase({ id: p.id, top, left: Math.max(8, rect.right - 176) });
                  }
                }}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Purchase actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {isOpen && openActionPurchase && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setOpenActionPurchase(null)} />
                  <div
                    style={{ top: openActionPurchase.top, left: openActionPurchase.left }}
                    className="fixed z-50 w-44 rounded-xl border border-slate-200 bg-white py-1.5 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionPurchase(null);
                        setInvoicePurchase(p);
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5 text-slate-500" />
                      Invoice
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionPurchase(null);
                        setPaymentsPurchase(p);
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5 text-slate-500" />
                      View Payments
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionPurchase(null);
                        setRetPurchase(p);
                        setRetQtys({});
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                      Purchase Return
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionPurchase(null);
                        setPartyId(p.party?.id ?? '');
                        setReceived(String(p.paidAmount ?? 0));
                        setLines(
                          (p.details ?? []).map((d) => ({
                            product_id: d.product_id,
                            name: d.product?.productName ?? 'Item',
                            image: null,
                            batch_no: d.batch_no ?? '',
                            qty: Number(d.quantities),
                            free_qty: Number(d.free_qty ?? 0),
                            scheme_discount_pct: Number(d.scheme_discount_pct ?? 0),
                            purchase_without_tax: Number(d.purchase_without_tax ?? d.purchase_with_tax),
                            purchase_with_tax: Number(d.purchase_with_tax),
                            profit_percent: 0,
                            sales_price: Number(d.purchase_with_tax),
                            wholesale_price: Number(d.purchase_with_tax),
                            dealer_price: Number(d.purchase_with_tax),
                            mfg_date: '',
                            expire_date: '',
                          })),
                        );
                        setMsg(`Loaded ${p.invoiceNumber} into Purchase form.`);
                        navigate({ to: '/business/purchases/new' });
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5 text-slate-500" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionPurchase(null);
                        if (window.confirm(`Delete purchase ${p.invoiceNumber}?`)) {
                          delMut.mutate(p.id);
                        }
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        },
      },
    ],
    [money, openActionPurchase],
  );

  return (
    <AppShell title="Purchases & Suppliers" navItems={BUSINESS_NAV} defaultCollapsed={tab === 'new'}>
      <div className="mx-auto w-full space-y-6">
        {msg && (
          <Alert variant="success" onClose={() => setMsg(null)}>
            {msg}
          </Alert>
        )}
        {tab !== 'new' && (
          <PageHeader
            title={
              tab === 'requests'
                ? 'Purchase Requests'
                : tab === 'returns'
                ? 'Purchase Returns & Credit Notes'
                : tab === 'near-expiry'
                ? 'Near-Expiry Radar'
                : 'Purchase History'
            }
            actions={
              tab === 'requests' ? (
                <Button
                  onClick={() => {
                    setEditingPr(null);
                    setPrModal(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  New Purchase Request
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {tab === 'list' && (
                    <Button type="button" size="sm" variant="secondary" onClick={() => setCsvModal(true)}>
                      <Upload className="h-4 w-4" />
                      Import CSV
                    </Button>
                  )}
                  <Link
                    to="/business/purchases/new"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-teal-500"
                  >
                    <Plus className="h-4 w-4" />
                    Purchase Entry
                  </Link>
                </div>
              )
            }
          />
        )}

        {err && (
          <Alert variant="error" onClose={() => setErr(null)}>
            {err}
          </Alert>
        )}

        {tab === 'new' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-11">
            {/* Product Picker (POS-style) */}
            <div className="space-y-4 lg:col-span-6">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  placeholder="Scan / Search Product by Code or Name..."
                  value={posSearch}
                  onChange={(e) => setPosSearch(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {requestedQtyMap && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/90 px-3.5 py-2 text-xs text-teal-900 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                  <span className="font-semibold">
                    Showing only Purchase Request {activeRequestNo ?? ''} products ({Object.keys(requestedQtyMap).length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRequestedQtyMap(null);
                      setActiveRequestNo(null);
                    }}
                    className="font-bold text-teal-700 hover:underline dark:text-teal-300 cursor-pointer"
                  >
                    Show All
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.length === 0 ? (
                  <p className="col-span-full rounded-2xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500 dark:border-slate-800">
                    No products found. Add products in Catalog first.
                  </p>
                ) : (
                  filteredProducts.map((p) => {
                    const thumb = assetUrl(p.images?.[0]);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => openAddItemModal(p)}
                        className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left transition-all hover:border-teal-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
                      >
                        <div>
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={p.productName}
                              className="h-24 w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-24 w-full items-center justify-center bg-slate-100 text-slate-400 dark:bg-slate-800">
                              <Package className="h-6 w-6" />
                            </div>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-2">
                          <div>
                            <p className="line-clamp-1 text-xs font-semibold text-slate-900 dark:text-white">
                              {p.productName}
                            </p>
                            {requestedQtyMap?.[p.id] !== undefined && (
                              <span className="mt-0.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                Req Qty: {requestedQtyMap[p.id]}
                              </span>
                            )}
                            <p className="truncate text-[11px] text-slate-500">
                              {p.category?.categoryName || p.productCode}
                            </p>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[11px] dark:border-slate-800">
                            <span className="font-bold text-teal-600">{money(p.purchase_with_tax ?? 0)}</span>
                            <Badge tone="slate">Stock: {fmtQty(p.stocks_sum_product_stock)}</Badge>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Purchase Cart & Checkout Panel */}
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                saveMut.mutate();
              }}
              className="flex min-h-[calc(100vh-7.5rem)] flex-col justify-between space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5"
            >
              <div className="flex flex-1 flex-col space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">Quick Action</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={resetPurchase}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 shadow-2xs transition hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/40 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                    <Link
                      to="/business/catalog/stocks"
                      className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Stock List
                    </Link>
                    <Link
                      to="/business/purchases"
                      className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Today Purchases
                    </Link>
                    <button
                      type="button"
                      onClick={() => setCalcOpen(true)}
                      title="Price & GST Calculator"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 shadow-2xs transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300 dark:hover:bg-teal-900/50 cursor-pointer"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      Calculator
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex gap-2">
                    <SearchableSelect
                      value={partyId}
                      onChange={(v) => setPartyId(v ? Number(v) : '')}
                      error={!partyId}
                      placeholder="Select Vendor * (Required)"
                      searchPlaceholder="Search vendor & press Enter..."
                      options={[
                        { value: '', label: 'Select Vendor * (Required)' },
                        ...(initQuery.data?.suppliers ?? []).map((s) => ({
                          value: s.id,
                          label: `${s.name}${s.phone ? ` (${s.phone})` : ''}`,
                        })),
                      ]}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setSupModal(true)}
                      title="Quick Add Vendor"
                      className="h-10 w-10 shrink-0 !p-0"
                    >
                      <UserPlus className="h-4 w-4" />
                    </Button>
                  </div>
                  {!partyId && (
                    <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      * Please select a vendor to enable Save &amp; Save &amp; Print.
                    </p>
                  )}
                </div>

                <div className="flex-1 min-h-[180px] max-h-[42vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold uppercase text-slate-900 dark:bg-slate-950 dark:text-white">
                      <tr className="border-b border-slate-200 dark:border-slate-800">
                        <th className="px-2 py-2">Image</th>
                        <th className="px-2 py-2">Items</th>
                        <th className="px-2 py-2">Batch</th>
                        <th className="px-2 py-2 text-right">Unit Price</th>
                        <th className="px-2 py-2 text-center">Qty</th>
                        <th className="px-2 py-2 text-right">Sub Total</th>
                        <th className="px-2 py-2 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {lines.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-8 text-center text-xs text-slate-400">
                            Click a product on the left to add batch &amp; pricing.
                          </td>
                        </tr>
                      ) : (
                        lines.map((item, idx) => {
                          const img = assetUrl(item.image);
                          return (
                            <tr key={`${item.product_id}-${item.batch_no}-${idx}`}>
                              <td className="px-2 py-2">
                                {img ? (
                                  <img
                                    src={img}
                                    alt={item.name}
                                    className="h-8 w-8 rounded-md border object-cover"
                                  />
                                ) : (
                                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-400 dark:bg-slate-800">
                                    <Package className="h-3.5 w-3.5" />
                                  </div>
                                )}
                              </td>
                              <td className="px-2 py-2 font-semibold text-slate-900 dark:text-white">
                                <div>{item.name}</div>
                                {(item.free_qty > 0 || item.scheme_discount_pct > 0) && (
                                  <div className="mt-0.5 flex flex-wrap gap-1">
                                    {item.free_qty > 0 && (
                                      <Badge tone="emerald">+{fmtQty(item.free_qty)} Free</Badge>
                                    )}
                                    {item.scheme_discount_pct > 0 && (
                                      <Badge tone="amber">-{fmtQty(item.scheme_discount_pct)}% Sch</Badge>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="px-2 py-2 text-slate-500">{item.batch_no}</td>
                              <td className="px-2 py-2 text-right">{money(item.purchase_with_tax)}</td>
                              <td className="px-2 py-2">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setLines((prev) =>
                                        prev
                                          .map((l, i) => (i === idx ? { ...l, qty: l.qty - 1 } : l))
                                          .filter((l) => l.qty > 0),
                                      )
                                    }
                                    className="rounded border p-0.5 cursor-pointer"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="w-5 text-center font-bold">{item.qty}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setLines((prev) =>
                                        prev.map((l, i) => (i === idx ? { ...l, qty: l.qty + 1 } : l)),
                                      )
                                    }
                                    className="rounded border p-0.5 cursor-pointer"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="px-2 py-2 text-right font-semibold">
                                {(() => {
                                  const gross = item.purchase_with_tax * item.qty;
                                  const disc = Math.min(100, Math.max(0, item.scheme_discount_pct || 0));
                                  const net = gross * (1 - disc / 100);
                                  const totalQty = item.qty + (item.free_qty || 0);
                                  const landed = totalQty > 0 ? net / totalQty : item.purchase_with_tax;
                                  return (
                                    <div>
                                      <div>{money(net)}</div>
                                      {(item.free_qty > 0 || disc > 0) && (
                                        <div className="text-[10px] font-medium text-teal-600 dark:text-teal-400">
                                          Eff: {money(landed)}/u
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                              </td>
                              <td className="px-2 py-2 text-center">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditLineModal(item, idx)}
                                    title="Edit item"
                                    className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setLines((prev) => prev.filter((_, i) => i !== idx))
                                    }
                                    title="Remove item"
                                    className="rounded border border-slate-200 p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 sm:grid-cols-2">
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="w-24 shrink-0 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        Receive Amount
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={received}
                        onChange={(e) => setReceived(e.target.value)}
                        className="h-9 w-full min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-24 shrink-0 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        Change Amount
                      </span>
                      <div className="flex h-9 flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white">
                        {money(changeAmt)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-24 shrink-0 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        Due Amount
                      </span>
                      <div className="flex h-9 flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-rose-600 dark:border-slate-700 dark:bg-slate-950">
                        {money(dueAmt)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="w-24 shrink-0 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        Payment Type
                      </label>
                      <select
                        value={paymentTypeId || initQuery.data?.payment_types[0]?.id || ''}
                        onChange={(e) => setPaymentTypeId(Number(e.target.value))}
                        className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        {initQuery.data?.payment_types.map((pt) => (
                          <option key={pt.id} value={pt.id}>{pt.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="w-24 shrink-0 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        Bill Date
                      </label>
                      <input
                        type="date"
                        value={billDate}
                        onChange={(e) => setBillDate(e.target.value)}
                        className="h-9 flex-1 rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex h-9 items-center justify-between rounded-xl bg-teal-50/70 px-3 dark:bg-teal-950/30">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Total</span>
                      <span className="text-base font-extrabold text-teal-600">{money(total)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="w-20 shrink-0 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        Tax
                      </label>
                      <div className="flex flex-1 items-center gap-1.5">
                        <select
                          value={taxId}
                          onChange={(e) => {
                            const id = e.target.value ? Number(e.target.value) : '';
                            setTaxId(id);
                            const found = initQuery.data?.taxes.find((t) => t.id === id);
                            setCustomTaxRate(found ? String(found.rate) : '0');
                          }}
                          className="h-9 w-full min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="">Custom / None</option>
                          {initQuery.data?.taxes.map((t) => (
                            <option key={t.id} value={t.id}>{t.name} ({t.rate}%)</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          placeholder="%"
                          value={customTaxRate}
                          onChange={(e) => {
                            setTaxId('');
                            setCustomTaxRate(e.target.value);
                          }}
                          className="h-9 w-16 shrink-0 rounded-xl border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                    </div>
                    {Number(customTaxRate || 0) > 0 ? (() => {
                      const selectedTax = initQuery.data?.taxes.find((t) => t.id === taxId);
                      const taxName = (selectedTax?.name ?? '').toUpperCase();
                      const rate = Number(customTaxRate || 0);
                      const isIgst = taxName.includes('IGST');
                      const halfRate = (rate / 2).toFixed(2).replace(/\.00$/, '');
                      return (
                        <div className="space-y-1 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                          {isIgst ? (
                            <div className="flex justify-between">
                              <span>IGST ({rate}%):</span>
                              <span className="font-bold text-teal-700 dark:text-teal-300">{money(taxAmt)}</span>
                            </div>
                          ) : (
                            <>
                              <div className="flex justify-between">
                                <span>CGST ({halfRate}%):</span>
                                <span className="font-bold text-teal-700 dark:text-teal-300">{money(taxAmt / 2)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>SGST ({halfRate}%):</span>
                                <span className="font-bold text-teal-700 dark:text-teal-300">{money(taxAmt / 2)}</span>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })() : itemIncludedTax > 0 ? (
                      <div className="space-y-1 rounded-lg bg-teal-50/70 px-2.5 py-1.5 text-[11px] font-medium text-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                        <div className="flex justify-between">
                          <span>Taxable (Excl. GST):</span>
                          <span className="font-bold">{money(Math.max(0, subtotal - itemIncludedTax))}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>CGST (Incl.):</span>
                          <span className="font-bold">{money(itemIncludedTax / 2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>SGST (Incl.):</span>
                          <span className="font-bold">{money(itemIncludedTax / 2)}</span>
                        </div>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between gap-2">
                      <label className="w-20 shrink-0 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        Discount
                      </label>
                      <div className="flex flex-1 items-center gap-1.5">
                        <select
                          value={discountType}
                          onChange={(e) => setDiscountType(e.target.value as 'flat' | 'percent')}
                          className="h-9 w-24 shrink-0 rounded-xl border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="flat">Flat</option>
                          <option value="percent">%</option>
                        </select>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0"
                          value={discountVal}
                          onChange={(e) => setDiscountVal(e.target.value)}
                          className="h-9 w-full min-w-0 flex-1 rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="w-20 shrink-0 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                        Delivery Cost
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0"
                        value={shipping}
                        onChange={(e) => setShipping(e.target.value)}
                        className="h-9 w-full min-w-0 flex-1 rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 min-[400px]:grid-cols-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleDraftClick}
                  className="!border-amber-500 !text-amber-600 hover:!bg-amber-50 dark:!border-amber-500/70 dark:!text-amber-400 dark:hover:!bg-amber-950/30"
                >
                  {lines.length > 0 ? 'Draft' : `Draft${purchaseDrafts.length > 0 ? ` (${purchaseDrafts.length})` : ''}`}
                </Button>
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={lines.length === 0 || !partyId}
                  loading={saveMut.isPending && !printAfterSave}
                  onClick={() => setPrintAfterSave(false)}
                  className="!border-indigo-500 !text-indigo-600 hover:!bg-indigo-50 dark:!border-indigo-500/70 dark:!text-indigo-400 dark:hover:!bg-indigo-950/30"
                >
                  Save
                </Button>
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={lines.length === 0 || !partyId}
                  loading={saveMut.isPending && printAfterSave}
                  onClick={() => setPrintAfterSave(true)}
                  className="!border-teal-600 !text-teal-600 hover:!bg-teal-50 dark:!border-teal-500/70 dark:!text-teal-400 dark:hover:!bg-teal-950/30"
                >
                  Save &amp; Print
                </Button>
              </div>
            </form>
          </div>
        )}

        {tab === 'requests' && (
          <DataTable
            columns={[
              {
                id: 'sl',
                header: 'SL.',
                cell: ({ row }) => <span className="font-bold">{row.index + 1}</span>,
              },
              {
                id: 'request_no',
                header: 'Request No',
                accessorKey: 'request_no',
                cell: ({ row }) => <span className="font-bold">{row.original.request_no}</span>,
              },
              {
                id: 'request_date',
                header: 'Date',
                accessorKey: 'request_date',
                cell: ({ row }) => <span>{formatDateDMY(row.original.request_date)}</span>,
              },
              {
                id: 'vendor_name',
                header: 'Vendor',
                cell: ({ row }) => (
                  <span className="font-semibold">
                    {row.original.party?.name ?? row.original.vendor_name ?? 'Any Vendor'}
                  </span>
                ),
              },
              {
                id: 'items',
                header: 'Products',
                cell: ({ row }) => (
                  <div className="space-y-0.5 text-xs">
                    {row.original.items.map((it, idx) => (
                      <div key={idx}>
                        {it.product_name} <span className="font-bold text-teal-600">× {it.qty}</span>
                      </div>
                    ))}
                  </div>
                ),
              },
              {
                id: 'totalQty',
                header: 'Total Qty',
                cell: ({ row }) => (
                  <span className="font-bold">
                    {row.original.items.reduce((s, it) => s + Number(it.qty || 0), 0)}
                  </span>
                ),
              },
              {
                id: 'status',
                header: 'Status',
                cell: ({ row }) => {
                  const st = row.original.status;
                  return (
                    <Badge tone={st === 'Accepted' ? 'emerald' : st === 'Cancelled' ? 'rose' : 'amber'}>
                      {st}
                    </Badge>
                  );
                },
              },
              {
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                  const req = row.original;
                  const waUrl = buildPurchaseRequestWaLink(
                    req,
                    initQuery.data?.business?.companyName || general.title || 'Store',
                  );
                  if (req.status === 'Accepted') {
                    const hasInvoice = Boolean(req.purchase);
                    return (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant={hasInvoice ? 'secondary' : 'primary'}
                          title={
                            hasInvoice
                              ? 'View Purchase Invoice'
                              : 'Complete Purchase Entry to generate invoice'
                          }
                          onClick={() => {
                            if (req.purchase) {
                              setInvoicePurchase(req.purchase);
                            } else {
                              navigate({
                                to: '/business/purchases/new',
                                search: { request_id: req.id } as never,
                              });
                            }
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {hasInvoice ? 'View Invoice' : 'Purchase Entry'}
                        </Button>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Send on WhatsApp"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    );
                  }
                  return (
                    <div className="flex items-center gap-1.5">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Send on WhatsApp"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        title="Edit Purchase Request"
                        onClick={() => {
                          setEditingPr(req);
                          setPrModal(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        title="Accept & Open Purchase Entry"
                        onClick={async () => {
                          await statusPrMut.mutateAsync({ id: req.id, status: 'Accepted' });
                          navigate({
                            to: '/business/purchases/new',
                            search: { request_id: req.id } as never,
                          });
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        title="Cancel Purchase Request"
                        onClick={() => {
                          statusPrMut.mutate({ id: req.id, status: 'Cancelled' });
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                },
              },
            ]}
            data={requestsQuery.data ?? []}
            isLoading={requestsQuery.isLoading}
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search request # or vendor..."
            emptyMessage="No purchase requests yet."
          />
        )}

        {tab === 'list' && (
          <DataTable
            columns={cols}
            data={(listQuery.data?.data ?? []).filter((r) => {
              const d = String(r.purchaseDate ?? '').slice(0, 10);
              if (fromDate && d && d < fromDate) return false;
              if (toDate && d && d > toDate) return false;
              return true;
            })}
            isLoading={listQuery.isLoading}
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            meta={listQuery.data?.meta}
            onPageChange={setPage}
            toolbarExtra={
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <label className="font-semibold text-slate-500">From</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <label className="font-semibold text-slate-500">To</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                {(fromDate || toDate) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setFromDate('');
                      setToDate('');
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            }
          />
        )}

        {tab === 'returns' && (
          <div className="space-y-4">
            {returnsQuery.data?.summary && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Returned</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    {money(returnsQuery.data.summary.total_return_amount)}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                    Pending Credit Notes ({returnsQuery.data.summary.pending_count})
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-amber-700 dark:text-amber-300">
                    {money(returnsQuery.data.summary.pending_amount)}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                    Settled / Adjusted ({returnsQuery.data.summary.settled_count + returnsQuery.data.summary.adjusted_count})
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                    {money(returnsQuery.data.summary.settled_amount + returnsQuery.data.summary.adjusted_amount)}
                  </p>
                </div>
              </div>
            )}
            <DataTable
              columns={[
                {
                  id: 'sl',
                  header: 'SL.',
                  cell: ({ row }) => <span className="font-bold">{(page - 1) * 10 + row.index + 1}</span>,
                },
                {
                  id: 'invoice_no',
                  header: 'Return #',
                  accessorKey: 'invoice_no',
                  cell: ({ row }) => <span className="font-bold">{String(row.original.invoice_no ?? '—')}</span>,
                },
                {
                  id: 'return_date',
                  header: 'Date',
                  accessorKey: 'return_date',
                  cell: ({ row }) => <span>{formatDateDMY(String(row.original.return_date ?? ''))}</span>,
                },
                {
                  id: 'name',
                  header: 'Vendor',
                  cell: ({ row }) => {
                    const purchase = row.original.purchase as { party?: { name?: string } } | undefined;
                    return (
                      <span>
                        {String(
                          purchase?.party?.name ??
                            row.original.party_name ??
                            row.original.supplier_name ??
                            '—',
                        )}
                      </span>
                    );
                  },
                },
                {
                  id: 'return_amount',
                  header: 'Return / CN Amt',
                  cell: ({ row }) => {
                    const cnAmt = Number(row.original.credit_note_amount ?? 0);
                    const retAmt = Number(row.original.total_return_amount ?? 0);
                    return <Badge tone="amber">{money(cnAmt > 0 ? cnAmt : retAmt)}</Badge>;
                  },
                },
                {
                  id: 'credit_note_no',
                  header: 'Credit Note #',
                  cell: ({ row }) => (
                    <span className="font-mono text-xs font-semibold">
                      {row.original.credit_note_no ? String(row.original.credit_note_no) : '—'}
                    </span>
                  ),
                },
                {
                  id: 'credit_note_date',
                  header: 'CN Date',
                  cell: ({ row }) => (
                    <span className="whitespace-nowrap text-xs">
                      {row.original.credit_note_date ? formatDateDMY(String(row.original.credit_note_date)) : '—'}
                    </span>
                  ),
                },
                {
                  id: 'settlement_status',
                  header: 'Status',
                  cell: ({ row }) => {
                    const st = String(row.original.settlement_status ?? 'pending');
                    return (
                      <Badge tone={st === 'settled' ? 'emerald' : st === 'adjusted' ? 'teal' : 'amber'}>
                        {st.charAt(0).toUpperCase() + st.slice(1)}
                      </Badge>
                    );
                  },
                },
                {
                  id: 'cn_action',
                  header: 'Credit Note',
                  cell: ({ row }) => {
                    const r = row.original;
                    const defaultAmt = Number(r.credit_note_amount ?? 0) || Number(r.total_return_amount ?? 0);
                    return (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setCnTarget(r);
                          setCnNo(String(r.credit_note_no ?? ''));
                          setCnDate(r.credit_note_date ? String(r.credit_note_date).slice(0, 10) : '');
                          setCnAmount(String(defaultAmt));
                          const rawSt = String(r.settlement_status ?? 'pending');
                          setCnStatus((rawSt === 'settled' || rawSt === 'adjusted' ? rawSt : 'pending'));
                          setCnNote(String(r.settlement_note ?? ''));
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Update CN
                      </Button>
                    );
                  },
                },
              ]}
              data={(returnsQuery.data?.data ?? []).filter((r) => {
                const d = String(r.return_date ?? r.created_at ?? '').slice(0, 10);
                if (fromDate && d && d < fromDate) return false;
                if (toDate && d && d > toDate) return false;
                return true;
              })}
              isLoading={returnsQuery.isLoading}
              search={search}
              onSearchChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              searchPlaceholder="Search return #, CN # or vendor..."
              meta={returnsQuery.data?.meta}
              onPageChange={setPage}
              toolbarExtra={
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <select
                    value={retStatusFilter}
                    onChange={(e) => {
                      setRetStatusFilter(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="">All Status</option>
                    <option value="pending">Pending CN</option>
                    <option value="adjusted">Adjusted</option>
                    <option value="settled">Settled</option>
                  </select>
                  <label className="font-semibold text-slate-500">From</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <label className="font-semibold text-slate-500">To</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  {(fromDate || toDate) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setFromDate('');
                        setToDate('');
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              }
              emptyMessage="No purchase returns recorded."
            />
          </div>
        )}

        {tab === 'near-expiry' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {(
                [
                  {
                    id: 'expired' as const,
                    label: 'Expired Stock',
                    count: nearExpiryQuery.data?.summary.expired_count ?? 0,
                    value: nearExpiryQuery.data?.summary.expired_value ?? 0,
                    tone: 'border-rose-300 bg-rose-50/60 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300',
                  },
                  {
                    id: '30' as const,
                    label: 'Expiring ≤ 30 Days',
                    count: nearExpiryQuery.data?.summary.days_30_count ?? 0,
                    value: nearExpiryQuery.data?.summary.days_30_value ?? 0,
                    tone: 'border-amber-300 bg-amber-50/60 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300',
                  },
                  {
                    id: '60' as const,
                    label: '31 – 60 Days',
                    count: nearExpiryQuery.data?.summary.days_60_count ?? 0,
                    value: nearExpiryQuery.data?.summary.days_60_value ?? 0,
                    tone: 'border-sky-300 bg-sky-50/60 text-sky-700 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300',
                  },
                  {
                    id: '90' as const,
                    label: '61 – 90 Days',
                    count: nearExpiryQuery.data?.summary.days_90_count ?? 0,
                    value: nearExpiryQuery.data?.summary.days_90_value ?? 0,
                    tone: 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200',
                  },
                ]
              ).map((card) => {
                const active = expiryBucket === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setExpiryBucket(active ? 'all' : card.id);
                      setPage(1);
                    }}
                    className={`rounded-2xl border p-4 text-left transition cursor-pointer ${card.tone} ${
                      active ? 'ring-2 ring-teal-500 ring-offset-1 dark:ring-offset-slate-950' : 'hover:shadow-sm'
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{card.label}</p>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-extrabold">{card.count}</span>
                      <span className="text-xs font-bold">{money(card.value)}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <DataTable<NearExpiryItem>
              columns={[
                {
                  header: 'SL.',
                  cell: ({ row }) => <span>{(page - 1) * 15 + row.index + 1}</span>,
                },
                {
                  header: 'Medicine Name',
                  cell: ({ row }) => (
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {row.original.product?.productName ?? '-'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.original.product?.productCode ?? ''}
                        {row.original.product?.rack_location ? ` · Rack ${row.original.product.rack_location}` : ''}
                      </div>
                    </div>
                  ),
                },
                { header: 'Batch No', cell: ({ row }) => <span className="font-mono text-xs">{row.original.batch_no}</span> },
                { header: 'Expiry Date', cell: ({ row }) => <span className="whitespace-nowrap">{formatDateDMY(row.original.expire_date)}</span> },
                {
                  header: 'Days Left',
                  cell: ({ row }) => {
                    const d = row.original.days_to_expiry;
                    return (
                      <Badge tone={d < 0 ? 'rose' : d <= 30 ? 'amber' : 'slate'}>
                        {d < 0 ? `Expired (${Math.abs(d)}d)` : `${d}d left`}
                      </Badge>
                    );
                  },
                },
                { header: 'Qty', cell: ({ row }) => <span className="font-bold">{fmtQty(row.original.productStock)}</span> },
                { header: 'Stock Value', cell: ({ row }) => <span className="font-semibold">{money(row.original.stock_value)}</span> },
                {
                  header: 'Last Vendor',
                  cell: ({ row }) => {
                    const v = row.original.last_vendor;
                    return v?.name ? (
                      <div className="text-xs">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{v.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {v.invoiceNumber}
                          {v.phone ? ` · ${v.phone}` : ''}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Opening / Direct Stock</span>
                    );
                  },
                },
                {
                  header: 'Action',
                  id: 'expiry_action',
                  cell: ({ row }) => {
                    const v = row.original.last_vendor;
                    return v?.invoiceNumber ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setSearch(v.invoiceNumber);
                          setPage(1);
                          navigate({ to: '/business/purchases' });
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Find Bill
                      </Button>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    );
                  },
                },
              ]}
              data={nearExpiryQuery.data?.data ?? []}
              isLoading={nearExpiryQuery.isLoading}
              search={search}
              onSearchChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              searchPlaceholder="Search medicine or batch..."
              meta={nearExpiryQuery.data?.meta}
              onPageChange={setPage}
              toolbarExtra={
                expiryBucket !== 'all' ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setExpiryBucket('all');
                      setPage(1);
                    }}
                  >
                    Show All ≤ 90d
                  </Button>
                ) : undefined
              }
              emptyMessage="No expired or near-expiry batches within 90 days."
            />
          </div>
        )}
      </div>

      <Modal
        open={Boolean(retPurchase)}
        onClose={() => setRetPurchase(null)}
        title={`Purchase Return — ${retPurchase?.invoiceNumber ?? ''}`}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            retMut.mutate();
          }}
          className="space-y-4"
        >
          {retPurchase?.details?.map((d) => (
            <div key={d.id} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">{d.product?.productName}</p>
                <p className="text-xs text-slate-500">Purchased qty: {d.quantities}</p>
              </div>
              <input
                type="number"
                min={0}
                max={d.quantities}
                value={retQtys[d.id] ?? 0}
                onChange={(e) => setRetQtys((p) => ({ ...p, [d.id]: Number(e.target.value) }))}
                className="h-10 w-24 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRetPurchase(null)}>Cancel</Button>
            <Button type="submit" loading={retMut.isPending}>Process Return</Button>
          </div>
        </form>
      </Modal>

      {/* View Payments Modal */}
      <Modal
        open={Boolean(paymentsPurchase)}
        onClose={() => setPaymentsPurchase(null)}
        title={`Payments — ${paymentsPurchase?.invoiceNumber ?? ''}`}
        subtitle={paymentsPurchase?.party?.name ?? 'Supplier'}
      >
        {paymentsPurchase && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex justify-between">
                <span className="text-slate-500">Date</span>
                <span className="font-medium">{formatDateDMY(paymentsPurchase.purchaseDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method</span>
                <span className="font-medium">
                  {(paymentsPurchase as StorePurchase & { payment_type?: { name?: string } | null }).payment_type?.name ?? 'Cash'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Amount</span>
                <span className="font-semibold">{money(paymentsPurchase.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Paid Amount</span>
                <span className="font-semibold">{money(paymentsPurchase.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>Due Amount</span>
                <span className="font-semibold">{money(paymentsPurchase.dueAmount)}</span>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => setPaymentsPurchase(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(invoicePurchase)}
        onClose={() => setInvoicePurchase(null)}
        title={`Purchase ${invoicePurchase?.invoiceNumber ?? ''}`}
        subtitle={invoicePurchase?.party?.name ?? 'Supplier'}
      >
        {invoicePurchase && (
          <div className="space-y-4 text-xs">
            <div className="print-area space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
              <div className="text-center">
                <h3 className="inline-block border-b-2 border-slate-900 pb-0.5 text-base font-extrabold tracking-wide dark:border-white">
                  PURCHASE INVOICE
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] leading-relaxed">
                <div>
                  <p><span className="font-semibold">Invoice :</span> {invoicePurchase.invoiceNumber}</p>
                  <p><span className="font-semibold">Vendor:</span> {invoicePurchase.party?.name ?? '-'}</p>
                  <p><span className="font-semibold">Mobile:</span> {(invoicePurchase.party as { phone?: string } | null)?.phone ?? '-'}</p>
                </div>
                <div className="text-right">
                  <p><span className="font-semibold">Date :</span> {formatDateDMY(invoicePurchase.purchaseDate)}</p>
                  <p><span className="font-semibold">Time:</span> {(invoicePurchase as { created_at?: string }).created_at ? new Date((invoicePurchase as { created_at?: string }).created_at!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</p>
                </div>
              </div>

              <div className="overflow-x-auto border-t border-dashed border-slate-300 pt-2 dark:border-slate-700">
                <table className="w-full min-w-[360px] border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-dashed border-slate-300 font-bold dark:border-slate-700">
                      <th className="py-1">SL</th>
                      <th className="py-1">Product</th>
                      <th className="py-1 text-center">QTY</th>
                      <th className="py-1 text-right">U.Price</th>
                      <th className="py-1 text-right">Discount</th>
                      <th className="py-1 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {invoicePurchase.details?.map((d, i) => {
                      const free = Number(d.free_qty ?? 0);
                      const schDisc = Number(d.scheme_discount_pct ?? 0);
                      const lineNet = d.purchase_with_tax * d.quantities * (1 - schDisc / 100);
                      return (
                        <tr key={d.id}>
                          <td className="py-1.5">{i + 1}</td>
                          <td className="py-1.5 font-medium">
                            {d.product?.productName} ({d.batch_no})
                            {free > 0 && <span className="ml-1 text-[10px] font-bold text-emerald-600">+{fmtQty(free)} Free</span>}
                          </td>
                          <td className="py-1.5 text-center">{fmtQty(d.quantities)}</td>
                          <td className="py-1.5 text-right">{money(d.purchase_with_tax)}</td>
                          <td className="py-1.5 text-right">{schDisc > 0 ? `${fmtQty(schDisc)}%` : money(0)}</td>
                          <td className="py-1.5 text-right font-semibold">{money(lineNet)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-dashed border-slate-300 pt-2.5 text-[11px] dark:border-slate-700">
                <div>
                  <p>
                    <span className="font-semibold">Payment Type:</span>{' '}
                    {(invoicePurchase as { payment_type?: { name?: string } | null }).payment_type?.name ?? 'Cash'}
                  </p>
                </div>
                <div className="space-y-1">
                  {(() => {
                    const purExtra = invoicePurchase as StorePurchase & {
                      vat_amount?: number;
                      tax_amount?: number;
                      shipping_charge?: number;
                      discountAmount?: number;
                      tax_id?: number | null;
                      tax?: { name?: string; rate?: number } | null;
                    };
                    const shipAmt = Number(purExtra.shipping_charge ?? 0);
                    const discVal = Number(purExtra.discountAmount ?? 0);
                    const lineIncludedTax = (invoicePurchase.details ?? []).reduce((sum, d) => {
                      const withTax = Number(d.purchase_with_tax ?? 0);
                      const withoutTax = Number(d.purchase_without_tax ?? withTax);
                      const qty = Number(d.quantities ?? 0);
                      const sch = Math.min(100, Math.max(0, Number(d.scheme_discount_pct ?? 0)));
                      const diff = Math.max(0, withTax - withoutTax);
                      return sum + diff * qty * (1 - sch / 100);
                    }, 0);
                    const lineInclSum = (invoicePurchase.details ?? []).reduce((sum, d) => {
                      const withTax = Number(d.purchase_with_tax ?? 0);
                      const qty = Number(d.quantities ?? 0);
                      const sch = Math.min(100, Math.max(0, Number(d.scheme_discount_pct ?? 0)));
                      return sum + withTax * qty * (1 - sch / 100);
                    }, 0);
                    const savedTaxAmt = Number(purExtra.tax_amount ?? purExtra.vat_amount ?? 0);
                    const hasInvoiceTax = Boolean(purExtra.tax_id) || savedTaxAmt > lineIncludedTax + 0.05;
                    const isItemInclusive = !hasInvoiceTax && lineIncludedTax > 0;
                    const totalTax = hasInvoiceTax ? savedTaxAmt : lineIncludedTax;
                    const subTot = isItemInclusive
                      ? Math.max(0, lineInclSum - lineIncludedTax)
                      : Math.max(0, Number(invoicePurchase.totalAmount) - totalTax - shipAmt + discVal);
                    const tName = (purExtra.tax?.name ?? '').toUpperCase();
                    let tRate = Number(purExtra.tax?.rate ?? 0);
                    if (tRate <= 0 && subTot > 0 && totalTax > 0) {
                      const rawPct = (totalTax / subTot) * 100;
                      const snap = [5, 12, 18, 28].find((r) => Math.abs(r - rawPct) <= 0.3);
                      tRate = snap ?? Number(rawPct.toFixed(2));
                    }
                    const isIgst = tName.includes('IGST');
                    const halfRate = tRate > 0 ? (tRate / 2).toFixed(2).replace(/\.00$/, '') : '';
                    return (
                      <>
                        <div className="flex justify-between">
                          <span>Sub Total{isItemInclusive ? ' (Excl. GST)' : ''}:</span>
                          <span>{money(subTot)}</span>
                        </div>
                        {isIgst ? (
                          <div className="flex justify-between">
                            <span>IGST{tRate > 0 ? ` (${tRate}%)` : ''}:</span>
                            <span>{money(totalTax)}</span>
                          </div>
                        ) : (
                          <>
                            <div className="flex justify-between">
                              <span>CGST{halfRate ? ` (${halfRate}%)` : ''}:</span>
                              <span>{money(totalTax / 2)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>SGST{halfRate ? ` (${halfRate}%)` : ''}:</span>
                              <span>{money(totalTax / 2)}</span>
                            </div>
                          </>
                        )}
                      </>
                    );
                  })()}
                  <div className="flex justify-between">
                    <span>Delivery Charge:</span>
                    <span>{money((invoicePurchase as { shipping_charge?: number }).shipping_charge ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Discount:</span>
                    <span>{money((invoicePurchase as { discountAmount?: number }).discountAmount ?? 0)}</span>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-slate-300 pt-1 font-bold dark:border-slate-700">
                    <span>Net Payable:</span>
                    <span>{money(invoicePurchase.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Paid:</span>
                    <span>{money(invoicePurchase.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-rose-600">
                    <span>Due:</span>
                    <span>{money(invoicePurchase.dueAmount)}</span>
                  </div>
                </div>
              </div>

              <p className="pt-2 text-center text-[10px] text-slate-500">
                Developed By Castack
              </p>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print Invoice
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Items Modal (Purchase) */}
      <Modal
        open={Boolean(addProd)}
        onClose={() => setAddProd(null)}
        title="Add Items"
        maxWidth="lg"
      >
        {addProd && (
          <form onSubmit={confirmAddItem} className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-900 dark:text-white">
                Product Name: <span className="font-normal">{addProd.productName}</span>
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Stock: {fmtQty(addProd.stocks_sum_product_stock)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Tax / GST (from Store Settings)
                </label>
                <select
                  value={mTaxId}
                  onChange={(e) => {
                    const idStr = e.target.value;
                    setMTaxId(idStr);
                    const found = initQuery.data?.taxes.find((t) => String(t.id) === idStr);
                    const rateStr = found ? String(found.rate) : '0';
                    setMTaxRate(rateStr);
                    const excl = Number(mPurExcl || 0);
                    const gstPct = Number(rateStr || 0);
                    setMPurIncl((excl * (1 + gstPct / 100)).toFixed(2));
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">Custom / None</option>
                  {initQuery.data?.taxes.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name} ({t.rate}%)
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Tax Rate (%)"
                type="number"
                step="0.01"
                min={0}
                value={mTaxRate}
                onChange={(e) => {
                  const val = e.target.value;
                  setMTaxId('');
                  setMTaxRate(val);
                  const excl = Number(mPurExcl || 0);
                  const gstPct = Number(val || 0);
                  setMPurIncl((excl * (1 + gstPct / 100)).toFixed(2));
                }}
              />
              {Number(mTaxRate || 0) > 0 && (() => {
                const selectedTax = initQuery.data?.taxes.find((t) => String(t.id) === mTaxId);
                const taxName = (selectedTax?.name ?? '').toUpperCase();
                const rate = Number(mTaxRate || 0);
                const excl = Number(mPurExcl || 0);
                const gstAmt = (excl * rate) / 100;
                const isSplit = taxName.includes('CGST') || taxName.includes('SGST');
                const isIgst = taxName.includes('IGST');
                return (
                  <div className="sm:col-span-2 rounded-lg bg-teal-50/70 px-3 py-1.5 text-xs font-medium text-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                    {isSplit ? (
                      <span>
                        CGST {(rate / 2).toFixed(2).replace(/\.00$/, '')}% ({money(gstAmt / 2)}) + SGST{' '}
                        {(rate / 2).toFixed(2).replace(/\.00$/, '')}% ({money(gstAmt / 2)}) = Total {rate}% ({money(gstAmt)})
                      </span>
                    ) : isIgst ? (
                      <span>IGST {rate}% ({money(gstAmt)})</span>
                    ) : (
                      <span>GST {rate}% ({money(gstAmt)})</span>
                    )}
                  </div>
                );
              })()}
              <Input label="Quantity (Billed)" type="number" step="0.01" min={0.01} required value={mQty} onChange={(e) => setMQty(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Free Qty (Scheme)"
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="e.g., 1"
                  value={mFreeQty}
                  onChange={(e) => setMFreeQty(e.target.value)}
                />
                <Input
                  label="Scheme Disc (%)"
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  placeholder="0"
                  value={mSchemeDisc}
                  onChange={(e) => setMSchemeDisc(e.target.value)}
                />
              </div>
              {(Number(mFreeQty || 0) > 0 || Number(mSchemeDisc || 0) > 0) && (() => {
                const q = Math.max(0, Number(mQty || 0));
                const free = Math.max(0, Number(mFreeQty || 0));
                const disc = Math.min(100, Math.max(0, Number(mSchemeDisc || 0)));
                const unitCost = Number(mPurIncl || 0);
                const payable = q * unitCost * (1 - disc / 100);
                const totalStock = q + free;
                const landed = totalStock > 0 ? payable / totalStock : unitCost;
                return (
                  <div className="sm:col-span-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                    Total Stock Added: <strong>{fmtQty(totalStock)}</strong> ({fmtQty(q)} + {fmtQty(free)} Free) &bull; Payable: <strong>{money(payable)}</strong> &bull; True Landed Cost: <strong>{money(landed)}/unit</strong>
                  </div>
                );
              })()}
              <Input
                label="Purchase Price (Excl. GST)"
                type="number"
                step="0.01"
                value={mPurExcl}
                onChange={(e) => {
                  const val = e.target.value;
                  setMPurExcl(val);
                  const excl = Number(val || 0);
                  const gstPct = Number(mTaxRate || 0);
                  setMPurIncl((excl * (1 + gstPct / 100)).toFixed(2));
                }}
              />
              <Input
                label="Purchase Price (Incl. GST)"
                type="number"
                step="0.01"
                required
                value={mPurIncl}
                onChange={(e) => {
                  const val = e.target.value;
                  setMPurIncl(val);
                  const incl = Number(val || 0);
                  const gstPct = Number(mTaxRate || 0);
                  setMPurExcl((incl / (1 + gstPct / 100)).toFixed(2));
                }}
              />
              <Input label="Profit Percent" type="number" step="0.01" value={mProfit} onChange={(e) => setMProfit(e.target.value)} />
              <Input label="Sale Price" type="number" step="0.01" required value={mSale} onChange={(e) => setMSale(e.target.value)} />
              <Input label="Buying Price" type="number" step="0.01" value={mWholesale} onChange={(e) => setMWholesale(e.target.value)} />
              <Input label="Dealer Price" type="number" step="0.01" value={mDealer} onChange={(e) => setMDealer(e.target.value)} />
              <Input label="Batch" required value={mBatch} onChange={(e) => setMBatch(e.target.value)} />
              <Input label="Manufacturing Date" type="date" value={mMfgDate} onChange={(e) => setMMfgDate(e.target.value)} />
              <Input label="Expire Date" type="date" value={mExpire} onChange={(e) => setMExpire(e.target.value)} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={resetAddItemModal}>
                Reset
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(cnTarget)}
        onClose={() => setCnTarget(null)}
        title={`Credit Note Settlement — ${String(cnTarget?.invoice_no ?? '')}`}
        subtitle={String((cnTarget?.purchase as { party?: { name?: string } } | undefined)?.party?.name ?? 'Vendor')}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            cnMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Credit Note No"
              placeholder="e.g., CN-2026-045"
              value={cnNo}
              onChange={(e) => setCnNo(e.target.value)}
            />
            <Input
              label="Credit Note Date"
              type="date"
              value={cnDate}
              onChange={(e) => setCnDate(e.target.value)}
            />
            <Input
              label="Credit Note Amount"
              type="number"
              step="0.01"
              min={0}
              value={cnAmount}
              onChange={(e) => setCnAmount(e.target.value)}
            />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Settlement Status
              </label>
              <select
                value={cnStatus}
                onChange={(e) => setCnStatus(e.target.value as 'pending' | 'settled' | 'adjusted')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="pending">Pending</option>
                <option value="adjusted">Adjusted in Bill</option>
                <option value="settled">Settled / Refunded</option>
              </select>
            </div>
          </div>
          <Input
            label="Settlement Note"
            placeholder="e.g., Adjusted against Invoice #INV-884"
            value={cnNote}
            onChange={(e) => setCnNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCnTarget(null)}>Cancel</Button>
            <Button type="submit" loading={cnMut.isPending}>Save Credit Note</Button>
          </div>
        </form>
      </Modal>
      <Modal open={csvModal} onClose={() => setCsvModal(false)} title="Import Distributor Purchase Bill (CSV / XLSX)">
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (csvPartyId && csvFile) csvMut.mutate(); }} className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Supports free_qty (10+1), scheme_discount_pct, batch_no, expiry &amp; HSN.</span>
            <Button type="button" size="sm" variant="secondary" onClick={downloadSamplePurchaseCsv}>
              <Download className="h-3.5 w-3.5" /> Sample CSV
            </Button>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Vendor *</label>
            <select required value={csvPartyId} onChange={(e) => setCsvPartyId(e.target.value ? Number(e.target.value) : '')} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
              <option value="">Select Vendor</option>
              {(initQuery.data?.suppliers ?? []).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <input
            type="file"
            required
            accept=".csv,.xlsx,.xls"
            onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-teal-700"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCsvModal(false)}>Cancel</Button>
            <Button type="submit" disabled={!csvPartyId || !csvFile} loading={csvMut.isPending}>
              <Upload className="h-4 w-4" /> Import &amp; Update Stock
            </Button>
          </div>
        </form>
      </Modal>
      <Modal open={supModal} onClose={() => setSupModal(false)} title="Quick Add Vendor">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            quickSupMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Supplier Name" required value={supName} onChange={(e) => setSupName(e.target.value)} />
          <Input label="Email (Required)" type="email" required value={supEmail} onChange={(e) => setSupEmail(e.target.value)} />
          <Input label="Phone" value={supPhone} onChange={(e) => setSupPhone(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSupModal(false)}>Cancel</Button>
            <Button type="submit" loading={quickSupMut.isPending}>Add Supplier</Button>
          </div>
        </form>
      </Modal>
      <CalculatorModal open={calcOpen} onClose={() => setCalcOpen(false)} />
      <Modal open={draftModal} onClose={() => setDraftModal(false)} title="Saved Purchase Drafts" maxWidth="lg">
        {purchaseDrafts.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No purchase drafts saved yet. Add items and click Draft to save for later.
          </p>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {purchaseDrafts.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{d.partyName}</p>
                  <p className="text-xs text-slate-500">
                    {d.lines.length} item(s) • Saved at {d.savedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setPartyId(d.partyId);
                      setLines(d.lines);
                      setTaxId(d.taxId);
                      setCustomTaxRate(d.customTaxRate);
                      setDiscountType(d.discountType);
                      setDiscountVal(d.discountVal);
                      setShipping(d.shipping);
                      setReceived(d.received);
                      setBillDate(d.billDate);
                      const remaining = purchaseDrafts.filter((x) => x.id !== d.id);
                      setPurchaseDrafts(remaining);
                      try {
                        localStorage.setItem('medstack:purchase:drafts', JSON.stringify(remaining));
                      } catch {}
                      setDraftModal(false);
                      setMsg('Draft loaded into Purchase New.');
                    }}
                  >
                    Load
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      const remaining = purchaseDrafts.filter((x) => x.id !== d.id);
                      setPurchaseDrafts(remaining);
                      try {
                        localStorage.setItem('medstack:purchase:drafts', JSON.stringify(remaining));
                      } catch {}
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
      <PurchaseRequestModal
        open={prModal}
        onClose={() => {
          setPrModal(false);
          setEditingPr(null);
        }}
        products={initQuery.data?.products ?? []}
        suppliers={initQuery.data?.suppliers ?? []}
        initialRequest={editingPr}
        loading={createPrMut.isPending || updatePrMut.isPending}
        onSave={({ id, party_id, vendor_name, items, print }) => {
          setPrintPrAfterSave(Boolean(print));
          if (id) {
            updatePrMut.mutate({ id, payload: { party_id, vendor_name, items } });
          } else {
            createPrMut.mutate({ party_id, vendor_name, items });
          }
        }}
      />
    </AppShell>
  );
}
