import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Pencil, Plus, Shield, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { DataTable } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusToggle } from '@/components/ui/StatusToggle';
import {
  bizKeys,
  createPaymentType,
  createStaff,
  createTax,
  updateTax,
  deletePaymentType,
  deleteStaff,
  deleteTax,
  fetchPaymentTypes,
  fetchStaff,
  fetchStoreSettings,
  fetchStoreSubscriptions,
  fetchTaxes,
  subscribePlan,
  togglePaymentType,
  toggleTax,
  updateBusinessProfile,
  updateInvoiceSettings,
  updateProductSettings,
  updateStaff,
  updateStoreSettings,
} from '@/features/business/api';
import { authKeys, useAuth } from '@/features/auth/useAuth';
import { AppShell, BUSINESS_NAV } from '@/layouts/AppShell';
import { assetUrl, extractApiError } from '@/lib/api';
import { applyThemeColor, getSavedThemeColor, THEME_PALETTES } from '@/lib/themeColor';
import { useSiteConfig } from '@/lib/siteConfig';

type Tab = 'general' | 'invoice-product' | 'payment-types' | 'taxes' | 'staff' | 'subscriptions' | 'profile';

const PRODUCT_FIELD_FLAGS: { key: string; label: string }[] = [
  { key: 'show_product_code', label: 'Show Product Code' },
  { key: 'show_product_stock', label: 'Show Stock Qty' },
  { key: 'show_product_sale_price', label: 'Show Sale Price' },
  { key: 'show_product_wholesale_price', label: 'Show Wholesale Price' },
  { key: 'show_product_dealer_price', label: 'Show Dealer Price' },
  { key: 'show_product_category', label: 'Show Category' },
  { key: 'show_product_unit', label: 'Show Unit' },
  { key: 'show_product_manufacturer', label: 'Show Manufacturer' },
  { key: 'show_batch_no', label: 'Show Batch No' },
  { key: 'show_expire_date', label: 'Show Expiry Date' },
  { key: 'show_mfg_date', label: 'Show Mfg Date' },
  { key: 'show_alert_qty', label: 'Show Alert Qty' },
];

const PHARMACY_STAFF_MODULES: { key: string; label: string; actions: string[] }[] = [
  { key: 'dashboard', label: 'Dashboard', actions: ['read'] },
  { key: 'sales', label: 'POS & Sales', actions: ['read', 'create', 'update', 'delete'] },
  { key: 'sale-returns', label: 'Sale Returns', actions: ['read', 'create'] },
  { key: 'purchases', label: 'Purchases', actions: ['read', 'create', 'update', 'delete'] },
  { key: 'purchase-returns', label: 'Purchase Returns', actions: ['read', 'create'] },
  { key: 'products', label: 'Products & Catalog', actions: ['read', 'create', 'update', 'delete'] },
  { key: 'stocks', label: 'Batch Stocks', actions: ['read'] },
  { key: 'barcodes', label: 'Barcodes', actions: ['read', 'create'] },
  { key: 'parties', label: 'Parties', actions: ['read', 'create', 'update', 'delete'] },
  { key: 'dues', label: 'Dues Collection', actions: ['read'] },
  { key: 'incomes', label: 'Incomes', actions: ['read', 'create', 'delete'] },
  { key: 'expenses', label: 'Expenses', actions: ['read', 'create', 'delete'] },
  { key: 'sale-reports', label: 'Reports', actions: ['read'] },
  { key: 'settings', label: 'Settings', actions: ['read', 'update'] },
];

const HMS_STAFF_MODULES: { key: string; label: string; actions: string[] }[] = [
  { key: 'hms-dashboard', label: 'Hospital Dashboard', actions: ['read'] },
  { key: 'hms-patients', label: 'Register Patient (UHID)', actions: ['read', 'create', 'update', 'delete'] },
  { key: 'hms-visitors', label: 'Visitor Passes', actions: ['read', 'create', 'update', 'delete'] },
  { key: 'hms-helpdesk', label: 'Call & Complaint Log', actions: ['read', 'create', 'update', 'delete'] },
  { key: 'hms-opd', label: 'OPD Queue & Bookings', actions: ['read', 'create', 'update'] },
  { key: 'hms-rx', label: 'e-Prescriptions', actions: ['read', 'create', 'update'] },
  { key: 'hms-ipd', label: 'IPD & Beds Board', actions: ['read', 'create', 'update'] },
  { key: 'hms-indents', label: 'Ward Indents & Returns', actions: ['read', 'create', 'update'] },
  { key: 'hms-housekeeping', label: 'Housekeeping Tasks', actions: ['read', 'create', 'update', 'delete'] },
  { key: 'hms-lab', label: 'Lab & Diagnostics', actions: ['read', 'create', 'update'] },
  { key: 'hms-billing', label: 'IPD Discharge Billing', actions: ['read', 'create', 'update'] },
  { key: 'hms-insurance', label: 'Insurance / TPA', actions: ['read', 'create', 'update'] },
  { key: 'hms-setup', label: 'Doctors & Departments', actions: ['read', 'create', 'update', 'delete'] },
];

const STAFF_PRESET_LABELS: Record<string, string> = {
  full: 'Full Access',
  front_office: 'Front Office / Reception',
  doctor: 'Doctor',
  nurse: 'Nurse / Ward Staff',
  lab_tech: 'Lab Technician',
  billing_tpa: 'Billing / TPA Desk',
  pharmacist: 'Pharmacist',
  custom: 'Custom',
};

function buildPresetVisibility(preset: string): Record<string, Record<string, string>> {
  const grant = (mods: { key: string; actions: string[] }[]) => {
    const out: Record<string, Record<string, string>> = {};
    for (const m of mods) {
      out[m.key] = {};
      for (const a of m.actions) out[m.key][a] = '1';
    }
    return out;
  };
  switch (preset) {
    case 'full':
      return grant([...PHARMACY_STAFF_MODULES, ...HMS_STAFF_MODULES]);
    case 'front_office':
      return {
        'hms-patients': { read: '1', create: '1', update: '1', delete: '0' },
        'hms-visitors': { read: '1', create: '1', update: '1', delete: '0' },
        'hms-helpdesk': { read: '1', create: '1', update: '1', delete: '0' },
        'hms-opd': { read: '1', create: '1', update: '1' },
      };
    case 'doctor':
      return {
        'hms-patients': { read: '1', create: '0', update: '0', delete: '0' },
        'hms-opd': { read: '1', create: '0', update: '1' },
        'hms-rx': { read: '1', create: '1', update: '1' },
        'hms-ipd': { read: '1', create: '0', update: '1' },
        'hms-lab': { read: '1', create: '1', update: '0' },
      };
    case 'nurse':
      return {
        'hms-patients': { read: '1', create: '0', update: '0', delete: '0' },
        'hms-opd': { read: '1', create: '0', update: '1' },
        'hms-ipd': { read: '1', create: '1', update: '1' },
        'hms-indents': { read: '1', create: '1', update: '1' },
        'hms-housekeeping': { read: '1', create: '1', update: '1', delete: '0' },
      };
    case 'lab_tech':
      return {
        'hms-patients': { read: '1', create: '0', update: '0', delete: '0' },
        'hms-lab': { read: '1', create: '1', update: '1' },
      };
    case 'billing_tpa':
      return {
        'hms-dashboard': { read: '1' },
        'hms-patients': { read: '1', create: '0', update: '0', delete: '0' },
        'hms-ipd': { read: '1', create: '0', update: '0' },
        'hms-billing': { read: '1', create: '1', update: '1' },
        'hms-insurance': { read: '1', create: '1', update: '1' },
      };
    case 'pharmacist':
      return {
        ...grant(PHARMACY_STAFF_MODULES.filter((m) => m.key !== 'settings')),
        'hms-rx': { read: '1', create: '0', update: '0' },
        'hms-indents': { read: '1', create: '0', update: '1' },
      };
    default:
      return {};
  }
}

export function StoreSettingsPage({ initialTab = 'general' }: { initialTab?: Tab }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { money } = useSiteConfig();
  const tab = initialTab;
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [pName, setPName] = useState(user?.name ?? '');
  const [pEmail, setPEmail] = useState(user?.email ?? '');
  const [pPhone, setPPhone] = useState(user?.phone ?? '');
  const [pCurPass, setPCurPass] = useState('');
  const [pPass, setPPass] = useState('');
  const [pPassConf, setPPassConf] = useState('');

  useEffect(() => {
    if (user) {
      setPName(user.name);
      setPEmail(user.email);
      setPPhone(user.phone ?? '');
    }
  }, [user]);

  const saveProfileMut = useMutation({
    mutationFn: () =>
      updateBusinessProfile({
        name: pName,
        email: pEmail,
        phone: pPhone || undefined,
        ...(pPass
          ? { current_password: pCurPass, password: pPass, password_confirmation: pPassConf }
          : {}),
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setPCurPass('');
      setPPass('');
      setPPassConf('');
      qc.invalidateQueries({ queryKey: authKeys.me });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const settingsQuery = useQuery({ queryKey: bizKeys.settings, queryFn: fetchStoreSettings });
  const [companyName, setCompanyName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [catId, setCatId] = useState<number>(1);
  const [appMode, setAppMode] = useState<'pharmacy' | 'hospital'>('pharmacy');
  const [dlNumber, setDlNumber] = useState('');
  const [taxName, setTaxName] = useState('');
  const [taxNo, setTaxNo] = useState('');
  const [email, setEmail] = useState('');
  const [saleRoundingOption, setSaleRoundingOption] = useState('none');
  const [invoiceNote, setInvoiceNote] = useState('');
  const [invoiceLogoPreview, setInvoiceLogoPreview] = useState<string | null>(null);
  const [invoiceLogoPayload, setInvoiceLogoPayload] = useState<string | undefined>(undefined);
  const [themeColor, setThemeColor] = useState<string>(() => getSavedThemeColor());
  const [invoiceSize, setInvoiceSize] = useState<'a4' | '3_inch_80mm'>('a4');
  const [prodFlags, setProdFlags] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (settingsQuery.data?.business) {
      const b = settingsQuery.data.business;
      setCompanyName(b.companyName);
      setPhoneNumber(b.phoneNumber ?? '');
      setAddress(b.address ?? '');
      setCatId(b.business_category_id);
      setAppMode(b.app_mode === 'hospital' ? 'hospital' : 'pharmacy');
      setTaxName(b.tax_name ?? '');
      setTaxNo(b.tax_no ?? '');
      const bExtra = b as Record<string, unknown>;
      const settingVal = (settingsQuery.data as Record<string, unknown>)?.setting as
        | { value?: Record<string, unknown> }
        | undefined;
      const val = (settingsQuery.data as { business_settings?: Record<string, unknown> } | undefined)
        ?.business_settings ?? settingVal?.value ?? {};
      setDlNumber(String(b.dl_number ?? val.dl_no ?? ''));
      setEmail(String(bExtra.email ?? val.email ?? ''));
      setSaleRoundingOption(String(bExtra.sale_rounding_option ?? val.sale_rounding_option ?? 'none'));
      setInvoiceNote(String(bExtra.invoice_note ?? val.invoice_note ?? ''));
      const rawLogo = String(
        val.invoice_logo ?? bExtra.invoice_logo ?? bExtra.pictureUrl ?? '',
      ).trim();
      setInvoiceLogoPreview(rawLogo ? assetUrl(rawLogo) : null);
      setInvoiceLogoPayload(undefined);
      setInvoiceSize(settingsQuery.data.invoice_size ?? 'a4');
      const nextFlags: Record<string, boolean> = {};
      for (const f of PRODUCT_FIELD_FLAGS) {
        nextFlags[f.key] = Boolean(settingsQuery.data.product_settings?.[f.key] ?? true);
      }
      setProdFlags(nextFlags);
    }
  }, [settingsQuery.data]);

  const saveSettingsMut = useMutation({
    mutationFn: () =>
      updateStoreSettings({
        companyName,
        phoneNumber: phoneNumber || null,
        address: address || null,
        business_category_id: catId,
        app_mode: appMode,
        tax_name: taxName || null,
        tax_no: taxNo || null,
        dl_number: dlNumber.trim() || null,
        email: email.trim() || null,
        sale_rounding_option: saleRoundingOption,
        invoice_note: invoiceNote.trim() || null,
        ...(invoiceLogoPayload !== undefined ? { invoice_logo: invoiceLogoPayload } : {}),
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: bizKeys.settings });
      qc.invalidateQueries({ queryKey: ['business', 'pos'] });
      qc.invalidateQueries({ queryKey: ['business', 'sales'] });
      qc.invalidateQueries({ queryKey: authKeys.me });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveInvMut = useMutation({
    mutationFn: () => updateInvoiceSettings(invoiceSize),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: bizKeys.settings });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const saveProdCfgMut = useMutation({
    mutationFn: () => updateProductSettings(prodFlags),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      qc.invalidateQueries({ queryKey: bizKeys.settings });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  // Payment types
  const ptQuery = useQuery({ queryKey: bizKeys.paymentTypes, queryFn: fetchPaymentTypes, enabled: tab === 'payment-types' });
  const [newPt, setNewPt] = useState('');

  // Taxes
  const taxQuery = useQuery({ queryKey: bizKeys.taxes, queryFn: fetchTaxes, enabled: tab === 'taxes' });
  const [newTaxName, setNewTaxName] = useState('');
  const [newTaxRate, setNewTaxRate] = useState('');
  const [editingTaxId, setEditingTaxId] = useState<number | null>(null);
  const [editTaxName, setEditTaxName] = useState('');
  const [editTaxRate, setEditTaxRate] = useState('');

  // Staff + Visibility Permissions
  const staffQuery = useQuery({ queryKey: bizKeys.staff, queryFn: fetchStaff, enabled: tab === 'staff' });
  const [staffModal, setStaffModal] = useState(false);
  const [ptModal, setPtModal] = useState(false);
  const [taxModal, setTaxModal] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<number | null>(null);
  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sPass, setSPass] = useState('');
  const [sPreset, setSPreset] = useState('custom');
  const [sDoctorId, setSDoctorId] = useState<number | ''>('');
  const [sVis, setSVis] = useState<Record<string, Record<string, string>>>({});

  const staffList = staffQuery.data?.data ?? [];
  const staffHmsDoctors = staffQuery.data?.hms_doctors ?? [];
  const staffAppMode = staffQuery.data?.app_mode ?? (user?.business?.app_mode === 'hospital' ? 'hospital' : 'pharmacy');

  const saveStaffMut = useMutation({
    mutationFn: () => {
      const payload = {
        name: sName,
        email: sEmail,
        phone: sPhone || undefined,
        ...(sPass ? { password: sPass } : {}),
        staff_preset: sPreset,
        hms_doctor_id: sDoctorId ? Number(sDoctorId) : null,
        visibility: sVis,
      };
      return editingStaffId ? updateStaff(editingStaffId, payload) : createStaff(payload);
    },
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setStaffModal(false);
      qc.invalidateQueries({ queryKey: bizKeys.staff });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  const toggleVis = (mod: string, act: string) => {
    setSVis((prev) => {
      const current = prev[mod]?.[act] === '1';
      return {
        ...prev,
        [mod]: { ...(prev[mod] ?? {}), [act]: current ? '0' : '1' },
      };
    });
  };

  // Subscriptions & Plan Upgrade
  const subQuery = useQuery({ queryKey: bizKeys.subscriptions, queryFn: fetchStoreSubscriptions, enabled: tab === 'subscriptions' });
  const [subPlanId, setSubPlanId] = useState<number | null>(null);
  const [subGatewayId, setSubGatewayId] = useState<number | ''>('');
  const [subNotes, setSubNotes] = useState('');

  const subscribeMut = useMutation({
    mutationFn: () =>
      subscribePlan({
        plan_id: subPlanId!,
        gateway_id: subGatewayId ? Number(subGatewayId) : null,
        notes: subNotes || undefined,
      }),
    onSuccess: (res) => {
      setErr(null);
      setMsg(res.message);
      setSubPlanId(null);
      setSubNotes('');
      qc.invalidateQueries({ queryKey: bizKeys.subscriptions });
      qc.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
    onError: (e) => setErr(extractApiError(e)),
  });

  return (
    <AppShell title="Store Settings & Staff" navItems={BUSINESS_NAV}>
      <div className="w-full space-y-6">
        <PageHeader
          title={
            tab === 'general'
              ? 'Store Info'
              : tab === 'invoice-product'
              ? 'Invoice & Fields'
              : tab === 'payment-types'
              ? 'Payment Types'
              : tab === 'taxes'
              ? 'Taxes'
              : tab === 'staff'
              ? 'Staff & Permissions'
              : 'Plans & Billing'
          }
          subtitle="Store profile, invoice format, product fields, taxes, payment types, staff permissions & plans"
          actions={
            tab === 'staff' ? (
              <Button
                onClick={() => {
                  setEditingStaffId(null);
                  setSName('');
                  setSEmail('');
                  setSPhone('');
                  setSPass('');
                  setSPreset('custom');
                  setSDoctorId('');
                  setSVis({});
                  setStaffModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Staff
              </Button>
            ) : tab === 'payment-types' ? (
              <Button
                onClick={() => {
                  setNewPt('');
                  setPtModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Payment Type
              </Button>
            ) : tab === 'taxes' ? (
              <Button
                onClick={() => {
                  setNewTaxName('');
                  setNewTaxRate('');
                  setTaxModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Tax
              </Button>
            ) : undefined
          }
        />

        {msg && <Alert variant="success">{msg}</Alert>}
        {err && <Alert variant="error">{err}</Alert>}

        {tab === 'general' && (
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              saveSettingsMut.mutate();
            }}
            className="w-full space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Business Category
                </label>
                <select
                  value={catId}
                  onChange={(e) => setCatId(Number(e.target.value))}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {settingsQuery.data?.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Company / Business Name"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
              <Input
                label="Phone Number"
                placeholder="Enter Phone"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
              <Input
                label="Email"
                type="email"
                placeholder="Enter Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Address"
                placeholder="Enter Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              <Input
                label="TAX/GST Title"
                placeholder="Enter TAX/GST Title"
                value={taxName}
                onChange={(e) => setTaxName(e.target.value)}
              />
              <Input
                label="TAX/GST Number"
                placeholder="Enter TAX/GST Number"
                value={taxNo}
                onChange={(e) => setTaxNo(e.target.value)}
              />
              <Input
                label="Drug Licence (DL) Number"
                placeholder="e.g. OD-BBS-20B/21B-44705"
                value={dlNumber}
                onChange={(e) => setDlNumber(e.target.value)}
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Operating Mode (Version 2)
                </label>
                <select
                  value={appMode}
                  onChange={(e) => setAppMode(e.target.value as 'pharmacy' | 'hospital')}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="pharmacy">Standalone Pharmacy Store (Retail Medical)</option>
                  <option value="hospital">Hospital Management System + Pharmacy (HMS)</option>
                </select>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {appMode === 'hospital'
                    ? 'Enables HMS modules (Patients/UHID, OPD, IPD/Beds, Ward Indents, Lab) alongside Pharmacy.'
                    : 'Clean retail pharmacy experience with zero hospital menus or dependencies.'}
                </p>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Sale Rounding Option
                </label>
                <select
                  value={saleRoundingOption}
                  onChange={(e) => setSaleRoundingOption(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="none">None</option>
                  <option value="round_up">Round Up</option>
                  <option value="round_down">Round Down</option>
                  <option value="nearest">Nearest</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Invoice Note
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter invoice note"
                  value={invoiceNote}
                  onChange={(e) => setInvoiceNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Invoice Logo
                  </label>
                  {invoiceLogoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setInvoiceLogoPreview(null);
                        setInvoiceLogoPayload('');
                      }}
                      className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <label className="flex h-[82px] cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 text-xs text-slate-500 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-950/60">
                  {invoiceLogoPreview ? (
                    <>
                      <img src={invoiceLogoPreview} alt="Invoice Logo" className="h-14 max-w-[160px] rounded-lg object-contain" />
                      <span className="text-[11px] font-medium text-teal-600 dark:text-teal-400">Click to change</span>
                    </>
                  ) : (
                    <span>Click to upload invoice logo (PNG / JPG / WebP)</span>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      if (file.size > 5 * 1024 * 1024) {
                        setErr('Logo image must be under 5 MB.');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        const img = new Image();
                        img.onload = () => {
                          const maxDim = 420;
                          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                          const canvas = document.createElement('canvas');
                          canvas.width = Math.max(1, Math.round(img.width * scale));
                          canvas.height = Math.max(1, Math.round(img.height * scale));
                          const ctx = canvas.getContext('2d');
                          if (ctx) {
                            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                            const dataUrl = canvas.toDataURL('image/png');
                            setInvoiceLogoPreview(dataUrl);
                            setInvoiceLogoPayload(dataUrl);
                            setErr(null);
                          }
                        };
                        img.onerror = () => setErr('Could not read the selected image file.');
                        img.src = String(reader.result);
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Theme Color Pattern
              </label>
              <div className="flex flex-wrap gap-2.5">
                {THEME_PALETTES.map((pal) => {
                  const active = themeColor === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => {
                        setThemeColor(pal.id);
                        applyThemeColor(pal.id);
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'border-slate-900 bg-slate-100 text-slate-900 ring-2 ring-slate-900/20 dark:border-white dark:bg-slate-800 dark:text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/10"
                        style={{ backgroundColor: pal.swatch }}
                      />
                      <span>{pal.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-center pt-2">
              <Button type="submit" loading={saveSettingsMut.isPending}>
                Update
              </Button>
            </div>
          </form>
        )}

        {tab === 'invoice-product' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                saveInvMut.mutate();
              }}
              className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4"
            >
              <h3 className="font-bold">Receipt / Invoice Print Size</h3>
              <label className="flex items-center gap-3 rounded-xl border p-3 text-sm cursor-pointer dark:border-slate-800">
                <input
                  type="radio"
                  name="invoice_size"
                  checked={invoiceSize === 'a4'}
                  onChange={() => setInvoiceSize('a4')}
                />
                <span>A4 Full Page Invoice</span>
              </label>
              <label className="flex items-center gap-3 rounded-xl border p-3 text-sm cursor-pointer dark:border-slate-800">
                <input
                  type="radio"
                  name="invoice_size"
                  checked={invoiceSize === '3_inch_80mm'}
                  onChange={() => setInvoiceSize('3_inch_80mm')}
                />
                <span>80mm Thermal POS Receipt</span>
              </label>
              <Button type="submit" loading={saveInvMut.isPending}>Save Print Size</Button>
            </form>

            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                saveProdCfgMut.mutate();
              }}
              className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-8"
            >
              <h3 className="font-bold">Product Form Visibility Fields</h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PRODUCT_FIELD_FLAGS.map((f) => (
                  <label
                    key={f.key}
                    className="flex items-center justify-between rounded-xl border p-3 text-sm cursor-pointer dark:border-slate-800"
                  >
                    <span>{f.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(prodFlags[f.key])}
                      onChange={(e) =>
                        setProdFlags((prev) => ({ ...prev, [f.key]: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-teal-600"
                    />
                  </label>
                ))}
              </div>
              <Button type="submit" loading={saveProdCfgMut.isPending}>Save Field Preferences</Button>
            </form>
          </div>
        )}

        {tab === 'payment-types' && (
          <div className="w-full space-y-4">
            <DataTable
              columns={[
                {
                  id: 'sl',
                  header: 'SL.',
                  cell: ({ row }) => <span className="font-bold">{row.index + 1}</span>,
                },
                {
                  id: 'name',
                  header: 'Payment Type',
                  accessorKey: 'name',
                  cell: ({ row }) => <span className="font-bold">{row.original.name}</span>,
                },
                {
                  id: 'status',
                  header: 'Status',
                  cell: ({ row }) => (
                    <StatusToggle
                      checked={Boolean(row.original.status)}
                      label={row.original.name}
                      onChange={() =>
                        togglePaymentType(row.original.id).then(() =>
                          qc.invalidateQueries({ queryKey: bizKeys.paymentTypes }),
                        )
                      }
                    />
                  ),
                },
                {
                  id: 'actions',
                  header: 'Actions',
                  cell: ({ row }) => (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        deletePaymentType(row.original.id).then(() =>
                          qc.invalidateQueries({ queryKey: bizKeys.paymentTypes }),
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ),
                },
              ]}
              data={ptQuery.data ?? []}
              isLoading={ptQuery.isLoading}
              emptyMessage="No payment types added."
            />
          </div>
        )}

        {tab === 'taxes' && (
          <div className="w-full space-y-4">
            <DataTable
              columns={[
                {
                  id: 'sl',
                  header: 'SL.',
                  cell: ({ row }) => <span className="font-bold">{row.index + 1}</span>,
                },
                {
                  id: 'name',
                  header: 'Tax Name',
                  accessorKey: 'name',
                  cell: ({ row }) => {
                    const tx = row.original;
                    const isEditing = editingTaxId === tx.id;
                    return isEditing ? (
                      <input
                        value={editTaxName}
                        onChange={(e) => setEditTaxName(e.target.value)}
                        className="h-8 w-full rounded-lg border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      <span className="font-bold">{tx.name}</span>
                    );
                  },
                },
                {
                  id: 'rate',
                  header: 'Rate (%)',
                  accessorKey: 'rate',
                  cell: ({ row }) => {
                    const tx = row.original;
                    const isEditing = editingTaxId === tx.id;
                    return isEditing ? (
                      <input
                        type="number"
                        step="0.01"
                        value={editTaxRate}
                        onChange={(e) => setEditTaxRate(e.target.value)}
                        className="h-8 w-24 rounded-lg border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                    ) : (
                      <span>{tx.rate}%</span>
                    );
                  },
                },
                {
                  id: 'status',
                  header: 'Status',
                  cell: ({ row }) => {
                    const tx = row.original;
                    return (
                      <StatusToggle
                        checked={Boolean(tx.status)}
                        label={tx.name}
                        onChange={() =>
                          toggleTax(tx.id).then(() => qc.invalidateQueries({ queryKey: bizKeys.taxes }))
                        }
                      />
                    );
                  },
                },
                {
                  id: 'actions',
                  header: 'Actions',
                  cell: ({ row }) => {
                    const tx = row.original;
                    const isEditing = editingTaxId === tx.id;
                    return (
                      <div className="flex items-center justify-end gap-1.5">
                        {isEditing ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => {
                                updateTax(tx.id, {
                                  name: editTaxName,
                                  rate: Number(editTaxRate),
                                }).then((res) => {
                                  setMsg(res.message);
                                  setEditingTaxId(null);
                                  qc.invalidateQueries({ queryKey: bizKeys.taxes });
                                });
                              }}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setEditingTaxId(null)}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setEditingTaxId(tx.id);
                                setEditTaxName(tx.name);
                                setEditTaxRate(String(tx.rate));
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() =>
                                deleteTax(tx.id).then(() =>
                                  qc.invalidateQueries({ queryKey: bizKeys.taxes }),
                                )
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    );
                  },
                },
              ]}
              data={taxQuery.data ?? []}
              isLoading={taxQuery.isLoading}
              emptyMessage="No taxes configured."
            />
          </div>
        )}

        {tab === 'staff' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {staffList.length === 0 ? (
              <p className="col-span-full rounded-2xl border bg-white py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                No store staff accounts yet. Click &ldquo;Add Staff&rdquo; above.
              </p>
            ) : (
              staffList.map((st) => {
                const linkedDoc = st.hms_doctor_id
                  ? staffHmsDoctors.find((d) => d.id === st.hms_doctor_id)
                  : undefined;
                return (
                <div
                  key={st.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                          <Shield className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{st.name}</p>
                          <p className="text-xs text-slate-500">{st.email}</p>
                        </div>
                      </div>
                      {st.staff_preset && (
                        <Badge tone={st.staff_preset === 'doctor' ? 'sky' : st.staff_preset === 'full' ? 'emerald' : 'slate'}>
                          {STAFF_PRESET_LABELS[st.staff_preset] ?? st.staff_preset}
                        </Badge>
                      )}
                    </div>
                    {linkedDoc && (
                      <p className="mt-2.5 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                        Linked Doctor: {linkedDoc.name}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex justify-end gap-1.5 border-t pt-3 dark:border-slate-800">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEditingStaffId(st.id);
                        setSName(st.name);
                        setSEmail(st.email);
                        setSPhone(st.phone ?? '');
                        setSPass('');
                        setSPreset(st.staff_preset ?? 'custom');
                        setSDoctorId(st.hms_doctor_id ?? '');
                        setSVis(st.visibility ?? {});
                        setStaffModal(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit &amp; Perms
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => deleteStaff(st.id).then(() => qc.invalidateQueries({ queryKey: bizKeys.staff }))}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'subscriptions' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {subQuery.data?.plans.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <h4 className="text-lg font-bold">{p.subscriptionName}</h4>
                    <p className="mt-2 text-3xl font-extrabold text-teal-600">
                      {money(p.offerPrice ?? p.subscriptionPrice, 0)}
                      <span className="text-xs font-normal text-slate-500"> / {p.duration}d</span>
                    </p>
                  </div>
                  <Button
                    className="mt-5 w-full"
                    onClick={() => {
                      setSubPlanId(p.id);
                      setSubGatewayId(subQuery.data?.gateways[0]?.id ?? '');
                      setSubNotes('');
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Select Plan
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-bold">Subscription History</h3>
              {(subQuery.data?.history ?? []).length === 0 ? (
                <p className="py-4 text-sm text-slate-500">No subscription history.</p>
              ) : (
                subQuery.data?.history.map((h) => (
                  <div key={h.id} className="flex items-center justify-between rounded-xl border p-3 text-sm dark:border-slate-800">
                    <div>
                      <p className="font-semibold">{h.plan?.subscriptionName ?? 'Plan'} ({h.duration}d)</p>
                      <p className="text-xs text-slate-500">{h.gateway?.name ?? 'Direct'} &bull; {h.created_at?.slice(0, 10)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{money(h.price)}</span>
                      <Badge tone={h.payment_status === 'paid' ? 'emerald' : h.payment_status === 'rejected' ? 'rose' : 'amber'}>
                        {h.payment_status}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              saveProfileMut.mutate();
            }}
            className="max-w-2xl space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Name" required value={pName} onChange={(e) => setPName(e.target.value)} />
              <Input label="Email" type="email" required value={pEmail} onChange={(e) => setPEmail(e.target.value)} />
            </div>
            <Input label="Phone" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
            <hr className="border-slate-200 dark:border-slate-800" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Change Password (Optional)
            </p>
            <Input label="Current Password" type="password" value={pCurPass} onChange={(e) => setPCurPass(e.target.value)} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="New Password" type="password" minLength={6} value={pPass} onChange={(e) => setPPass(e.target.value)} />
              <Input label="Confirm New Password" type="password" minLength={6} value={pPassConf} onChange={(e) => setPPassConf(e.target.value)} />
            </div>
            <Button type="submit" loading={saveProfileMut.isPending}>Update Profile</Button>
          </form>
        )}
      </div>

      {/* Staff & Permissions Modal */}
      <Modal
        open={staffModal}
        onClose={() => setStaffModal(false)}
        title={editingStaffId ? 'Edit Staff & Module Permissions' : 'Add Store Staff'}
        maxWidth="lg"
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveStaffMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Name" required value={sName} onChange={(e) => setSName(e.target.value)} />
            <Input label="Email" type="email" required value={sEmail} onChange={(e) => setSEmail(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Phone" value={sPhone} onChange={(e) => setSPhone(e.target.value)} />
            <Input
              label={editingStaffId ? 'New Password (Optional)' : 'Password'}
              type="password"
              required={!editingStaffId}
              minLength={6}
              value={sPass}
              onChange={(e) => setSPass(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Role Preset (1-Click)
              </label>
              <select
                value={sPreset}
                onChange={(e) => {
                  const next = e.target.value;
                  setSPreset(next);
                  if (next !== 'custom') {
                    setSVis(buildPresetVisibility(next));
                  }
                  if (next !== 'doctor' && next !== 'custom') {
                    setSDoctorId('');
                  }
                }}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="custom">Custom Permissions</option>
                <option value="full">Full Access (Pharmacy + HMS)</option>
                {staffAppMode === 'hospital' && (
                  <>
                    <option value="front_office">Front Office / Reception</option>
                    <option value="doctor">Doctor</option>
                    <option value="nurse">Nurse / Ward Staff</option>
                    <option value="lab_tech">Lab Technician</option>
                    <option value="billing_tpa">Billing / TPA Desk</option>
                  </>
                )}
                <option value="pharmacist">Pharmacist</option>
              </select>
            </div>
            {staffAppMode === 'hospital' && (sPreset === 'doctor' || sPreset === 'custom') && (
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Link Doctor Account
                </label>
                <select
                  value={sDoctorId}
                  onChange={(e) => setSDoctorId(e.target.value ? Number(e.target.value) : '')}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">Not linked to a doctor</option>
                  {staffHmsDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} {d.specialization ? `(${d.specialization})` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500">
                  Defaults OPD Queue &amp; e-Rx to this doctor&apos;s patients.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Pharmacy Modules
                </p>
                {PHARMACY_STAFF_MODULES.map((m) => (
                  <div key={m.key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 text-xs dark:border-slate-800">
                    <span className="font-semibold">{m.label}</span>
                    <div className="flex flex-wrap gap-3">
                      {m.actions.map((act) => (
                        <label key={act} className="inline-flex items-center gap-1 capitalize cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sVis[m.key]?.[act] === '1'}
                            onChange={() => {
                              setSPreset('custom');
                              toggleVis(m.key, act);
                            }}
                            className="rounded border-slate-300 text-teal-600"
                          />
                          {act}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {staffAppMode === 'hospital' && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-600 dark:text-teal-400">
                    Hospital (HMS) Modules
                  </p>
                  {HMS_STAFF_MODULES.map((m) => (
                    <div key={m.key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200/70 bg-teal-50/30 p-2.5 text-xs dark:border-teal-900/50 dark:bg-teal-950/20">
                      <span className="font-semibold">{m.label}</span>
                      <div className="flex flex-wrap gap-3">
                        {m.actions.map((act) => (
                          <label key={act} className="inline-flex items-center gap-1 capitalize cursor-pointer">
                            <input
                              type="checkbox"
                              checked={sVis[m.key]?.[act] === '1'}
                              onChange={() => {
                                setSPreset('custom');
                                toggleVis(m.key, act);
                              }}
                              className="rounded border-slate-300 text-teal-600"
                            />
                            {act}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setStaffModal(false)}>Cancel</Button>
            <Button type="submit" loading={saveStaffMut.isPending}>Save Staff</Button>
          </div>
        </form>
      </Modal>

      {/* Subscribe Plan Modal */}
      <Modal
        open={Boolean(subPlanId)}
        onClose={() => setSubPlanId(null)}
        title="Upgrade / Subscribe Plan"
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            subscribeMut.mutate();
          }}
          className="space-y-4"
        >
          <select
            value={subGatewayId}
            onChange={(e) => setSubGatewayId(e.target.value ? Number(e.target.value) : '')}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">Direct / Trial</option>
            {subQuery.data?.gateways.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
          <Input
            label="Payment Reference / Notes"
            placeholder="Transaction ID or transfer note..."
            value={subNotes}
            onChange={(e) => setSubNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSubPlanId(null)}>Cancel</Button>
            <Button type="submit" loading={subscribeMut.isPending}>Submit Subscription</Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={ptModal}
        onClose={() => setPtModal(false)}
        title="Add Payment Type"
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createPaymentType(newPt).then((res) => {
              setMsg(res.message);
              setNewPt('');
              setPtModal(false);
              qc.invalidateQueries({ queryKey: bizKeys.paymentTypes });
            });
          }}
          className="space-y-4"
        >
          <Input
            label="Payment Type Name"
            required
            placeholder="e.g. Cash, Card, UPI"
            value={newPt}
            onChange={(e) => setNewPt(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPtModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={taxModal}
        onClose={() => setTaxModal(false)}
        title="Add Tax"
      >
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createTax({ name: newTaxName, rate: Number(newTaxRate) }).then((res) => {
              setMsg(res.message);
              setNewTaxName('');
              setNewTaxRate('');
              setTaxModal(false);
              qc.invalidateQueries({ queryKey: bizKeys.taxes });
            });
          }}
          className="space-y-4"
        >
          <Input
            label="Tax Name"
            required
            placeholder="e.g. GST, CGST+SGST"
            value={newTaxName}
            onChange={(e) => setNewTaxName(e.target.value)}
          />
          <Input
            label="Rate (%)"
            type="number"
            step="0.01"
            required
            placeholder="e.g. 18"
            value={newTaxRate}
            onChange={(e) => setNewTaxRate(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setTaxModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
