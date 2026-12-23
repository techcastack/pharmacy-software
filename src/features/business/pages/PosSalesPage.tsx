import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Calculator, Eye, FileText, Minus, MoreVertical, Package, Pencil, Plus, RotateCcw, Search, Trash2, UserPlus, X } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CalculatorModal } from '@/components/ui/CalculatorModal';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import {
  bizKeys,
  createSale,
  createSaleReturn,
  deleteSale,
  fetchPosInit,
  fetchProductSubstitutes,
  fetchSaleReturns,
  fetchSales,
  saveParty,
} from '@/features/business/api';
import { TaxInvoiceModal } from '@/features/business/components/TaxInvoiceModal';
import type { BusinessInvoiceSettings, StoreProduct, StoreSale } from '@/features/business/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { assetUrl, extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';
import { formatDateDMY } from '@/lib/format';

type Tab = 'pos' | 'sales' | 'returns';

interface CartLine {
  product_id: number;
  stock_id: number;
  name: string;
  image?: string | null;
  batch_no: string;
  maxQty: number;
  price: number;
  qty: number;
  gst_rate: number;
  discount: number;
  sale_unit_type: 'strip' | 'loose';
  pack_size: number;
  loose_unit_name?: string | null;
  allow_loose_sale?: boolean;
  base_strip_price: number;
  base_strip_stock: number;
  drug_schedule?: string | null;
  rack_location?: string | null;
}

const fmtStock = (n: number) => parseFloat(Number(n || 0).toFixed(2));

const sortFefo = <T extends { expire_date?: string | null; id: number }>(batches: T[]): T[] => {
  return [...batches].sort((a, b) => {
    const aExp = a.expire_date ? new Date(a.expire_date).getTime() : Number.POSITIVE_INFINITY;
    const bExp = b.expire_date ? new Date(b.expire_date).getTime() : Number.POSITIVE_INFINITY;
    if (aExp !== bExp) return aExp - bExp;
    return a.id - b.id;
  });
};

export function PosSalesPage({ initialTab = 'pos' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { money, currency, general } = useSiteConfig();
  const tab = initialTab;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const navigate = useNavigate();
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (tab !== 'pos') return;
    try {
      const raw = sessionStorage.getItem('medstack:pos:edit-draft');
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft && Array.isArray(draft.cart)) {
        setPartyId(draft.partyId ?? '');
        setReceived(String(draft.received ?? 0));
        setCart(
          draft.cart.map((c: Partial<CartLine>) => ({
            product_id: Number(c.product_id ?? 0),
            stock_id: Number(c.stock_id ?? 0),
            name: String(c.name ?? 'Item'),
            image: c.image ?? null,
            batch_no: String(c.batch_no ?? ''),
            maxQty: Number(c.maxQty ?? 9999),
            price: Number(c.price ?? 0),
            qty: Number(c.qty ?? 1),
            gst_rate: Number(c.gst_rate ?? 0),
            discount: Number(c.discount ?? 0),
            sale_unit_type: c.sale_unit_type === 'loose' ? 'loose' : 'strip',
            pack_size: Math.max(1, Number(c.pack_size ?? 1)),
            loose_unit_name: c.loose_unit_name ?? null,
            allow_loose_sale: Boolean(c.allow_loose_sale),
            base_strip_price: Number(c.base_strip_price ?? c.price ?? 0),
            base_strip_stock: Number(c.base_strip_stock ?? c.maxQty ?? 9999),
            drug_schedule: c.drug_schedule ?? null,
            rack_location: c.rack_location ?? null,
          })),
        );
        setMsg(`Loaded ${draft.invoiceNumber ?? 'invoice'} into POS.`);
      }
      sessionStorage.removeItem('medstack:pos:edit-draft');
    } catch {}
    try {
      const rxRaw = sessionStorage.getItem('medstack:hms:rx-draft');
      if (!rxRaw) return;
      const rx = JSON.parse(rxRaw);
      if (rx && Array.isArray(rx.matched_items)) {
        setCart(rx.matched_items as CartLine[]);
        setHmsPatientId(rx.patient_id ?? null);
        setHmsDoctorId(rx.doctor_id ?? null);
        setHmsPrescriptionId(rx.rx_id ?? null);
        setHmsRxNo(rx.rx_no ?? null);
        setRxPatientName(rx.patient_name ?? '');
        setRxAgeGender(rx.age_gender ?? '');
        setPrescriberName(rx.doctor_name ?? '');
        setPrescriberRegNo(rx.doctor_reg_no ?? '');
        const unmatched = Array.isArray(rx.unmatched_items) ? rx.unmatched_items.length : 0;
        setMsg(
          unmatched > 0
            ? `Loaded ${rx.rx_no} (${rx.matched_items.length} matched, ${unmatched} out-of-stock/unmatched).`
            : `Loaded e-Prescription ${rx.rx_no} into Sale Bill (${rx.matched_items.length} items).`,
        );
      }
      sessionStorage.removeItem('medstack:hms:rx-draft');
    } catch {}
  }, [tab]);
  const [err, setErr] = useState<string | null>(null);

  // POS State
  const [posSearch, setPosSearch] = useState('');
  const [posCat, setPosCat] = useState<number | ''>('');
  const [posMfg, setPosMfg] = useState<number | ''>('');
  const [calcOpen, setCalcOpen] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [partyId, setPartyId] = useState<number | ''>('');
  const [draftModal, setDraftModal] = useState(false);
  const [posDrafts, setPosDrafts] = useState<
    Array<{
      id: string;
      savedAt: string;
      partyId: number | '';
      partyName: string;
      cart: typeof cart;
      taxMode?: 'cgst_sgst' | 'igst';
      discountType: 'flat' | 'percent';
      discountVal: string;
      shipping: string;
      received: string;
      billDate: string;
    }>
  >(() => {
    try {
      const raw = localStorage.getItem('medstack:pos:drafts');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [paymentTypeId, setPaymentTypeId] = useState<number | ''>('');
  const [taxMode, setTaxMode] = useState<'cgst_sgst' | 'igst'>('cgst_sgst');
  const [invoiceSettings, setInvoiceSettings] = useState<BusinessInvoiceSettings | null>(null);
  const [discountVal, setDiscountVal] = useState('0');
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [shipping, setShipping] = useState('0');
  const [received, setReceived] = useState('');
  const [billDate, setBillDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [printAfterSave, setPrintAfterSave] = useState(false);
  const [rxPatientName, setRxPatientName] = useState('');
  const [rxAgeGender, setRxAgeGender] = useState('');
  const [prescriberName, setPrescriberName] = useState('');
  const [prescriberRegNo, setPrescriberRegNo] = useState('');
  const [hmsPatientId, setHmsPatientId] = useState<number | null>(null);
  const [hmsDoctorId, setHmsDoctorId] = useState<number | null>(null);
  const [hmsPrescriptionId, setHmsPrescriptionId] = useState<number | null>(null);
  const [hmsRxNo, setHmsRxNo] = useState<string | null>(null);

  // Modals
  const [batchProduct, setBatchProduct] = useState<StoreProduct | null>(null);
  const [batchSearch, setBatchSearch] = useState('');
  const [subTarget, setSubTarget] = useState<StoreProduct | null>(null);
  const [subLoading, setSubLoading] = useState(false);
  const [subList, setSubList] = useState<StoreProduct[]>([]);
  const [openActionSale, setOpenActionSale] = useState<{ id: number; top: number; left: number } | null>(null);
  const [paymentsSale, setPaymentsSale] = useState<StoreSale | null>(null);
  const [invoiceSale, setInvoiceSale] = useState<StoreSale | null>(null);
  const [returnSale, setReturnSale] = useState<StoreSale | null>(null);
  const [returnQtys, setReturnQtys] = useState<Record<number, number>>({});
  const [custModal, setCustModal] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');

  const quickCustMut = useMutation({
    mutationFn: () => saveParty(null, { name: custName, type: 'Retailer', phone: custPhone || null }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setCustModal(false);
      setCustName('');
      setCustPhone('');
      if (res.data?.id) setPartyId(res.data.id);
      qc.invalidateQueries({ queryKey: bizKeys.posInit });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const posInitQuery = useQuery({ queryKey: bizKeys.posInit, queryFn: fetchPosInit });
  const salesQuery = useQuery({
    queryKey: bizKeys.sales({ page, search }),
    queryFn: () => fetchSales({ page, search }),
    enabled: tab === 'sales',
  });
  const returnsQuery = useQuery({
    queryKey: bizKeys.saleReturns(page),
    queryFn: () => fetchSaleReturns(page),
    enabled: tab === 'returns',
  });

  const checkoutMut = useMutation({
    mutationFn: () =>
      createSale({
        party_id: partyId || null,
        payment_type_id: paymentTypeId || posInitQuery.data?.payment_types[0]?.id,
        tax_type: taxMode,
        discountAmount: Number(discountVal || 0),
        discount_type: discountType,
        shipping_charge: Number(shipping || 0),
        receive_amount: received === '' ? grandTotal : Number(received),
        saleDate: billDate,
        rx_patient_name: rxPatientName.trim() || undefined,
        rx_patient_age_gender: rxAgeGender.trim() || undefined,
        prescriber_name: prescriberName.trim() || undefined,
        prescriber_reg_no: prescriberRegNo.trim() || undefined,
        patient_id: hmsPatientId ?? undefined,
        doctor_id: hmsDoctorId ?? undefined,
        prescription_id: hmsPrescriptionId ?? undefined,
        items: cart.map((c) => ({
          product_id: c.product_id,
          stock_id: c.stock_id,
          qty: c.qty,
          price: c.price,
          gst_rate: Number(c.gst_rate || 0),
          discount: Number(c.discount || 0),
          sale_unit_type: c.sale_unit_type,
          pack_size: c.pack_size,
        })),
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setCart([]);
      setReceived('');
      setRxPatientName('');
      setRxAgeGender('');
      setPrescriberName('');
      setPrescriberRegNo('');
      setHmsPatientId(null);
      setHmsDoctorId(null);
      setHmsPrescriptionId(null);
      setHmsRxNo(null);
      if (res.business_settings) setInvoiceSettings(res.business_settings);
      if (printAfterSave) setInvoiceSale(res.data);
      setPrintAfterSave(false);
      qc.invalidateQueries({ queryKey: bizKeys.posInit });
      qc.invalidateQueries({ queryKey: ['business', 'sales'] });
      qc.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
    onError: (e) => {
      setPrintAfterSave(false);
      setErr(extractApiError(e));
    },
  });

  const delSaleMut = useMutation({
    mutationFn: deleteSale,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['business', 'sales'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const returnMut = useMutation({
    mutationFn: () => {
      const items = Object.entries(returnQtys)
        .filter(([, q]) => q > 0)
        .map(([detailId, qty]) => ({ sale_detail_id: Number(detailId), return_qty: qty }));
      return createSaleReturn({ sale_id: returnSale!.id, items });
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setReturnSale(null);
      qc.invalidateQueries({ queryKey: ['business', 'sales'] });
      qc.invalidateQueries({ queryKey: ['business', 'sale-returns'] });
      qc.invalidateQueries({ queryKey: bizKeys.posInit });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const filteredProducts = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return (posInitQuery.data?.products ?? []).filter((p) => {
      const matchesCat = !posCat || p.category_id === posCat;
      const matchesMfg = !posMfg || p.manufacturer_id === posMfg;
      const matchesSearch =
        !q ||
        p.productName.toLowerCase().includes(q) ||
        (p.productCode ?? '').toLowerCase().includes(q) ||
        (p.composition_salt ?? '').toLowerCase().includes(q) ||
        (p.hsn_code ?? '').toLowerCase().includes(q) ||
        (p.rack_location ?? '').toLowerCase().includes(q);
      return matchesCat && matchesMfg && matchesSearch;
    });
  }, [posInitQuery.data, posCat, posMfg, posSearch]);

  const openSubstitutes = async (prod: StoreProduct) => {
    setSubTarget(prod);
    setSubList([]);
    setSubLoading(true);
    try {
      const res = await fetchProductSubstitutes(prod.id);
      setSubList(res.data ?? []);
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setSubLoading(false);
    }
  };

  const addBatchToCart = (prod: StoreProduct, stockId: number) => {
    const stock = prod.stocks?.find((s) => s.id === stockId);
    if (!stock || stock.productStock <= 0) return;

    const excl = Number(stock.purchase_without_tax ?? 0);
    const incl = Number(stock.purchase_with_tax ?? 0);
    let batchGstRate = 0;
    if (excl > 0 && incl > excl) {
      batchGstRate = Math.round(((incl - excl) / excl) * 100 * 100) / 100;
      for (const std of [0, 5, 12, 18, 28]) {
        if (Math.abs(batchGstRate - std) <= 0.05) {
          batchGstRate = std;
          break;
        }
      }
    } else {
      const prodWithTax = prod as StoreProduct & { tax_id?: number | null; tax?: { id?: number; rate?: number } | null };
      const matchedTax = prodWithTax.tax ?? posInitQuery.data?.taxes.find((t) => t.id === prodWithTax.tax_id);
      batchGstRate = Number(matchedTax?.rate ?? 0);
    }

    const baseStripStock = Number(stock.productStock);
    const baseStripPrice = Number(stock.sales_price);
    const packSize = Math.max(1, Number(prod.pack_size ?? 1));
    const allowLoose = Boolean(prod.allow_loose_sale) && packSize > 1;
    // Default to strip if at least 1 whole strip is available; otherwise auto-switch to loose if enabled
    const defaultMode: 'strip' | 'loose' = baseStripStock >= 1 || !allowLoose ? 'strip' : 'loose';
    const unitPrice = defaultMode === 'loose' ? Math.round((baseStripPrice / packSize) * 100) / 100 : baseStripPrice;
    const maxQty = defaultMode === 'loose' ? Math.floor(baseStripStock * packSize) : fmtStock(baseStripStock);

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.stock_id === stock.id);
      if (idx >= 0) {
        const next = [...prev];
        if (next[idx].qty < next[idx].maxQty) {
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        }
        return next;
      }
      return [
        ...prev,
        {
          product_id: prod.id,
          stock_id: stock.id,
          name: prod.productName,
          image: prod.images?.[0] ?? null,
          batch_no: stock.batch_no,
          maxQty,
          price: unitPrice,
          qty: 1,
          gst_rate: batchGstRate,
          discount: 0,
          sale_unit_type: defaultMode,
          pack_size: packSize,
          loose_unit_name: prod.loose_unit_name ?? 'Tablet',
          allow_loose_sale: allowLoose,
          base_strip_price: baseStripPrice,
          base_strip_stock: baseStripStock,
          drug_schedule: prod.drug_schedule ?? null,
          rack_location: prod.rack_location ?? null,
        },
      ];
    });
  };

  const toggleCartLineUnit = (stockId: number, mode: 'strip' | 'loose') => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.stock_id !== stockId || c.sale_unit_type === mode) return c;
        if (mode === 'loose') {
          const maxLoose = Math.floor(c.base_strip_stock * c.pack_size);
          if (maxLoose < 1) return c;
          return {
            ...c,
            sale_unit_type: 'loose',
            price: Math.round((c.base_strip_price / c.pack_size) * 100) / 100,
            maxQty: maxLoose,
            qty: Math.max(1, Math.min(maxLoose, Math.round(c.qty))),
          };
        }
        const maxStrip = Math.floor(c.base_strip_stock);
        if (maxStrip < 1) {
          setErr(`Only ${fmtStock(c.base_strip_stock)} strip in stock for batch ${c.batch_no}. Sell as loose units.`);
          return c;
        }
        return {
          ...c,
          sale_unit_type: 'strip',
          price: c.base_strip_price,
          maxQty: maxStrip,
          qty: Math.max(1, Math.min(maxStrip, Math.round(c.qty))),
        };
      }),
    );
  };

  const cartSummary = useMemo(() => {
    let grossInclGst = 0;
    let taxable = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let lineDiscount = 0;
    for (const item of cart) {
      const lineGross = Math.round(item.price * item.qty * 100) / 100;
      const itemDisc = Number(item.discount || 0);
      const linePayable = Math.max(0, Math.round((lineGross - itemDisc) * 100) / 100);
      const rate = Math.max(0, Number(item.gst_rate || 0));
      const divisor = 1 + rate / 100;
      const lineTaxable = rate > 0 ? Math.round((linePayable / divisor) * 100) / 100 : linePayable;
      const lineTaxTotal = Math.round((linePayable - lineTaxable) * 100) / 100;

      grossInclGst += linePayable;
      taxable += lineTaxable;
      lineDiscount += itemDisc;
      if (taxMode === 'igst') {
        totalIgst += lineTaxTotal;
      } else {
        const cgst = Math.round((lineTaxTotal / 2) * 100) / 100;
        totalCgst += cgst;
        totalSgst += Math.round((lineTaxTotal - cgst) * 100) / 100;
      }
    }
    const taxAmt = Math.round((totalCgst + totalSgst + totalIgst) * 100) / 100;
    // Price is GST-inclusive, so payable subtotal does NOT add GST on top.
    const subPlusTax = Math.max(0, Math.round(grossInclGst * 100) / 100);
    return { taxable, totalCgst, totalSgst, totalIgst, lineDiscount, taxAmt, subPlusTax };
  }, [cart, taxMode]);

  const { subPlusTax } = cartSummary;
  const rawDisc = Number(discountVal || 0);
  const discAmt = discountType === 'percent' ? (subPlusTax * rawDisc) / 100 : rawDisc;
  const grandTotal = Math.max(0, subPlusTax - discAmt + Number(shipping || 0));
  const receiveNum = Number(received || 0);
  const changeAmt = Math.max(0, receiveNum - grandTotal);
  const dueAmt = Math.max(0, grandTotal - receiveNum);

  const scheduledItemsInCart = useMemo(
    () =>
      cart.filter(
        (c) => c.drug_schedule === 'H1' || c.drug_schedule === 'X' || c.drug_schedule === 'H',
      ),
    [cart],
  );
  const hasStrictSchedule = scheduledItemsInCart.some(
    (c) => c.drug_schedule === 'H1' || c.drug_schedule === 'X',
  );

  const resetPos = () => {
    setCart([]);
    setPartyId('');
    setTaxMode('cgst_sgst');
    setDiscountVal('0');
    setShipping('0');
    setReceived('');
    setRxPatientName('');
    setRxAgeGender('');
    setPrescriberName('');
    setPrescriberRegNo('');
    setHmsPatientId(null);
    setHmsDoctorId(null);
    setHmsPrescriptionId(null);
    setHmsRxNo(null);
    setBillDate(new Date().toISOString().slice(0, 10));
  };

  const handleDraftClick = () => {
    if (cart.length > 0) {
      const custName =
        posInitQuery.data?.customers.find((c) => c.id === partyId)?.name ?? 'Walk-in Guest Customer';
      const entry = {
        id: String(Date.now()),
        savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        partyId,
        partyName: custName,
        cart,
        taxMode,
        discountType,
        discountVal,
        shipping,
        received,
        billDate,
      };
      const next = [entry, ...posDrafts];
      setPosDrafts(next);
      try {
        localStorage.setItem('medstack:pos:drafts', JSON.stringify(next));
      } catch {}
      resetPos();
      setMsg('Order saved to drafts.');
    } else {
      setDraftModal(true);
    }
  };

  const saleCols = useMemo<ColumnDef<StoreSale, unknown>[]>(
    () => [
      {
        header: 'SL.',
        cell: ({ row }) => <span>{row.index + 1}</span>,
      },
      {
        header: 'Date',
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatDateDMY(
              (row.original as StoreSale & { created_at?: string }).created_at ?? row.original.saleDate,
            )}
          </span>
        ),
      },
      {
        header: 'Bill Date',
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatDateDMY(row.original.saleDate)}
          </span>
        ),
      },
      {
        header: 'Invoice No',
        cell: ({ row }) => <span>{row.original.invoiceNumber}</span>,
      },
      {
        header: 'Party Name',
        cell: ({ row }) => row.original.party?.name ?? 'Cash',
      },
      {
        header: 'Total',
        cell: ({ row }) => <span className="font-semibold">{money(row.original.totalAmount)}</span>,
      },
      {
        header: 'Discount',
        cell: ({ row }) => money((row.original as StoreSale & { discountAmount?: number }).discountAmount ?? 0),
      },
      {
        header: 'Paid',
        cell: ({ row }) =>
          money(Math.min(Number(row.original.paidAmount ?? 0), Number(row.original.totalAmount ?? 0))),
      },
      {
        header: 'Due',
        cell: ({ row }) => (
          <span className={row.original.dueAmount > 0 ? 'font-semibold text-rose-600' : ''}>
            {money(row.original.dueAmount)}
          </span>
        ),
      },
      {
        header: 'Payment',
        cell: ({ row }) => (row.original as StoreSale & { payment_type?: { name?: string } | null }).payment_type?.name ?? 'Cash',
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
        id: 'sale_actions',
        cell: ({ row }) => {
          const sale = row.original;
          const isOpen = openActionSale?.id === sale.id;
          return (
            <div className="relative flex justify-center">
              <button
                type="button"
                onClick={(e) => {
                  if (isOpen) {
                    setOpenActionSale(null);
                  } else {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const menuH = 190;
                    const top = rect.bottom + menuH > window.innerHeight ? Math.max(8, rect.top - menuH) : rect.bottom + 4;
                    setOpenActionSale({ id: sale.id, top, left: Math.max(8, rect.right - 176) });
                  }
                }}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Sale actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {isOpen && openActionSale && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setOpenActionSale(null)} />
                  <div
                    style={{ top: openActionSale.top, left: openActionSale.left }}
                    className="fixed z-50 w-44 rounded-xl border border-slate-200 bg-white py-1.5 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900"
                  >
                  <button
                    type="button"
                    onClick={() => {
                      setOpenActionSale(null);
                      setInvoiceSale(sale);
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-slate-500" />
                    Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenActionSale(null);
                      setPaymentsSale(sale);
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5 text-slate-500" />
                    View Payments
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenActionSale(null);
                      setReturnSale(sale);
                      setReturnQtys({});
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                    Sales Return
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenActionSale(null);
                      const draft = {
                        partyId: sale.party?.id ?? '',
                        received: String(
                          Math.min(Number(sale.paidAmount ?? 0), Number(sale.totalAmount ?? 0)),
                        ),
                        invoiceNumber: sale.invoiceNumber,
                        cart: (sale.details ?? []).map((d) => ({
                          product_id: d.product_id,
                          stock_id: d.stock_id ?? d.id,
                          name: d.product?.productName ?? 'Item',
                          image: null,
                          batch_no: d.batch_no ?? '',
                          maxQty: 9999,
                          price: Number(d.net_price && d.net_price > 0 ? d.net_price : d.price),
                          qty: Number(d.quantities),
                          gst_rate: Number(d.gst_rate ?? 0),
                          discount: Number(d.discount_amount ?? 0),
                        })),
                      };
                      try {
                        sessionStorage.setItem('medstack:pos:edit-draft', JSON.stringify(draft));
                      } catch {}
                      navigate({ to: '/business/pos' });
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5 text-slate-500" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenActionSale(null);
                      if (window.confirm(`Delete invoice ${sale.invoiceNumber}?`)) {
                        delSaleMut.mutate(sale.id);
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
    [money],
  );

  return (
    <AppShell title="POS & Sales" navItems={BUSINESS_NAV} defaultCollapsed={tab === 'pos'}>
      <div className="mx-auto w-full space-y-4">

        {msg && (
          <Alert variant="success" onClose={() => setMsg(null)}>
            {msg}
          </Alert>
        )}
        {err && (
          <Alert variant="error" onClose={() => setErr(null)}>
            {err}
          </Alert>
        )}

        {tab === 'pos' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-11">
            {/* Product Picker */}
            <div className="space-y-4 lg:col-span-6">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    placeholder="Scan barcode or search medicine..."
                    value={posSearch}
                    onChange={(e) => setPosSearch(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <select
                  value={posCat}
                  onChange={(e) => setPosCat(e.target.value ? Number(e.target.value) : '')}
                  className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">All Categories</option>
                  {posInitQuery.data?.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.categoryName}</option>
                  ))}
                </select>
                <select
                  value={posMfg}
                  onChange={(e) => setPosMfg(e.target.value ? Number(e.target.value) : '')}
                  className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">All Manufacturers</option>
                  {posInitQuery.data?.manufacturers.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.length === 0 ? (
                  <p className="col-span-full rounded-2xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500 dark:border-slate-800">
                    No active non-expired stock items found. Add products &amp; stock in Catalog first.
                  </p>
                ) : (
                  filteredProducts.map((p) => {
                    const thumb = assetUrl(p.images?.[0]);
                    const batches = sortFefo(p.stocks ?? []);
                    const firstPrice = batches[0]?.sales_price ?? p.sales_price;
                    const sch = p.drug_schedule && p.drug_schedule !== 'General' ? p.drug_schedule : null;
                    return (
                      <div
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setBatchProduct(p)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setBatchProduct(p);
                          }
                        }}
                        className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left transition-all hover:border-teal-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
                      >
                        <div className="relative">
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
                          {sch && (
                            <span
                              className={`absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold shadow-sm ${
                                sch === 'X'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-500 text-white'
                              }`}
                            >
                              Sch {sch}
                            </span>
                          )}
                          {p.rack_location && (
                            <span className="absolute right-1.5 top-1.5 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              Rack {p.rack_location}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-2">
                          <div>
                            <p className="line-clamp-1 text-xs font-semibold text-slate-900 dark:text-white">
                              {p.productName}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {p.composition_salt || p.category?.categoryName || p.productCode}
                            </p>
                          </div>
                          <div className="mt-1.5 space-y-1.5 border-t border-slate-100 pt-1.5 text-[11px] dark:border-slate-800">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-teal-600">{money(firstPrice)}</span>
                              <Badge tone="slate">
                                {batches.length} {batches.length === 1 ? 'batch' : 'batches'}
                              </Badge>
                            </div>
                            {p.composition_salt && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openSubstitutes(p);
                                }}
                                className="w-full rounded-lg border border-teal-200 bg-teal-50/70 px-2 py-0.5 text-[10px] font-semibold text-teal-700 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300 cursor-pointer"
                              >
                                Substitutes
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Cart & Checkout Panel */}
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                checkoutMut.mutate();
              }}
              className="flex min-h-[calc(100vh-7.5rem)] flex-col justify-between space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5"
            >
              <div className="flex flex-1 flex-col space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">Quick Action</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={resetPos}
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
                      to="/business/sales"
                      className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Today Sales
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

                <div className="flex gap-2">
                  <SearchableSelect
                    value={partyId}
                    onChange={(v) => setPartyId(v ? Number(v) : '')}
                    placeholder="Walk-in Guest Customer"
                    searchPlaceholder="Search customer & press Enter..."
                    options={[
                      { value: '', label: 'Walk-in Guest Customer' },
                      ...(posInitQuery.data?.customers ?? []).map((c) => ({
                        value: c.id,
                        label: `${c.name}${c.phone ? ` (${c.phone})` : ''}`,
                      })),
                    ]}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setCustModal(true)}
                    title="Quick Add Customer"
                    className="h-10 w-10 shrink-0 !p-0"
                  >
                    <UserPlus className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex-1 min-h-[180px] max-h-[42vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold uppercase text-slate-900 dark:bg-slate-950 dark:text-white">
                      <tr className="border-b border-slate-200 dark:border-slate-800">
                        <th className="px-2 py-2">Image</th>
                        <th className="px-2 py-2">Items</th>
                        <th className="px-2 py-2">Batch</th>
                        <th className="px-2 py-2 text-right">Unit Price</th>
                        <th className="px-2 py-2 text-center">GST %</th>
                        <th className="px-2 py-2 text-center">Qty</th>
                        <th className="px-2 py-2 text-right">Sub Total</th>
                        <th className="px-2 py-2 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {cart.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-3 py-8 text-center text-xs text-slate-400">
                            Click a product on the left to add items.
                          </td>
                        </tr>
                      ) : (
                        cart.map((item) => {
                          const img = assetUrl(item.image);
                          const lineGross = Math.round(item.price * item.qty * 100) / 100;
                          const lineTotal = Math.max(0, Math.round((lineGross - Number(item.discount || 0)) * 100) / 100);
                          const rate = Math.max(0, Number(item.gst_rate || 0));
                          const lineGst =
                            rate > 0
                              ? Math.round((lineTotal - lineTotal / (1 + rate / 100)) * 100) / 100
                              : 0;
                          return (
                            <tr key={item.stock_id}>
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
                              <td className="px-2 py-2">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-1 font-semibold text-slate-900 dark:text-white">
                                    <span>{item.name}</span>
                                    {item.drug_schedule && item.drug_schedule !== 'General' && (
                                      <Badge tone={item.drug_schedule === 'X' ? 'rose' : 'amber'}>
                                        Sch {item.drug_schedule}
                                      </Badge>
                                    )}
                                  </div>
                                  {item.allow_loose_sale && item.pack_size > 1 && (
                                    <div className="inline-flex overflow-hidden rounded-md border border-slate-200 text-[10px] font-semibold dark:border-slate-700">
                                      <button
                                        type="button"
                                        onClick={() => toggleCartLineUnit(item.stock_id, 'strip')}
                                        className={`px-1.5 py-0.5 cursor-pointer ${
                                          item.sale_unit_type === 'strip'
                                            ? 'bg-teal-600 text-white'
                                            : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300'
                                        }`}
                                      >
                                        Strip
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => toggleCartLineUnit(item.stock_id, 'loose')}
                                        className={`px-1.5 py-0.5 cursor-pointer ${
                                          item.sale_unit_type === 'loose'
                                            ? 'bg-teal-600 text-white'
                                            : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300'
                                        }`}
                                      >
                                        {item.loose_unit_name || 'Loose'} (1/{item.pack_size})
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-2 py-2 text-slate-500 whitespace-nowrap">{item.batch_no}</td>
                              <td className="px-2 py-2 text-right whitespace-nowrap">{money(item.price)}</td>
                              <td className="px-2 py-2 text-center">
                                <input
                                  type="number"
                                  step="0.01"
                                  min={0}
                                  max={100}
                                  value={item.gst_rate}
                                  onChange={(e) => {
                                    const val = Math.max(0, Math.min(100, Number(e.target.value || 0)));
                                    setCart((prev) =>
                                      prev.map((c) =>
                                        c.stock_id === item.stock_id ? { ...c, gst_rate: val } : c,
                                      ),
                                    );
                                  }}
                                  aria-label={`GST % for ${item.name}`}
                                  className="h-7 w-14 rounded-md border border-slate-200 bg-white px-1.5 text-center text-xs font-semibold text-teal-700 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-teal-300"
                                />
                              </td>
                              <td className="px-2 py-2">
                                <div className="flex flex-col items-center gap-0.5">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCart((prev) =>
                                          prev
                                            .map((c) =>
                                              c.stock_id === item.stock_id ? { ...c, qty: c.qty - 1 } : c,
                                            )
                                            .filter((c) => c.qty > 0),
                                        )
                                      }
                                      className="rounded border p-0.5 cursor-pointer"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                    <input
                                      type="number"
                                      min={1}
                                      max={item.maxQty}
                                      step={1}
                                      value={item.qty === 0 ? '' : item.qty}
                                      title={`Available stock: ${item.maxQty}`}
                                      aria-label={`Quantity for ${item.name}`}
                                      onChange={(e) => {
                                        const raw = e.target.value;
                                        if (raw === '') {
                                          setCart((prev) =>
                                            prev.map((c) =>
                                              c.stock_id === item.stock_id ? { ...c, qty: 0 } : c,
                                            ),
                                          );
                                          return;
                                        }
                                        const parsed = Number(raw);
                                        if (!Number.isFinite(parsed)) return;
                                        const whole = Math.floor(parsed);
                                        if (whole > item.maxQty) {
                                          setErr(
                                            `Only ${item.maxQty} unit(s) available in stock for batch ${item.batch_no}.`,
                                          );
                                        } else {
                                          setErr(null);
                                        }
                                        const clamped = Math.max(0, Math.min(item.maxQty, whole));
                                        setCart((prev) =>
                                          prev.map((c) =>
                                            c.stock_id === item.stock_id ? { ...c, qty: clamped } : c,
                                          ),
                                        );
                                      }}
                                      onBlur={() => {
                                        if (item.qty <= 0) {
                                          setCart((prev) =>
                                            prev.map((c) =>
                                              c.stock_id === item.stock_id ? { ...c, qty: 1 } : c,
                                            ),
                                          );
                                        }
                                      }}
                                      className="h-7 w-14 rounded-md border border-slate-200 bg-white px-1 text-center text-xs font-bold text-slate-900 [appearance:textfield] focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (item.qty >= item.maxQty) {
                                          setErr(
                                            `Only ${item.maxQty} unit(s) available in stock for batch ${item.batch_no}.`,
                                          );
                                          return;
                                        }
                                        setErr(null);
                                        setCart((prev) =>
                                          prev.map((c) =>
                                            c.stock_id === item.stock_id && c.qty < c.maxQty
                                              ? { ...c, qty: c.qty + 1 }
                                              : c,
                                          ),
                                        );
                                      }}
                                      className="rounded border p-0.5 cursor-pointer"
                                    >
                                      <Plus className="h-3 w-3" />
                                    </button>
                                  </div>
                                  <span
                                    className={`text-[10px] font-medium ${
                                      item.qty >= item.maxQty
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    Stock: {fmtStock(item.maxQty)}{' '}
                                    {item.sale_unit_type === 'loose'
                                      ? (item.loose_unit_name || 'unit').toLowerCase()
                                      : 'strip'}
                                  </span>
                                </div>
                              </td>
                              <td className="px-2 py-2 text-right font-semibold whitespace-nowrap">
                                <div>{money(lineTotal)}</div>
                                {lineGst > 0 && (
                                  <div className="text-[10px] font-medium text-teal-600 dark:text-teal-400">
                                    Incl. {money(lineGst)} GST
                                  </div>
                                )}
                              </td>
                              <td className="px-2 py-2 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCart((prev) => prev.filter((c) => c.stock_id !== item.stock_id))
                                  }
                                  className="rounded border border-slate-200 p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                </button>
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
                        value={paymentTypeId || posInitQuery.data?.payment_types[0]?.id || ''}
                        onChange={(e) => setPaymentTypeId(Number(e.target.value))}
                        className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        {posInitQuery.data?.payment_types.map((pt) => (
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
                      <span className="text-base font-extrabold text-teal-600">{money(grandTotal)}</span>
                    </div>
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
                          <option value="flat">Flat {currency?.symbol || ''}</option>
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

              {hmsRxNo && (
                <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/80 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                  <span>Linked to e-Prescription {hmsRxNo} (auto-marked Dispensed on save)</span>
                  <button
                    type="button"
                    onClick={() => {
                      setHmsPatientId(null);
                      setHmsDoctorId(null);
                      setHmsPrescriptionId(null);
                      setHmsRxNo(null);
                    }}
                    className="text-teal-700 hover:underline dark:text-teal-300 cursor-pointer"
                  >
                    Unlink
                  </button>
                </div>
              )}

              {(scheduledItemsInCart.length > 0 || hmsRxNo) && (
                <div
                  className={`space-y-2 rounded-xl border p-3 text-xs ${
                    hasStrictSchedule
                      ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40'
                  }`}
                >
                  <p className="font-bold text-slate-900 dark:text-white">
                    {hasStrictSchedule
                      ? 'Schedule H1 / X Register Details (Required for Drug Inspector Log)'
                      : 'Prescription Details (Schedule H — Optional)'}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Patient Name"
                      value={rxPatientName}
                      onChange={(e) => setRxPatientName(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      placeholder="Age / Gender (e.g., 34/M)"
                      value={rxAgeGender}
                      onChange={(e) => setRxAgeGender(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      placeholder="Prescriber / Doctor Name"
                      value={prescriberName}
                      onChange={(e) => setPrescriberName(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      placeholder="Doctor Reg. No"
                      value={prescriberRegNo}
                      onChange={(e) => setPrescriberRegNo(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 min-[400px]:grid-cols-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleDraftClick}
                  className="!border-amber-500 !text-amber-600 hover:!bg-amber-50 dark:!border-amber-500/70 dark:!text-amber-400 dark:hover:!bg-amber-950/30"
                >
                  {cart.length > 0 ? 'Draft' : `Draft${posDrafts.length > 0 ? ` (${posDrafts.length})` : ''}`}
                </Button>
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={cart.length === 0}
                  loading={checkoutMut.isPending && !printAfterSave}
                  onClick={() => setPrintAfterSave(false)}
                  className="!border-indigo-500 !text-indigo-600 hover:!bg-indigo-50 dark:!border-indigo-500/70 dark:!text-indigo-400 dark:hover:!bg-indigo-950/30"
                >
                  Save
                </Button>
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={cart.length === 0}
                  loading={checkoutMut.isPending && printAfterSave}
                  onClick={() => setPrintAfterSave(true)}
                  className="!border-teal-600 !text-teal-600 hover:!bg-teal-50 dark:!border-teal-500/70 dark:!text-teal-400 dark:hover:!bg-teal-950/30"
                >
                  Save &amp; Print
                </Button>
              </div>
            </form>
          </div>
        )}

        {tab === 'sales' && (
          <DataTable
            columns={saleCols}
            data={(salesQuery.data?.data ?? []).filter((r) => {
              const d = String(r.saleDate ?? '').slice(0, 10);
              if (fromDate && d && d < fromDate) return false;
              if (toDate && d && d > toDate) return false;
              return true;
            })}
            isLoading={salesQuery.isLoading}
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            searchPlaceholder="Search invoice # or customer..."
            meta={salesQuery.data?.meta}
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
          <DataTable
            columns={[
              {
                id: 'sl',
                header: 'SL.',
                cell: ({ row }) => <span className="font-bold">{(page - 1) * 10 + row.index + 1}</span>,
              },
              {
                id: 'invoice_no',
                header: 'Invoice No',
                accessorKey: 'invoice_no',
                cell: ({ row }) => (
                  <button
                    type="button"
                    onClick={() => {
                      const saleId =
                        row.original.sale_id ??
                        (row.original.sale as { id?: number } | undefined)?.id;
                      if (saleId) {
                        const baseUrl =
                          (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/api\/?$/, '') ||
                          'http://127.0.0.1:8000';
                        window.open(`${baseUrl}/business/get-invoice/${saleId}`, '_blank');
                      } else if (row.original.sale) {
                        setInvoiceSale(row.original.sale as StoreSale);
                      }
                    }}
                    className="font-bold text-teal-600 hover:underline dark:text-teal-400 cursor-pointer"
                    title="View invoice"
                  >
                    {String(row.original.invoice_no ?? '—')}
                  </button>
                ),
              },
              {
                id: 'return_date',
                header: 'Date',
                accessorKey: 'return_date',
                cell: ({ row }) => <span>{formatDateDMY(String(row.original.return_date ?? ''))}</span>,
              },
              {
                id: 'name',
                header: 'Name',
                cell: ({ row }) => {
                  const sale = row.original.sale as { party?: { name?: string } } | undefined;
                  return (
                    <span>
                      {String(
                        sale?.party?.name ??
                          row.original.party_name ??
                          row.original.customer_name ??
                          'Walk-in Customer',
                      )}
                    </span>
                  );
                },
              },
              {
                id: 'total',
                header: 'Total',
                cell: ({ row }) => {
                  const sale = row.original.sale as { totalAmount?: number } | undefined;
                  return (
                    <span>
                      {money(
                        Number(
                          sale?.totalAmount ??
                            row.original.total_amount ??
                            row.original.total_return_amount ??
                            0,
                        ),
                      )}
                    </span>
                  );
                },
              },
              {
                id: 'paid',
                header: 'Paid',
                cell: ({ row }) => {
                  const sale = row.original.sale as
                    | { paidAmount?: number; totalAmount?: number; dueAmount?: number }
                    | undefined;
                  const total = Number(
                    sale?.totalAmount ??
                      row.original.total_amount ??
                      row.original.total_return_amount ??
                      0,
                  );
                  const rawPaid =
                    sale?.paidAmount !== undefined
                      ? Math.min(Number(sale.paidAmount), total)
                      : row.original.paid_amount !== undefined
                      ? Number(row.original.paid_amount)
                      : Math.max(0, total - Number(sale?.dueAmount ?? 0));
                  return <span>{money(rawPaid)}</span>;
                },
              },
              {
                id: 'return_amount',
                header: 'Return Amount',
                accessorKey: 'total_return_amount',
                cell: ({ row }) => (
                  <Badge tone="amber">{money(Number(row.original.total_return_amount ?? 0))}</Badge>
                ),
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
            searchPlaceholder="Search invoice # or customer..."
            meta={returnsQuery.data?.meta}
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
            emptyMessage="No sale returns recorded."
          />
        )}
      </div>

      {/* Batch Selection Modal */}
      <Modal
        open={Boolean(batchProduct)}
        onClose={() => {
          setBatchProduct(null);
          setBatchSearch('');
        }}
        title={`Select Batch — ${batchProduct?.productName ?? ''}`}
        subtitle={
          [
            batchProduct?.composition_salt || batchProduct?.category?.categoryName || batchProduct?.productCode,
            batchProduct?.rack_location ? `Rack: ${batchProduct.rack_location}` : null,
            batchProduct?.drug_schedule && batchProduct.drug_schedule !== 'General'
              ? `Schedule ${batchProduct.drug_schedule}`
              : null,
          ]
            .filter(Boolean)
            .join(' · ') || undefined
        }
        maxWidth="xl"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search batch..."
              value={batchSearch}
              onChange={(e) => setBatchSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="px-4 py-3 whitespace-nowrap">SL.</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3 whitespace-nowrap">Expiry</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Cost</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Qty</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Sale</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Stock Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sortFefo(batchProduct?.stocks ?? [])
                  .filter(
                    (st) =>
                      !batchSearch.trim() ||
                      st.batch_no.toLowerCase().includes(batchSearch.toLowerCase().trim()),
                  )
                  .map((st, idx) => {
                    const costPrice = Number((st as typeof st & { purchase_with_tax?: number }).purchase_with_tax ?? batchProduct?.purchase_with_tax ?? 0);
                    return (
                    <tr
                      key={st.id}
                      onClick={() => {
                        if (batchProduct) addBatchToCart(batchProduct, st.id);
                        setBatchProduct(null);
                        setBatchSearch('');
                      }}
                      className="cursor-pointer transition-colors hover:bg-teal-50/70 dark:hover:bg-teal-950/40"
                    >
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{idx + 1}</td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{batchProduct?.productName} ({st.batch_no})</span>
                          {idx === 0 && <Badge tone="emerald">FEFO</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateDMY(st.expire_date)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {money(costPrice)}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold whitespace-nowrap">{fmtStock(st.productStock)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-teal-600 whitespace-nowrap">
                        {money(st.sales_price)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {money(costPrice * st.productStock)}
                      </td>
                    </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      {/* Salt / Generic Substitutes Modal */}
      <Modal
        open={Boolean(subTarget)}
        onClose={() => setSubTarget(null)}
        title={`Substitutes — ${subTarget?.productName ?? ''}`}
        subtitle={subTarget?.composition_salt ? `Salt: ${subTarget.composition_salt}` : undefined}
        maxWidth="lg"
      >
        {subLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">Searching in-stock alternatives...</p>
        ) : subList.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No in-stock substitutes found with the same composition / salt.
          </p>
        ) : (
          <div className="space-y-2">
            {subList.map((alt) => {
              const fefoBatch = sortFefo(alt.stocks ?? [])[0];
              const totalStock = (alt.stocks ?? []).reduce((sum, s) => sum + Number(s.productStock ?? 0), 0);
              return (
                <div
                  key={alt.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-white">{alt.productName}</span>
                      {alt.rack_location && <Badge tone="slate">Rack {alt.rack_location}</Badge>}
                    </div>
                    <p className="text-xs text-slate-500">
                      {alt.manufacterer?.name || alt.category?.categoryName || alt.productCode}
                      {fefoBatch ? ` · Exp: ${formatDateDMY(fefoBatch.expire_date)}` : ''}
                      {` · Stock: ${fmtStock(totalStock)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-teal-600">
                      {money(fefoBatch?.sales_price ?? alt.sales_price)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      disabled={!fefoBatch}
                      onClick={() => {
                        if (fefoBatch) {
                          addBatchToCart(alt, fefoBatch.id);
                          setMsg(`Added substitute ${alt.productName} (${fefoBatch.batch_no}).`);
                          setSubTarget(null);
                        }
                      }}
                    >
                      Add to Cart
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* View Payments Modal */}
      <Modal
        open={Boolean(paymentsSale)}
        onClose={() => setPaymentsSale(null)}
        title={`Payments — ${paymentsSale?.invoiceNumber ?? ''}`}
        subtitle={paymentsSale?.party?.name ?? 'Walk-in Guest'}
      >
        {paymentsSale && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex justify-between">
                <span className="text-slate-500">Date</span>
                <span className="font-medium">{formatDateDMY(paymentsSale.saleDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method</span>
                <span className="font-medium">
                  {(paymentsSale as StoreSale & { payment_type?: { name?: string } | null }).payment_type?.name ?? 'Cash'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Amount</span>
                <span className="font-semibold">{money(paymentsSale.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Paid Amount</span>
                <span className="font-semibold">{money(paymentsSale.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>Due Amount</span>
                <span className="font-semibold">{money(paymentsSale.dueAmount)}</span>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => setPaymentsSale(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Formal Tax Invoice Modal */}
      <TaxInvoiceModal
        open={Boolean(invoiceSale)}
        sale={invoiceSale}
        businessFallback={posInitQuery.data?.business}
        businessSettings={
          invoiceSettings ?? salesQuery.data?.business_settings ?? posInitQuery.data?.business_settings
        }
        storeTitleFallback={general.title}
        onClose={() => setInvoiceSale(null)}
      />

      <Modal open={custModal} onClose={() => setCustModal(false)} title="Quick Add Customer">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            quickCustMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Customer Name" required value={custName} onChange={(e) => setCustName(e.target.value)} />
          <Input label="Phone" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCustModal(false)}>Cancel</Button>
            <Button type="submit" loading={quickCustMut.isPending}>Add Customer</Button>
          </div>
        </form>
      </Modal>

      {/* Sale Return Modal */}
      <Modal
        open={Boolean(returnSale)}
        onClose={() => setReturnSale(null)}
        title={`Sale Return — ${returnSale?.invoiceNumber ?? ''}`}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            returnMut.mutate();
          }}
          className="space-y-4"
        >
          {returnSale?.details?.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{d.product?.productName}</p>
                <p className="text-xs text-slate-500">Sold qty: {d.quantities}</p>
              </div>
              <input
                type="number"
                min={0}
                max={d.quantities}
                value={returnQtys[d.id] ?? 0}
                onChange={(e) =>
                  setReturnQtys((prev) => ({ ...prev, [d.id]: Number(e.target.value) }))
                }
                className="h-10 w-24 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setReturnSale(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={returnMut.isPending}>
              Process Return
            </Button>
          </div>
        </form>
      </Modal>
      <CalculatorModal open={calcOpen} onClose={() => setCalcOpen(false)} />
      <Modal open={draftModal} onClose={() => setDraftModal(false)} title="Saved POS Drafts" maxWidth="lg">
        {posDrafts.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No drafts saved yet. Add items to the cart and click Draft to park a bill.
          </p>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {posDrafts.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{d.partyName}</p>
                  <p className="text-xs text-slate-500">
                    {d.cart.length} item(s) • Saved at {d.savedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setPartyId(d.partyId);
                      setCart(
                        d.cart.map((c: Partial<CartLine>) => ({
                          product_id: Number(c.product_id ?? 0),
                          stock_id: Number(c.stock_id ?? 0),
                          name: String(c.name ?? 'Item'),
                          image: c.image ?? null,
                          batch_no: String(c.batch_no ?? ''),
                          maxQty: Number(c.maxQty ?? 9999),
                          price: Number(c.price ?? 0),
                          qty: Number(c.qty ?? 1),
                          gst_rate: Number(c.gst_rate ?? 0),
                          discount: Number(c.discount ?? 0),
                          sale_unit_type: c.sale_unit_type === 'loose' ? 'loose' : 'strip',
                          pack_size: Math.max(1, Number(c.pack_size ?? 1)),
                          loose_unit_name: c.loose_unit_name ?? null,
                          allow_loose_sale: Boolean(c.allow_loose_sale),
                          base_strip_price: Number(c.base_strip_price ?? c.price ?? 0),
                          base_strip_stock: Number(c.base_strip_stock ?? c.maxQty ?? 9999),
                          drug_schedule: c.drug_schedule ?? null,
                          rack_location: c.rack_location ?? null,
                        })),
                      );
                      setTaxMode(d.taxMode ?? 'cgst_sgst');
                      setDiscountType(d.discountType);
                      setDiscountVal(d.discountVal);
                      setShipping(d.shipping);
                      setReceived(d.received);
                      setBillDate(d.billDate);
                      const remaining = posDrafts.filter((x) => x.id !== d.id);
                      setPosDrafts(remaining);
                      try {
                        localStorage.setItem('medstack:pos:drafts', JSON.stringify(remaining));
                      } catch {}
                      setDraftModal(false);
                      setMsg('Draft loaded into POS.');
                    }}
                  >
                    Load
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      const remaining = posDrafts.filter((x) => x.id !== d.id);
                      setPosDrafts(remaining);
                      try {
                        localStorage.setItem('medstack:pos:drafts', JSON.stringify(remaining));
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
    </AppShell>
  );
}
