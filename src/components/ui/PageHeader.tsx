import type { ReactNode } from 'react';

export function PageHeader({
  title,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="z-[25] -mx-3 -mt-3 mb-4 flex flex-col gap-2 border-b border-slate-200 bg-white bg-gradient-to-r from-teal-50 via-emerald-50 to-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900 dark:from-teal-950 dark:via-slate-900 dark:to-slate-900 sm:sticky sm:top-14 sm:-mx-6 sm:-mt-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-3 lg:-mx-8 lg:px-8">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
          {title}
        </h2>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 [&_a]:h-8 [&_a]:text-xs [&_button]:h-8 [&_button]:text-xs">
          {actions}
        </div>
      )}
    </div>
  );
}
