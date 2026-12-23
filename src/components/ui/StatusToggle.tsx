interface StatusToggleProps {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label?: string;
  activeText?: string;
  inactiveText?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

export function StatusToggle({
  checked,
  onChange,
  disabled = false,
  label,
  activeText = 'Active',
  inactiveText = 'Inactive',
  showLabel = false,
  size = 'sm',
}: StatusToggleProps) {
  const trackCls = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
  const knobCls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-[18px] w-[18px]';
  const translateCls =
    size === 'sm'
      ? checked
        ? 'translate-x-[18px]'
        : 'translate-x-[3px]'
      : checked
        ? 'translate-x-[22px]'
        : 'translate-x-[3px]';

  const statusText = checked ? activeText : inactiveText;
  const ariaLabel = label ? `${label}: ${statusText}` : statusText;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      title={`${statusText} — click to switch to ${checked ? inactiveText : activeText}`}
      disabled={disabled}
      onClick={onChange}
      className={`group inline-flex items-center gap-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/60 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${
        disabled ? '' : 'cursor-pointer'
      }`}
    >
      <span
        className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ${trackCls} ${
          checked
            ? 'bg-emerald-500 group-hover:bg-emerald-600'
            : 'bg-slate-300 group-hover:bg-slate-400 dark:bg-slate-700 dark:group-hover:bg-slate-600'
        }`}
      >
        <span
          className={`inline-block rounded-full bg-white shadow-sm transition-transform duration-200 ${knobCls} ${translateCls}`}
        />
      </span>
      {showLabel && (
        <span
          className={`text-xs font-medium ${
            checked
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {label ?? statusText}
        </span>
      )}
    </button>
  );
}
