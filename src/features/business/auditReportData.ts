export type DrugSchedule = 'General' | 'H' | 'H1' | 'X';
export type ComplianceAnswer = 'Yes' | 'No' | 'N/A';
export type AuditStatus = 'Compliant' | 'Attention Needed' | 'Critical';
export type VarianceType = 'Shortage' | 'Surplus' | 'Matched';

export interface InventoryVarianceRow {
  id: number;
  branch: string;
  medicineName: string;
  schedule: DrugSchedule;
  batchNo: string;
  expDate: string;
  packSize: string;
  uom: string;
  openingStock: number;
  purchasesGrn: number;
  sales: number;
  physicalQty: number;
  mrp: number;
  reason: string;
  auditedBy: string;
}

export interface BillingIntegrityRow {
  id: number;
  branch: string;
  invoiceNo: string;
  date: string;
  paymentMode: string;
  totalMrp: number;
  gstRate: number;
  isIgst: boolean;
  discount: number;
  finalPaid: number;
  remarks: string;
}

export interface CancelledInvoiceRow {
  id: number;
  branch: string;
  invoiceNo: string;
  originalDateTime: string;
  originalAmount: number;
  action: 'Cancelled' | 'Edited' | 'Refunded';
  modifiedAmount: number;
  reason: string;
  staffUserId: string;
  approvedBy: string;
  timestamp: string;
}

export interface ExpiryStockRow {
  id: number;
  branch: string;
  medicineName: string;
  schedule: DrugSchedule;
  batchNo: string;
  expDate: string;
  status: 'Expired' | '<30 Days' | '<90 Days' | 'Damaged';
  qty: number;
  packSize: string;
  mrp: number;
  actionTaken: 'Quarantined' | 'Supplier Return' | 'Write-off';
}

export interface ChecklistItem {
  id: number;
  item: string;
  requirement: string;
  status: ComplianceAnswer;
  evidence: string;
}

export interface ColdChainRow {
  id: number;
  branch: string;
  date: string;
  morningTemp: number;
  eveningTemp: number;
  correctiveAction: string;
  checkedBy: string;
}

export interface CapaRow {
  id: number;
  issueFound: string;
  severity: 'High' | 'Medium' | 'Low';
  correctiveAction: string;
  owner: string;
  targetDate: string;
  status: 'Open' | 'In Progress' | 'Closed';
}

export const AUDIT_METADATA = {
  facilityName: 'Castack Hospitals — Main Pharmacy',
  dlNumber: 'OD-BBS-20B/21B-44705, 44706',
  gstin: '27AAACR5055K1Z7',
  auditPeriod: '01-12-2026 to 19-12-2026',
  auditorName: 'CA R. K. Mohanty (Internal Auditor)',
  pharmacistInCharge: 'Dr. S. Pattnaik (Reg. No: OD/PH/14289)',
  ownerDirector: 'Mr. A. Biswal (Director)',
  branches: ['All Branches', 'Main Hospital Pharmacy', 'OPD Ground Floor Wing', 'Emergency 24x7 Counter'],
};

export const INITIAL_INVENTORY_VARIANCE: InventoryVarianceRow[] = [
  {
    id: 1,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'Amoxicillin + Clavulanate 625mg',
    schedule: 'H1',
    batchNo: 'AMX-2409A',
    expDate: '31-08-2027',
    packSize: '1x10 Tabs',
    uom: 'Strip',
    openingStock: 120,
    purchasesGrn: 200,
    sales: 268,
    physicalQty: 50,
    mrp: 210.0,
    reason: 'Pending physical recount near dispensing rack B2',
    auditedBy: 'S. Pattnaik',
  },
  {
    id: 2,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'Paracetamol 650mg (Dolo)',
    schedule: 'General',
    batchNo: 'PCM-8812',
    expDate: '30-11-2028',
    packSize: '1x15 Tabs',
    uom: 'Strip',
    openingStock: 340,
    purchasesGrn: 400,
    sales: 615,
    physicalQty: 125,
    mrp: 34.5,
    reason: 'Matched system count',
    auditedBy: 'S. Pattnaik',
  },
  {
    id: 3,
    branch: 'OPD Ground Floor Wing',
    medicineName: 'Alprazolam 0.5mg',
    schedule: 'H1',
    batchNo: 'ALP-114C',
    expDate: '31-05-2027',
    packSize: '1x10 Tabs',
    uom: 'Strip',
    openingStock: 45,
    purchasesGrn: 50,
    sales: 76,
    physicalQty: 18,
    mrp: 68.0,
    reason: '1 strip missing — escalated to Pharmacist-in-Charge',
    auditedBy: 'R. K. Mohanty',
  },
  {
    id: 4,
    branch: 'Emergency 24x7 Counter',
    medicineName: 'Morphine Sulfate 10mg Inj.',
    schedule: 'X',
    batchNo: 'MRX-0092',
    expDate: '28-02-2027',
    packSize: '1x5 Amps',
    uom: 'Box',
    openingStock: 10,
    purchasesGrn: 10,
    sales: 14,
    physicalQty: 6,
    mrp: 420.0,
    reason: 'Double-lock register verified & matched',
    auditedBy: 'R. K. Mohanty',
  },
  {
    id: 5,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'Levocetirizine + Montelukast',
    schedule: 'H',
    batchNo: 'P-4539',
    expDate: '31-12-2027',
    packSize: '1x10 Tabs',
    uom: 'Strip',
    openingStock: 60,
    purchasesGrn: 100,
    sales: 65,
    physicalQty: 97,
    mrp: 118.0,
    reason: '2 bonus strips from vendor not entered in GRN',
    auditedBy: 'S. Pattnaik',
  },
  {
    id: 6,
    branch: 'OPD Ground Floor Wing',
    medicineName: 'Pantoprazole 40mg + Domperidone',
    schedule: 'H',
    batchNo: 'PAN-502B',
    expDate: '30-09-2028',
    packSize: '1x15 Caps',
    uom: 'Strip',
    openingStock: 180,
    purchasesGrn: 150,
    sales: 240,
    physicalQty: 90,
    mrp: 195.0,
    reason: 'Matched system count',
    auditedBy: 'P. Nayak',
  },
  {
    id: 7,
    branch: 'Emergency 24x7 Counter',
    medicineName: 'Insulin Glargine 100IU/ml Pen',
    schedule: 'H',
    batchNo: 'INS-7741',
    expDate: '30-04-2027',
    packSize: '3ml Cartridge',
    uom: 'Pen',
    openingStock: 24,
    purchasesGrn: 30,
    sales: 36,
    physicalQty: 18,
    mrp: 685.0,
    reason: 'Cold-chain shelf A1 verified & matched',
    auditedBy: 'P. Nayak',
  },
  {
    id: 8,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'Amlodipine 5mg',
    schedule: 'H',
    batchNo: 'AML-3011',
    expDate: '31-03-2028',
    packSize: '1x15 Tabs',
    uom: 'Strip',
    openingStock: 95,
    purchasesGrn: 100,
    sales: 132,
    physicalQty: 60,
    mrp: 48.0,
    reason: 'Loose tablets issued to IPD ward without slip',
    auditedBy: 'S. Pattnaik',
  },
  {
    id: 9,
    branch: 'OPD Ground Floor Wing',
    medicineName: 'Azithromycin 500mg',
    schedule: 'H1',
    batchNo: 'AZM-6620',
    expDate: '30-06-2028',
    packSize: '1x5 Tabs',
    uom: 'Strip',
    openingStock: 110,
    purchasesGrn: 80,
    sales: 140,
    physicalQty: 50,
    mrp: 126.0,
    reason: 'Matched system count',
    auditedBy: 'P. Nayak',
  },
  {
    id: 10,
    branch: 'Emergency 24x7 Counter',
    medicineName: 'Tramadol 50mg Capsules',
    schedule: 'H1',
    batchNo: 'TRM-0418',
    expDate: '31-10-2027',
    packSize: '1x10 Caps',
    uom: 'Strip',
    openingStock: 30,
    purchasesGrn: 20,
    sales: 34,
    physicalQty: 17,
    mrp: 145.0,
    reason: '1 strip returned by OT nurse — GRN reversal pending',
    auditedBy: 'R. K. Mohanty',
  },
  {
    id: 11,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'ORS Electrolyte Sachet',
    schedule: 'General',
    batchNo: 'ORS-9901',
    expDate: '31-01-2028',
    packSize: '21.8g Sachet',
    uom: 'Pcs',
    openingStock: 200,
    purchasesGrn: 300,
    sales: 412,
    physicalQty: 86,
    mrp: 22.0,
    reason: '2 sachets torn during transit',
    auditedBy: 'S. Pattnaik',
  },
  {
    id: 12,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'Ketamine HCl 50mg/ml Vial',
    schedule: 'X',
    batchNo: 'KTM-2204',
    expDate: '30-09-2027',
    packSize: '10ml Vial',
    uom: 'Vial',
    openingStock: 8,
    purchasesGrn: 6,
    sales: 10,
    physicalQty: 4,
    mrp: 295.0,
    reason: 'Double-lock register matched with OT indents',
    auditedBy: 'R. K. Mohanty',
  },
];

export const INITIAL_BILLING_INTEGRITY: BillingIntegrityRow[] = [
  {
    id: 1,
    branch: 'Main Hospital Pharmacy',
    invoiceNo: 'S-00142',
    date: '19-12-2026',
    paymentMode: 'UPI',
    totalMrp: 630.0,
    gstRate: 5,
    isIgst: false,
    discount: 0,
    finalPaid: 630.0,
    remarks: 'Reverse GST verified (MRP-inclusive)',
  },
  {
    id: 2,
    branch: 'Main Hospital Pharmacy',
    invoiceNo: 'S-00143',
    date: '19-12-2026',
    paymentMode: 'Cash',
    totalMrp: 150.0,
    gstRate: 5,
    isIgst: false,
    discount: 7.5,
    finalPaid: 142.5,
    remarks: '5% OPD discount applied cleanly',
  },
  {
    id: 3,
    branch: 'OPD Ground Floor Wing',
    invoiceNo: 'S-00144',
    date: '18-12-2026',
    paymentMode: 'Card',
    totalMrp: 1299.0,
    gstRate: 12,
    isIgst: false,
    discount: 0,
    finalPaid: 1299.0,
    remarks: 'CGST 6% + SGST 6% reconciled',
  },
  {
    id: 4,
    branch: 'Emergency 24x7 Counter',
    invoiceNo: 'S-00145',
    date: '17-12-2026',
    paymentMode: 'Cash',
    totalMrp: 499.95,
    gstRate: 12,
    isIgst: false,
    discount: 0,
    finalPaid: 500.0,
    remarks: '+₹0.05 cash rounding variance',
  },
  {
    id: 5,
    branch: 'Main Hospital Pharmacy',
    invoiceNo: 'S-00146',
    date: '16-12-2026',
    paymentMode: 'Insurance / TPA',
    totalMrp: 2450.0,
    gstRate: 18,
    isIgst: true,
    discount: 100.0,
    finalPaid: 2350.0,
    remarks: 'Inter-state supply billed under IGST 18%',
  },
  {
    id: 6,
    branch: 'OPD Ground Floor Wing',
    invoiceNo: 'S-00147',
    date: '15-12-2026',
    paymentMode: 'UPI',
    totalMrp: 860.0,
    gstRate: 12,
    isIgst: false,
    discount: 40.0,
    finalPaid: 825.0,
    remarks: '₹5.00 extra collected — manual price override review needed',
  },
  {
    id: 7,
    branch: 'Emergency 24x7 Counter',
    invoiceNo: 'S-00148',
    date: '14-12-2026',
    paymentMode: 'Cash',
    totalMrp: 315.0,
    gstRate: 5,
    isIgst: false,
    discount: 0,
    finalPaid: 315.0,
    remarks: 'Reverse GST verified (MRP-inclusive)',
  },
  {
    id: 8,
    branch: 'Main Hospital Pharmacy',
    invoiceNo: 'S-00149',
    date: '13-12-2026',
    paymentMode: 'UPI',
    totalMrp: 1180.0,
    gstRate: 18,
    isIgst: false,
    discount: 0,
    finalPaid: 1180.0,
    remarks: 'CGST 9% + SGST 9% verified',
  },
];

export const INITIAL_CANCELLED_INVOICES: CancelledInvoiceRow[] = [
  {
    id: 1,
    branch: 'Main Hospital Pharmacy',
    invoiceNo: 'S-00128',
    originalDateTime: '18-12-2026 11:14',
    originalAmount: 940.0,
    action: 'Cancelled',
    modifiedAmount: 0,
    reason: 'Duplicate bill generated by cashier during network lag',
    staffUserId: 'USR-04 (A. Das)',
    approvedBy: 'Dr. S. Pattnaik',
    timestamp: '18-12-2026 11:22',
  },
  {
    id: 2,
    branch: 'OPD Ground Floor Wing',
    invoiceNo: 'S-00131',
    originalDateTime: '17-12-2026 16:40',
    originalAmount: 1420.0,
    action: 'Refunded',
    modifiedAmount: 980.0,
    reason: 'Patient returned 2 unopened strips after doctor changed Rx',
    staffUserId: 'USR-02 (P. Nayak)',
    approvedBy: 'Dr. S. Pattnaik',
    timestamp: '17-12-2026 17:05',
  },
  {
    id: 3,
    branch: 'Emergency 24x7 Counter',
    invoiceNo: 'S-00135',
    originalDateTime: '15-12-2026 22:18',
    originalAmount: 650.0,
    action: 'Edited',
    modifiedAmount: 580.0,
    reason: 'Batch switched from B-101 to P-7219 (lower MRP)',
    staffUserId: 'USR-07 (M. Sahoo)',
    approvedBy: 'A. Biswal (Director)',
    timestamp: '15-12-2026 22:30',
  },
  {
    id: 4,
    branch: 'Main Hospital Pharmacy',
    invoiceNo: 'S-00139',
    originalDateTime: '12-12-2026 09:50',
    originalAmount: 310.0,
    action: 'Cancelled',
    modifiedAmount: 0,
    reason: 'Patient declined purchase at payment counter',
    staffUserId: 'USR-04 (A. Das)',
    approvedBy: 'Dr. S. Pattnaik',
    timestamp: '12-12-2026 09:55',
  },
];

export const INITIAL_EXPIRY_STOCK: ExpiryStockRow[] = [
  {
    id: 1,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'Cefixime 200mg Oral Susp.',
    schedule: 'H',
    batchNo: 'CFX-2311',
    expDate: '30-11-2026',
    status: 'Expired',
    qty: 6,
    packSize: '30ml Bottle',
    mrp: 112.0,
    actionTaken: 'Quarantined',
  },
  {
    id: 2,
    branch: 'OPD Ground Floor Wing',
    medicineName: 'Eye Drop Moxifloxacin 0.5%',
    schedule: 'H',
    batchNo: 'MOX-4410',
    expDate: '10-12-2026',
    status: 'Expired',
    qty: 4,
    packSize: '5ml Vial',
    mrp: 145.0,
    actionTaken: 'Quarantined',
  },
  {
    id: 3,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'Metformin 500mg SR',
    schedule: 'H',
    batchNo: 'MET-7809',
    expDate: '15-01-2027',
    status: '<30 Days',
    qty: 18,
    packSize: '1x15 Tabs',
    mrp: 46.0,
    actionTaken: 'Supplier Return',
  },
  {
    id: 4,
    branch: 'Emergency 24x7 Counter',
    medicineName: 'Human Albumin 20% 100ml',
    schedule: 'H',
    batchNo: 'ALB-1052',
    expDate: '28-02-2027',
    status: '<90 Days',
    qty: 2,
    packSize: '100ml Bottle',
    mrp: 4850.0,
    actionTaken: 'Supplier Return',
  },
  {
    id: 5,
    branch: 'Main Hospital Pharmacy',
    medicineName: 'Paracetamol 125mg Syrup',
    schedule: 'General',
    batchNo: 'PCM-3321',
    expDate: '30-06-2027',
    status: 'Damaged',
    qty: 3,
    packSize: '60ml Bottle',
    mrp: 42.0,
    actionTaken: 'Write-off',
  },
  {
    id: 6,
    branch: 'OPD Ground Floor Wing',
    medicineName: 'Atorvastatin 10mg',
    schedule: 'H',
    batchNo: 'ATR-8092',
    expDate: '20-02-2027',
    status: '<90 Days',
    qty: 25,
    packSize: '1x15 Tabs',
    mrp: 98.0,
    actionTaken: 'Supplier Return',
  },
];

export const INITIAL_CHECKLIST: ChecklistItem[] = [
  {
    id: 1,
    item: 'DL & GSTIN Display',
    requirement: 'Valid Form 20B/21B Drug Licence and GSTIN prominently displayed at entrance.',
    status: 'Yes',
    evidence: 'Framed copy inspected at main billing counter (valid till 2029).',
  },
  {
    id: 2,
    item: 'Qualified Pharmacist Presence',
    requirement: 'Registered Pharmacist present during all operational dispensing hours.',
    status: 'Yes',
    evidence: 'Biometric attendance log verified — Dr. S. Pattnaik on duty.',
  },
  {
    id: 3,
    item: 'Schedule H / H1 Prescription Register',
    requirement: 'Dedicated Schedule H1 register with patient, prescriber, drug & qty maintained.',
    status: 'Yes',
    evidence: 'Digital + bound physical register updated till 19-12-2026.',
  },
  {
    id: 4,
    item: 'Schedule X / Narcotics Double-Lock',
    requirement: 'Narcotic & psychotropic drugs stored under double-lock with separate balance register.',
    status: 'Yes',
    evidence: 'Keys held by Pharmacist-in-Charge; 2 items verified 100% matched.',
  },
  {
    id: 5,
    item: 'Expired Stock Segregation',
    requirement: 'Expired/damaged stock segregated in labelled "NOT FOR SALE" quarantine cabinet.',
    status: 'Yes',
    evidence: '2 expired batches (10 units) sealed in red quarantine bin.',
  },
  {
    id: 6,
    item: 'Cold-Chain Logs (2°C–8°C)',
    requirement: 'Twice-daily refrigerator temperature logs maintained with excursion notes.',
    status: 'No',
    evidence: '1 excursion on 14-12-2026 (9.4°C evening); alarm calibration overdue.',
  },
  {
    id: 7,
    item: 'Batch & Expiry Capture on Bills',
    requirement: 'Every sale invoice prints Batch No., Expiry Date, MRP, and HSN/GST breakdown.',
    status: 'Yes',
    evidence: 'Random sample of 15 invoices checked — all compliant.',
  },
  {
    id: 8,
    item: 'Purchase Invoices & GRN Filing',
    requirement: 'Supplier tax invoices filed chronologically with batch & DL verification.',
    status: 'Yes',
    evidence: 'Files Dec-2026 complete; 1 bonus-strip GRN entry pending.',
  },
  {
    id: 9,
    item: 'Pest Control & Hygiene Record',
    requirement: 'Premises clean, dust-free, humidity monitored, and pest-control certificate valid.',
    status: 'Yes',
    evidence: 'Certificate #PC-889 valid through 31-03-2027.',
  },
  {
    id: 10,
    item: 'Biomedical / Expired Disposal SOP',
    requirement: 'Written SOP and authorized vendor handover manifest for expired drug disposal.',
    status: 'N/A',
    evidence: 'No disposal batch scheduled during Dec 2026 audit window.',
  },
];

export const INITIAL_COLD_CHAIN: ColdChainRow[] = [
  { id: 1, branch: 'Emergency 24x7 Counter', date: '19-12-2026', morningTemp: 4.2, eveningTemp: 4.8, correctiveAction: 'Within safe range', checkedBy: 'P. Nayak' },
  { id: 2, branch: 'Emergency 24x7 Counter', date: '18-12-2026', morningTemp: 3.9, eveningTemp: 5.1, correctiveAction: 'Within safe range', checkedBy: 'S. Pattnaik' },
  { id: 3, branch: 'Emergency 24x7 Counter', date: '17-12-2026', morningTemp: 4.6, eveningTemp: 5.4, correctiveAction: 'Within safe range', checkedBy: 'P. Nayak' },
  { id: 4, branch: 'Main Hospital Pharmacy', date: '16-12-2026', morningTemp: 4.0, eveningTemp: 4.5, correctiveAction: 'Within safe range', checkedBy: 'A. Das' },
  { id: 5, branch: 'Main Hospital Pharmacy', date: '15-12-2026', morningTemp: 5.0, eveningTemp: 6.2, correctiveAction: 'Within safe range', checkedBy: 'A. Das' },
  {
    id: 6,
    branch: 'Emergency 24x7 Counter',
    date: '14-12-2026',
    morningTemp: 5.8,
    eveningTemp: 9.4,
    correctiveAction: 'Door seal ajar during shift handover; stock shifted to backup fridge #2, restored to 4.5°C in 25 mins.',
    checkedBy: 'M. Sahoo',
  },
  { id: 7, branch: 'Main Hospital Pharmacy', date: '13-12-2026', morningTemp: 3.6, eveningTemp: 4.4, correctiveAction: 'Within safe range', checkedBy: 'S. Pattnaik' },
  { id: 8, branch: 'Main Hospital Pharmacy', date: '12-12-2026', morningTemp: 4.1, eveningTemp: 4.9, correctiveAction: 'Within safe range', checkedBy: 'P. Nayak' },
];

export const INITIAL_CAPA: CapaRow[] = [
  {
    id: 1,
    issueFound: 'Shortage of 1 strip Alprazolam 0.5mg (Schedule H1) at OPD Wing',
    severity: 'High',
    correctiveAction: 'Review CCTV & prescription log; enforce dual-signature H1 handover.',
    owner: 'Dr. S. Pattnaik',
    targetDate: '22-12-2026',
    status: 'Open',
  },
  {
    id: 2,
    issueFound: 'Cold-chain excursion (9.4°C) on Fridge #1 on 14-12-2026',
    severity: 'High',
    correctiveAction: 'Replace door gasket & calibrate audible temperature alarm.',
    owner: 'Biomedical Engg.',
    targetDate: '24-12-2026',
    status: 'In Progress',
  },
  {
    id: 3,
    issueFound: '₹5.00 billing mismatch on Invoice S-00147 due to manual override',
    severity: 'Medium',
    correctiveAction: 'Restrict manual price edit permission to Pharmacist-in-Charge role.',
    owner: 'IT / Admin',
    targetDate: '26-12-2026',
    status: 'Open',
  },
  {
    id: 4,
    issueFound: '2 expired batches (Cefixime & Moxifloxacin) awaiting credit note',
    severity: 'Medium',
    correctiveAction: 'Raise supplier return memo & clear quarantine bin before month end.',
    owner: 'Purchase Desk',
    targetDate: '29-12-2026',
    status: 'In Progress',
  },
  {
    id: 5,
    issueFound: 'Bonus strips (Levocetirizine) not recorded during GRN entry',
    severity: 'Low',
    correctiveAction: 'Update GRN SOP to log zero-cost bonus stock batches explicitly.',
    owner: 'S. Pattnaik',
    targetDate: '31-12-2026',
    status: 'Closed',
  },
];

// MRP-inclusive reverse GST calculator matching exact Indian Pharmacy billing logic
export function computeReverseGst(row: BillingIntegrityRow) {
  const payableBeforeRound = Math.max(0, row.totalMrp - row.discount);
  const divisor = 1 + row.gstRate / 100;
  const netBase = row.gstRate > 0 ? Math.round((payableBeforeRound / divisor) * 100) / 100 : payableBeforeRound;
  const totalGst = Math.round((payableBeforeRound - netBase) * 100) / 100;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  if (row.isIgst) {
    igst = totalGst;
  } else {
    cgst = Math.round((totalGst / 2) * 100) / 100;
    sgst = Math.round((totalGst - cgst) * 100) / 100;
  }
  const diff = Math.round((row.finalPaid - payableBeforeRound) * 100) / 100;
  let calcStatus: 'OK' | 'Rounding Diff' | 'Mismatch' = 'OK';
  if (Math.abs(diff) > 0 && Math.abs(diff) <= 1.0) {
    calcStatus = 'Rounding Diff';
  } else if (Math.abs(diff) > 1.0) {
    calcStatus = 'Mismatch';
  }
  return { payableBeforeRound, netBase, cgst, sgst, igst, totalGst, diff, calcStatus };
}
