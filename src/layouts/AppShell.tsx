import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useRouterState, useSearch } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BedDouble,
  Bell,
  Boxes,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileBarChart2,
  FlaskConical,
  FolderTree,
  Globe,
  HelpCircle,
  Hospital,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  Receipt,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
  type LucideIcon,
  DollarSign,
} from 'lucide-react';
import { BrandLogo, ThemeToggle } from '@/components/ui/Brand';
import { adminKeys, fetchNotifications, readAllNotifications } from '@/features/admin/api';
import {
  bizKeys,
  fetchBusinessNotifications,
  fetchProducts,
  readAllBusinessNotifications,
  switchBranch,
} from '@/features/business/api';
import { authKeys, useAuth } from '@/features/auth/useAuth';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: string;
  moduleKey?: string;
  mode?: 'both' | 'hospital';
  children?: { label: string; to: string; moduleKey?: string; mode?: 'both' | 'hospital' }[];
}

export const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
  { label: 'Businesses', to: '/admin/businesses', icon: Building2 },
  { label: 'Categories', to: '/admin/categories', icon: FolderTree },
  { label: 'Plans', to: '/admin/plans', icon: Layers },
  { label: 'Subscriptions', to: '/admin/subscriptions', icon: CreditCard },
  {
    label: 'Landing & CMS',
    to: '/admin/cms',
    icon: Globe,
    children: [
      { label: 'Features', to: '/admin/cms' },
      { label: 'Banners', to: '/admin/cms/banners' },
      { label: 'Blogs & Comments', to: '/admin/cms/blogs' },
      { label: 'Testimonials', to: '/admin/cms/testimonials' },
      { label: 'Interfaces & Messages', to: '/admin/cms/interfaces' },
      { label: 'Legal & Headings', to: '/admin/cms/legal' },
    ],
  },
  {
    label: 'Users & Roles',
    to: '/admin/users',
    icon: Users,
    children: [
      { label: 'Staff Users', to: '/admin/users' },
      { label: 'Roles & Permissions', to: '/admin/users/roles' },
    ],
  },
  {
    label: 'Settings & Finance',
    to: '/admin/settings',
    icon: Settings,
    children: [
      { label: 'General Settings', to: '/admin/settings' },
      { label: 'Currencies', to: '/admin/settings/currencies' },
      { label: 'Payment Gateways', to: '/admin/settings/gateways' },
      { label: 'My Profile', to: '/admin/settings/profile' },
    ],
  },
];

export const BUSINESS_NAV: NavItem[] = [
  { label: 'Store Dashboard', to: '/business', icon: LayoutDashboard, moduleKey: 'dashboard' },
  { label: 'Sale Bill', to: '/business/pos', icon: ShoppingCart, moduleKey: 'sales' },
  {
    label: 'Sales List',
    to: '/business/sales',
    icon: Receipt,
    moduleKey: 'sales',
    children: [
      { label: 'Sales History', to: '/business/sales', moduleKey: 'sales' },
      { label: 'Sales Return', to: '/business/sale-returns', moduleKey: 'sale-returns' },
    ],
  },
  {
    label: 'Purchases',
    to: '/business/purchases',
    icon: ShoppingBag,
    moduleKey: 'purchases',
    children: [
      { label: 'Purchase Entry', to: '/business/purchases/new', moduleKey: 'purchases' },
      { label: 'Purchase Requests', to: '/business/purchases/requests', moduleKey: 'purchases' },
      { label: 'Purchase History', to: '/business/purchases', moduleKey: 'purchases' },
      { label: 'Purchase Returns', to: '/business/purchase-returns', moduleKey: 'purchase-returns' },
      { label: 'Near-Expiry Radar', to: '/business/purchases/near-expiry', moduleKey: 'purchases' },
    ],
  },
  {
    label: 'Products',
    to: '/business/catalog',
    icon: Package,
    moduleKey: 'products',
    children: [
      { label: 'Products', to: '/business/catalog', moduleKey: 'products' },
      { label: 'Expired Stock', to: '/business/catalog/expired', moduleKey: 'stocks' },
      { label: 'Attributes', to: '/business/catalog/attributes', moduleKey: 'products' },
      { label: 'Barcodes', to: '/business/catalog/barcodes', moduleKey: 'barcodes' },
      { label: 'Bulk Import', to: '/business/catalog/bulk', moduleKey: 'products' },
    ],
  },
  {
    label: 'Stock List',
    to: '/business/catalog/stocks',
    icon: Boxes,
    moduleKey: 'stocks',
    children: [
      { label: 'All Stock', to: '/business/catalog/stocks', moduleKey: 'stocks' },
      { label: 'Low Stock', to: '/business/catalog/low-stock', moduleKey: 'stocks' },
    ],
  },
  {
    label: 'Customers & Vendors',
    to: '/business/customers',
    icon: Users,
    moduleKey: 'parties',
    children: [
      { label: 'Customers', to: '/business/customers', moduleKey: 'parties' },
      { label: 'Vendors', to: '/business/suppliers', moduleKey: 'parties' },
      { label: 'Pending Settlements', to: '/business/parties/dues', moduleKey: 'dues' },
      { label: 'Refill Reminders', to: '/business/refills', moduleKey: 'parties' },
    ],
  },
  {
    label: 'Accounting',
    to: '/business/accounting',
    icon: Wallet,
    moduleKey: 'incomes',
    children: [
      { label: 'Incomes', to: '/business/accounting', moduleKey: 'incomes' },
      { label: 'Expenses', to: '/business/accounting/expenses', moduleKey: 'expenses' },
      { label: 'Categories', to: '/business/accounting/categories', moduleKey: 'incomes' },
      { label: 'Loss & Profit', to: '/business/accounting/loss-profit', moduleKey: 'incomes' },
      { label: 'Cash Shifts / Handover', to: '/business/shifts', moduleKey: 'incomes' },
    ],
  },
  {
    label: 'Reports',
    to: '/business/reports',
    icon: FileBarChart2,
    moduleKey: 'sale-reports',
    children: [
      { label: 'All Reports', to: '/business/reports', moduleKey: 'sale-reports' },
      { label: 'Pharmacy Audit Report', to: '/business/reports/audit', moduleKey: 'sale-reports' },
    ],
  },
  {
    label: 'Store Settings',
    to: '/business/settings',
    icon: Settings,
    moduleKey: 'settings',
    children: [
      { label: 'Store Info', to: '/business/settings', moduleKey: 'settings' },
      { label: 'Invoice & Fields', to: '/business/settings/invoice-product', moduleKey: 'settings' },
      { label: 'Payment Types', to: '/business/settings/payment-types', moduleKey: 'settings' },
      { label: 'Taxes', to: '/business/settings/taxes', moduleKey: 'settings' },
      { label: 'Staff & Permissions', to: '/business/settings/staff', moduleKey: 'settings' },
      { label: 'My Branches', to: '/business/settings/branches', moduleKey: 'settings' },
      { label: 'Plans & Billing', to: '/business/settings/subscriptions', moduleKey: 'settings' },
      { label: 'My Profile', to: '/business/settings/profile', moduleKey: 'settings' },
    ],
  },
];

export const HMS_NAV: NavItem[] = [
  {
    label: 'Hospital Dashboard',
    to: '/business/hms',
    icon: Activity,
    moduleKey: 'hms-dashboard',
    mode: 'hospital',
  },
  {
    label: 'Front Office',
    to: '/business/hms/patients',
    icon: UserCheck,
    mode: 'hospital',
    children: [
      { label: 'Register Patient', to: '/business/hms/patients', moduleKey: 'hms-patients', mode: 'hospital' },
      { label: 'Book Appointment', to: '/business/hms/appointments', moduleKey: 'hms-opd', mode: 'hospital' },
      { label: 'Visitor Passes', to: '/business/hms/visitors', moduleKey: 'hms-visitors', mode: 'hospital' },
      { label: 'Call & Complaint Log', to: '/business/hms/helpdesk', moduleKey: 'hms-helpdesk', mode: 'hospital' },
    ],
  },
  {
    label: 'Doctor Desk',
    to: '/business/hms/opd',
    icon: Stethoscope,
    mode: 'hospital',
    children: [
      { label: 'OPD Queue & Vitals', to: '/business/hms/opd', moduleKey: 'hms-opd', mode: 'hospital' },
      { label: 'e-Prescriptions', to: '/business/hms/prescriptions', moduleKey: 'hms-rx', mode: 'hospital' },
    ],
  },
  {
    label: 'Nursing & IPD',
    to: '/business/hms/ipd',
    icon: BedDouble,
    mode: 'hospital',
    children: [
      { label: 'IPD & Beds Board', to: '/business/hms/ipd', moduleKey: 'hms-ipd', mode: 'hospital' },
      { label: 'Ward Indents & Returns', to: '/business/hms/indents', moduleKey: 'hms-indents', mode: 'hospital' },
    ],
  },
  {
    label: 'Housekeeping',
    to: '/business/hms/housekeeping',
    icon: Sparkles,
    moduleKey: 'hms-housekeeping',
    mode: 'hospital',
  },
  {
    label: 'Diagnostics (Lab)',
    to: '/business/hms/lab',
    icon: FlaskConical,
    moduleKey: 'hms-lab',
    mode: 'hospital',
  },
  {
    label: 'Billing & TPA',
    to: '/business/hms/billing',
    icon: ClipboardList,
    mode: 'hospital',
    children: [
      { label: 'IPD Discharge Billing', to: '/business/hms/billing', moduleKey: 'hms-billing', mode: 'hospital' },
      { label: 'Insurance / TPA', to: '/business/hms/insurance', moduleKey: 'hms-insurance', mode: 'hospital' },
    ],
  },
  {
    label: 'Hospital Setup',
    to: '/business/hms/doctors',
    icon: Settings,
    moduleKey: 'hms-setup',
    mode: 'hospital',
    children: [
      { label: 'Doctors', to: '/business/hms/doctors', moduleKey: 'hms-setup', mode: 'hospital' },
      { label: 'Departments', to: '/business/hms/departments', moduleKey: 'hms-setup', mode: 'hospital' },
    ],
  },
];

interface AppShellProps {
  title: string;
  navItems: NavItem[];
  defaultCollapsed?: boolean;
  children: ReactNode;
}

export function AppShell({ title: _title, navItems, defaultCollapsed = false, children }: AppShellProps) {
  const navigate = useNavigate();
  const searchParams = useSearch({ strict: false }) as {
    year?: number;
    period?: string;
    date?: string;
  };
  const currentYear = new Date().getFullYear();
  const dashboardYear = Number(searchParams?.year) || currentYear;
  const dashboardPeriod = searchParams?.period || 'yearly';
  const dashboardDate = searchParams?.date || new Date().toISOString().slice(0, 10);
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, isAdmin, canAccessBusiness, canAccessWorkspace, logout, isLoggingOut } = useAuth();
  const isHospitalMode = user?.business?.app_mode === 'hospital';
  const canPharmacy = canAccessWorkspace('pharmacy');
  const canHms = canAccessWorkspace('hms');
  const showWorkspaceSwitcher = !isAdmin && isHospitalMode && canPharmacy && canHms;
  const activeWorkspace: 'pharmacy' | 'hms' = !isAdmin && isHospitalMode
    ? pathname.startsWith('/business/hms')
      ? 'hms'
      : !canPharmacy && canHms
      ? 'hms'
      : 'pharmacy'
    : 'pharmacy';

  const effectiveNavItems = !isAdmin && activeWorkspace === 'hms' ? HMS_NAV : navItems;

  const visibleNavItems = effectiveNavItems
    .map((item) => {
      if (item.mode === 'hospital' && !isHospitalMode) return null;
      const visibleChildren = item.children?.filter(
        (c) =>
          (c.mode !== 'hospital' || isHospitalMode) &&
          (!c.moduleKey || canAccessBusiness(c.moduleKey, 'read')),
      );
      if (item.children && item.children.length > 0) {
        if (!visibleChildren || visibleChildren.length === 0) return null;
        return { ...item, children: visibleChildren };
      }
      if (item.moduleKey && !canAccessBusiness(item.moduleKey, 'read')) return null;
      return item;
    })
    .filter((item): item is NavItem => item !== null);

  const firstAccessibleHmsRoute = () => {
    for (const item of HMS_NAV) {
      if (item.children?.length) {
        const hit = item.children.find((c) => !c.moduleKey || canAccessBusiness(c.moduleKey, 'read'));
        if (hit) return hit.to;
      } else if (!item.moduleKey || canAccessBusiness(item.moduleKey, 'read')) {
        return item.to;
      }
    }
    return '/business/hms';
  };

  const firstAccessiblePharmacyRoute = () => {
    for (const item of BUSINESS_NAV) {
      if (item.children?.length) {
        const hit = item.children.find((c) => !c.moduleKey || canAccessBusiness(c.moduleKey, 'read'));
        if (hit) return hit.to;
      } else if (!item.moduleKey || canAccessBusiness(item.moduleKey, 'read')) {
        return item.to;
      }
    }
    return '/business';
  };
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [notifOpen, setNotifOpen] = useState(false);
  const [branchOpen, setBranchOpen] = useState(false);
  const [switchingBranch, setSwitchingBranch] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isAdmin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'F2') {
        e.preventDefault();
        navigate({ to: '/business/pos' });
      } else if (e.key === 'F4') {
        e.preventDefault();
        navigate({ to: '/business/purchases/new' });
      } else if (e.key === 'F8') {
        e.preventDefault();
        navigate({ to: '/business' });
      } else if (e.key === '?' && !isInput) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShortcutsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAdmin, navigate]);

  useLayoutEffect(() => {
    try {
      const saved = sessionStorage.getItem('medstack:sidebar:scrollTop');
      if (saved && navRef.current) {
        navRef.current.scrollTop = Number(saved);
      }
    } catch {}
  }, [pathname]);

  const notifQuery = useQuery({
    queryKey: isAdmin ? adminKeys.notifications : bizKeys.notifications,
    queryFn: isAdmin ? fetchNotifications : fetchBusinessNotifications,
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  const lowStockQuery = useQuery({
    queryKey: [...bizKeys.products({ page: 1, search: '' }), 'low-stock-bell'],
    queryFn: () => fetchProducts({ page: 1, search: '' }),
    enabled: Boolean(user) && !isAdmin,
    staleTime: 60_000,
  });

  const lowStockItems = (lowStockQuery.data?.data ?? []).filter(
    (p) => Number(p.stocks_sum_product_stock ?? 0) <= Number(p.alert_qty ?? 5),
  );
  const lowStockCount = lowStockItems.length;

  const readAllMut = useMutation({
    mutationFn: isAdmin ? readAllNotifications : readAllBusinessNotifications,
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: isAdmin ? adminKeys.notifications : bizKeys.notifications,
      }),
  });

  const handleLogout = async () => {
    await logout();
    await navigate({ to: '/login' });
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className={`flex h-14 shrink-0 items-center border-b border-slate-200/80 dark:border-slate-800 ${!isMobile && collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
          {(isMobile || !collapsed) && <BrandLogo />}
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-all duration-200 hover:scale-105 hover:bg-slate-100 hover:text-slate-800 active:scale-95 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:inline-flex cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4 animate-[nudgeRight_1.2s_ease-in-out_infinite]" />
              ) : (
                <PanelLeftClose className="h-4 w-4 transition-transform duration-200" />
              )}
            </button>
          )}
        </div>

        {showWorkspaceSwitcher && (isMobile || !collapsed) && (
          <div className="shrink-0 border-b border-slate-200/80 px-3 py-2.5 dark:border-slate-800">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate({ to: firstAccessiblePharmacyRoute() });
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  activeWorkspace === 'pharmacy'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Pill className="h-3.5 w-3.5 shrink-0" />
                <span>Pharmacy</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate({ to: firstAccessibleHmsRoute() });
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  activeWorkspace === 'hms'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Hospital className="h-3.5 w-3.5 shrink-0" />
                <span>Hospital</span>
              </button>
            </div>
          </div>
        )}

        <nav
          ref={isMobile ? undefined : navRef}
          onScroll={(e) => {
            if (isMobile) return;
            try {
              sessionStorage.setItem(
                'medstack:sidebar:scrollTop',
                String(e.currentTarget.scrollTop),
              );
            } catch {}
          }}
          className={`flex-1 overflow-y-auto space-y-1 ${!isMobile && collapsed ? 'p-2' : 'p-3'}`}
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const visibleChildren = item.children?.filter(
              (c) =>
                (c.mode !== 'hospital' || isHospitalMode) &&
                (!c.moduleKey || canAccessBusiness(c.moduleKey, 'read')),
            );
            const hasChildren = Boolean(visibleChildren && visibleChildren.length > 0);
            const childActive = Boolean(
              visibleChildren?.some((c) => pathname === c.to),
            );
            const isActive =
              item.to === '/admin' || item.to === '/business' || item.to === '/business/hms' || hasChildren
                ? pathname === item.to || childActive
                : pathname.startsWith(item.to);
            const isOpen = openGroups[item.label] ?? childActive;

            if (hasChildren && (!collapsed || isMobile)) {
              return (
                <div key={item.label} className="space-y-1">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGroups((prev) => ({ ...prev, [item.label]: !isOpen }))
                    }
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'border border-teal-400 bg-slate-200/80 text-slate-900 dark:border-teal-600 dark:bg-slate-800 dark:text-slate-100'
                        : 'border border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="ml-6 space-y-1 border-l border-slate-200 pl-3 dark:border-slate-800">
                      {visibleChildren!.map((sub) => {
                        const subActive = pathname === sub.to;
                        return (
                          <Link
                            key={sub.to}
                            to={sub.to}
                            onClick={() => setMobileOpen(false)}
                            className={`block rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                              subActive
                                ? 'bg-teal-600 text-white font-semibold shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70'
                            }`}
                          >
                            {sub.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={`${item.to}-${item.label}`}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors ${
                  !isMobile && collapsed ? 'justify-center px-0' : 'justify-between px-3'
                } ${
                  isActive
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {(!collapsed || isMobile) && <span>{item.label}</span>}
                </span>
                {(!collapsed || isMobile) && item.badge && (
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );

  const unreadCount = notifQuery.data?.unread_count ?? 0;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950">
      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white shadow-2xl dark:bg-slate-900">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden shrink-0 border-r border-slate-200/80 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 lg:block ${
            collapsed ? 'w-16' : 'w-64'
          }`}
        >
          <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setMobileSearchOpen((o) => !o)}
                aria-label="Search modules"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 sm:hidden cursor-pointer"
              >
                <Search className="h-4 w-4" />
              </button>
              <div className="relative hidden sm:block sm:w-52 md:w-64 lg:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search modules, pages..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/15 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
                />
                {globalSearch.trim() && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setGlobalSearch('')} />
                    <div className="absolute left-0 top-11 z-50 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                      {(() => {
                        const q = globalSearch.toLowerCase().trim();
                        const results: { label: string; to: string; parent?: string }[] = [];
                        visibleNavItems.forEach((item) => {
                          if (item.label.toLowerCase().includes(q)) {
                            results.push({ label: item.label, to: item.to });
                          }
                          item.children?.forEach((c) => {
                            if ((!c.moduleKey || canAccessBusiness(c.moduleKey, 'read')) && c.label.toLowerCase().includes(q)) {
                              results.push({ label: c.label, to: c.to, parent: item.label });
                            }
                          });
                        });
                        if (results.length === 0) {
                          return <p className="px-3 py-2 text-xs text-slate-500">No matching pages</p>;
                        }
                        return results.map((r) => (
                          <Link
                            key={`${r.to}-${r.label}`}
                            to={r.to}
                            onClick={() => setGlobalSearch('')}
                            className="flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <span>{r.label}</span>
                            {r.parent && <span className="text-[10px] text-slate-400">{r.parent}</span>}
                          </Link>
                        ));
                      })()}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              {!isAdmin && (user?.branches_count ?? 0) >= 2 && (
                <div className="relative">
                  <button
                    type="button"
                    disabled={switchingBranch}
                    onClick={() => {
                      setBranchOpen((o) => !o);
                      setNotifOpen(false);
                      setProfileOpen(false);
                    }}
                    className="inline-flex h-9 max-w-[125px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:max-w-[200px] sm:gap-1.5 sm:px-2.5 cursor-pointer"
                    title="Switch Hospital / Store"
                  >
                    {user?.business?.app_mode === 'hospital' ? (
                      <Hospital className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                    ) : (
                      <Pill className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                    )}
                    <span className="truncate">{user?.business?.companyName || 'Select Branch'}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>

                  {branchOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setBranchOpen(false)} />
                      <div className="absolute right-0 top-11 z-50 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                        <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Switch Branch / Store
                        </p>
                        <div className="mt-1 max-h-60 space-y-1 overflow-y-auto">
                          {(user?.branches ?? []).map((br) => {
                            const active = br.id === user?.business_id;
                            return (
                              <button
                                key={br.id}
                                type="button"
                                disabled={active || switchingBranch}
                                onClick={async () => {
                                  setSwitchingBranch(true);
                                  setBranchOpen(false);
                                  try {
                                    await switchBranch(br.id);
                                    qc.clear();
                                    await qc.invalidateQueries({ queryKey: authKeys.me });
                                    await navigate({ to: br.app_mode === 'hospital' ? '/business/hms' : '/business' });
                                  } finally {
                                    setSwitchingBranch(false);
                                  }
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                                  active
                                    ? 'bg-teal-600 font-semibold text-white'
                                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  {br.app_mode === 'hospital' ? (
                                    <Hospital className="h-3.5 w-3.5 shrink-0" />
                                  ) : (
                                    <Pill className="h-3.5 w-3.5 shrink-0" />
                                  )}
                                  <span className="truncate">{br.companyName}</span>
                                </span>
                                <span className={`shrink-0 text-[10px] uppercase ${active ? 'text-teal-100' : 'text-slate-400'}`}>
                                  {br.app_mode === 'hospital' ? 'HMS' : 'Store'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {user?.role === 'shop-owner' && (
                          <Link
                            to="/business/settings/branches"
                            onClick={() => setBranchOpen(false)}
                            className="mt-1.5 block rounded-xl border-t border-slate-100 px-2.5 py-2 text-center text-xs font-semibold text-teal-600 hover:bg-teal-50 dark:border-slate-800 dark:text-teal-400 dark:hover:bg-teal-950/30"
                          >
                            + Manage / Add Branch
                          </Link>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
              {!isAdmin &&
                (pathname === '/business' ||
                  pathname === '/business/' ||
                  pathname === '/business/dashboard') && (
                <div className="hidden items-center gap-2 xl:flex">
                  <select
                    value={dashboardPeriod}
                    onChange={(e) => {
                      navigate({
                        to: pathname as never,
                        search: {
                          year: dashboardYear,
                          period: e.target.value,
                          date: dashboardDate,
                        } as never,
                      });
                    }}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                  >
                    <option value="daily">Day Wise</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="half_yearly">Half-Yearly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                  {dashboardPeriod === 'daily' ? (
                    <input
                      type="date"
                      value={dashboardDate}
                      onChange={(e) => {
                        navigate({
                          to: pathname as never,
                          search: {
                            year: dashboardYear,
                            period: dashboardPeriod,
                            date: e.target.value,
                          } as never,
                        });
                      }}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    />
                  ) : dashboardPeriod === 'yearly' ? (
                    <select
                      value={dashboardYear}
                      onChange={(e) => {
                        const nextYear = Number(e.target.value);
                        navigate({
                          to: pathname as never,
                          search: {
                            year: nextYear,
                            period: dashboardPeriod,
                            date: dashboardDate,
                          } as never,
                        });
                      }}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    >
                      {[currentYear, currentYear - 1].map((y) => (
                        <option key={y} value={y}>
                          Year {y}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <Link
                    to="/business/pos"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 transition-colors"
                  >
                    <DollarSign className="h-3.5 w-3.5" />
                    Open POS
                  </Link>
                </div>
              )}
              {user && (
                <>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((o) => !o)}
                    aria-label="Notifications"
                    className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                      lowStockCount > 0
                        ? 'border-amber-300 bg-amber-50/80 text-amber-700 hover:bg-amber-100/80 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Bell
                      className={`h-4 w-4 origin-top ${
                        lowStockCount > 0
                          ? 'animate-[bellShake_1.4s_ease-in-out_infinite] text-amber-600 dark:text-amber-400'
                          : ''
                      }`}
                    />
                    {lowStockCount > 0 && (
                      <span className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-amber-400/50 animate-ping" />
                    )}
                    {unreadCount + lowStockCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-xs">
                        {unreadCount + lowStockCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute top-12 right-0 z-40 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => readAllMut.mutate()}
                            className="text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400 cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 space-y-2 overflow-y-auto">
                        {lowStockCount > 0 && (
                          <Link
                            to="/business/catalog/low-stock"
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl border border-amber-200 bg-amber-50/90 p-2.5 text-xs text-amber-900 transition-colors hover:bg-amber-100/80 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-900/40"
                          >
                            <div className="flex items-center justify-between font-bold">
                              <span>Low Stock Alert ({lowStockCount})</span>
                              <span className="text-[10px] uppercase tracking-wide text-amber-700 dark:text-amber-400">
                                View →
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] opacity-85">
                              {lowStockItems
                                .slice(0, 3)
                                .map((p) => `${p.productName} (${Number(p.stocks_sum_product_stock ?? 0)})`)
                                .join(', ')}
                              {lowStockCount > 3 ? ` +${lowStockCount - 3} more` : ''}
                            </p>
                          </Link>
                        )}
                        {(notifQuery.data?.data ?? []).length === 0 && lowStockCount === 0 ? (
                          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                            No notifications yet.
                          </p>
                        ) : (
                          notifQuery.data?.data.map((n) => (
                            <div
                              key={n.id}
                              className={`rounded-xl p-2.5 text-xs ${
                                n.read_at
                                  ? 'bg-slate-50 text-slate-500 dark:bg-slate-950/50 dark:text-slate-400'
                                  : 'bg-teal-50/70 text-slate-800 dark:bg-teal-950/40 dark:text-slate-200'
                              }`}
                            >
                              <p className="font-medium">{n.data?.message || 'Notification'}</p>
                              <p className="mt-1 text-[10px] opacity-70">{n.created_at?.slice(0, 10)}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
              <ThemeToggle />
              {user && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen((o) => !o);
                      setNotifOpen(false);
                    }}
                    aria-label="Profile menu"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 cursor-pointer"
                  >
                    {user.name.slice(0, 2).toUpperCase()}
                  </button>

                  {profileOpen && (
                    <div className="absolute top-12 right-0 z-40 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                      <div className="mb-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white">
                            {user.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                              {user.name}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-teal-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                          <Shield className="h-3 w-3" />
                          {user.role}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <Link
                          to={isAdmin ? '/admin/settings/profile' : '/business/settings/profile'}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <User className="h-4 w-4 text-slate-400" />
                          Profile Settings
                        </Link>
                        <Link
                          to="/contact"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <HelpCircle className="h-4 w-4 text-slate-400" />
                          Help &amp; Support
                        </Link>
                        {!isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileOpen(false);
                              setShortcutsOpen(true);
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5">
                              <HelpCircle className="h-4 w-4 text-teal-500" />
                              Shortcuts
                            </span>
                            <kbd className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:border-slate-700">?</kbd>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isLoggingOut}
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <LogOut className="h-4 w-4" />
                          {isLoggingOut ? 'Signing out...' : 'Sign Out'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          {mobileSearchOpen && (
            <div className="border-b border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900 sm:hidden">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  autoFocus
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search modules, pages..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    setGlobalSearch('');
                    setMobileSearchOpen(false);
                  }}
                  aria-label="Close search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {globalSearch.trim() && (
                <div className="mt-2 max-h-60 space-y-0.5 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 dark:border-slate-700 dark:bg-slate-950">
                  {(() => {
                    const q = globalSearch.toLowerCase().trim();
                    const results: { label: string; to: string; parent?: string }[] = [];
                    visibleNavItems.forEach((item) => {
                      if (item.label.toLowerCase().includes(q)) {
                        results.push({ label: item.label, to: item.to });
                      }
                      item.children?.forEach((c) => {
                        if ((!c.moduleKey || canAccessBusiness(c.moduleKey, 'read')) && c.label.toLowerCase().includes(q)) {
                          results.push({ label: c.label, to: c.to, parent: item.label });
                        }
                      });
                    });
                    if (results.length === 0) {
                      return <p className="px-3 py-2 text-xs text-slate-500">No matching pages</p>;
                    }
                    return results.map((r) => (
                      <Link
                        key={`mob-${r.to}-${r.label}`}
                        to={r.to}
                        onClick={() => {
                          setGlobalSearch('');
                          setMobileSearchOpen(false);
                        }}
                        className="flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <span>{r.label}</span>
                        {r.parent && <span className="text-[10px] text-slate-400">{r.parent}</span>}
                      </Link>
                    ));
                  })()}
                </div>
              )}
            </div>
          )}

          <main className="flex-1 px-3 py-3 sm:px-6 sm:py-4 lg:px-8">{children}</main>
        </div>
      </div>

      {shortcutsOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs" onClick={() => setShortcutsOpen(false)}>
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Keyboard Shortcuts (Fast Counter)</h3>
              <button type="button" onClick={() => setShortcutsOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              {[
                { key: 'F2', desc: 'Open Sale Bill (POS)' },
                { key: 'F4', desc: 'Open Purchase Entry' },
                { key: 'F8', desc: 'Go to Store Dashboard' },
                { key: '?', desc: 'Toggle this shortcuts cheat-sheet' },
                { key: 'Esc', desc: 'Close modal / popup' },
              ].map((s) => (
                <div key={s.key} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                  <span className="text-slate-700 dark:text-slate-300">{s.desc}</span>
                  <kbd className="rounded-md border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
