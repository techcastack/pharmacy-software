import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

interface AlertProps {
  variant?: 'error' | 'success' | 'info';
  children: ReactNode;
  className?: string;
  durationMs?: number;
  onClose?: () => void;
}

const styles = {
  error: {
    box: 'fixed right-5 top-16 z-[100] overflow-hidden border-rose-500 bg-rose-600 text-white shadow-xl',
    bar: 'bg-white/75',
    Icon: AlertCircle,
  },
  success: {
    box: 'fixed right-5 top-16 z-[100] overflow-hidden border-emerald-500 bg-emerald-600 text-white shadow-xl',
    bar: 'bg-white/75',
    Icon: CheckCircle2,
  },
  info: {
    box: 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-200',
    bar: '',
    Icon: Info,
  },
};

export function Alert({
  variant = 'info',
  children,
  className = '',
  durationMs = 3500,
  onClose,
}: AlertProps) {
  const isToast = variant === 'success' || variant === 'error';
  const [dismissed, setDismissed] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const msgKey =
    typeof children === 'string' || typeof children === 'number'
      ? `${variant}:${children}`
      : `${variant}:node`;

  useEffect(() => {
    setDismissed(false);
    if (!isToast) return;
    const timer = window.setTimeout(() => {
      setDismissed(true);
      onCloseRef.current?.();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [msgKey, isToast, durationMs]);

  if (dismissed) return null;
  const { box, bar, Icon } = styles[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium transition-all duration-300 ${box} ${className}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <div className="leading-snug">{children}</div>
      {isToast && (
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            onCloseRef.current?.();
          }}
          className="ml-2 rounded p-0.5 text-white/80 hover:text-white cursor-pointer"
          aria-label="Close notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      {isToast && (
        <span
          key={msgKey}
          style={{
            animation: `toastProgress ${durationMs}ms linear forwards`,
          }}
          className={`absolute bottom-0 left-0 h-1 ${bar}`}
        />
      )}
    </div>
  );
}
