import { Moon, Pill, Sun } from 'lucide-react';
import { assetUrl } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';
import { useTheme } from '@/lib/theme';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const { general } = useSiteConfig();
  const logoSrc = assetUrl(general.frontend_logo || general.admin_logo);
  const title = general.title || 'Pharmacy';

  return (
    <div className="inline-flex items-center gap-2.5">
      {logoSrc && !compact ? (
        <img src={logoSrc} alt={title} className="h-8 max-w-[150px] object-contain" />
      ) : (
        <>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-600/25">
            <Pill className="h-5 w-5" />
          </div>
          {!compact && (
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
                {title}
              </span>
              {general.admin_footer_link_text && (
                <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-400">
                  {general.admin_footer_link_text}
                </span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle color theme"
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
