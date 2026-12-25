import { useMemo } from 'react';
import { Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type {
  BusinessInvoiceInfo,
  BusinessInvoiceSettings,
  StoreSale,
} from '@/features/business/types';
import { assetUrl } from '@/lib/api';
import { formatDateDMY } from '@/lib/format';

function fmt(n: number): string {
  const val = Number.isFinite(n) ? n : 0;
  return Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/\.00$/, '');
}

function fmt2(n: number): string {
  return (Number.isFinite(n) ? n : 0).toFixed(2);
}

// Convert numeric amount to Indian Rupees words (e.g., "Five Hundred Eighty Five Rupees and Thirty Six Paisas only")
function numberToIndianWords(num: number): string {
  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n: number): string => {
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`;
  };

  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100);
    const r = n % 100;
    return `${h ? `${ones[h]} Hundred${r ? ' ' : ''}` : ''}${r ? twoDigits(r) : ''}`;
  };

  const intToWords = (n: number): string => {
    if (n === 0) return 'Zero';
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    const parts: string[] = [];
    if (crore) parts.push(`${intToWords(crore)} Crore`);
    if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
    if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
    if (rest) parts.push(threeDigits(rest));
    return parts.join(' ');
  };

  const rounded = Math.round(Math.max(0, num) * 100) / 100;
  const rupees = Math.floor(rounded);
  const paisas = Math.round((rounded - rupees) * 100);
  let out = `${intToWords(rupees)} Rupees`;
  if (paisas > 0) out += ` and ${twoDigits(paisas)} Paisas`;
  return `${out} only`;
}

// Real standards-compliant scannable QR code (ISO/IEC 18004) rendered as crisp vector SVG
function RealQrSvg({ value, size = 56 }: { value: string; size?: number }) {
  const qr = useMemo(() => {
    const safeValue = value?.trim() || 'NA';
    const created = QRCode.create(safeValue, { errorCorrectionLevel: 'M' });
    const count = created.modules.size;
    const data = created.modules.data;
    const margin = 2;
    const parts: string[] = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (data[r * count + c]) {
          parts.push(`M${c + margin},${r + margin}h1v1h-1z`);
        }
      }
    }
    return { viewSize: count + margin * 2, path: parts.join('') };
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${qr.viewSize} ${qr.viewSize}`}
      shapeRendering="crispEdges"
      className="block border border-slate-300 bg-white"
      role="img"
      aria-label={`QR code for ${value}`}
    >
      <rect width={qr.viewSize} height={qr.viewSize} fill="#ffffff" />
      <path d={qr.path} fill="#0f172a" />
    </svg>
  );
}

interface TaxInvoiceModalProps {
  open: boolean;
  sale: StoreSale | null;
  businessFallback?: BusinessInvoiceInfo | null;
  businessSettings?: BusinessInvoiceSettings | null;
  storeTitleFallback?: string;
  onClose: () => void;
}

export function TaxInvoiceModal({
  open,
  sale,
  businessFallback,
  businessSettings,
  storeTitleFallback,
  onClose,
}: TaxInvoiceModalProps) {
  if (!sale) return null;

  const business = sale.business ?? businessFallback ?? null;
  const companyName = business?.companyName || storeTitleFallback || 'PHARMACY STORE';
  const companyAddress = business?.address || '-';
  const companyPhone = business?.phoneNumber || '';
  const companyEmail = businessSettings?.email || '';
  const gstNo = business?.tax_no || '-';
  const dlNo = business?.dl_number || businessSettings?.dl_no || '-';
  const logoPath = businessSettings?.invoice_logo || business?.pictureUrl || null;
  const logoSrc = assetUrl(logoPath);

  const partyName = sale.party?.name || 'Walk-in Guest';
  const partyAddress = sale.party?.address || '-';
  const partyPhone = sale.party?.phone || '-';
  const customerId = sale.party?.id
    ? `CUST${String(sale.party.id).padStart(6, '0')}`
    : 'WALK-IN';
  const paymentName = sale.payment_type?.name || 'Cash';
  const statusLabel = sale.dueAmount > 0 ? (sale.paidAmount > 0 ? 'Partial Paid' : 'Due') : 'Paid';
  const timeStr = sale.created_at
    ? new Date(sale.created_at).toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '-';

  const details = sale.details ?? [];
  const isGstInclusive = sale.meta?.gst_inclusive !== false;
  const hasPerItemGst = details.some(
    (d) =>
      Number(d.cgst_amount ?? 0) > 0 ||
      Number(d.sgst_amount ?? 0) > 0 ||
      Number(d.igst_amount ?? 0) > 0 ||
      Number(d.gst_rate ?? 0) > 0,
  );
  const legacyTaxTotal = Number(sale.tax_amount ?? 0);
  const legacySubtotal = details.reduce((s, d) => s + Number(d.price ?? 0) * Number(d.quantities ?? 0), 0);
  const legacyIsIgst = (sale.tax?.name ?? sale.meta?.tax_type ?? '').toUpperCase().includes('IGST');

  const computedRows = details.map((d, idx) => {
    const qty = Number(d.quantities ?? 0);
    const lineDiscount = Number(d.discount_amount ?? 0);
    const rawPrice = Number(d.price ?? 0);
    const storedNet = Number(d.net_price ?? 0);
    const gstRate = Number(
      d.gst_rate ??
        Number(d.cgst_percent ?? 0) + Number(d.sgst_percent ?? 0) + Number(d.igst_percent ?? 0),
    );

    let cgstPct = Number(d.cgst_percent ?? 0);
    let sgstPct = Number(d.sgst_percent ?? 0);
    let igstPct = Number(d.igst_percent ?? 0);
    let cgstLine = Number(d.cgst_amount ?? 0);
    let sgstLine = Number(d.sgst_amount ?? 0);
    let igstLine = Number(d.igst_amount ?? 0);

    // Check if this was a pre-switch row where GST was stored on top of `price` (price === net_price && tax > 0)
    const wasExclusiveRow =
      sale.meta?.gst_inclusive === undefined &&
      hasPerItemGst &&
      storedNet > 0 &&
      Math.abs(rawPrice - storedNet) < 0.005 &&
      cgstLine + sgstLine + igstLine > 0;

    if (!hasPerItemGst && legacyTaxTotal > 0 && legacySubtotal > 0) {
      const ratio = (rawPrice * qty) / legacySubtotal;
      const allocTax = legacyTaxTotal * ratio;
      const effRate =
        rawPrice * qty > 0 ? (allocTax / (rawPrice * qty)) * 100 : Number(sale.tax?.rate ?? 0);
      if (legacyIsIgst) {
        igstPct = effRate;
        igstLine = allocTax;
      } else {
        cgstPct = effRate / 2;
        sgstPct = effRate / 2;
        cgstLine = allocTax / 2;
        sgstLine = allocTax / 2;
      }
    }

    const cgstUnit = qty > 0 ? cgstLine / qty : 0;
    const sgstUnit = qty > 0 ? sgstLine / qty : 0;
    const igstUnit = qty > 0 ? igstLine / qty : 0;

    let priceMrp: number;
    let netPrice: number;
    if (wasExclusiveRow) {
      netPrice = storedNet;
      priceMrp = netPrice + cgstUnit + sgstUnit + igstUnit;
    } else if (isGstInclusive) {
      // Standard pharmacy MRP billing: unit price already includes GST.
      priceMrp = rawPrice;
      netPrice =
        storedNet > 0 && storedNet <= priceMrp
          ? storedNet
          : gstRate > 0
          ? priceMrp / (1 + gstRate / 100)
          : Math.max(0, priceMrp - cgstUnit - sgstUnit - igstUnit);
    } else {
      netPrice = storedNet > 0 ? storedNet : rawPrice;
      priceMrp = netPrice + cgstUnit + sgstUnit + igstUnit;
    }

    const amountInr = Math.max(0, priceMrp * qty - lineDiscount);

    return {
      id: d.id,
      sno: idx + 1,
      medicine: d.product?.productName || 'Item',
      batch: d.batch_no || '-',
      exp: d.expire_date ? formatDateDMY(d.expire_date) : '-',
      qty,
      priceMrp,
      cgstPct,
      cgstUnit,
      cgstLine,
      sgstPct,
      sgstUnit,
      sgstLine,
      igstPct,
      igstUnit,
      igstLine,
      netPrice,
      lineDiscount,
      amountInr,
    };
  });

  const totalAmount = computedRows.reduce((s, r) => s + r.amountInr, 0);
  const totalCgst = computedRows.reduce((s, r) => s + r.cgstLine, 0);
  const totalSgst = computedRows.reduce((s, r) => s + r.sgstLine, 0);
  const totalIgst = computedRows.reduce((s, r) => s + r.igstLine, 0);
  const lineDiscountTotal =
    sale.meta?.line_discount !== undefined
      ? Number(sale.meta.line_discount)
      : computedRows.reduce((s, r) => s + r.lineDiscount, 0);
  const finalDiscount =
    sale.meta?.final_discount !== undefined
      ? Number(sale.meta.final_discount)
      : Math.max(0, Number(sale.discountAmount ?? 0) - lineDiscountTotal);
  const totalDiscount = lineDiscountTotal + finalDiscount;
  const deliveryCharge = Number(sale.shipping_charge ?? 0);
  const finalPayment = Number(sale.totalAmount ?? Math.max(0, totalAmount - finalDiscount + deliveryCharge));
  const balanceDue = Number(sale.dueAmount ?? 0);

  const terms =
    businessSettings?.invoice_note ||
    'Goods once sold will not be taken back or exchanged. Bills not paid due date will attract 24% interest. All disputes subject to jurisdiction only.';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Tax Invoice — ${sale.invoiceNumber}`}
      subtitle={`${partyName} • ${formatDateDMY(sale.saleDate)}`}
      maxWidth="4xl"
    >
      <div className="space-y-4">
        <p className="text-center text-[11px] font-medium text-slate-500 sm:hidden">
          Swipe left/right to view full A4 tax invoice
        </p>
        <div className="overflow-x-auto [scrollbar-width:thin]">
          <div className="print-area mx-auto min-w-[820px] border border-slate-700 bg-white text-[11px] leading-snug text-slate-900">
            {/* 1. Header Banner */}
            <div className="grid grid-cols-[150px_1fr_160px] items-center gap-3 px-4 py-3">
              <div className="flex items-center justify-start">
                {logoSrc ? (
                  <img
                    src={logoSrc}
                    alt={companyName}
                    className="max-h-16 max-w-[140px] object-contain"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-xs font-extrabold text-teal-700">
                    {companyName.slice(0, 3).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-extrabold uppercase tracking-wide text-slate-950">
                  {companyName}
                </h2>
                <p className="mt-1 text-[13px] font-bold leading-snug text-slate-950">
                  {companyAddress}
                </p>
                <p className="mt-0.5 text-[13px] font-bold text-slate-950">
                  {companyPhone ? `Mob: ${companyPhone}` : ''}
                  {companyPhone && companyEmail ? ' | ' : ''}
                  {companyEmail ? `Email: ${companyEmail}` : ''}
                </p>
              </div>
              <div className="flex flex-col items-end justify-center text-right">
                <div className="inline-flex flex-col items-center rounded border-2 border-slate-900 bg-white px-3 py-1.5 text-center">
                  <span className="whitespace-nowrap text-[11px] font-extrabold uppercase leading-tight tracking-wider text-slate-900">
                    Tax Invoice
                  </span>
                  <span className="mt-0.5 whitespace-nowrap text-[7px] font-bold uppercase leading-tight tracking-wide text-slate-600">
                    Original for Recipient
                  </span>
                </div>
              </div>
            </div>

            {/* 2. GST & D.L Registration Strip */}
            <div className="grid grid-cols-2 items-center border-y border-slate-700 bg-slate-200/70 px-3 py-1 text-[10.5px] font-bold">
              <div>GST: {gstNo}</div>
              <div>D.L Nos : {dlNo}</div>
            </div>

            {/* 3. Customer & Bill Info Grid */}
            <div className="grid grid-cols-[1.55fr_0.9fr_1fr] border-b border-slate-700">
              <div className="border-r border-slate-700 px-2.5 py-2 space-y-0.5">
                <div className="grid grid-cols-[100px_1fr]">
                  <span className="font-bold">Patient Name:</span>
                  <span className="font-semibold uppercase">{partyName}</span>
                </div>
                {sale.meta?.age_gender && (
                  <div className="grid grid-cols-[100px_1fr]">
                    <span className="font-bold">Age / Gender:</span>
                    <span>{sale.meta.age_gender}</span>
                  </div>
                )}
                <div className="grid grid-cols-[100px_1fr]">
                  <span className="font-bold">Address:</span>
                  <span>{partyAddress}</span>
                </div>
                <div className="grid grid-cols-[100px_1fr]">
                  <span className="font-bold">Mobile:</span>
                  <span>{partyPhone}</span>
                </div>
                {sale.meta?.doctor_name && (
                  <div className="grid grid-cols-[100px_1fr]">
                    <span className="font-bold">Doctor Name:</span>
                    <span>{sale.meta.doctor_name}</span>
                  </div>
                )}
              </div>

              <div className="border-r border-slate-700 px-2.5 py-2">
                <p className="font-bold">
                  Patient ID: <span className="font-medium">{customerId}</span>
                </p>
                <div className="mt-1.5">
                  <RealQrSvg value={customerId} size={56} />
                </div>
              </div>

              <div className="px-2.5 py-2">
                <p className="font-bold">Bill No:</p>
                <p className="font-semibold text-slate-900">{sale.invoiceNumber}</p>
                <p className="mt-0.5 text-[10.5px]">
                  <span className="font-bold">Date:</span> {formatDateDMY(sale.saleDate)}{' '}
                  <span className="ml-1 font-bold">Time:</span> {timeStr}
                </p>
                <div className="mt-1.5">
                  <RealQrSvg
                    value={`Bill: ${sale.invoiceNumber}\nDate: ${formatDateDMY(sale.saleDate)}\nAmount: INR ${fmt2(finalPayment)}\n${companyName}`}
                    size={64}
                  />
                </div>
              </div>
            </div>

            {/* 4. Payment Summary & Amount in Words Strip */}
            <div className="grid grid-cols-[1.55fr_1.9fr] border-b border-slate-700 bg-slate-50/70 px-2.5 py-2 gap-3">
              <div className="space-y-1">
                <div className="grid grid-cols-[95px_1fr]">
                  <span className="font-bold">Amount:</span>
                  <span className="font-bold">
                    INR {fmt2(finalPayment)}{' '}
                    <span className={balanceDue > 0 ? 'text-rose-700' : 'text-emerald-700'}>
                      ({statusLabel})
                    </span>{' '}
                    | {paymentName}
                  </span>
                </div>
                <div className="grid grid-cols-[95px_1fr]">
                  <span className="font-bold">Amount in Words:</span>
                  <span className="font-medium">INR {numberToIndianWords(finalPayment)}</span>
                </div>
              </div>

              <div className="text-[10.5px]">
                <p className="font-bold uppercase">
                  For {companyName} {dlNo !== '-' ? `( ${dlNo} )` : ''}
                </p>
                <p className="text-slate-800">{companyAddress}</p>
              </div>
            </div>

            {/* 5. 15-Column Itemized Medicine GST Table */}
            <div className="p-2">
              <table className="w-full border-collapse border border-slate-700 text-[10px]">
                <thead>
                  <tr className="bg-slate-200/80 text-slate-950">
                    <th className="border border-slate-700 px-1 py-1.5 text-center font-bold">S.No</th>
                    <th className="border border-slate-700 px-1.5 py-1.5 text-left font-bold min-w-[140px]">Medicine</th>
                    <th className="border border-slate-700 px-1 py-1.5 text-center font-bold">Batch</th>
                    <th className="border border-slate-700 px-1 py-1.5 text-center font-bold whitespace-nowrap">Exp</th>
                    <th className="border border-slate-700 px-1 py-1.5 text-center font-bold">Qty</th>
                    <th className="border border-slate-700 px-1 py-1.5 text-right font-bold">
                      Price<br />(MRP)
                    </th>
                    <th className="border border-slate-700 px-1 py-1.5 text-center font-bold">CGST%</th>
                    <th className="border border-slate-700 px-1 py-1.5 text-right font-bold">
                      CGST<br />Amt
                    </th>
                    <th className="border border-slate-700 px-1 py-1.5 text-center font-bold">SGST%</th>
                    <th className="border border-slate-700 px-1 py-1.5 text-right font-bold">
                      SGST<br />Amt
                    </th>
                    <th className="border border-slate-700 px-1 py-1.5 text-center font-bold">IGST%</th>
                    <th className="border border-slate-700 px-1 py-1.5 text-right font-bold">
                      IGST<br />Amt
                    </th>
                    <th className="border border-slate-700 px-1 py-1.5 text-right font-bold">
                      Net<br />Price
                    </th>
                    <th className="border border-slate-700 px-1 py-1.5 text-right font-bold">Discount</th>
                    <th className="border border-slate-700 px-1.5 py-1.5 text-right font-bold">
                      Amount<br />(INR)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {computedRows.map((row) => (
                    <tr key={row.id}>
                      <td className="border border-slate-700 px-1 py-1 text-center">{row.sno}</td>
                      <td className="border border-slate-700 px-1.5 py-1 font-semibold uppercase">
                        {row.medicine}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-center whitespace-nowrap">
                        {row.batch}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-center whitespace-nowrap">
                        {row.exp}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-center font-semibold">
                        {fmt(row.qty)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-right">
                        {fmt2(row.priceMrp)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-center">
                        {fmt(row.cgstPct)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-right">
                        {fmt2(row.cgstUnit)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-center">
                        {fmt(row.sgstPct)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-right">
                        {fmt2(row.sgstUnit)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-center">
                        {fmt(row.igstPct)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-right">
                        {fmt2(row.igstUnit)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-right">
                        {fmt2(row.netPrice)}
                      </td>
                      <td className="border border-slate-700 px-1 py-1 text-right">
                        {fmt(row.lineDiscount)}
                      </td>
                      <td className="border border-slate-700 px-1.5 py-1 text-right font-semibold">
                        {fmt2(row.amountInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 6. Stacked Totals Table */}
            <div className="px-2 pb-2">
              <table className="w-full border-collapse border border-slate-700 text-[10.5px]">
                <tbody>
                  <tr className="bg-slate-200/60">
                    <td className="border border-slate-700 px-2 py-1 font-bold w-[78%]">
                      Total Amount
                    </td>
                    <td className="border border-slate-700 px-2 py-1 text-right font-bold">
                      {fmt2(totalAmount)}
                    </td>
                  </tr>
                  {totalCgst > 0 && (
                    <tr>
                      <td className="border border-slate-700 px-2 py-0.5 font-semibold">
                        Total CGST (Included)
                      </td>
                      <td className="border border-slate-700 px-2 py-0.5 text-right font-semibold">
                        {fmt2(totalCgst)}
                      </td>
                    </tr>
                  )}
                  {totalSgst > 0 && (
                    <tr>
                      <td className="border border-slate-700 px-2 py-0.5 font-semibold">
                        Total SGST (Included)
                      </td>
                      <td className="border border-slate-700 px-2 py-0.5 text-right font-semibold">
                        {fmt2(totalSgst)}
                      </td>
                    </tr>
                  )}
                  {totalIgst > 0 && (
                    <tr>
                      <td className="border border-slate-700 px-2 py-0.5 font-semibold">
                        Total IGST (Included)
                      </td>
                      <td className="border border-slate-700 px-2 py-0.5 text-right font-semibold">
                        {fmt2(totalIgst)}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-slate-100/80">
                    <td className="border border-slate-700 px-2 py-1 font-bold">
                      Final Discount
                    </td>
                    <td className="border border-slate-700 px-2 py-1 text-right font-bold">
                      {fmt2(finalDiscount)}
                    </td>
                  </tr>
                  <tr className="bg-slate-100/80">
                    <td className="border border-slate-700 px-2 py-1 font-bold">
                      Total Discount(Line Item Discount + Final Discount)
                    </td>
                    <td className="border border-slate-700 px-2 py-1 text-right font-bold">
                      {fmt2(totalDiscount)}
                    </td>
                  </tr>
                  {deliveryCharge > 0 && (
                    <tr>
                      <td className="border border-slate-700 px-2 py-1 font-bold">
                        Delivery Charge
                      </td>
                      <td className="border border-slate-700 px-2 py-1 text-right font-bold">
                        {fmt2(deliveryCharge)}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-slate-200/70">
                    <td className="border border-slate-700 px-2 py-1 font-extrabold">
                      Final Payment
                    </td>
                    <td className="border border-slate-700 px-2 py-1 text-right font-extrabold">
                      {fmt2(finalPayment)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-700 px-2 py-1 font-bold text-rose-700">
                      Balance Due
                    </td>
                    <td className="border border-slate-700 px-2 py-1 text-right font-extrabold text-rose-700">
                      {fmt2(balanceDue)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 7. Footer Box */}
            <div className="border-t border-slate-700 bg-slate-100/70 px-3 py-2.5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="max-w-[70%]">
                  <p className="font-bold">Terms and Conditions</p>
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-800">{terms}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10.5px] font-bold">Dispensed By- ({companyName})</p>
                  <p className="mt-4 text-[10.5px] font-bold">Authorized Signatory</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="button" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Invoice
          </Button>
        </div>
      </div>
    </Modal>
  );
}
