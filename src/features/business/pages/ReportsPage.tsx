import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Download,
  FileText,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/PageHeader';
import type { ColumnDef } from '@tanstack/react-table';
import { bizKeys, fetchBusinessReport } from '@/features/business/api';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { assetUrl } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';
import { useSiteConfig } from '@/lib/siteConfig';

const REPORT_GROUPS = [
  {
    heading: 'SALES & RETURNS',
    items: [
      {
        id: 'sales',
        label: 'Sales Report',
        desc: 'Complete POS and invoice sales volume, payments, and discounts.',
        icon: ShoppingCart,
        tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
      },
      {
        id: 'sale-returns',
        label: 'Sale Returns',
        desc: 'Customer return invoices, refunded quantities, and return amounts.',
        icon: RotateCcw,
        tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      },
      {
        id: 'loss-profit',
        label: 'Loss & Profit',
        desc: 'Net profit and loss breakdown across store sales and cost.',
        icon: TrendingUp,
        tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      },
    ],
  },
  {
    heading: 'PURCHASES & INVENTORY',
    items: [
      {
        id: 'purchases',
        label: 'Purchase Report',
        desc: 'Vendor purchase entries, tax amounts, and payment statuses.',
        icon: ShoppingBag,
        tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
      },
      {
        id: 'purchase-returns',
        label: 'Purchase Returns',
        desc: 'Returned stock batches to vendors and adjusted due balances.',
        icon: RotateCcw,
        tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      },
      {
        id: 'stocks',
        label: 'Stock Report',
        desc: 'Current batch-wise inventory levels, purchase rates, and MRP.',
        icon: Package,
        tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
      },
      {
        id: 'expired',
        label: 'Expired Stock',
        desc: 'Expired medicine batches with remaining stock quantities.',
        icon: AlertTriangle,
        tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      },
    ],
  },
  {
    heading: 'PARTIES & ACCOUNTING',
    items: [
      {
        id: 'customer-dues',
        label: 'Customer Dues',
        desc: 'Outstanding receivable balances from credit customers.',
        icon: Users,
        tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      },
      {
        id: 'supplier-dues',
        label: 'Supplier Dues',
        desc: 'Outstanding payable balances owed to medicine vendors.',
        icon: Users,
        tone: 'bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400',
      },
      {
        id: 'transactions',
        label: 'Due Collections',
        desc: 'History of settled customer receipts and vendor payments.',
        icon: Wallet,
        tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
      },
      {
        id: 'incomes',
        label: 'Income Report',
        desc: 'Other store income entries categorized by payment type.',
        icon: TrendingUp,
        tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      },
      {
        id: 'expenses',
        label: 'Expense Report',
        desc: 'Operational store expenses across rent, utilities, and staff.',
        icon: TrendingDown,
        tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      },
      {
        id: 'subscriptions',
        label: 'Subscriptions',
        desc: 'Store plan billing history, expiry dates, and renewals.',
        icon: CreditCard,
        tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
      },
      {
        id: 'gst',
        label: 'GST Report',
        desc: 'Detailed CGST, SGST, and IGST tax breakdown across sales and purchases.',
        icon: FileText,
        tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
      },
      {
        id: 'gstr1',
        label: 'GSTR-1 / HSN Summary',
        desc: 'HSN-wise GST filing summary with taxable value, CGST, SGST, IGST, and CSV export.',
        icon: FileText,
        tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
      },
      {
        id: 'schedule-register',
        label: 'Schedule H1 / X Register',
        desc: 'Drug Inspector register of dispensed Schedule H, H1, and X medicines with prescriber logs.',
        icon: ShieldCheck,
        tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      },
      {
        id: 'audit',
        label: 'Pharmacy Audit Report',
        desc: 'Drug Inspector compliance checklist, variance log, GST integrity & CAPA.',
        icon: ShieldCheck,
        tone: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
      },
    ],
  },
];

const ALL_REPORTS = REPORT_GROUPS.flatMap((g) => g.items);

export function ReportsPage() {
  const { money } = useSiteConfig();
  const navigate = useNavigate();
  const [activeReport, setActiveReport] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [gstFilter, setGstFilter] = useState<'all' | 'gst' | 'non_gst'>('all');
  const [schedFilter, setSchedFilter] = useState<'ALL' | 'H1' | 'X' | 'H'>('ALL');

  const type = activeReport ?? 'sales';
  const activeMeta = ALL_REPORTS.find((r) => r.id === activeReport);

  const query = useQuery({
    queryKey: bizKeys.report(type, {
      page,
      search,
      from_date: fromDate,
      to_date: toDate,
      ...(type === 'gst' ? { gst_filter: gstFilter } : {}),
      ...(type === 'schedule-register' ? { schedule: schedFilter } : {}),
    }),
    queryFn: () =>
      fetchBusinessReport(type, {
        page,
        search,
        from_date: fromDate,
        to_date: toDate,
        ...(type === 'gst' ? { gst_filter: gstFilter } : {}),
        ...(type === 'schedule-register' ? { schedule: schedFilter } : {}),
      }),
    enabled: Boolean(activeReport),
  });

  const exportCsv = () => {
    const rows = query.data?.data ?? [];
    if (rows.length === 0) return;
    const keys = Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== 'object' || rows[0][k] === null);
    const csv = [
      keys.join(','),
      ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell title="Store Reports" navItems={BUSINESS_NAV}>
      <div className="w-full space-y-6">
        <PageHeader
          title={activeMeta ? activeMeta.label : 'Business Reports'}
          subtitle={
            activeMeta
              ? activeMeta.desc
              : 'Filterable financial, stock, expiry, due, and subscription reports'
          }
          actions={
            activeReport ? (
              <div className="flex flex-wrap items-center gap-2">
                {Object.entries(query.data?.summary ?? {}).map(([k, v]) => {
                  const isCurrency =
                    k.includes('value') ||
                    k.includes('total') && !k.includes('qty') && !k.includes('batches') && !k.includes('count') && !k.includes('sale') ||
                    k.includes('cgst') ||
                    k.includes('sgst') ||
                    k.includes('igst') ||
                    k.includes('gst') ||
                    k.includes('paid') ||
                    k.includes('due') ||
                    k.includes('profit') ||
                    k.includes('loss');
                  return (
                    <span
                      key={k}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-sm font-bold text-white shadow-xs"
                    >
                      <span className="text-xs font-semibold uppercase tracking-wide text-white/85">
                        {k.replace(/_/g, ' ')}:
                      </span>
                      <span>{isCurrency ? money(Number(v ?? 0)) : v}</span>
                    </span>
                  );
                })}
                <Button
                  variant="secondary"
                  onClick={() => {
                    setActiveReport(null);
                    setSearch('');
                    setFromDate('');
                    setToDate('');
                    setPage(1);
                  }}
                >
                  <ArrowLeft className="h-4 w-4" />
                  All Reports
                </Button>
                <Button
                  variant="secondary"
                  onClick={exportCsv}
                  disabled={(query.data?.data.length ?? 0) === 0}
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              </div>
            ) : undefined
          }
        />

        {!activeReport ? (
          <div className="space-y-7">
            {REPORT_GROUPS.map((group) => (
              <div key={group.heading} className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {group.heading}
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {group.items.map((item) => {
                    const Icon = item.icon ?? FileText;
                    const isFav = Boolean(favorites[item.id]);
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (item.id === 'audit') {
                            navigate({ to: '/business/reports/audit' });
                            return;
                          }
                          setActiveReport(item.id);
                          setPage(1);
                        }}
                        className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 transition-all hover:border-teal-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between">
                          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.tone}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFavorites((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                            }}
                            className="rounded-lg p-1 text-slate-300 transition hover:text-amber-400 cursor-pointer"
                            title="Favorite"
                          >
                            <Star
                              className={`h-4 w-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`}
                            />
                          </button>
                        </div>
                        <div className="mt-3">
                          <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-400">
                            {item.label}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <DataTable<Record<string, unknown>>
              columns={(() => {
                const slCol: ColumnDef<Record<string, unknown>, unknown> = {
                  id: 'sl',
                  header: 'SL.',
                  cell: ({ row }) => <span className="font-bold">{(page - 1) * 10 + row.index + 1}</span>,
                };
                const partyName = (r: Record<string, unknown>, fallback = 'Walk-in Customer') =>
                  String((r.party as { name?: string } | undefined)?.name ?? r.party_name ?? fallback);
                const payType = (r: Record<string, unknown>) =>
                  String((r.payment_type as { name?: string } | undefined)?.name ?? r.paymentType ?? 'Cash');

                switch (type) {
                  case 'sales':
                    return [
                      slCol,
                      { id: 'invoiceNumber', header: 'Invoice No', accessorKey: 'invoiceNumber', cell: ({ row }) => <span className="font-bold">{String(row.original.invoiceNumber ?? '—')}</span> },
                      { id: 'party', header: 'Party Name', cell: ({ row }) => partyName(row.original) },
                      { id: 'totalAmount', header: 'Total Amount', cell: ({ row }) => money(Number(row.original.totalAmount ?? 0)) },
                      { id: 'discountAmount', header: 'Discount Amount', cell: ({ row }) => money(Number(row.original.discountAmount ?? 0)) },
                      { id: 'paidAmount', header: 'Paid Amount', cell: ({ row }) => money(Math.min(Number(row.original.paidAmount ?? 0), Number(row.original.totalAmount ?? 0))) },
                      { id: 'dueAmount', header: 'Due Amount', cell: ({ row }) => money(Number(row.original.dueAmount ?? 0)) },
                      { id: 'paymentType', header: 'Payment Type', cell: ({ row }) => payType(row.original) },
                      { id: 'saleDate', header: 'Sale Date', cell: ({ row }) => formatDateDMY(String(row.original.saleDate ?? row.original.created_at ?? '')) },
                    ];
                  case 'purchases':
                    return [
                      slCol,
                      { id: 'invoiceNumber', header: 'Invoice No', accessorKey: 'invoiceNumber', cell: ({ row }) => <span className="font-bold">{String(row.original.invoiceNumber ?? '—')}</span> },
                      { id: 'party', header: 'Party Name', cell: ({ row }) => partyName(row.original, '—') },
                      { id: 'totalAmount', header: 'Total Amount', cell: ({ row }) => money(Number(row.original.totalAmount ?? 0)) },
                      { id: 'discountAmount', header: 'Discount Amount', cell: ({ row }) => money(Number(row.original.discountAmount ?? 0)) },
                      { id: 'paidAmount', header: 'Paid Amount', cell: ({ row }) => money(Math.min(Number(row.original.paidAmount ?? 0), Number(row.original.totalAmount ?? 0))) },
                      { id: 'dueAmount', header: 'Due Amount', cell: ({ row }) => money(Number(row.original.dueAmount ?? 0)) },
                      { id: 'paymentType', header: 'Payment Type', cell: ({ row }) => payType(row.original) },
                      { id: 'purchaseDate', header: 'Purchase Date', cell: ({ row }) => formatDateDMY(String(row.original.purchaseDate ?? row.original.created_at ?? '')) },
                    ];
                  case 'sale-returns':
                  case 'purchase-returns':
                    return [
                      slCol,
                      { id: 'invoice_no', header: 'Invoice No', accessorKey: 'invoice_no', cell: ({ row }) => <span className="font-bold">{String(row.original.invoice_no ?? '—')}</span> },
                      { id: 'return_date', header: 'Date', cell: ({ row }) => formatDateDMY(String(row.original.return_date ?? row.original.created_at ?? '')) },
                      {
                        id: 'name',
                        header: 'Name',
                        cell: ({ row }) => {
                          const parent = (row.original.sale ?? row.original.purchase) as { party?: { name?: string } } | undefined;
                          return String(parent?.party?.name ?? row.original.party_name ?? (type === 'sale-returns' ? 'Walk-in Customer' : '—'));
                        },
                      },
                      {
                        id: 'total',
                        header: 'Total',
                        cell: ({ row }) => {
                          const parent = (row.original.sale ?? row.original.purchase) as { totalAmount?: number } | undefined;
                          return money(Number(parent?.totalAmount ?? row.original.total_amount ?? row.original.total_return_amount ?? 0));
                        },
                      },
                      {
                        id: 'paid',
                        header: 'Paid',
                        cell: ({ row }) => {
                          const parent = (row.original.sale ?? row.original.purchase) as { paidAmount?: number; totalAmount?: number; dueAmount?: number } | undefined;
                          const total = Number(parent?.totalAmount ?? row.original.total_amount ?? row.original.total_return_amount ?? 0);
                          const paid = parent?.paidAmount !== undefined ? Math.min(Number(parent.paidAmount), total) : Number(row.original.paid_amount ?? 0);
                          return money(paid);
                        },
                      },
                      { id: 'total_return_amount', header: 'Return Amount', cell: ({ row }) => <Badge tone="amber">{money(Number(row.original.total_return_amount ?? 0))}</Badge> },
                    ];
                  case 'incomes':
                    return [
                      slCol,
                      { id: 'amount', header: 'Amount', cell: ({ row }) => money(Number(row.original.amount ?? 0)) },
                      { id: 'category', header: 'Category', cell: ({ row }) => String((row.original.category as { categoryName?: string } | undefined)?.categoryName ?? '—') },
                      { id: 'incomeFor', header: 'Income For', cell: ({ row }) => String(row.original.incomeFor ?? '—') },
                      { id: 'paymentType', header: 'Payment Type', cell: ({ row }) => payType(row.original) },
                      { id: 'referenceNo', header: 'Reference Number', cell: ({ row }) => String(row.original.referenceNo ?? '—') },
                      { id: 'incomeDate', header: 'Income Date', cell: ({ row }) => formatDateDMY(String(row.original.incomeDate ?? row.original.created_at ?? '')) },
                    ];
                  case 'expenses':
                    return [
                      slCol,
                      { id: 'amount', header: 'Amount', cell: ({ row }) => money(Number(row.original.amount ?? 0)) },
                      { id: 'category', header: 'Category', cell: ({ row }) => String((row.original.category as { categoryName?: string } | undefined)?.categoryName ?? '—') },
                      { id: 'expanseFor', header: 'Expense For', cell: ({ row }) => String(row.original.expanseFor ?? '—') },
                      { id: 'paymentType', header: 'Payment Type', cell: ({ row }) => payType(row.original) },
                      { id: 'referenceNo', header: 'Reference Number', cell: ({ row }) => String(row.original.referenceNo ?? '—') },
                      { id: 'expenseDate', header: 'Expense Date', cell: ({ row }) => formatDateDMY(String(row.original.expenseDate ?? row.original.created_at ?? '')) },
                    ];
                  case 'stocks':
                    return [
                      slCol,
                      { id: 'product', header: 'Product', cell: ({ row }) => <span className="font-bold">{String((row.original.product as { productName?: string } | undefined)?.productName ?? row.original.productName ?? '—')}</span> },
                      { id: 'cost', header: 'Cost', cell: ({ row }) => money(Number(row.original.purchase_with_tax ?? 0)) },
                      { id: 'qty', header: 'Qty', cell: ({ row }) => <span className="font-bold text-teal-600">{String(row.original.productStock ?? 0)}</span> },
                      { id: 'sale', header: 'Sale', cell: ({ row }) => money(Number(row.original.sales_price ?? 0)) },
                      { id: 'stockValue', header: 'Stock Value', cell: ({ row }) => money(Number(row.original.purchase_with_tax ?? 0) * Number(row.original.productStock ?? 0)) },
                    ];
                  case 'customer-dues':
                  case 'supplier-dues':
                    return [
                      slCol,
                      { id: 'name', header: 'Name', accessorKey: 'name', cell: ({ row }) => <span className="font-bold">{String(row.original.name ?? '—')}</span> },
                      { id: 'email', header: 'Email', cell: ({ row }) => String(row.original.email ?? '—') },
                      { id: 'phone', header: 'Phone', cell: ({ row }) => String(row.original.phone ?? '—') },
                      { id: 'type', header: 'Type', cell: ({ row }) => <Badge tone="slate">{String(row.original.type ?? '—')}</Badge> },
                      { id: 'due', header: 'Due Amount', cell: ({ row }) => <Badge tone="rose">{money(Number(row.original.due ?? 0))}</Badge> },
                    ];
                  case 'loss-profit':
                    return [
                      slCol,
                      { id: 'invoiceNumber', header: 'Invoice', cell: ({ row }) => <span className="font-bold">{String(row.original.invoiceNumber ?? row.original.invoice_no ?? '—')}</span> },
                      { id: 'name', header: 'Name', cell: ({ row }) => partyName(row.original) },
                      { id: 'totalAmount', header: 'Total', cell: ({ row }) => money(Number(row.original.totalAmount ?? row.original.total ?? 0)) },
                      {
                        id: 'loss',
                        header: 'Loss',
                        cell: ({ row }) => {
                          const val = Number(row.original.lossProfit ?? row.original.profit ?? 0);
                          return <span className="font-bold text-rose-600">{money(val < 0 ? Math.abs(val) : 0)}</span>;
                        },
                      },
                      {
                        id: 'profit',
                        header: 'Profit',
                        cell: ({ row }) => {
                          const val = Number(row.original.lossProfit ?? row.original.profit ?? 0);
                          return <span className="font-bold text-emerald-600">{money(val > 0 ? val : 0)}</span>;
                        },
                      },
                      { id: 'saleDate', header: 'Date', cell: ({ row }) => formatDateDMY(String(row.original.saleDate ?? row.original.created_at ?? '')) },
                      {
                        id: 'status',
                        header: 'Status',
                        cell: ({ row }) => {
                          const val = Number(row.original.lossProfit ?? row.original.profit ?? 0);
                          return <Badge tone={val >= 0 ? 'emerald' : 'rose'}>{val >= 0 ? 'Profit' : 'Loss'}</Badge>;
                        },
                      },
                    ];
                  case 'transactions':
                    return [
                      slCol,
                      { id: 'invoiceNumber', header: 'Invoice Number', cell: ({ row }) => <span className="font-bold">{String(row.original.invoiceNumber ?? '—')}</span> },
                      { id: 'party', header: 'Party Name', cell: ({ row }) => partyName(row.original, '—') },
                      { id: 'totalDue', header: 'Total Due', cell: ({ row }) => money(Number(row.original.totalDue ?? 0)) },
                      { id: 'payDueAmount', header: 'Pay Due Amount', cell: ({ row }) => money(Number(row.original.payDueAmount ?? 0)) },
                      { id: 'paymentType', header: 'Payment Type', cell: ({ row }) => payType(row.original) },
                      { id: 'paymentDate', header: 'Payment Date', cell: ({ row }) => formatDateDMY(String(row.original.paymentDate ?? row.original.created_at ?? '')) },
                    ];
                  case 'subscriptions':
                    return [
                      slCol,
                      { id: 'created_at', header: 'Date', cell: ({ row }) => formatDateDMY(String(row.original.created_at ?? '')) },
                      { id: 'package', header: 'Package', cell: ({ row }) => String((row.original.plan as { subscriptionName?: string } | undefined)?.subscriptionName ?? '—') },
                      { id: 'started', header: 'Started', cell: ({ row }) => formatDateDMY(String(row.original.created_at ?? '')) },
                      { id: 'end', header: 'End', cell: ({ row }) => formatDateDMY(String(row.original.will_expire ?? '')) },
                      { id: 'gateway', header: 'Gateway Method', cell: ({ row }) => String((row.original.gateway as { name?: string } | undefined)?.name ?? row.original.payment_method ?? '—') },
                      { id: 'status', header: 'Status', cell: ({ row }) => <Badge tone={row.original.status === 'active' || row.original.status === 'paid' ? 'emerald' : 'slate'}>{String(row.original.status ?? '—')}</Badge> },
                    ];
                  case 'gst':
                    return [
                      slCol,
                      { id: 'entry_type', header: 'Type', cell: ({ row }) => <Badge tone={row.original.entry_type === 'Sale' ? 'teal' : 'sky'}>{String(row.original.entry_type ?? '—')}</Badge> },
                      { id: 'invoiceNumber', header: 'Invoice No', cell: ({ row }) => <span className="font-bold">{String(row.original.invoiceNumber ?? '—')}</span> },
                      { id: 'date', header: 'Date', cell: ({ row }) => formatDateDMY(String(row.original.date ?? '')) },
                      { id: 'party_name', header: 'Party Name', cell: ({ row }) => String(row.original.party_name ?? '—') },
                      { id: 'taxable_amount', header: 'Taxable Amount', cell: ({ row }) => money(Number(row.original.taxable_amount ?? 0)) },
                      {
                        id: 'gst_type',
                        header: 'GST Type',
                        cell: ({ row }) => {
                          const label = String(row.original.gst_type ?? 'No Tax');
                          const hasGst = Number(row.original.total_gst ?? 0) > 0 && label !== 'No Tax';
                          return <Badge tone={hasGst ? 'teal' : 'slate'}>{label}</Badge>;
                        },
                      },
                      { id: 'cgst', header: 'CGST', cell: ({ row }) => money(Number(row.original.cgst ?? 0)) },
                      { id: 'sgst', header: 'SGST', cell: ({ row }) => money(Number(row.original.sgst ?? 0)) },
                      { id: 'igst', header: 'IGST', cell: ({ row }) => money(Number(row.original.igst ?? 0)) },
                      { id: 'total_gst', header: 'Total GST', cell: ({ row }) => <span className="font-bold text-teal-600">{money(Number(row.original.total_gst ?? 0))}</span> },
                      { id: 'net_total', header: 'Net Total', cell: ({ row }) => <span className="font-bold">{money(Number(row.original.net_total ?? 0))}</span> },
                    ];
                  case 'gstr1':
                    return [
                      slCol,
                      { id: 'hsn_code', header: 'HSN Code', cell: ({ row }) => <span className="font-mono font-bold">{String(row.original.hsn_code ?? 'UNASSIGNED')}</span> },
                      { id: 'gst_rate', header: 'GST Rate', cell: ({ row }) => <Badge tone="teal">{String(row.original.gst_rate ?? 0)}%</Badge> },
                      { id: 'total_qty', header: 'Total Qty', cell: ({ row }) => String(row.original.total_qty ?? 0) },
                      { id: 'taxable_value', header: 'Taxable Value', cell: ({ row }) => money(Number(row.original.taxable_value ?? 0)) },
                      { id: 'cgst', header: 'CGST', cell: ({ row }) => money(Number(row.original.cgst ?? 0)) },
                      { id: 'sgst', header: 'SGST', cell: ({ row }) => money(Number(row.original.sgst ?? 0)) },
                      { id: 'igst', header: 'IGST', cell: ({ row }) => money(Number(row.original.igst ?? 0)) },
                      { id: 'total_gst', header: 'Total Tax', cell: ({ row }) => <span className="font-bold text-teal-600">{money(Number(row.original.total_gst ?? 0))}</span> },
                      { id: 'invoice_value', header: 'Invoice Value', cell: ({ row }) => <span className="font-bold">{money(Number(row.original.invoice_value ?? 0))}</span> },
                    ];
                  case 'schedule-register':
                    return [
                      slCol,
                      { id: 'saleDate', header: 'Date', cell: ({ row }) => formatDateDMY(String(row.original.saleDate ?? '')) },
                      { id: 'invoiceNumber', header: 'Invoice No', cell: ({ row }) => <span className="font-bold">{String(row.original.invoiceNumber ?? '—')}</span> },
                      {
                        id: 'drug_schedule',
                        header: 'Schedule',
                        cell: ({ row }) => {
                          const s = String(row.original.drug_schedule ?? 'H');
                          return <Badge tone={s === 'X' ? 'rose' : 'amber'}>Sch {s}</Badge>;
                        },
                      },
                      { id: 'productName', header: 'Medicine Name', cell: ({ row }) => <span className="font-semibold">{String(row.original.productName ?? '—')}</span> },
                      { id: 'batch_no', header: 'Batch / Exp', cell: ({ row }) => <span className="text-xs">{String(row.original.batch_no ?? '—')} / {row.original.expire_date ? formatDateDMY(String(row.original.expire_date)) : '—'}</span> },
                      { id: 'quantities', header: 'Qty', cell: ({ row }) => `${String(row.original.quantities ?? 0)} ${String(row.original.sale_unit_type ?? 'strip')}` },
                      { id: 'patient_name', header: 'Patient', cell: ({ row }) => String(row.original.patient_name ?? '—') },
                      { id: 'prescriber_name', header: 'Prescriber / Doctor', cell: ({ row }) => <span className="text-xs">{String(row.original.prescriber_name ?? '—')} ({String(row.original.prescriber_reg_no ?? '—')})</span> },
                    ];
                  case 'expired':
                  default:
                    return [
                      slCol,
                      {
                        id: 'image',
                        header: 'Image',
                        cell: ({ row }) => {
                          const prod = row.original.product as { images?: string[] } | undefined;
                          const src = assetUrl(prod?.images?.[0]);
                          return src ? <img src={src} alt="" className="h-9 w-9 rounded-lg object-cover" /> : <span className="text-slate-400">—</span>;
                        },
                      },
                      { id: 'productName', header: 'Product Name', cell: ({ row }) => <span className="font-bold">{String((row.original.product as { productName?: string } | undefined)?.productName ?? '—')}</span> },
                      { id: 'code', header: 'Code', cell: ({ row }) => String((row.original.product as { productCode?: string } | undefined)?.productCode ?? '—') },
                      { id: 'category', header: 'Category', cell: ({ row }) => String((row.original.product as { category?: { categoryName?: string } } | undefined)?.category?.categoryName ?? '—') },
                      { id: 'unit', header: 'Unit', cell: ({ row }) => String((row.original.product as { unit?: { unitName?: string } } | undefined)?.unit?.unitName ?? '—') },
                      { id: 'purchasePrice', header: 'Purchase Price', cell: ({ row }) => money(Number(row.original.purchase_with_tax ?? 0)) },
                      { id: 'salePrice', header: 'Sale Price', cell: ({ row }) => money(Number(row.original.sales_price ?? 0)) },
                      { id: 'dealerPrice', header: 'Dealer Price', cell: ({ row }) => money(Number(row.original.dealer_price ?? row.original.sales_price ?? 0)) },
                      { id: 'stock', header: 'Stock', cell: ({ row }) => <Badge tone="rose">{String(row.original.productStock ?? 0)}</Badge> },
                      { id: 'expire_date', header: 'Expired Date', cell: ({ row }) => formatDateDMY(String(row.original.expire_date ?? '')) },
                    ];
                }
              })()}
              data={query.data?.data ?? []}
              isLoading={query.isLoading}
              search={search}
              onSearchChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              searchPlaceholder="Search report..."
              meta={query.data?.meta}
              onPageChange={setPage}
              toolbarExtra={
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {type === 'schedule-register' && (
                    <select
                      value={schedFilter}
                      onChange={(e) => {
                        setSchedFilter(e.target.value as 'ALL' | 'H1' | 'X' | 'H');
                        setPage(1);
                      }}
                      aria-label="Filter Drug Schedule"
                      className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="ALL">All (H / H1 / X)</option>
                      <option value="H1">Schedule H1</option>
                      <option value="X">Schedule X</option>
                      <option value="H">Schedule H</option>
                    </select>
                  )}
                  {type === 'gst' && (
                    <select
                      value={gstFilter}
                      onChange={(e) => {
                        setGstFilter(e.target.value as 'all' | 'gst' | 'non_gst');
                        setPage(1);
                      }}
                      aria-label="Filter GST or Non-GST"
                      className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="all">All (GST & Non-GST)</option>
                      <option value="gst">GST Only</option>
                      <option value="non_gst">Non-GST Only</option>
                    </select>
                  )}
                  <label className="font-semibold text-slate-500">From</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <label className="font-semibold text-slate-500">To</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => {
                      setToDate(e.target.value);
                      setPage(1);
                    }}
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
                        setPage(1);
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              }
              emptyMessage="No records match the selected filter."
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
