import { useQuery } from '@tanstack/react-query';
import { api } from './api';

export interface SiteCurrency {
  id: number;
  name: string;
  code: string;
  symbol: string | null;
  position: 'left' | 'right' | string | null;
  rate: number;
}

export interface SiteConfigResponse {
  general: {
    title?: string;
    copy_right?: string;
    admin_footer_text?: string;
    admin_footer_link_text?: string;
    admin_footer_link?: string;
    favicon?: string;
    admin_logo?: string;
    frontend_logo?: string;
    [key: string]: unknown;
  };
  default_currency: SiteCurrency | null;
  headings: Record<string, string | string[] | null>;
}

export const siteConfigKeys = {
  all: ['site', 'config'] as const,
};

export async function fetchSiteConfig(): Promise<SiteConfigResponse> {
  const { data } = await api.get<SiteConfigResponse>('/spa/site-config');
  return data;
}

export function useSiteConfig() {
  const query = useQuery({
    queryKey: siteConfigKeys.all,
    queryFn: fetchSiteConfig,
    staleTime: 5 * 60 * 1000,
  });

  const currency = query.data?.default_currency ?? null;
  const general = query.data?.general ?? {};
  const headings = query.data?.headings ?? {};

  return {
    ...query,
    general,
    currency,
    headings,
    money: (amount: number | string | null | undefined, decimals = 2) =>
      formatMoney(amount, currency, decimals),
  };
}

export function formatMoney(
  amount: number | string | null | undefined,
  currency: SiteCurrency | null | undefined,
  decimals = 2,
): string {
  const num = Number(amount ?? 0);
  const formatted = Number.isFinite(num)
    ? num.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : '0.00';

  const sym = currency?.symbol ?? '';
  if (!sym) return formatted;
  return currency?.position === 'right' ? `${formatted}${sym}` : `${sym}${formatted}`;
}
