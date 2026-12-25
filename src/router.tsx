import { Suspense } from 'react';
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  redirect,
} from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import { RouteError, RoutePending } from '@/components/ui/PageLoader';
import { fetchMeApi } from '@/features/auth/api';
import { authKeys, resolveBusinessHome } from '@/features/auth/useAuth';
import { getAuthToken } from '@/lib/api';
import type { AuthUser } from '@/types/auth';

export interface RouterContext {
  queryClient: QueryClient;
}

async function resolveCurrentUser(queryClient: QueryClient): Promise<AuthUser | null> {
  if (!getAuthToken()) return null;
  try {
    return await queryClient.ensureQueryData({
      queryKey: authKeys.me,
      queryFn: fetchMeApi,
      staleTime: 5 * 60 * 1000,
    });
  } catch {
    return null;
  }
}

async function requireAdmin(queryClient: QueryClient) {
  const user = await resolveCurrentUser(queryClient);
  if (!user) throw redirect({ to: '/login' });
  if (!user.is_admin) throw redirect({ to: '/business' });
}

async function requireBusiness(queryClient: QueryClient) {
  const user = await resolveCurrentUser(queryClient);
  if (!user) throw redirect({ to: '/login' });
  if (user.is_admin) throw redirect({ to: '/admin' });
  return user;
}

async function requireGuest(queryClient: QueryClient) {
  const user = await resolveCurrentUser(queryClient);
  if (user) throw redirect({ to: resolveBusinessHome(user) });
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <Suspense fallback={<RoutePending />}>
      <Outlet />
    </Suspense>
  ),
  pendingComponent: RoutePending,
  errorComponent: RouteError,
});

// Public Landing Routes (Module 2) — Code-split with lazyRouteComponent
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: lazyRouteComponent(() => import('@/features/landing/pages/LandingHomePage'), 'LandingHomePage'),
});

const blogsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/blogs',
  component: lazyRouteComponent(() => import('@/features/landing/pages/BlogsPage'), 'BlogsPage'),
});

const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/about',
  component: lazyRouteComponent(() => import('@/features/landing/pages/AboutPage'), 'AboutPage'),
});

const blogDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/blogs/$slug',
  component: lazyRouteComponent(() => import('@/features/landing/pages/BlogDetailPage'), 'BlogDetailPage'),
});

const contactRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/contact',
  component: lazyRouteComponent(() => import('@/features/landing/pages/ContactPage'), 'ContactPage'),
});

const LegalTermsLazy = lazyRouteComponent(() => import('@/features/landing/pages/LegalPage'), 'LegalPage');

const termsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/terms',
  component: () => <LegalTermsLazy type="terms" />,
});

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/privacy',
  component: () => <LegalTermsLazy type="privacy" />,
});

// Laravel-style Landing route aliases for zero-404 parity
const plansAliasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/plans',
  beforeLoad: () => {
    throw redirect({ to: '/', hash: 'pricing' });
  },
});

const aboutUsAliasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/about-us',
  beforeLoad: () => {
    throw redirect({ to: '/about' });
  },
});

const contactUsAliasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/contact-us',
  beforeLoad: () => {
    throw redirect({ to: '/contact' });
  },
});

const termsConditionsAliasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/terms-conditions',
  beforeLoad: () => {
    throw redirect({ to: '/terms' });
  },
});

const privacyPolicyAliasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/privacy-policy',
  beforeLoad: () => {
    throw redirect({ to: '/privacy' });
  },
});

// Auth Routes (Module 0)
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: ({ context }) => requireGuest(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/auth/LoginPage'), 'LoginPage'),
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/register',
  beforeLoad: ({ context }) => requireGuest(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/auth/RegisterPage'), 'RegisterPage'),
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  beforeLoad: ({ context }) => requireGuest(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/auth/ForgotPasswordPage'), 'ForgotPasswordPage'),
});

// Admin Routes (Module 1 + Module 2 CMS)
const adminDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/admin/pages/AdminDashboardPage'), 'AdminDashboardPage'),
});

const UsersRolesLazy = lazyRouteComponent(() => import('@/features/admin/pages/UsersRolesPage'), 'UsersRolesPage');

const adminUsersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/users',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <UsersRolesLazy initialTab="users" />,
});

const adminRolesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/users/roles',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <UsersRolesLazy initialTab="roles" />,
});

const adminBusinessesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/businesses',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/admin/pages/BusinessesPage'), 'BusinessesPage'),
});

const adminCategoriesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/categories',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/admin/pages/CategoriesPage'), 'CategoriesPage'),
});

const adminPlansRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/plans',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/admin/pages/PlansPage'), 'PlansPage'),
});

const adminSubscriptionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/subscriptions',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/admin/pages/SubscriptionsPage'), 'SubscriptionsPage'),
});

const CmsManagerLazy = lazyRouteComponent(() => import('@/features/cms/pages/CmsManagerPage'), 'CmsManagerPage');

const adminCmsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/cms',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <CmsManagerLazy initialTab="features" />,
});

const adminCmsBannersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/cms/banners',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <CmsManagerLazy initialTab="banners" />,
});

const adminCmsBlogsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/cms/blogs',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <CmsManagerLazy initialTab="blogs" />,
});

const adminCmsTestimonialsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/cms/testimonials',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <CmsManagerLazy initialTab="testimonials" />,
});

const adminCmsInterfacesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/cms/interfaces',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <CmsManagerLazy initialTab="interfaces" />,
});

const adminCmsLegalRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/cms/legal',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <CmsManagerLazy initialTab="legal" />,
});

const SettingsFinanceLazy = lazyRouteComponent(() => import('@/features/admin/pages/SettingsFinancePage'), 'SettingsFinancePage');

const adminSettingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/settings',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <SettingsFinanceLazy initialTab="general" />,
});

const adminSettingsCurrenciesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/settings/currencies',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <SettingsFinanceLazy initialTab="currencies" />,
});

const adminSettingsGatewaysRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/settings/gateways',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <SettingsFinanceLazy initialTab="gateways" />,
});

const adminSettingsProfileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/settings/profile',
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => <SettingsFinanceLazy initialTab="profile" />,
});

// Business Routes (Module 3)
const businessDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business',
  beforeLoad: async ({ context }) => {
    const user = await requireBusiness(context.queryClient);
    const home = resolveBusinessHome(user);
    if (home !== '/business') {
      throw redirect({ to: home });
    }
  },
  component: lazyRouteComponent(() => import('@/features/business/pages/BusinessDashboardPage'), 'BusinessDashboardPage'),
});

const hmsDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/hms/pages/HmsDashboardPage'), 'HmsDashboardPage'),
});

const hmsHousekeepingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/housekeeping',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/hms/pages/HmsHousekeepingPage'), 'HmsHousekeepingPage'),
});

const hmsVisitorsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/visitors',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/hms/pages/HmsVisitorPassesPage'), 'HmsVisitorPassesPage'),
});

const hmsHelpdeskRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/helpdesk',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/hms/pages/HmsHelpdeskLogsPage'), 'HmsHelpdeskLogsPage'),
});

const HmsCoreLazy = lazyRouteComponent(() => import('@/features/hms/pages/HmsCorePage'), 'HmsCorePage');

const hmsPatientsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/patients',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsCoreLazy initialTab="patients" />,
});

const hmsDoctorsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/doctors',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsCoreLazy initialTab="doctors" />,
});

const hmsDepartmentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/departments',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsCoreLazy initialTab="departments" />,
});

const hmsAppointmentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/appointments',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/hms/pages/HmsAppointmentsPage'), 'HmsAppointmentsPage'),
});

const HmsOpdLazy = lazyRouteComponent(() => import('@/features/hms/pages/HmsOpdPage'), 'HmsOpdPage');

const hmsOpdRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/opd',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsOpdLazy initialTab="appointments" />,
});

const hmsPrescriptionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/prescriptions',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsOpdLazy initialTab="prescriptions" />,
});

const HmsIpdLazy = lazyRouteComponent(() => import('@/features/hms/pages/HmsIpdPage'), 'HmsIpdPage');

const hmsIpdRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/ipd',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsIpdLazy initialTab="board" />,
});

const hmsAdmissionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/admissions',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsIpdLazy initialTab="admissions" />,
});

const hmsIndentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/indents',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/hms/pages/HmsIndentsPage'), 'HmsIndentsPage'),
});

const HmsLabBillingLazy = lazyRouteComponent(() => import('@/features/hms/pages/HmsLabBillingPage'), 'HmsLabBillingPage');

const hmsLabRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/lab',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsLabBillingLazy initialTab="lab" />,
});

const hmsBillingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/billing',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsLabBillingLazy initialTab="billing" />,
});

const hmsInsuranceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/hms/insurance',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <HmsLabBillingLazy initialTab="insurance" />,
});

const PosSalesLazy = lazyRouteComponent(() => import('@/features/business/pages/PosSalesPage'), 'PosSalesPage');

const businessPosRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/pos',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PosSalesLazy initialTab="pos" />,
});

const businessSalesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/sales',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PosSalesLazy initialTab="sales" />,
});

const businessSaleReturnsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/sale-returns',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PosSalesLazy initialTab="returns" />,
});

const CatalogLazy = lazyRouteComponent(() => import('@/features/business/pages/CatalogPage'), 'CatalogPage');

const businessCatalogRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/catalog',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <CatalogLazy initialTab="products" />,
});

const businessCatalogStocksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/catalog/stocks',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <CatalogLazy initialTab="stocks" />,
});

const businessCatalogLowStockRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/catalog/low-stock',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <CatalogLazy initialTab="low-stock" />,
});

const businessCatalogExpiredRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/catalog/expired',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <CatalogLazy initialTab="expired" />,
});

const businessCatalogAttributesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/catalog/attributes',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <CatalogLazy initialTab="attributes" />,
});

const businessCatalogBarcodesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/catalog/barcodes',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <CatalogLazy initialTab="barcodes" />,
});

const businessCatalogBulkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/catalog/bulk',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <CatalogLazy initialTab="bulk" />,
});

const PurchasesLazy = lazyRouteComponent(() => import('@/features/business/pages/PurchasesPage'), 'PurchasesPage');

const businessPurchasesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/purchases',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PurchasesLazy initialTab="list" />,
});

const businessPurchaseRequestsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/purchases/requests',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PurchasesLazy initialTab="requests" />,
});

const businessPurchasesNewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/purchases/new',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PurchasesLazy initialTab="new" />,
});

const businessPurchaseReturnsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/purchase-returns',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PurchasesLazy initialTab="returns" />,
});

const businessNearExpiryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/purchases/near-expiry',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PurchasesLazy initialTab="near-expiry" />,
});

const PartiesDuesLazy = lazyRouteComponent(() => import('@/features/business/pages/PartiesDuesPage'), 'PartiesDuesPage');

const businessPartiesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/parties',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PartiesDuesLazy initialTab="parties" />,
});

const businessCustomersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/customers',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PartiesDuesLazy initialTab="customers" />,
});

const businessSuppliersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/suppliers',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PartiesDuesLazy initialTab="suppliers" />,
});

const businessDuesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/parties/dues',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <PartiesDuesLazy initialTab="dues" />,
});

const businessRefillsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/refills',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/business/pages/RefillRemindersPage'), 'RefillRemindersPage'),
});

const AccountingLazy = lazyRouteComponent(() => import('@/features/business/pages/AccountingPage'), 'AccountingPage');

const businessAccountingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/accounting',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <AccountingLazy initialTab="incomes" />,
});

const businessExpensesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/accounting/expenses',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <AccountingLazy initialTab="expenses" />,
});

const businessAccCategoriesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/accounting/categories',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <AccountingLazy initialTab="categories" />,
});

const businessLossProfitRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/accounting/loss-profit',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <AccountingLazy initialTab="loss-profit" />,
});

const businessShiftsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/shifts',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(
    () => import('@/features/business/pages/ShiftHandoverPage'),
    'ShiftHandoverPage',
  ),
});

const businessReportsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/reports',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/business/pages/ReportsPage'), 'ReportsPage'),
});

const businessAuditReportRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/reports/audit',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(
    () => import('@/features/business/pages/PharmacyAuditReportPage'),
    'PharmacyAuditReportPage',
  ),
});

const StoreSettingsLazy = lazyRouteComponent(() => import('@/features/business/pages/StoreSettingsPage'), 'StoreSettingsPage');

const businessSettingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/settings',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <StoreSettingsLazy initialTab="general" />,
});

const businessSettingsInvoiceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/settings/invoice-product',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <StoreSettingsLazy initialTab="invoice-product" />,
});

const businessSettingsPaymentTypesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/settings/payment-types',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <StoreSettingsLazy initialTab="payment-types" />,
});

const businessSettingsTaxesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/settings/taxes',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <StoreSettingsLazy initialTab="taxes" />,
});

const businessSettingsStaffRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/settings/staff',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <StoreSettingsLazy initialTab="staff" />,
});

const businessSettingsBranchesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/settings/branches',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: lazyRouteComponent(() => import('@/features/business/pages/BranchesPage'), 'BranchesPage'),
});

const businessSettingsSubscriptionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/settings/subscriptions',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <StoreSettingsLazy initialTab="subscriptions" />,
});

const businessSettingsProfileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/business/settings/profile',
  beforeLoad: ({ context }) => requireBusiness(context.queryClient),
  component: () => <StoreSettingsLazy initialTab="profile" />,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  aboutRoute,
  aboutUsAliasRoute,
  plansAliasRoute,
  blogsRoute,
  blogDetailRoute,
  contactRoute,
  contactUsAliasRoute,
  termsRoute,
  termsConditionsAliasRoute,
  privacyRoute,
  privacyPolicyAliasRoute,
  loginRoute,
  registerRoute,
  forgotPasswordRoute,
  adminDashboardRoute,
  adminUsersRoute,
  adminRolesRoute,
  adminBusinessesRoute,
  adminCategoriesRoute,
  adminPlansRoute,
  adminSubscriptionsRoute,
  adminCmsRoute,
  adminCmsBannersRoute,
  adminCmsBlogsRoute,
  adminCmsTestimonialsRoute,
  adminCmsInterfacesRoute,
  adminCmsLegalRoute,
  adminSettingsRoute,
  adminSettingsCurrenciesRoute,
  adminSettingsGatewaysRoute,
  adminSettingsProfileRoute,
  businessDashboardRoute,
  hmsDashboardRoute,
  hmsHousekeepingRoute,
  hmsVisitorsRoute,
  hmsHelpdeskRoute,
  hmsAppointmentsRoute,
  hmsPatientsRoute,
  hmsDoctorsRoute,
  hmsDepartmentsRoute,
  hmsOpdRoute,
  hmsPrescriptionsRoute,
  hmsIpdRoute,
  hmsAdmissionsRoute,
  hmsIndentsRoute,
  hmsLabRoute,
  hmsBillingRoute,
  hmsInsuranceRoute,
  businessPosRoute,
  businessSalesRoute,
  businessSaleReturnsRoute,
  businessCatalogRoute,
  businessCatalogStocksRoute,
  businessCatalogLowStockRoute,
  businessCatalogExpiredRoute,
  businessCatalogAttributesRoute,
  businessCatalogBarcodesRoute,
  businessCatalogBulkRoute,
  businessPurchasesRoute,
  businessPurchaseRequestsRoute,
  businessPurchasesNewRoute,
  businessPurchaseReturnsRoute,
  businessNearExpiryRoute,
  businessPartiesRoute,
  businessCustomersRoute,
  businessSuppliersRoute,
  businessDuesRoute,
  businessRefillsRoute,
  businessAccountingRoute,
  businessExpensesRoute,
  businessAccCategoriesRoute,
  businessLossProfitRoute,
  businessShiftsRoute,
  businessReportsRoute,
  businessAuditReportRoute,
  businessSettingsRoute,
  businessSettingsInvoiceRoute,
  businessSettingsPaymentTypesRoute,
  businessSettingsTaxesRoute,
  businessSettingsStaffRoute,
  businessSettingsBranchesRoute,
  businessSettingsSubscriptionsRoute,
  businessSettingsProfileRoute,
]);

export function createAppRouter(queryClient: QueryClient) {
  return createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPendingComponent: RoutePending,
    defaultPendingMs: 0,
    defaultPendingMinMs: 120,
    defaultErrorComponent: RouteError,
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
