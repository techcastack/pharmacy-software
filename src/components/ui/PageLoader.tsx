import { AlertTriangle, RefreshCw } from 'lucide-react';

export function RoutePending() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-teal-600 dark:border-slate-800 dark:border-t-teal-400" />
        <p className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
          Loading...
        </p>
      </div>
    </div>
  );
}

export function RouteError({ error, reset }: { error: unknown; reset?: () => void }) {
  const msg = error instanceof Error ? error.message : 'Something went wrong loading this page.';
  const isChunkError =
    /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(
      msg,
    );

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {isChunkError ? 'App updated — please reload' : 'Unable to load page'}
        </h2>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {isChunkError
            ? 'A newer version of the app was just deployed. Reload to continue cleanly.'
            : msg}
        </p>
        <div className="mt-5 flex items-center justify-center gap-2">
          {reset && !isChunkError && (
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Try Again
            </button>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload Page
          </button>
        </div>
      </div>
    </div>
  );
}
