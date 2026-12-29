import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Moon,
  Sun,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const GlassPanel: React.FC<{
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
}> = ({ children, className = '', elevated = false }) => (
  <div className={`${elevated ? 'glass-panel-elevated' : 'glass-panel'} rounded-2xl ${className}`}>
    {children}
  </div>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
    <div className="min-w-0">
      <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-50 leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">{subtitle}</p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
  </div>
);

export const ActionButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'secondary', size = 'md', className = '', ...props }) => {
  const sizeClass =
    size === 'sm' ? 'px-3 py-1.5 text-xs rounded-lg gap-1.5' : 'px-4 py-2 text-sm rounded-xl gap-2';
  const variantClass =
    variant === 'primary'
      ? 'bg-blue-500/90 hover:bg-blue-500 text-white border border-blue-400/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_20px_-8px_rgba(59,130,246,0.6)]'
      : variant === 'danger'
        ? 'bg-red-500/15 hover:bg-red-500/25 text-red-200 border border-red-400/25'
        : variant === 'ghost'
          ? 'bg-transparent hover:bg-white/[0.06] text-slate-300 hover:text-white border border-transparent'
          : 'bg-white/[0.05] hover:bg-white/[0.09] text-slate-100 border border-white/[0.1]';

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 active:scale-[0.98] ${sizeClass} ${variantClass} ${className}`}
    />
  );
};

/**
 * Unboxed semantic status label — color is always paired with explicit text,
 * avoiding heavy pill capsules on tables and cards.
 */
export const StatusLabel: React.FC<{ value: string; tone?: 'emerald' | 'amber' | 'red' | 'blue' | 'slate' }> = ({
  value,
  tone,
}) => {
  const { t } = useApp();
  const resolved =
    tone ??
    (/active|completed|verified|cleared|closed|resolved/i.test(value)
      ? 'emerald'
      : /pending|progress|review|acknowledged|clarification/i.test(value)
        ? 'amber'
        : /inactive|open|escalated|referred|discrepancy/i.test(value)
          ? 'red'
          : /reported|recorded/i.test(value)
            ? 'blue'
            : 'slate');

  const colorMap = {
    emerald: 'text-emerald-300',
    amber: 'text-amber-300',
    red: 'text-rose-300',
    blue: 'text-sky-300',
    slate: 'text-slate-300',
  };

  const barMap = {
    emerald: 'bg-emerald-400',
    amber: 'bg-amber-400',
    red: 'bg-rose-400',
    blue: 'bg-sky-400',
    slate: 'bg-slate-400',
  };

  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap ${colorMap[resolved]}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${barMap[resolved]}`} aria-hidden="true" />
      {t.statuses[value] ?? value}
    </span>
  );
};

export const LanguageToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { language, setLanguage } = useApp();
  return (
    <div
      role="group"
      aria-label="Language selection"
      className={`inline-flex items-center p-0.5 rounded-xl bg-white/[0.045] border border-white/[0.1] shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
          language === 'en'
            ? 'bg-white/[0.14] text-white'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('kn')}
        className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
          language === 'kn'
            ? 'bg-white/[0.14] text-white'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        ಕನ್ನಡ
      </button>
    </div>
  );
};

export const ThemeToggle: React.FC<{
  showLabels?: boolean;
  className?: string;
}> = ({ showLabels = false, className = '' }) => {
  const { theme, setTheme, t } = useApp();
  return (
    <div
      role="group"
      aria-label={t.common.theme}
      className={`inline-flex items-center p-0.5 rounded-xl bg-white/[0.045] border border-white/[0.1] shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-label={t.common.lightMode}
        title={t.common.lightMode}
        aria-pressed={theme === 'light'}
        className={`inline-flex items-center gap-1.5 ${
          showLabels ? 'px-2.5 py-1' : 'p-1.5'
        } text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
          theme === 'light'
            ? 'bg-white/[0.14] text-white'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <Sun className="w-3.5 h-3.5 shrink-0" />
        {showLabels && <span>{t.common.lightMode}</span>}
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-label={t.common.darkMode}
        title={t.common.darkMode}
        aria-pressed={theme === 'dark'}
        className={`inline-flex items-center gap-1.5 ${
          showLabels ? 'px-2.5 py-1' : 'p-1.5'
        } text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
          theme === 'dark'
            ? 'bg-white/[0.14] text-white'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <Moon className="w-3.5 h-3.5 shrink-0" />
        {showLabels && <span>{t.common.darkMode}</span>}
      </button>
    </div>
  );
};

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  detail?: string;
  onClick?: () => void;
  accent?: 'default' | 'emerald' | 'amber' | 'red';
}> = ({ label, value, detail, onClick, accent = 'default' }) => {
  const valueTone =
    accent === 'emerald'
      ? 'text-emerald-200'
      : accent === 'amber'
        ? 'text-amber-200'
        : accent === 'red'
          ? 'text-rose-200'
          : 'text-slate-50';

  const content = (
    <div className="flex flex-col h-full justify-between text-left">
      <span className="text-xs font-medium text-slate-400">{label}</span>
      <div className={`mt-2 text-[26px] font-semibold font-display tracking-tight tabular-nums leading-none ${valueTone}`}>
        {value}
      </div>
      {detail && <span className="mt-2.5 text-xs text-slate-500">{detail}</span>}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="glass-panel rounded-2xl p-4 sm:p-5 text-left transition-all duration-150 hover:bg-white/[0.06] hover:border-white/[0.14] cursor-pointer active:scale-[0.99] w-full"
      >
        {content}
      </button>
    );
  }
  return <div className="glass-panel rounded-2xl p-4 sm:p-5">{content}</div>;
};

export const Modal: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, size = 'lg', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const widthClass = size === 'xl' ? 'max-w-4xl' : size === 'lg' ? 'max-w-2xl' : 'max-w-md';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#03050a]/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`relative w-full ${widthClass} max-h-[90vh] flex flex-col glass-panel-elevated rounded-2xl overflow-hidden`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/[0.08] shrink-0">
              <div>
                <h2 className="text-lg font-semibold text-slate-50">{title}</h2>
                {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const DetailDrawer: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#03050a]/65 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-xl h-full glass-panel-elevated flex flex-col border-l border-white/[0.1]"
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/[0.08] shrink-0">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-slate-50 truncate">{title}</h2>
                {subtitle && <p className="mt-0.5 text-xs text-slate-400 font-mono">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}> = ({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, danger }) => (
  <Modal open={open} title={title} onClose={onCancel} size="md">
    <p className="text-sm text-slate-300 leading-relaxed">{message}</p>
    <div className="mt-6 flex items-center justify-end gap-2.5">
      <ActionButton variant="secondary" onClick={onCancel}>
        Cancel
      </ActionButton>
      <ActionButton variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
        {confirmLabel}
      </ActionButton>
    </div>
  </Modal>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
    <div className="w-11 h-11 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-slate-400 mb-4">
      {icon}
    </div>
    <h3 className="text-base font-medium text-slate-100">{title}</h3>
    <p className="mt-1.5 text-sm text-slate-400 max-w-md">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const PaginationBar: React.FC<{
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}> = ({ page, pageSize, totalItems, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-t border-white/[0.07] text-xs text-slate-400">
      <span className="tabular-nums">
        Showing {start}–{end} of {totalItems}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Previous page"
          className="p-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="px-2 tabular-nums text-slate-300">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="p-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const Field: React.FC<{
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, required, hint, children }) => (
  <label className="block space-y-1.5">
    <span className="text-xs font-medium text-slate-300">
      {label}
      {required && <span className="text-rose-400 ml-0.5">*</span>}
    </span>
    {children}
    {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
  </label>
);

export const SegmentedControl: React.FC<{
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}> = ({ options, value, onChange }) => (
  <div className="inline-flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
    {options.map((opt) => {
      const active = value === opt.value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`relative px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {active && (
            <motion.span
              layoutId={`seg-${options.map((o) => o.value).join('-')}`}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-lg bg-white/[0.11] border border-white/[0.1]"
            />
          )}
          <span className="relative z-10">{opt.label}</span>
        </button>
      );
    })}
  </div>
);

export const ToastHost: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.tone === 'success'
              ? CheckCircle2
              : t.tone === 'warning'
                ? AlertTriangle
                : t.tone === 'error'
                  ? AlertCircle
                  : Info;
          const iconTone =
            t.tone === 'success'
              ? 'text-emerald-400'
              : t.tone === 'warning'
                ? 'text-amber-400'
                : t.tone === 'error'
                  ? 'text-rose-400'
                  : 'text-sky-400';

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto glass-panel-elevated rounded-xl px-4 py-3 flex items-start gap-3"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconTone}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-100 leading-snug">{t.title}</p>
                {t.description && (
                  <p className="text-xs text-slate-400 mt-0.5 leading-snug">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-slate-500 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
