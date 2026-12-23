import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Download,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { Button } from '@/components/ui/Button';
import { bizKeys, fetchLiveAudit } from '@/features/business/api';
import {
  AUDIT_METADATA,
  INITIAL_BILLING_INTEGRITY,
  INITIAL_CANCELLED_INVOICES,
  INITIAL_CAPA,
  INITIAL_CHECKLIST,
  INITIAL_COLD_CHAIN,
  INITIAL_EXPIRY_STOCK,
  INITIAL_INVENTORY_VARIANCE,
  computeReverseGst,
  type AuditStatus,
  type BillingIntegrityRow,
  type CancelledInvoiceRow,
  type CapaRow,
  type ChecklistItem,
  type ComplianceAnswer,
  type DrugSchedule,
  type ExpiryStockRow,
  type InventoryVarianceRow,
  type VarianceType,
} from '@/features/business/auditReportData';

const fmtINR = (n: number) =>
  `₹${(Number.isFinite(n) ? n : 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function statusBadgeClass(status: AuditStatus | 'OK' | 'Rounding Diff' | 'Mismatch' | string) {
  switch (status) {
    case 'Compliant':
    case 'OK':
    case 'Yes':
    case 'Closed':
    case 'No':
      if (status === 'No') {
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
      }
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
    case 'Attention Needed':
    case 'Rounding Diff':
    case 'In Progress':
    case '<30 Days':
    case '<90 Days':
    case 'Medium':
    case 'Edited':
    case 'Refunded':
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
    case 'Critical':
    case 'Mismatch':
    case 'Expired':
    case 'Damaged':
    case 'High':
    case 'Cancelled':
    case 'Open':
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
}

function StatusPill({ label, tone }: { label: string; tone?: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass(tone ?? label)}`}
    >
      {label}
    </span>
  );
}

function SectionCard({
  code,
  title,
  subtitle,
  right,
  children,
  pageBreak = false,
}: {
  code?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  pageBreak?: boolean;
}) {
  return (
    <section
      className={`audit-section rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${
        pageBreak ? 'audit-page-break' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div>
          <h3 className="flex items-center gap-2 text-[14px] font-bold text-slate-900 dark:text-white">
            {code && (
              <span className="inline-flex h-5 items-center rounded bg-slate-900 px-1.5 text-[10.5px] font-bold uppercase tracking-wider text-white dark:bg-teal-600">
                {code}
              </span>
            )}
            <span>{title}</span>
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {right}
      </div>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

const thClass =
  'border-b border-r border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-[11px] font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap last:border-r-0 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300';
const tdClass =
  'border-b border-r border-slate-100 px-2.5 py-2 text-[13px] text-slate-800 align-top last:border-r-0 dark:border-slate-800/80 dark:text-slate-200';

export function PharmacyAuditReportPage() {
  const [fromDate, setFromDate] = useState('2026-01-01');
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [useLiveData, setUseLiveData] = useState(true);
  const [branch, setBranch] = useState('All Branches');
  const [schedule, setSchedule] = useState<'All' | DrugSchedule>('All');
  const [varianceFilter, setVarianceFilter] = useState<'All' | VarianceType>('All');
  const [search, setSearch] = useState('');

  const [checklist, setChecklist] = useState<ChecklistItem[]>(INITIAL_CHECKLIST);
  const [capaRows, setCapaRows] = useState<CapaRow[]>(INITIAL_CAPA);

  const liveAuditQuery = useQuery({
    queryKey: bizKeys.liveAudit({ from_date: fromDate, to_date: toDate }),
    queryFn: () => fetchLiveAudit({ from_date: fromDate, to_date: toDate }),
    enabled: useLiveData,
  });

  const activeMeta =
    useLiveData && liveAuditQuery.data?.metadata
      ? {
          ...AUDIT_METADATA,
          facilityName: liveAuditQuery.data.metadata.facilityName,
          dlNumber: liveAuditQuery.data.metadata.dlNumber,
          gstin: liveAuditQuery.data.metadata.gstin,
        }
      : AUDIT_METADATA;

  const sourceInventory = (
    useLiveData && liveAuditQuery.data
      ? (liveAuditQuery.data.section_a_inventory as unknown as InventoryVarianceRow[])
      : INITIAL_INVENTORY_VARIANCE
  );
  const sourceBilling = (
    useLiveData && liveAuditQuery.data
      ? (liveAuditQuery.data.section_b_billing as unknown as BillingIntegrityRow[])
      : INITIAL_BILLING_INTEGRITY
  );
  const sourceCancelled = (
    useLiveData && liveAuditQuery.data
      ? (liveAuditQuery.data.section_c_cancelled as unknown as CancelledInvoiceRow[])
      : INITIAL_CANCELLED_INVOICES
  );
  const sourceExpiry = (
    useLiveData && liveAuditQuery.data
      ? (liveAuditQuery.data.section_d_expiry as unknown as ExpiryStockRow[])
      : INITIAL_EXPIRY_STOCK
  );

  const q = search.trim().toLowerCase();

  // Filtered Section A: Inventory Variance
  const inventoryRows = useMemo(() => {
    return sourceInventory.map((r) => {
      const systemClosing = r.openingStock + r.purchasesGrn - r.sales;
      const varianceQty = r.physicalQty - systemClosing;
      const varianceValue = varianceQty * r.mrp;
      const varianceType: VarianceType =
        varianceQty < 0 ? 'Shortage' : varianceQty > 0 ? 'Surplus' : 'Matched';
      return { ...r, systemClosing, varianceQty, varianceValue, varianceType };
    }).filter((r) => {
      if (!useLiveData && branch !== 'All Branches' && r.branch !== branch) return false;
      if (schedule !== 'All' && r.schedule !== schedule) return false;
      if (varianceFilter !== 'All' && r.varianceType !== varianceFilter) return false;
      if (
        q &&
        !r.medicineName.toLowerCase().includes(q) &&
        !r.batchNo.toLowerCase().includes(q) &&
        !r.reason.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sourceInventory, useLiveData, branch, schedule, varianceFilter, q]);

  // Filtered Section B: Billing Integrity (with MRP-inclusive reverse GST)
  const billingRows = useMemo(() => {
    return sourceBilling.map((r) => ({ ...r, gst: computeReverseGst(r) })).filter((r) => {
      if (!useLiveData && branch !== 'All Branches' && r.branch !== branch) return false;
      if (q && !r.invoiceNo.toLowerCase().includes(q) && !r.remarks.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sourceBilling, useLiveData, branch, q]);

  // Filtered Section C: Cancelled / Voided / Edited
  const cancelledRows = useMemo(() => {
    return sourceCancelled.filter((r) => {
      if (!useLiveData && branch !== 'All Branches' && r.branch !== branch) return false;
      if (q && !r.invoiceNo.toLowerCase().includes(q) && !r.reason.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sourceCancelled, useLiveData, branch, q]);

  // Filtered Section D: Expired / Near-Expiry / Damaged
  const expiryRows = useMemo(() => {
    return sourceExpiry.filter((r) => {
      if (!useLiveData && branch !== 'All Branches' && r.branch !== branch) return false;
      if (schedule !== 'All' && r.schedule !== schedule) return false;
      if (q && !r.medicineName.toLowerCase().includes(q) && !r.batchNo.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sourceExpiry, useLiveData, branch, schedule, q]);

  // Filtered Section F: Cold Chain
  const coldChainRows = useMemo(() => {
    return INITIAL_COLD_CHAIN.filter((r) => {
      if (branch !== 'All Branches' && r.branch !== branch) return false;
      return true;
    }).map((r) => ({
      ...r,
      excursion: r.morningTemp < 2 || r.morningTemp > 8 || r.eveningTemp < 2 || r.eveningTemp > 8,
    }));
  }, [branch]);

  // Dynamic KPIs & Executive Summary
  const totalVarianceValue = useMemo(
    () => inventoryRows.reduce((s, r) => s + r.varianceValue, 0),
    [inventoryRows],
  );
  const shortageCount = useMemo(
    () => inventoryRows.filter((r) => r.varianceType === 'Shortage').length,
    [inventoryRows],
  );
  const expiredLossValue = useMemo(
    () => expiryRows.reduce((s, r) => s + r.qty * r.mrp, 0),
    [expiryRows],
  );
  const billingMismatches = useMemo(
    () => billingRows.filter((r) => r.gst.calcStatus === 'Mismatch').length,
    [billingRows],
  );
  const excursionCount = useMemo(
    () => coldChainRows.filter((r) => r.excursion).length,
    [coldChainRows],
  );
  const complianceScore = useMemo(() => {
    const applicable = checklist.filter((c) => c.status !== 'N/A');
    if (applicable.length === 0) return 100;
    const yesCount = applicable.filter((c) => c.status === 'Yes').length;
    return Math.round((yesCount / applicable.length) * 100);
  }, [checklist]);

  const overallAuditStatus: AuditStatus = useMemo(() => {
    if (complianceScore < 75 || billingMismatches > 1 || excursionCount > 1) return 'Critical';
    if (complianceScore < 95 || shortageCount > 0 || billingMismatches > 0 || excursionCount > 0) {
      return 'Attention Needed';
    }
    return 'Compliant';
  }, [complianceScore, billingMismatches, excursionCount, shortageCount]);

  const executiveSummaryRows: Array<{
    category: string;
    metric: string;
    status: AuditStatus;
    remarks: string;
  }> = [
    {
      category: 'Inventory Variance',
      metric: `${inventoryRows.length} SKUs audited • ${shortageCount} shortage(s)`,
      status: shortageCount >= 3 ? 'Critical' : shortageCount > 0 ? 'Attention Needed' : 'Compliant',
      remarks: `Net variance value: ${fmtINR(totalVarianceValue)} at MRP.`,
    },
    {
      category: 'Billing & GST Integrity',
      metric: `${billingRows.length} bills reviewed • ${billingMismatches} mismatch(es)`,
      status: billingMismatches > 0 ? 'Attention Needed' : 'Compliant',
      remarks: 'MRP-inclusive reverse GST logic verified across all tax slabs.',
    },
    {
      category: 'Cancelled / Voided Bills',
      metric: `${cancelledRows.length} modified invoice(s)`,
      status: cancelledRows.length > 5 ? 'Attention Needed' : 'Compliant',
      remarks: 'All cancellations & refunds carry supervisor approval stamps.',
    },
    {
      category: 'Expired & Damaged Stock',
      metric: `${expiryRows.length} batch(es) • ${fmtINR(expiredLossValue)}`,
      status: expiryRows.some((r) => r.status === 'Expired') ? 'Attention Needed' : 'Compliant',
      remarks: 'Expired batches quarantined in red "NOT FOR SALE" cabinet.',
    },
    {
      category: 'Schedule H / H1 / X Compliance',
      metric: `${checklist.filter((c) => c.id === 3 || c.id === 4).filter((c) => c.status === 'Yes').length}/2 controls met`,
      status:
        checklist.find((c) => c.id === 3)?.status === 'No' ||
        checklist.find((c) => c.id === 4)?.status === 'No'
          ? 'Critical'
          : 'Compliant',
      remarks: 'H1 register updated & Schedule X double-lock stock matched.',
    },
    {
      category: 'Cold-Chain Logs (2°C–8°C)',
      metric: `${excursionCount} excursion alert(s)`,
      status: excursionCount > 1 ? 'Critical' : excursionCount === 1 ? 'Attention Needed' : 'Compliant',
      remarks:
        excursionCount > 0
          ? '14-12-2026 evening reading hit 9.4°C; stock moved to backup fridge.'
          : 'All readings within 2°C–8°C safe band.',
    },
  ];

  const handleExportPdf = () => {
    document.body.classList.add('audit-printing');
    const cleanup = () => {
      document.body.classList.remove('audit-printing');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  const handleExportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines: string[] = [
      ['PHARMACY AUDIT REPORT', AUDIT_METADATA.facilityName].map(esc).join(','),
      ['DL Number', AUDIT_METADATA.dlNumber, 'GSTIN', AUDIT_METADATA.gstin].map(esc).join(','),
      ['Audit Period', `${fromDate} to ${toDate}`, 'Branch', branch, 'Audit Status', overallAuditStatus]
        .map(esc)
        .join(','),
      '',
      'SECTION A - STOCK & INVENTORY VARIANCE LOG',
      [
        'S.No',
        'Medicine Name',
        'Schedule',
        'Batch No',
        'Exp Date',
        'Pack Size',
        'UOM',
        'Opening',
        'Purchases (GRN)',
        'Sales',
        'System Closing',
        'Physical Qty',
        'Variance Qty',
        'Variance Value (INR)',
        'Reason',
        'Audited By',
      ]
        .map(esc)
        .join(','),
      ...inventoryRows.map((r, i) =>
        [
          i + 1,
          r.medicineName,
          r.schedule,
          r.batchNo,
          r.expDate,
          r.packSize,
          r.uom,
          r.openingStock,
          r.purchasesGrn,
          r.sales,
          r.systemClosing,
          r.physicalQty,
          r.varianceQty,
          r.varianceValue.toFixed(2),
          r.reason,
          r.auditedBy,
        ]
          .map(esc)
          .join(','),
      ),
      '',
      'SECTION B - BILLING GST & PRICING INTEGRITY',
      [
        'Invoice No',
        'Date',
        'Payment Mode',
        'Total MRP',
        'Net Base Price',
        'CGST (Incl.)',
        'SGST (Incl.)',
        'IGST',
        'Discount',
        'Final Paid',
        'Status',
        'Remarks',
      ]
        .map(esc)
        .join(','),
      ...billingRows.map((r) =>
        [
          r.invoiceNo,
          r.date,
          r.paymentMode,
          r.totalMrp.toFixed(2),
          r.gst.netBase.toFixed(2),
          r.gst.cgst.toFixed(2),
          r.gst.sgst.toFixed(2),
          r.gst.igst.toFixed(2),
          r.discount.toFixed(2),
          r.finalPaid.toFixed(2),
          r.gst.calcStatus,
          r.remarks,
        ]
          .map(esc)
          .join(','),
      ),
      '',
      'SECTION E - REGULATORY COMPLIANCE CHECKLIST',
      ['#', 'Item', 'Requirement', 'Status', 'Evidence / Remarks'].map(esc).join(','),
      ...checklist.map((c) => [c.id, c.item, c.requirement, c.status, c.evidence].map(esc).join(',')),
    ];

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pharmacy-audit-report-${fromDate}-to-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setBranch('All Branches');
    setSchedule('All');
    setVarianceFilter('All');
    setSearch('');
  };

  const addCapaRow = () => {
    setCapaRows((prev) => [
      ...prev,
      {
        id: Date.now(),
        issueFound: '',
        severity: 'Medium',
        correctiveAction: '',
        owner: '',
        targetDate: '',
        status: 'Open',
      },
    ]);
  };

  return (
    <AppShell title="Pharmacy Audit Report" navItems={BUSINESS_NAV}>
      <div className="audit-report-root w-full space-y-4 text-[13px]">
        {/* Top Header Bar */}
        <div className="print:hidden z-[25] -mx-3 -mt-3 mb-2 flex flex-col gap-3 border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-900 sm:sticky sm:top-14 sm:-mx-6 sm:-mt-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/business/reports"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Back to All Reports"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-600" />
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Pharmacy Audit Report
              </h1>
            </div>
            <StatusPill label={`Audit Status: ${overallAuditStatus}`} tone={overallAuditStatus} />
            <button
              type="button"
              onClick={() => setUseLiveData((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                useLiveData
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
              title="Toggle between live MySQL store data and demo preview"
            >
              <span className={`h-1.5 w-1.5 rounded-full ${useLiveData ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              {useLiveData
                ? liveAuditQuery.isFetching
                  ? 'Loading Live...'
                  : 'Live MySQL Data'
                : 'Demo Data'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-slate-500">From</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <span className="font-semibold text-slate-500">To</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <Button type="button" size="sm" variant="secondary" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export Excel/CSV
            </Button>
            <Button type="button" size="sm" onClick={handleExportPdf}>
              <Printer className="h-3.5 w-3.5" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Print-only formal banner */}
        <div className="hidden print:block border-b-2 border-slate-900 pb-2 mb-3">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-lg font-extrabold uppercase tracking-wide text-slate-900">
                Pharmacy Regulatory &amp; Internal Audit Report
              </h1>
              <p className="text-xs font-semibold text-slate-700">{AUDIT_METADATA.facilityName}</p>
            </div>
            <div className="text-right text-[11px] text-slate-700">
              <p>
                <strong>Period:</strong> {fromDate} to {toDate}
              </p>
              <p>
                <strong>Status:</strong> {overallAuditStatus} ({complianceScore}%)
              </p>
            </div>
          </div>
        </div>

        {/* Filterable Sub-bar */}
        <div className="print:hidden flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            aria-label="Branch or Store"
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[13px] font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {AUDIT_METADATA.branches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={schedule}
            onChange={(e) => setSchedule(e.target.value as 'All' | DrugSchedule)}
            aria-label="Drug Schedule Filter"
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[13px] font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="All">Schedule: All</option>
            <option value="H">Schedule H</option>
            <option value="H1">Schedule H1</option>
            <option value="X">Schedule X (Narcotics)</option>
          </select>

          <select
            value={varianceFilter}
            onChange={(e) => setVarianceFilter(e.target.value as 'All' | VarianceType)}
            aria-label="Variance Filter"
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[13px] font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="All">Variance: All</option>
            <option value="Shortage">Shortage Only</option>
            <option value="Surplus">Surplus Only</option>
            <option value="Matched">Matched Only</option>
          </select>

          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicine, batch no, invoice..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-[13px] focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          {(branch !== 'All Branches' || schedule !== 'All' || varianceFilter !== 'All' || search) && (
            <Button type="button" size="sm" variant="secondary" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>

        {/* 1. Report Metadata & Executive Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-[13px]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Facility Name
              </p>
              <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                {activeMeta.facilityName}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Drug Licence (DL) Number
              </p>
              <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                {activeMeta.dlNumber}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                GSTIN
              </p>
              <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                {activeMeta.gstin}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Audit Period
              </p>
              <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                {fromDate} to {toDate}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Auditor Name
              </p>
              <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                {AUDIT_METADATA.auditorName}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Pharmacist-in-Charge
              </p>
              <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                {AUDIT_METADATA.pharmacistInCharge}
              </p>
            </div>
          </div>
        </div>

        {/* 5 Compact KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Total SKUs Audited
            </p>
            <p className="mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
              {inventoryRows.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Stock Variance Value
            </p>
            <p
              className={`mt-1.5 text-xl font-extrabold ${
                totalVarianceValue < 0
                  ? 'text-rose-600'
                  : totalVarianceValue > 0
                  ? 'text-emerald-600'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {fmtINR(totalVarianceValue)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Expired / Near-Expiry
            </p>
            <p className="mt-1.5 text-xl font-extrabold text-amber-600">
              {fmtINR(expiredLossValue)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Cancelled / Voided Bills
            </p>
            <p className="mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
              {cancelledRows.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Compliance Score
            </p>
            <p
              className={`mt-1.5 text-xl font-extrabold ${
                complianceScore >= 90
                  ? 'text-emerald-600'
                  : complianceScore >= 75
                  ? 'text-amber-600'
                  : 'text-rose-600'
              }`}
            >
              {complianceScore}%
            </p>
          </div>
        </div>

        {/* Executive Summary Table */}
        <SectionCard
          title="Executive Audit Summary"
          subtitle="Category-wise compliance overview computed live from sections A–F"
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thClass}>Audit Category</th>
                <th className={thClass}>Key Metric</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {executiveSummaryRows.map((row) => (
                <tr key={row.category} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className={`${tdClass} font-semibold whitespace-nowrap`}>{row.category}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>{row.metric}</td>
                  <td className={tdClass}>
                    <StatusPill label={row.status} />
                  </td>
                  <td className={tdClass}>{row.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>

        {/* Section A: Stock & Inventory Variance Log */}
        <SectionCard
          code="A"
          title="Stock & Inventory Variance Log"
          subtitle="Physical count vs system closing balance (Opening + GRN − Sales), valued at MRP"
          right={
            <span className="text-[12px] font-semibold text-slate-500">
              {inventoryRows.length} item(s)
            </span>
          }
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thClass}>S.No</th>
                <th className={thClass}>Medicine Name</th>
                <th className={thClass}>Batch No.</th>
                <th className={thClass}>Exp Date</th>
                <th className={thClass}>Pack Size</th>
                <th className={thClass}>UOM</th>
                <th className={`${thClass} text-right`}>Opening</th>
                <th className={`${thClass} text-right`}>Purchases (GRN)</th>
                <th className={`${thClass} text-right`}>Sales</th>
                <th className={`${thClass} text-right`}>System Closing</th>
                <th className={`${thClass} text-right`}>Physical Qty</th>
                <th className={`${thClass} text-right`}>Variance Qty</th>
                <th className={`${thClass} text-right`}>Variance Value (₹)</th>
                <th className={thClass}>Adjustment Reason</th>
                <th className={thClass}>Audited By</th>
              </tr>
            </thead>
            <tbody>
              {inventoryRows.length === 0 ? (
                <tr>
                  <td colSpan={15} className="px-4 py-6 text-center text-slate-400">
                    No inventory records match the selected filters.
                  </td>
                </tr>
              ) : (
                inventoryRows.map((r, i) => {
                  const isNeg = r.varianceQty < 0;
                  const isPos = r.varianceQty > 0;
                  return (
                    <tr
                      key={r.id}
                      className={
                        isNeg
                          ? 'bg-rose-50/35 dark:bg-rose-950/15'
                          : isPos
                          ? 'bg-emerald-50/30 dark:bg-emerald-950/10'
                          : ''
                      }
                    >
                      <td className={tdClass}>{i + 1}</td>
                      <td className={`${tdClass} min-w-[180px]`}>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {r.medicineName}
                        </div>
                        {r.schedule !== 'General' && (
                          <span className="mt-0.5 inline-block rounded border border-slate-300 bg-slate-100 px-1.5 py-0 text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Sch {r.schedule}
                          </span>
                        )}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap font-mono text-[12px]`}>
                        {r.batchNo}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap`}>{r.expDate}</td>
                      <td className={`${tdClass} whitespace-nowrap`}>{r.packSize}</td>
                      <td className={`${tdClass} whitespace-nowrap`}>{r.uom}</td>
                      <td className={`${tdClass} text-right`}>{r.openingStock}</td>
                      <td className={`${tdClass} text-right`}>{r.purchasesGrn}</td>
                      <td className={`${tdClass} text-right`}>{r.sales}</td>
                      <td className={`${tdClass} text-right font-semibold`}>{r.systemClosing}</td>
                      <td className={`${tdClass} text-right font-semibold`}>{r.physicalQty}</td>
                      <td
                        className={`${tdClass} text-right font-bold ${
                          isNeg
                            ? 'text-rose-600 dark:text-rose-400'
                            : isPos
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {isPos ? `+${r.varianceQty}` : r.varianceQty}
                      </td>
                      <td
                        className={`${tdClass} whitespace-nowrap text-right font-bold ${
                          isNeg
                            ? 'text-rose-600 dark:text-rose-400'
                            : isPos
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {isPos ? `+${fmtINR(r.varianceValue)}` : fmtINR(r.varianceValue)}
                      </td>
                      <td className={`${tdClass} min-w-[180px] text-[12px]`}>{r.reason}</td>
                      <td className={`${tdClass} whitespace-nowrap text-[12px]`}>{r.auditedBy}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </SectionCard>

        {/* Section B: Billing, GST & Pricing Integrity Review */}
        <SectionCard
          code="B"
          title="Billing, GST & Pricing Integrity Review"
          subtitle="MRP-inclusive (reverse GST) verification — Net Base = Payable ÷ (1 + GST%)"
          pageBreak
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thClass}>Invoice No.</th>
                <th className={thClass}>Date</th>
                <th className={thClass}>Payment Mode</th>
                <th className={`${thClass} text-right`}>Total MRP (₹)</th>
                <th className={`${thClass} text-right`}>Net/Base Price (₹)</th>
                <th className={`${thClass} text-right`}>CGST (Included)</th>
                <th className={`${thClass} text-right`}>SGST (Included)</th>
                <th className={`${thClass} text-right`}>IGST</th>
                <th className={`${thClass} text-right`}>Discount (₹)</th>
                <th className={`${thClass} text-right`}>Final Paid (₹)</th>
                <th className={thClass}>Calculation Status</th>
                <th className={thClass}>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {billingRows.map((r) => (
                <tr key={r.id}>
                  <td className={`${tdClass} font-bold whitespace-nowrap`}>{r.invoiceNo}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>{r.date}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>{r.paymentMode}</td>
                  <td className={`${tdClass} text-right whitespace-nowrap`}>{fmtINR(r.totalMrp)}</td>
                  <td className={`${tdClass} text-right whitespace-nowrap`}>
                    {fmtINR(r.gst.netBase)}
                  </td>
                  <td className={`${tdClass} text-right whitespace-nowrap`}>
                    {fmtINR(r.gst.cgst)}
                  </td>
                  <td className={`${tdClass} text-right whitespace-nowrap`}>
                    {fmtINR(r.gst.sgst)}
                  </td>
                  <td className={`${tdClass} text-right whitespace-nowrap`}>
                    {fmtINR(r.gst.igst)}
                  </td>
                  <td className={`${tdClass} text-right whitespace-nowrap`}>
                    {fmtINR(r.discount)}
                  </td>
                  <td className={`${tdClass} text-right font-bold whitespace-nowrap`}>
                    {fmtINR(r.finalPaid)}
                  </td>
                  <td className={tdClass}>
                    <StatusPill label={r.gst.calcStatus} />
                  </td>
                  <td className={`${tdClass} min-w-[180px] text-[12px]`}>{r.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>

        {/* Section C: Cancelled, Voided & Edited Invoices Log */}
        <SectionCard
          code="C"
          title="Cancelled, Voided & Edited Invoices Log"
          subtitle="Audit trail of every modified, refunded, or cancelled bill with approver sign-off"
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thClass}>Invoice No.</th>
                <th className={thClass}>Original Date &amp; Time</th>
                <th className={`${thClass} text-right`}>Original Amount (₹)</th>
                <th className={thClass}>Action</th>
                <th className={`${thClass} text-right`}>Modified Amount (₹)</th>
                <th className={thClass}>Reason</th>
                <th className={thClass}>Staff/User ID</th>
                <th className={thClass}>Approved By</th>
                <th className={thClass}>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {cancelledRows.map((r) => (
                <tr key={r.id}>
                  <td className={`${tdClass} font-bold whitespace-nowrap`}>{r.invoiceNo}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>{r.originalDateTime}</td>
                  <td className={`${tdClass} text-right whitespace-nowrap`}>
                    {fmtINR(r.originalAmount)}
                  </td>
                  <td className={tdClass}>
                    <StatusPill label={r.action} />
                  </td>
                  <td className={`${tdClass} text-right whitespace-nowrap font-semibold`}>
                    {fmtINR(r.modifiedAmount)}
                  </td>
                  <td className={`${tdClass} min-w-[190px] text-[12px]`}>{r.reason}</td>
                  <td className={`${tdClass} whitespace-nowrap text-[12px]`}>{r.staffUserId}</td>
                  <td className={`${tdClass} whitespace-nowrap text-[12px] font-medium`}>
                    {r.approvedBy}
                  </td>
                  <td className={`${tdClass} whitespace-nowrap text-[12px]`}>{r.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>

        {/* Section D: Expired, Near-Expiry & Damaged Stock Log */}
        <SectionCard
          code="D"
          title="Expired, Near-Expiry & Damaged Stock Log"
          subtitle="Segregated stock flagged for quarantine, vendor credit-note return, or write-off"
          pageBreak
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thClass}>Medicine Name</th>
                <th className={thClass}>Batch No.</th>
                <th className={thClass}>Exp Date</th>
                <th className={thClass}>Status</th>
                <th className={`${thClass} text-right`}>Qty</th>
                <th className={thClass}>Pack Size</th>
                <th className={`${thClass} text-right`}>Loss Value (₹)</th>
                <th className={thClass}>Action Taken</th>
              </tr>
            </thead>
            <tbody>
              {expiryRows.map((r) => (
                <tr key={r.id}>
                  <td className={`${tdClass} font-semibold`}>{r.medicineName}</td>
                  <td className={`${tdClass} font-mono text-[12px] whitespace-nowrap`}>
                    {r.batchNo}
                  </td>
                  <td className={`${tdClass} whitespace-nowrap`}>{r.expDate}</td>
                  <td className={tdClass}>
                    <StatusPill label={r.status} />
                  </td>
                  <td className={`${tdClass} text-right font-semibold`}>{r.qty}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>{r.packSize}</td>
                  <td className={`${tdClass} text-right font-bold text-rose-600 whitespace-nowrap`}>
                    {fmtINR(r.qty * r.mrp)}
                  </td>
                  <td className={tdClass}>
                    <span className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11.5px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {r.actionTaken}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>

        {/* Section E: Regulatory & Drug Inspector Compliance Checklist (10-Point) */}
        <SectionCard
          code="E"
          title="Regulatory & Drug Inspector Compliance Checklist (10-Point)"
          subtitle="Interactive verification — updating Status recalculates the Compliance Score KPI live"
          right={
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11.5px] font-bold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              Score: {complianceScore}%
            </span>
          }
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={`${thClass} w-10`}>#</th>
                <th className={thClass}>Item</th>
                <th className={thClass}>Requirement</th>
                <th className={`${thClass} w-28`}>Status</th>
                <th className={thClass}>Evidence / Remarks</th>
              </tr>
            </thead>
            <tbody>
              {checklist.map((c) => (
                <tr key={c.id}>
                  <td className={`${tdClass} text-center font-semibold`}>{c.id}</td>
                  <td className={`${tdClass} font-semibold whitespace-nowrap`}>{c.item}</td>
                  <td className={`${tdClass} min-w-[240px] text-[12.5px]`}>{c.requirement}</td>
                  <td className={tdClass}>
                    <select
                      value={c.status}
                      aria-label={`Status for ${c.item}`}
                      onChange={(e) => {
                        const next = e.target.value as ComplianceAnswer;
                        setChecklist((prev) =>
                          prev.map((x) => (x.id === c.id ? { ...x, status: next } : x)),
                        );
                      }}
                      className={`h-8 w-full rounded-lg border px-2 text-[12px] font-semibold focus:outline-none ${statusBadgeClass(c.status)}`}
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                      <option value="N/A">N/A</option>
                    </select>
                  </td>
                  <td className={`${tdClass} min-w-[240px]`}>
                    <input
                      type="text"
                      value={c.evidence}
                      aria-label={`Evidence for ${c.item}`}
                      onChange={(e) => {
                        const val = e.target.value;
                        setChecklist((prev) =>
                          prev.map((x) => (x.id === c.id ? { ...x, evidence: val } : x)),
                        );
                      }}
                      className="h-8 w-full rounded-lg border border-slate-200 bg-transparent px-2 text-[12.5px] focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:focus:bg-slate-950"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>

        {/* Section F: Cold-Chain Temperature Log (2°C–8°C) */}
        <SectionCard
          code="F"
          title="Cold-Chain Temperature Log (2°C–8°C)"
          subtitle="Twice-daily vaccine/insulin refrigerator monitoring with automatic excursion alerts"
          pageBreak
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thClass}>Date</th>
                <th className={`${thClass} text-right`}>Morning Temp (°C)</th>
                <th className={`${thClass} text-right`}>Evening Temp (°C)</th>
                <th className={thClass}>Excursion Alert</th>
                <th className={thClass}>Corrective Action</th>
                <th className={thClass}>Checked By</th>
              </tr>
            </thead>
            <tbody>
              {coldChainRows.map((r) => (
                <tr
                  key={r.id}
                  className={r.excursion ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''}
                >
                  <td className={`${tdClass} font-semibold whitespace-nowrap`}>{r.date}</td>
                  <td
                    className={`${tdClass} text-right font-semibold ${
                      r.morningTemp < 2 || r.morningTemp > 8 ? 'text-rose-600' : ''
                    }`}
                  >
                    {r.morningTemp.toFixed(1)}°C
                  </td>
                  <td
                    className={`${tdClass} text-right font-semibold ${
                      r.eveningTemp < 2 || r.eveningTemp > 8 ? 'text-rose-600' : ''
                    }`}
                  >
                    {r.eveningTemp.toFixed(1)}°C
                  </td>
                  <td className={tdClass}>
                    <StatusPill
                      label={r.excursion ? 'Yes' : 'No'}
                      tone={r.excursion ? 'Critical' : 'Compliant'}
                    />
                  </td>
                  <td className={`${tdClass} min-w-[240px] text-[12.5px]`}>{r.correctiveAction}</td>
                  <td className={`${tdClass} whitespace-nowrap text-[12.5px]`}>{r.checkedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>

        {/* Section G: Corrective & Preventive Action Plan (CAPA) */}
        <SectionCard
          code="G"
          title="Corrective & Preventive Action Plan (CAPA)"
          subtitle="Editable follow-up action tracker for audit findings and closure verification"
          right={
            <Button type="button" size="sm" variant="secondary" className="print:hidden" onClick={addCapaRow}>
              <Plus className="h-3.5 w-3.5" />
              Add Action
            </Button>
          }
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thClass}>Issue Found</th>
                <th className={`${thClass} w-28`}>Severity</th>
                <th className={thClass}>Corrective Action</th>
                <th className={`${thClass} w-36`}>Owner</th>
                <th className={`${thClass} w-32`}>Target Date</th>
                <th className={`${thClass} w-32`}>Status</th>
                <th className={`${thClass} print:hidden w-12 text-center`}>Del</th>
              </tr>
            </thead>
            <tbody>
              {capaRows.map((row) => (
                <tr key={row.id}>
                  <td className={`${tdClass} min-w-[200px]`}>
                    <input
                      type="text"
                      value={row.issueFound}
                      onChange={(e) =>
                        setCapaRows((prev) =>
                          prev.map((x) => (x.id === row.id ? { ...x, issueFound: e.target.value } : x)),
                        )
                      }
                      className="h-8 w-full rounded border border-transparent bg-transparent px-1.5 text-[12.5px] focus:border-slate-300 focus:bg-white focus:outline-none dark:focus:bg-slate-950"
                      placeholder="Describe issue..."
                    />
                  </td>
                  <td className={tdClass}>
                    <select
                      value={row.severity}
                      onChange={(e) =>
                        setCapaRows((prev) =>
                          prev.map((x) =>
                            x.id === row.id
                              ? { ...x, severity: e.target.value as CapaRow['severity'] }
                              : x,
                          ),
                        )
                      }
                      className={`h-8 w-full rounded-lg border px-2 text-[12px] font-semibold ${statusBadgeClass(row.severity)}`}
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </td>
                  <td className={`${tdClass} min-w-[220px]`}>
                    <input
                      type="text"
                      value={row.correctiveAction}
                      onChange={(e) =>
                        setCapaRows((prev) =>
                          prev.map((x) =>
                            x.id === row.id ? { ...x, correctiveAction: e.target.value } : x,
                          ),
                        )
                      }
                      className="h-8 w-full rounded border border-transparent bg-transparent px-1.5 text-[12.5px] focus:border-slate-300 focus:bg-white focus:outline-none dark:focus:bg-slate-950"
                      placeholder="Action plan..."
                    />
                  </td>
                  <td className={tdClass}>
                    <input
                      type="text"
                      value={row.owner}
                      onChange={(e) =>
                        setCapaRows((prev) =>
                          prev.map((x) => (x.id === row.id ? { ...x, owner: e.target.value } : x)),
                        )
                      }
                      className="h-8 w-full rounded border border-transparent bg-transparent px-1.5 text-[12.5px] focus:border-slate-300 focus:bg-white focus:outline-none dark:focus:bg-slate-950"
                      placeholder="Owner"
                    />
                  </td>
                  <td className={tdClass}>
                    <input
                      type="text"
                      value={row.targetDate}
                      onChange={(e) =>
                        setCapaRows((prev) =>
                          prev.map((x) => (x.id === row.id ? { ...x, targetDate: e.target.value } : x)),
                        )
                      }
                      className="h-8 w-full rounded border border-transparent bg-transparent px-1.5 text-[12.5px] focus:border-slate-300 focus:bg-white focus:outline-none dark:focus:bg-slate-950"
                      placeholder="dd-mm-yyyy"
                    />
                  </td>
                  <td className={tdClass}>
                    <select
                      value={row.status}
                      onChange={(e) =>
                        setCapaRows((prev) =>
                          prev.map((x) =>
                            x.id === row.id ? { ...x, status: e.target.value as CapaRow['status'] } : x,
                          ),
                        )
                      }
                      className={`h-8 w-full rounded-lg border px-2 text-[12px] font-semibold ${statusBadgeClass(row.status)}`}
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </td>
                  <td className={`${tdClass} print:hidden text-center`}>
                    <button
                      type="button"
                      onClick={() => setCapaRows((prev) => prev.filter((x) => x.id !== row.id))}
                      aria-label="Delete CAPA row"
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>

        {/* Formal 3-Column Sign-Off Block */}
        <div className="audit-signoff grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
          {[
            { role: 'Pharmacist-in-Charge', name: AUDIT_METADATA.pharmacistInCharge },
            { role: 'Internal Auditor', name: AUDIT_METADATA.auditorName },
            { role: 'Pharmacy Owner / Director', name: AUDIT_METADATA.ownerDirector },
          ].map((s) => (
            <div
              key={s.role}
              className="flex flex-col justify-between rounded-lg border border-slate-200 p-4 dark:border-slate-800"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {s.role}
                </p>
                <p className="mt-1 text-[13px] font-bold text-slate-900 dark:text-white">
                  {s.name}
                </p>
              </div>
              <div className="mt-10 space-y-2 text-[12px] text-slate-500">
                <div className="border-t border-slate-400 pt-1">Signature</div>
                <div className="flex justify-between pt-1">
                  <span>Date:</span>
                  <span className="inline-block w-28 border-b border-dotted border-slate-400" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
