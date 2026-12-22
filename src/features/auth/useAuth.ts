import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clearAuthToken, getAuthToken, setAuthToken } from '@/lib/api';
import type { AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';
import {
  fetchBusinessCategories,
  fetchMeApi,
  forgotPasswordApi,
  loginApi,
  logoutApi,
  registerApi,
  resendOtpApi,
  resetPasswordApi,
  verifyOtpApi,
  verifyResetCodeApi,
} from './api';

export const authKeys = {
  me: ['auth', 'me'] as const,
  categories: ['auth', 'business-categories'] as const,
};

export function useMeQuery() {
  const hasToken = Boolean(getAuthToken());

  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMeApi,
    enabled: hasToken,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

const PHARMACY_KEYS = [
  'dashboard',
  'sales',
  'sale-returns',
  'purchases',
  'purchase-returns',
  'products',
  'stocks',
  'barcodes',
  'parties',
  'dues',
  'incomes',
  'expenses',
  'sale-reports',
  'settings',
];

const HMS_KEYS = [
  'hms-dashboard',
  'hms-patients',
  'hms-visitors',
  'hms-helpdesk',
  'hms-opd',
  'hms-rx',
  'hms-ipd',
  'hms-indents',
  'hms-housekeeping',
  'hms-lab',
  'hms-billing',
  'hms-insurance',
  'hms-setup',
];

export function resolveBusinessHome(user: AuthUser): string {
  if (user.is_admin) return '/admin';
  const isHospital = user.business?.app_mode === 'hospital';
  if (user.role === 'shop-owner' || !user.visibility) return '/business';

  const can = (k: string) =>
    (user.visibility?.[k] as Record<string, string> | undefined)?.read === '1';

  if (isHospital) {
    if (can('hms-dashboard')) return '/business/hms';
    if (user.hms_doctor_id && can('hms-opd')) return '/business/hms/opd';
    if (can('hms-patients') && !can('sales')) return '/business/hms/patients';
    if (can('hms-opd') && !can('sales')) return '/business/hms/opd';
    if (can('hms-rx') && !can('sales')) return '/business/hms/prescriptions';
    if (can('hms-ipd')) return '/business/hms/ipd';
    if (can('hms-housekeeping')) return '/business/hms/housekeeping';
    if (can('hms-lab')) return '/business/hms/lab';
    if (can('hms-billing')) return '/business/hms/billing';
    if (can('hms-indents') && !can('sales')) return '/business/hms/indents';
  }
  if (can('dashboard')) return '/business';
  if (can('sales')) return '/business/pos';
  return '/business';
}

export function useAuth() {
  const queryClient = useQueryClient();
  const meQuery = useMeQuery();
  const user: AuthUser | null = meQuery.data ?? null;

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    if (user.role === 'superadmin') return true;
    return user.permissions.includes(permission);
  };

  const canAccessBusiness = (moduleKey: string, action = 'read'): boolean => {
    if (!user) return false;
    if (user.role === 'shop-owner' || user.is_admin) return true;
    if (!user.visibility) return true;
    const mod = user.visibility[moduleKey] as Record<string, string> | undefined;
    if (!mod) return false;
    return mod[action] === '1';
  };

  const canAccessWorkspace = (workspace: 'pharmacy' | 'hms'): boolean => {
    if (!user) return false;
    const isHospital = user.business?.app_mode === 'hospital';
    if (workspace === 'hms' && !isHospital) return false;
    if (user.role === 'shop-owner' || user.is_admin || !user.visibility) return true;
    const keys = workspace === 'hms' ? HMS_KEYS : PHARMACY_KEYS;
    return keys.some((k) => canAccessBusiness(k, 'read'));
  };

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await logoutApi();
      } finally {
        clearAuthToken();
      }
    },
    onSettled: () => {
      clearAuthToken();
      queryClient.removeQueries({ queryKey: authKeys.me });
    },
  });

  return {
    user,
    isLoading: Boolean(getAuthToken()) && meQuery.isLoading,
    isAuthenticated: Boolean(user),
    isAdmin: Boolean(user?.is_admin),
    hasPermission,
    canAccessBusiness,
    canAccessWorkspace,
    logout: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
  };
}

export function useBusinessCategories() {
  return useQuery({
    queryKey: authKeys.categories,
    queryFn: fetchBusinessCategories,
    staleTime: 15 * 60 * 1000,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) => loginApi(payload),
    onSuccess: (data) => {
      if ('token' in data) {
        setAuthToken(data.token);
        queryClient.setQueryData(authKeys.me, data.user);
      }
    },
  });
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: (payload: RegisterPayload) => registerApi(payload),
  });
}

export function useVerifyOtpMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: verifyOtpApi,
    onSuccess: (data) => {
      setAuthToken(data.token);
      queryClient.setQueryData(authKeys.me, data.user);
    },
  });
}

export function useResendOtpMutation() {
  return useMutation({
    mutationFn: resendOtpApi,
  });
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: forgotPasswordApi,
  });
}

export function useVerifyResetCodeMutation() {
  return useMutation({
    mutationFn: verifyResetCodeApi,
  });
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: resetPasswordApi,
  });
}
