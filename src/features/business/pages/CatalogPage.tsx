import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Eye, MoreVertical, Package, Pencil, Plus, PlusCircle, Printer, Trash2, Upload } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  addProductStock,
  bizKeys,
  bulkUploadProducts,
  createProduct,
  deleteAttribute,
  deleteProduct,
  fetchAttributes,
  fetchCatalogMeta,
  fetchProducts,
  fetchPurchasesInit,
  fetchStocks,
  generateBarcodes,
  saveAttribute,
  toggleAttribute,
  updateProduct,
} from '@/features/business/api';
import { PurchaseRequestModal, printPurchaseRequestSheet } from '@/features/business/components/PurchaseRequestModal';
import {
  createPurchaseRequest,
  type PurchaseRequestItem,
} from '@/features/business/purchaseRequests';
import type { StockBatch, StoreProduct } from '@/features/business/types';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { assetUrl, extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';
import { formatDateDMY } from '@/lib/format';

type Tab = 'products' | 'stocks' | 'low-stock' | 'expired' | 'attributes' | 'barcodes' | 'bulk';
const ATTR_TYPES = [
  { id: 'categories', label: 'Categories', nameKey: 'categoryName' },
  { id: 'units', label: 'Units', nameKey: 'unitName' },
  { id: 'medicine-types', label: 'Medicine Types', nameKey: 'name' },
  { id: 'manufacturers', label: 'Manufacturers', nameKey: 'name' },
  { id: 'box-sizes', label: 'Box Sizes', nameKey: 'name' },
] as const;

export function CatalogPage({ initialTab = 'products' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { money } = useSiteConfig();
  const tab = initialTab;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Product modal
  const [prodModal, setProdModal] = useState(false);
  const [viewProd, setViewProd] = useState<StoreProduct | null>(null);
  const [stockDetailProd, setStockDetailProd] = useState<{ name: string; batches: StockBatch[] } | null>(null);
  const [openActionProd, setOpenActionProd] = useState<{ id: number; top: number; left: number } | null>(null);
  const [editingProd, setEditingProd] = useState<StoreProduct | null>(null);
  const [pName, setPName] = useState('');
  const [pCode, setPCode] = useState('');
  const [pCat, setPCat] = useState<number | ''>('');
  const [pUnit, setPUnit] = useState<number | ''>('');
  const [pType, setPType] = useState<number | ''>('');
  const [pMfg, setPMfg] = useState<number | ''>('');
  const [pBox, setPBox] = useState<number | ''>('');
  const [pTax, setPTax] = useState<number | ''>('');
  const [pAlert, setPAlert] = useState('5');
  const [pPurchase, setPPurchase] = useState('0');
  const [pSale, setPSale] = useState('0');
  const [pWholesale, setPWholesale] = useState('0');
  const [pBatch, setPBatch] = useState('');
  const [pStock, setPStock] = useState('0');
  const [pExpire, setPExpire] = useState('');
  const [pImage, setPImage] = useState<File | null>(null);
  const [pStrength, setPStrength] = useState('');
  const [pGeneric, setPGeneric] = useState('');
  const [pShelf, setPShelf] = useState('');
  const [pDetails, setPDetails] = useState('');
  const [pTaxType, setPTaxType] = useState<'Exclusive' | 'Inclusive'>('Exclusive');
  const [pCostInc, setPCostInc] = useState('0');
  const [pProfit, setPProfit] = useState('0');
  const [pDealer, setPDealer] = useState('0');
  const [pMfgDate, setPMfgDate] = useState('');
  const [pSalt, setPSalt] = useState('');
  const [pHsn, setPHsn] = useState('');
  const [pSchedule, setPSchedule] = useState<'General' | 'H' | 'H1' | 'X'>('General');
  const [pRack, setPRack] = useState('');
  const [pPackSize, setPPackSize] = useState('1');
  const [pLooseUnit, setPLooseUnit] = useState('Tablet');
  const [pAllowLoose, setPAllowLoose] = useState(false);

  // Add Stock modal
  const [stockTarget, setStockTarget] = useState<StoreProduct | null>(null);
  const [sBatch, setSBatch] = useState('');
  const [sQty, setSQty] = useState('10');
  const [sPurchase, setSPurchase] = useState('0');
  const [sSale, setSSale] = useState('0');
  const [sExpire, setSExpire] = useState('');

  // Attributes
  const [attrType, setAttrType] = useState<string>('categories');
  const [attrModal, setAttrModal] = useState(false);
  const [editingAttr, setEditingAttr] = useState<Record<string, unknown> | null>(null);
  const [aName, setAName] = useState('');
  const [aDesc, setADesc] = useState('');

  // Barcodes
  const [bcProductId, setBcProductId] = useState<number | ''>('');
  const [bcQty, setBcQty] = useState('6');
  const [bcType, setBcType] = useState('C128');
  const [bcLabels, setBcLabels] = useState<
    { product_name: string; product_code: string; sales_price: number; barcode_svg: string }[]
  >([]);

  // Bulk Upload
  const [bulkFile, setBulkFile] = useState<File | null>(null);

  const [prModal, setPrModal] = useState(false);
  const [prInitialItems, setPrInitialItems] = useState<PurchaseRequestItem[]>([]);
  const navigate = useNavigate();

  const metaQuery = useQuery({ queryKey: bizKeys.catalogMeta, queryFn: fetchCatalogMeta });
  const purchasesInitQuery = useQuery({
    queryKey: bizKeys.purchasesInit,
    queryFn: fetchPurchasesInit,
    enabled: tab === 'low-stock',
  });

  const createPrMut = useMutation({
    mutationFn: ({ print, ...payload }: { print?: boolean } & Parameters<typeof createPurchaseRequest>[0]) =>
      createPurchaseRequest(payload).then((res) => ({ res, print })),
    onSuccess: ({ res, print }) => {
      qc.invalidateQueries({ queryKey: ['business', 'purchase-requests'] });
      setPrModal(false);
      setMsg(res.message);
      if (print && res.data) {
        printPurchaseRequestSheet(res.data);
      }
      navigate({ to: '/business/purchases/requests' });
    },
    onError: (e) => setErr(extractApiError(e)),
  });
  const productsQuery = useQuery({
    queryKey: bizKeys.products({ page, search }),
    queryFn: () => fetchProducts({ page, search }),
    enabled: tab === 'products' || tab === 'barcodes',
  });
  const stocksQuery = useQuery({
    queryKey: bizKeys.stocks({ page, search, expired: tab === 'expired' }),
    queryFn: () => fetchStocks({ page, search, expired: tab === 'expired' }),
    enabled: tab === 'stocks' || tab === 'low-stock' || tab === 'expired',
  });
  const attrQuery = useQuery({
    queryKey: bizKeys.attributes(attrType, page, search),
    queryFn: () => fetchAttributes(attrType, page, search),
    enabled: tab === 'attributes',
  });

  const saveProdMut = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('productName', pName);
      if (pCode) fd.append('productCode', pCode);
      if (pCat) fd.append('category_id', String(pCat));
      if (pUnit) fd.append('unit_id', String(pUnit));
      if (pType) fd.append('type_id', String(pType));
      if (pMfg) fd.append('manufacturer_id', String(pMfg));
      if (pBox) fd.append('box_size_id', String(pBox));
      if (pTax) fd.append('tax_id', String(pTax));
      fd.append('alert_qty', String(Number(pAlert || 0)));
      fd.append('purchase_without_tax', String(Number(pPurchase || 0)));
      fd.append('purchase_with_tax', String(Number(pCostInc || pPurchase || 0)));
      fd.append('sales_price', String(Number(pSale || 0)));
      fd.append('wholesale_price', String(Number(pWholesale || pSale || 0)));
      if (pDealer) fd.append('dealer_price', String(Number(pDealer || 0)));
      if (pProfit) fd.append('profit_percent', String(Number(pProfit || 0)));
      if (pStrength) fd.append('strength', pStrength);
      if (pGeneric) fd.append('generic_name', pGeneric);
      if (pShelf) fd.append('shelf', pShelf);
      if (pDetails) fd.append('medicine_details', pDetails);
      fd.append('tax_type', pTaxType.toLowerCase());
      fd.append('composition_salt', pSalt.trim());
      fd.append('hsn_code', pHsn.trim());
      fd.append('drug_schedule', pSchedule);
      fd.append('rack_location', pRack.trim());
      fd.append('pack_size', String(Math.max(1, Number(pPackSize || 1))));
      fd.append('loose_unit_name', pLooseUnit.trim());
      fd.append('allow_loose_sale', pAllowLoose ? '1' : '0');
      if (pImage) fd.append('image', pImage);
      if (!editingProd) {
        if (pBatch) fd.append('batch_no', pBatch);
        fd.append('productStock', String(Number(pStock || 0)));
        if (pExpire) fd.append('expire_date', pExpire);
        if (pMfgDate) fd.append('mfg_date', pMfgDate);
      }
      return editingProd ? updateProduct(editingProd.id, fd) : createProduct(fd);
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setProdModal(false);
      qc.invalidateQueries({ queryKey: ['business', 'products'] });
      qc.invalidateQueries({ queryKey: ['business', 'stocks'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const addStockMut = useMutation({
    mutationFn: () =>
      addProductStock(stockTarget!.id, {
        batch_no: sBatch,
        productStock: Number(sQty),
        purchase_without_tax: Number(sPurchase),
        purchase_with_tax: Number(sPurchase),
        sales_price: Number(sSale),
        expire_date: sExpire || null,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setStockTarget(null);
      qc.invalidateQueries({ queryKey: ['business', 'products'] });
      qc.invalidateQueries({ queryKey: ['business', 'stocks'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const delProdMut = useMutation({
    mutationFn: deleteProduct,
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['business', 'products'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveAttrMut = useMutation({
    mutationFn: () =>
      saveAttribute(attrType, (editingAttr?.id as number) ?? null, {
        name: aName,
        description: aDesc || undefined,
        status: true,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setAttrModal(false);
      qc.invalidateQueries({ queryKey: ['business', 'attributes', attrType] });
      qc.invalidateQueries({ queryKey: bizKeys.catalogMeta });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const toggleAttrMut = useMutation({
    mutationFn: (id: number) => toggleAttribute(attrType, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['business', 'attributes', attrType] }),
  });

  const delAttrMut = useMutation({
    mutationFn: (id: number) => deleteAttribute(attrType, id),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: ['business', 'attributes', attrType] });
    },
  });

  const barcodeMut = useMutation({
    mutationFn: () =>
      generateBarcodes({
        barcode_type: bcType,
        items: [{ product_id: Number(bcProductId), qty: Number(bcQty || 1) }],
      }),
    onSuccess: (res) => {
      setErr(null);
      setBcLabels(res.labels);
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const bulkMut = useMutation({
    mutationFn: () => bulkUploadProducts(bulkFile!),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setBulkFile(null);
      qc.invalidateQueries({ queryKey: ['business', 'products'] });
      qc.invalidateQueries({ queryKey: ['business', 'stocks'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const downloadSampleCsv = () => {
    const sample =
      'productName,productCode,category,unit,purchase_price,sales_price,stock,batch_no,expire_date\nParacetamol 500mg,MED-1001,Painkillers,Box,2.50,4.00,100,B-101,2027-12-31\n';
    const blob = new Blob([sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const openNewProduct = () => {
    setEditingProd(null);
    setPName('');
    setPCode(metaQuery.data?.suggested_code ?? '');
    setPCat('');
    setPUnit('');
    setPType('');
    setPMfg('');
    setPBox('');
    setPTax('');
    setPAlert('5');
    setPPurchase('0');
    setPSale('0');
    setPWholesale('0');
    setPBatch('');
    setPStock('0');
    setPExpire('');
    setPImage(null);
    setPSalt('');
    setPHsn('');
    setPSchedule('General');
    setPRack('');
    setPPackSize('1');
    setPLooseUnit('Tablet');
    setPAllowLoose(false);
    setProdModal(true);
  };

  const openEditProduct = (p: StoreProduct) => {
    setEditingProd(p);
    setPName(p.productName);
    setPCode(p.productCode ?? '');
    setPCat(p.category_id ?? '');
    setPUnit(p.unit_id ?? '');
    setPType(p.type_id ?? '');
    setPMfg(p.manufacturer_id ?? '');
    setPBox(p.box_size_id ?? '');
    setPTax(p.tax_id ?? '');
    setPAlert(String(p.alert_qty ?? 5));
    setPPurchase(String(p.purchase_with_tax ?? 0));
    setPSale(String(p.sales_price ?? 0));
    setPWholesale(String(p.wholesale_price ?? 0));
    setPImage(null);
    setPSalt(p.composition_salt ?? '');
    setPHsn(p.hsn_code ?? '');
    setPSchedule((['General', 'H', 'H1', 'X'].includes(String(p.drug_schedule)) ? p.drug_schedule : 'General') as 'General' | 'H' | 'H1' | 'X');
    setPRack(p.rack_location ?? '');
    setPPackSize(String(Math.max(1, Number(p.pack_size ?? 1))));
    setPLooseUnit(p.loose_unit_name ?? 'Tablet');
    setPAllowLoose(Boolean(p.allow_loose_sale));
    setProdModal(true);
  };

  const productCols = useMemo<ColumnDef<StoreProduct, unknown>[]>(
    () => [
      {
        header: 'SL.',
        cell: ({ row }) => <span>{row.index + 1}</span>,
      },
      {
        header: 'Image',
        cell: ({ row }) => {
          const thumb = assetUrl(row.original.images?.[0]);
          return thumb ? (
            <img
              src={thumb}
              alt={row.original.productName}
              className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800">
              <Package className="h-4 w-4" />
            </div>
          );
        },
      },
      {
        header: 'Product Name',
        cell: ({ row }) => {
          const p = row.original;
          const sch = p.drug_schedule && p.drug_schedule !== 'General' ? p.drug_schedule : null;
          return (
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewProd(p)}
                  className="text-left font-semibold text-teal-600 hover:underline dark:text-teal-400 cursor-pointer"
                >
                  {p.productName}
                </button>
                {sch && (
                  <Badge tone={sch === 'X' ? 'rose' : 'amber'}>
                    Sch {sch}
                  </Badge>
                )}
              </div>
              {(p.composition_salt || p.rack_location) && (
                <p className="text-[11px] text-slate-500">
                  {p.composition_salt}
                  {p.composition_salt && p.rack_location ? ' · ' : ''}
                  {p.rack_location ? `Rack ${p.rack_location}` : ''}
                </p>
              )}
            </div>
          );
        },
      },
      {
        header: 'Code',
        cell: ({ row }) => row.original.productCode || '-',
      },
      {
        header: 'Category',
        cell: ({ row }) => row.original.category?.categoryName ?? '-',
      },
      {
        header: 'Unit',
        cell: ({ row }) => (row.original as StoreProduct & { unit?: { unitName?: string } | null }).unit?.unitName ?? '-',
      },
      { header: 'Purchase Price', cell: ({ row }) => money(row.original.purchase_with_tax) },
      { header: 'Sale Price', cell: ({ row }) => money(row.original.sales_price) },
      {
        header: 'Dealer Price',
        cell: ({ row }) =>
          money((row.original as StoreProduct & { dealer_price?: number }).dealer_price ?? row.original.sales_price),
      },
      {
        header: 'Stock',
        cell: ({ row }) => {
          const total = parseFloat(Number(row.original.stocks_sum_product_stock ?? 0).toFixed(2));
          return <Badge tone={total <= (row.original.alert_qty ?? 0) ? 'amber' : 'emerald'}>{total}</Badge>;
        },
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => {
          const prod = row.original;
          const isOpen = openActionProd?.id === prod.id;
          return (
            <div className="relative flex justify-center">
              <button
                type="button"
                onClick={(e) => {
                  if (isOpen) {
                    setOpenActionProd(null);
                  } else {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const menuH = 165;
                    const top = rect.bottom + menuH > window.innerHeight ? Math.max(8, rect.top - menuH) : rect.bottom + 4;
                    setOpenActionProd({ id: prod.id, top, left: Math.max(8, rect.right - 168) });
                  }
                }}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Product actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {isOpen && openActionProd && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setOpenActionProd(null)} />
                  <div
                    style={{ top: openActionProd.top, left: openActionProd.left }}
                    className="fixed z-50 w-40 rounded-xl border border-slate-200 bg-white py-1.5 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionProd(null);
                        setViewProd(prod);
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5 text-slate-500" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionProd(null);
                        setStockTarget(prod);
                        setSBatch(`B-${prod.id}-${Date.now().toString().slice(-4)}`);
                        setSQty('10');
                        setSPurchase(String(prod.purchase_with_tax ?? 0));
                        setSSale(String(prod.sales_price ?? 0));
                        setSExpire('');
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <PlusCircle className="h-3.5 w-3.5 text-slate-500" />
                      Add Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionProd(null);
                        openEditProduct(prod);
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5 text-slate-500" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenActionProd(null);
                        if (window.confirm(`Delete "${prod.productName}"?`)) {
                          delProdMut.mutate(prod.id);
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
    [money, openActionProd],
  );

  const stockCols = useMemo<ColumnDef<StockBatch, unknown>[]>(
    () => [
      {
        header: 'SL.',
        cell: ({ row }) => <span>{row.index + 1}</span>,
      },
      {
        header: 'Image',
        cell: ({ row }) => {
          const prod = row.original.product as (StoreProduct & { images?: string[] }) | undefined;
          const thumb = assetUrl(prod?.images?.[0]);
          return thumb ? (
            <img
              src={thumb}
              alt={prod?.productName ?? 'Product'}
              className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800">
              <Package className="h-4 w-4" />
            </div>
          );
        },
      },
      {
        header: 'Product Name',
        cell: ({ row }) => {
          const batchCount = (row.original as StockBatch & { _batches?: StockBatch[] })._batches?.length;
          if (batchCount && tab !== 'expired') {
            return (
              <button
                type="button"
                onClick={() =>
                  setStockDetailProd({
                    name: row.original.product?.productName ?? 'Product',
                    batches: (row.original as StockBatch & { _batches?: StockBatch[] })._batches ?? [],
                  })
                }
                className="text-left font-semibold text-teal-600 hover:underline dark:text-teal-400 cursor-pointer"
              >
                {row.original.product?.productName ?? '-'}{' '}
                <span className="ml-1 text-xs text-slate-500">({batchCount} batches)</span>
              </button>
            );
          }
          return (
            <span>
              {row.original.product?.productName ?? '-'} ({row.original.batch_no})
            </span>
          );
        },
      },
      {
        header: 'Code',
        cell: ({ row }) => row.original.product?.productCode ?? '-',
      },
      {
        header: 'Category',
        cell: ({ row }) =>
          (row.original.product as (StoreProduct & { category?: { categoryName?: string } | null }) | undefined)?.category
            ?.categoryName ?? '-',
      },
      {
        header: 'Unit',
        cell: ({ row }) =>
          (row.original.product as (StoreProduct & { unit?: { unitName?: string } | null }) | undefined)?.unit
            ?.unitName ?? '-',
      },
      { header: 'Purchase Price', cell: ({ row }) => money(row.original.purchase_with_tax) },
      { header: 'Sale Price', cell: ({ row }) => money(row.original.sales_price) },
      { header: 'Stock', cell: ({ row }) => <Badge tone="teal">{parseFloat(Number(row.original.productStock ?? 0).toFixed(2))}</Badge> },
      {
        header: 'Expired Date',
        cell: ({ row }) => {
          const exp = row.original.expire_date;
          const expired = exp ? new Date(exp) < new Date() : false;
          return <Badge tone={expired ? 'rose' : 'slate'}>{exp ? formatDateDMY(exp) : 'No Expiry'}</Badge>;
        },
      },
    ],
    [money],
  );

  const activeAttrCfg = ATTR_TYPES.find((a) => a.id === attrType)!;
  const attrCols = useMemo<ColumnDef<Record<string, unknown>, unknown>[]>(
    () => [
      {
        header: 'Name',
        cell: ({ row }) => (
          <span className="font-semibold text-slate-900 dark:text-white">
            {String(row.original[activeAttrCfg.nameKey] ?? '')}
          </span>
        ),
      },
      {
        header: 'Description',
        cell: ({ row }) => <span>{String(row.original.description ?? '-')}</span>,
      },
      {
        header: 'Status',
        cell: ({ row }) => {
          const active = Boolean(row.original.status);
          return (
            <button
              type="button"
              onClick={() => toggleAttrMut.mutate(Number(row.original.id))}
              title={active ? 'Click to deactivate' : 'Click to activate'}
              className="inline-flex items-center gap-2 cursor-pointer"
            >
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  active ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    active ? 'translate-x-4' : 'translate-x-1'
                  }`}
                />
              </span>
              <Badge tone={active ? 'emerald' : 'slate'}>
                {active ? 'Active' : 'Inactive'}
              </Badge>
            </button>
          );
        },
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditingAttr(row.original);
                setAName(String(row.original[activeAttrCfg.nameKey] ?? ''));
                setADesc(String(row.original.description ?? ''));
                setAttrModal(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => delAttrMut.mutate(Number(row.original.id))}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [activeAttrCfg],
  );

  return (
    <AppShell title="Catalog & Inventory" navItems={BUSINESS_NAV}>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Catalog & Batch Inventory"
          subtitle="Manage medicines, batch expiry stocks, categories, units, and manufacturers"
          actions={
            tab === 'products' ? (
              <Button onClick={openNewProduct}>
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            ) : tab === 'attributes' ? (
              <Button
                onClick={() => {
                  setEditingAttr(null);
                  setAName('');
                  setADesc('');
                  setAttrModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add {activeAttrCfg.label.slice(0, -1)}
              </Button>
            ) : tab === 'low-stock' ? (
              <Button
                onClick={() => {
                  const raw = stocksQuery.data?.data ?? [];
                  const totals = new Map<number, { name: string; total: number; alert: number }>();
                  raw.forEach((s) => {
                    const existing = totals.get(s.product_id);
                    if (!existing) {
                      totals.set(s.product_id, {
                        name: s.product?.productName ?? 'Product',
                        total: Number(s.productStock ?? 0),
                        alert: Number(s.product?.alert_qty ?? 5),
                      });
                    } else {
                      existing.total += Number(s.productStock ?? 0);
                    }
                  });
                  const prefill: PurchaseRequestItem[] = [];
                  totals.forEach((info, productId) => {
                    if (info.total <= info.alert) {
                      prefill.push({
                        product_id: productId,
                        product_name: info.name,
                        qty: Math.max(10, info.alert * 2),
                      });
                    }
                  });
                  setPrInitialItems(prefill);
                  setPrModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Purchase Request
              </Button>
            ) : undefined
          }
        />

        {msg && <Alert variant="success">{msg}</Alert>}
        {err && <Alert variant="error">{err}</Alert>}

        {tab === 'products' && (
          <DataTable
            columns={productCols}
            data={productsQuery.data?.data ?? []}
            isLoading={productsQuery.isLoading}
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            searchPlaceholder="Search product name or code..."
            meta={productsQuery.data?.meta}
            onPageChange={setPage}
          />
        )}

        {(tab === 'stocks' || tab === 'low-stock' || tab === 'expired') && (
          <DataTable
            columns={stockCols}
            data={(() => {
              const raw = stocksQuery.data?.data ?? [];
              if (tab === 'expired') return raw;
              const grouped = new Map<number, StockBatch & { _batches: StockBatch[] }>();
              raw.forEach((s) => {
                const existing = grouped.get(s.product_id);
                if (!existing) {
                  grouped.set(s.product_id, { ...s, _batches: [s] });
                } else {
                  existing.productStock = parseFloat((Number(existing.productStock) + Number(s.productStock)).toFixed(4));
                  existing._batches.push(s);
                }
              });
              const list = Array.from(grouped.values());
              return tab === 'low-stock'
                ? list.filter((s) => Number(s.productStock ?? 0) <= Number(s.product?.alert_qty ?? 5))
                : list;
            })()}
            isLoading={stocksQuery.isLoading}
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            searchPlaceholder="Search batch number or medicine..."
            meta={stocksQuery.data?.meta}
            onPageChange={setPage}
          />
        )}

        {tab === 'attributes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {ATTR_TYPES.map((a) => (
                <Button
                  key={a.id}
                  size="sm"
                  variant={attrType === a.id ? 'primary' : 'secondary'}
                  onClick={() => {
                    setAttrType(a.id);
                    setPage(1);
                  }}
                >
                  {a.label}
                </Button>
              ))}
            </div>
            <DataTable
              columns={attrCols}
              data={attrQuery.data?.data ?? []}
              isLoading={attrQuery.isLoading}
              search={search}
              onSearchChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              meta={attrQuery.data?.meta}
              onPageChange={setPage}
            />
          </div>
        )}

        {tab === 'barcodes' && (
          <div className="space-y-6">
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                barcodeMut.mutate();
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-4"
            >
              <select
                required
                value={bcProductId}
                onChange={(e) => setBcProductId(Number(e.target.value))}
                className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 sm:col-span-2"
              >
                <option value="">Select Product...</option>
                {productsQuery.data?.data.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.productName} ({p.productCode})
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={bcQty}
                  onChange={(e) => setBcQty(e.target.value)}
                  className="h-11 w-20 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <select
                  value={bcType}
                  onChange={(e) => setBcType(e.target.value)}
                  className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {(metaQuery.data?.barcode_types ?? [bcType]).map((bt) => (
                    <option key={bt} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1" loading={barcodeMut.isPending}>
                  Generate
                </Button>
                {bcLabels.length > 0 && (
                  <Button type="button" variant="secondary" onClick={() => window.print()}>
                    <Printer className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </form>

            {bcLabels.length > 0 && (
              <div className="print-area grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {bcLabels.map((lbl, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 text-center text-slate-900"
                  >
                    <p className="text-xs font-bold">{lbl.product_name}</p>
                    <div
                      className="my-2 max-w-full overflow-hidden"
                      dangerouslySetInnerHTML={{ __html: lbl.barcode_svg }}
                    />
                    <p className="text-[11px] font-mono">{lbl.product_code}</p>
                    <p className="text-xs font-semibold">{money(lbl.sales_price)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'bulk' && (
          <div className="max-w-xl space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Bulk Upload Products (CSV / XLSX)</h3>
              <Button type="button" size="sm" variant="secondary" onClick={downloadSampleCsv}>
                <Download className="h-3.5 w-3.5" />
                Sample CSV
              </Button>
            </div>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (bulkFile) bulkMut.mutate();
              }}
              className="space-y-4"
            >
              <input
                type="file"
                required
                accept=".csv,.xlsx,.xls"
                onChange={(e) => setBulkFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-slate-500 file:mr-4 file:rounded-xl file:border-0 file:bg-teal-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-teal-700"
              />
              <Button type="submit" disabled={!bulkFile} loading={bulkMut.isPending}>
                <Upload className="h-4 w-4" />
                Import Products
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* Product Modal */}
      <Modal
        open={prodModal}
        onClose={() => setProdModal(false)}
        title={editingProd ? 'Edit Product' : 'Add New Product'}
        maxWidth="xl"
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveProdMut.mutate();
          }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input label="Product Name" required placeholder="Enter Product Name" value={pName} onChange={(e) => setPName(e.target.value)} />
            <Input label="Product Code" placeholder="0004" value={pCode} onChange={(e) => setPCode(e.target.value)} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Category</label>
              <select
                value={pCat}
                onChange={(e) => setPCat(e.target.value ? Number(e.target.value) : '')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select Category</option>
                {metaQuery.data?.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.categoryName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Medicine Type</label>
              <select
                value={pType}
                onChange={(e) => setPType(e.target.value ? Number(e.target.value) : '')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select one</option>
                {metaQuery.data?.medicine_types.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Box Size</label>
              <select
                value={pBox}
                onChange={(e) => setPBox(e.target.value ? Number(e.target.value) : '')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select one</option>
                {metaQuery.data?.box_sizes.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Product Unit</label>
              <select
                value={pUnit}
                onChange={(e) => setPUnit(e.target.value ? Number(e.target.value) : '')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select one</option>
                {metaQuery.data?.units.map((u) => (
                  <option key={u.id} value={u.id}>{u.unitName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Manufacturer</label>
              <select
                value={pMfg}
                onChange={(e) => setPMfg(e.target.value ? Number(e.target.value) : '')}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select one</option>
                {metaQuery.data?.manufacturers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <Input label="Strength" placeholder="Enter Strength" value={pStrength} onChange={(e) => setPStrength(e.target.value)} />
            <Input label="Generic Name" placeholder="Enter Generic Name" value={pGeneric} onChange={(e) => setPGeneric(e.target.value)} />
            <Input label="Shelf" placeholder="Enter Shelf" value={pShelf} onChange={(e) => setPShelf(e.target.value)} />
            <Input label="Low Stock Alert" type="number" placeholder="EX: 5" value={pAlert} onChange={(e) => setPAlert(e.target.value)} />
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Medicine Details
              </label>
              <textarea
                rows={2}
                placeholder="Enter Medicine Details"
                value={pDetails}
                onChange={(e) => setPDetails(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Pharmacy Details (V2)
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Input
                  label="Composition / Salt"
                  placeholder="e.g., Paracetamol 500mg + Caffeine 65mg"
                  value={pSalt}
                  onChange={(e) => setPSalt(e.target.value)}
                />
              </div>
              <Input
                label="HSN Code"
                placeholder="e.g., 30049099"
                value={pHsn}
                onChange={(e) => setPHsn(e.target.value)}
              />
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Drug Schedule
                </label>
                <select
                  value={pSchedule}
                  onChange={(e) => setPSchedule(e.target.value as 'General' | 'H' | 'H1' | 'X')}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="General">General (OTC)</option>
                  <option value="H">Schedule H</option>
                  <option value="H1">Schedule H1</option>
                  <option value="X">Schedule X (Narcotic)</option>
                </select>
              </div>
              <Input
                label="Rack / Shelf Location"
                placeholder="e.g., A-12"
                value={pRack}
                onChange={(e) => setPRack(e.target.value)}
              />
              <Input
                label="Pack Size (Units/Strip)"
                type="number"
                min={1}
                placeholder="e.g., 10"
                value={pPackSize}
                onChange={(e) => setPPackSize(e.target.value)}
              />
              <Input
                label="Loose Unit Name"
                placeholder="e.g., Tablet, Capsule, ML"
                value={pLooseUnit}
                onChange={(e) => setPLooseUnit(e.target.value)}
              />
              <label className="flex items-center gap-2.5 self-end rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 sm:col-span-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pAllowLoose}
                  onChange={(e) => setPAllowLoose(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                Allow Loose Unit Sale in Sale Bill (auto-deducts fractional strip stock)
              </label>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Product Price, Stock</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Tax Type</label>
                <select
                  value={pTaxType}
                  onChange={(e) => {
                    const nextType = e.target.value as 'Exclusive' | 'Inclusive';
                    setPTaxType(nextType);
                    const taxRate = Number(metaQuery.data?.taxes.find((t) => t.id === pTax)?.rate ?? 0);
                    const excl = Number(pPurchase || 0);
                    setPCostInc(nextType === 'Exclusive' ? (excl * (1 + taxRate / 100)).toFixed(2) : excl.toFixed(2));
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="Exclusive">Exclusive</option>
                  <option value="Inclusive">Inclusive</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Select Tax</label>
                <select
                  value={pTax}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : '';
                    setPTax(id);
                    const taxRate = Number(metaQuery.data?.taxes.find((t) => t.id === id)?.rate ?? 0);
                    const excl = Number(pPurchase || 0);
                    setPCostInc(pTaxType === 'Exclusive' ? (excl * (1 + taxRate / 100)).toFixed(2) : excl.toFixed(2));
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">No Tax</option>
                  {metaQuery.data?.taxes.map((tx) => (
                    <option key={tx.id} value={tx.id}>{tx.name} ({tx.rate}%)</option>
                  ))}
                </select>
              </div>
              {!editingProd && (
                <Input label="Quantity" type="number" placeholder="EX: 10" value={pStock} onChange={(e) => setPStock(e.target.value)} />
              )}
              <Input
                label="Cost exc. tax"
                type="number"
                step="0.01"
                placeholder="Enter Purchase Price"
                value={pPurchase}
                onChange={(e) => {
                  const val = e.target.value;
                  setPPurchase(val);
                  const taxRate = Number(metaQuery.data?.taxes.find((t) => t.id === pTax)?.rate ?? 0);
                  const excl = Number(val || 0);
                  setPCostInc(pTaxType === 'Exclusive' ? (excl * (1 + taxRate / 100)).toFixed(2) : excl.toFixed(2));
                }}
              />
              <Input
                label="Cost inc. tax"
                type="number"
                step="0.01"
                value={pCostInc}
                onChange={(e) => setPCostInc(e.target.value)}
              />
              <Input
                label="Profit (%)"
                type="number"
                step="0.01"
                placeholder="Enter profit margin"
                value={pProfit}
                onChange={(e) => {
                  const val = e.target.value;
                  setPProfit(val);
                  const base = Number(pCostInc || pPurchase || 0);
                  if (base > 0) {
                    setPSale((base * (1 + Number(val || 0) / 100)).toFixed(2));
                  }
                }}
              />
              <Input label="MRP/Sales Price" type="number" step="0.01" required value={pSale} onChange={(e) => setPSale(e.target.value)} />
              <Input label="Wholesale Price" type="number" step="0.01" placeholder="Ex: 10" value={pWholesale} onChange={(e) => setPWholesale(e.target.value)} />
              <Input label="Dealer Price" type="number" step="0.01" placeholder="Ex: 10" value={pDealer} onChange={(e) => setPDealer(e.target.value)} />
              {!editingProd && (
                <>
                  <Input label="Batch No" placeholder="B-101" value={pBatch} onChange={(e) => setPBatch(e.target.value)} />
                  <Input label="Manufacturing Date" type="date" value={pMfgDate} onChange={(e) => setPMfgDate(e.target.value)} />
                  <Input label="Expire Date" type="date" value={pExpire} onChange={(e) => setPExpire(e.target.value)} />
                </>
              )}
            </div>
          </div>

          <div className="space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              + Add Image
            </label>
            <div className="flex items-center gap-3">
              {(pImage || editingProd?.images?.[0]) && (
                <img
                  src={pImage ? URL.createObjectURL(pImage) : (assetUrl(editingProd?.images?.[0]) ?? '')}
                  alt="Preview"
                  className="h-12 w-12 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPImage(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-teal-700"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setProdModal(false)}>Cancel</Button>
            <Button type="submit" loading={saveProdMut.isPending}>Save &amp; Published</Button>
          </div>
        </form>
      </Modal>

      {/* Product Batch Details Modal */}
      <Modal
        open={Boolean(stockDetailProd)}
        onClose={() => setStockDetailProd(null)}
        title={`Batches — ${stockDetailProd?.name ?? ''}`}
        maxWidth="xl"
      >
        {stockDetailProd && (
          <DataTable
            columns={[
              { header: 'Batch No', cell: ({ row }) => <span className="font-bold">{row.original.batch_no}</span> },
              {
                header: 'Excl. GST',
                cell: ({ row }) => {
                  const excl = Number(row.original.purchase_without_tax ?? row.original.purchase_with_tax ?? 0);
                  return money(excl);
                },
              },
              {
                header: 'Incl. GST',
                cell: ({ row }) => money(Number(row.original.purchase_with_tax ?? 0)),
              },
              {
                header: 'CGST',
                cell: ({ row }) => {
                  const incl = Number(row.original.purchase_with_tax ?? 0);
                  const excl = Number(row.original.purchase_without_tax ?? incl);
                  const unitGst = Math.max(0, incl - excl);
                  const totalGst = unitGst * Number(row.original.productStock ?? 0);
                  return (
                    <div className="text-xs leading-tight">
                      <span className="font-semibold">{money(totalGst / 2)}</span>
                      <span className="block text-[10px] text-slate-400">({money(unitGst / 2)}/u)</span>
                    </div>
                  );
                },
              },
              {
                header: 'SGST',
                cell: ({ row }) => {
                  const incl = Number(row.original.purchase_with_tax ?? 0);
                  const excl = Number(row.original.purchase_without_tax ?? incl);
                  const unitGst = Math.max(0, incl - excl);
                  const totalGst = unitGst * Number(row.original.productStock ?? 0);
                  return (
                    <div className="text-xs leading-tight">
                      <span className="font-semibold">{money(totalGst / 2)}</span>
                      <span className="block text-[10px] text-slate-400">({money(unitGst / 2)}/u)</span>
                    </div>
                  );
                },
              },
              {
                header: 'Total GST',
                cell: ({ row }) => {
                  const incl = Number(row.original.purchase_with_tax ?? 0);
                  const excl = Number(row.original.purchase_without_tax ?? incl);
                  const totalGst = Math.max(0, incl - excl) * Number(row.original.productStock ?? 0);
                  return <span className="font-bold text-teal-600">{money(totalGst)}</span>;
                },
              },
              { header: 'Sale Price', cell: ({ row }) => money(row.original.sales_price) },
              { header: 'Stock', cell: ({ row }) => <Badge tone="teal">{parseFloat(Number(row.original.productStock ?? 0).toFixed(2))}</Badge> },
              {
                header: 'Expired Date',
                cell: ({ row }) => {
                  const exp = row.original.expire_date;
                  const expired = exp ? new Date(exp) < new Date() : false;
                  return <Badge tone={expired ? 'rose' : 'slate'}>{exp ? formatDateDMY(exp) : 'No Expiry'}</Badge>;
                },
              },
            ]}
            data={stockDetailProd.batches}
            emptyMessage="No batches found."
          />
        )}
      </Modal>

      {/* View Product Modal */}
      <Modal
        open={Boolean(viewProd)}
        onClose={() => setViewProd(null)}
        title={viewProd?.productName ?? 'Product Details'}
        subtitle={viewProd?.productCode ? `Code: ${viewProd.productCode}` : undefined}
        maxWidth="lg"
      >
        {viewProd && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-4">
              {assetUrl(viewProd.images?.[0]) ? (
                <img
                  src={assetUrl(viewProd.images?.[0]) ?? ''}
                  alt={viewProd.productName}
                  className="h-16 w-16 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                  <Package className="h-6 w-6" />
                </div>
              )}
              <div>
                <p className="text-base font-bold text-slate-900 dark:text-white">{viewProd.productName}</p>
                <p className="text-xs text-slate-500">
                  Category: {viewProd.category?.categoryName ?? '-'} &bull; Stock: {viewProd.stocks_sum_product_stock ?? 0}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950 sm:grid-cols-3">
              <div><span className="text-slate-500">Purchase Price:</span> <strong className="block">{money(viewProd.purchase_with_tax)}</strong></div>
              <div><span className="text-slate-500">Sale Price:</span> <strong className="block">{money(viewProd.sales_price)}</strong></div>
              <div><span className="text-slate-500">Wholesale Price:</span> <strong className="block">{money(viewProd.wholesale_price ?? viewProd.sales_price)}</strong></div>
              <div><span className="text-slate-500">Composition / Salt:</span> <strong className="block">{viewProd.composition_salt || '-'}</strong></div>
              <div><span className="text-slate-500">HSN Code:</span> <strong className="block">{viewProd.hsn_code || '-'}</strong></div>
              <div><span className="text-slate-500">Drug Schedule:</span> <strong className="block">{viewProd.drug_schedule || 'General'}</strong></div>
              <div><span className="text-slate-500">Rack Location:</span> <strong className="block">{viewProd.rack_location || '-'}</strong></div>
              <div><span className="text-slate-500">Pack Size:</span> <strong className="block">{viewProd.pack_size ?? 1} {viewProd.loose_unit_name || 'unit(s)'}</strong></div>
              <div><span className="text-slate-500">Loose Sale:</span> <strong className="block">{viewProd.allow_loose_sale ? 'Allowed' : 'Strip only'}</strong></div>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => setViewProd(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Batch Stock Modal */}
      <Modal
        open={Boolean(stockTarget)}
        onClose={() => setStockTarget(null)}
        title={`Add Stock — ${stockTarget?.productName ?? ''}`}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            addStockMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Batch No" required value={sBatch} onChange={(e) => setSBatch(e.target.value)} />
            <Input label="Quantity" type="number" step="0.01" required value={sQty} onChange={(e) => setSQty(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input label="Purchase Cost" type="number" step="0.01" value={sPurchase} onChange={(e) => setSPurchase(e.target.value)} />
            <Input label="Sale Price" type="number" step="0.01" required value={sSale} onChange={(e) => setSSale(e.target.value)} />
            <Input label="Expiry Date" type="date" value={sExpire} onChange={(e) => setSExpire(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Product Image
            </label>
            <div className="flex items-center gap-3">
              {(pImage || editingProd?.images?.[0]) && (
                <img
                  src={pImage ? URL.createObjectURL(pImage) : (assetUrl(editingProd?.images?.[0]) ?? '')}
                  alt="Preview"
                  className="h-12 w-12 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPImage(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-teal-700"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setStockTarget(null)}>Cancel</Button>
            <Button type="submit" loading={addStockMut.isPending}>Save Stock Batch</Button>
          </div>
        </form>
      </Modal>

      {/* Attribute Modal */}
      <Modal
        open={attrModal}
        onClose={() => setAttrModal(false)}
        title={editingAttr ? `Edit ${activeAttrCfg.label}` : `Add ${activeAttrCfg.label}`}
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveAttrMut.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Name" required value={aName} onChange={(e) => setAName(e.target.value)} />
          <Input label="Description (Optional)" value={aDesc} onChange={(e) => setADesc(e.target.value)} />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Product Image
            </label>
            <div className="flex items-center gap-3">
              {(pImage || editingProd?.images?.[0]) && (
                <img
                  src={pImage ? URL.createObjectURL(pImage) : (assetUrl(editingProd?.images?.[0]) ?? '')}
                  alt="Preview"
                  className="h-12 w-12 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPImage(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-teal-700"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAttrModal(false)}>Cancel</Button>
            <Button type="submit" loading={saveAttrMut.isPending}>Save</Button>
          </div>
        </form>
      </Modal>
      <PurchaseRequestModal
        open={prModal}
        onClose={() => setPrModal(false)}
        products={purchasesInitQuery.data?.products ?? []}
        suppliers={purchasesInitQuery.data?.suppliers ?? []}
        initialItems={prInitialItems}
        loading={createPrMut.isPending}
        onSave={({ party_id, vendor_name, items, print }) => {
          createPrMut.mutate({ party_id, vendor_name, items, print });
        }}
      />
    </AppShell>
  );
}
