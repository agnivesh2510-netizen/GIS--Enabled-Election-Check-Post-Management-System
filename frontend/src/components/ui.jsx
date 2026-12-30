import { useEffect } from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Loader2, X } from 'lucide-react'
import { getLang, t } from '../i18n'

export function GlassPanel({ children, className = '', elevated = false }) {
  return <div className={`${elevated ? 'glass-panel-elevated' : 'glass-panel'} rounded-2xl ${className}`}>{children}</div>
}

export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-50 sm:text-[28px]">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">{subtitle}</p> : null}
        {children}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div> : null}
    </div>
  )
}

export function Card({ title, subtitle, actions, children, className = '', bodyClassName = '' }) {
  return (
    <section className={`glass-panel rounded-2xl ${className}`}>
      {title || actions ? (
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-100">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={bodyClassName || 'p-5'}>{children}</div>
    </section>
  )
}

const STATUS_TONES = {
  emerald: ['text-emerald-300', 'bg-emerald-400'],
  amber: ['text-amber-300', 'bg-amber-400'],
  red: ['text-rose-300', 'bg-rose-400'],
  blue: ['text-sky-300', 'bg-sky-400'],
  slate: ['text-slate-300', 'bg-slate-400'],
}

const TONE_ALIASES = { green: 'emerald', ok: 'emerald', warn: 'amber', bad: 'red', danger: 'red', violet: 'blue', default: 'slate' }

export function statusTone(value) {
  const v = String(value || '').toUpperCase()
  if (['ACTIVE', 'VERIFIED', 'APPROVED', 'COMPLETED', 'RESOLVED', 'CLOSED', 'YES', 'RELEASED'].includes(v)) return 'emerald'
  if (['INACTIVE', 'REJECTED', 'EXPIRED', 'CRITICAL', 'HIGH', 'CANCELLED', 'DETAINED'].includes(v)) return 'red'
  if (['MAINTENANCE', 'PENDING', 'PENDING_REVIEW', 'MEDIUM', 'SEASONAL', 'UNDER_REVIEW', 'REFERRED'].includes(v)) return 'amber'
  if (['IN_PROGRESS', 'INVESTIGATION', 'OPEN', 'INBOUND', 'REPORTED', 'NO'].includes(v)) return 'blue'
  return 'slate'
}

export function Badge({ children, tone, value }) {
  const raw = tone ? TONE_ALIASES[tone] || tone : statusTone(value ?? children)
  const [color, bar] = STATUS_TONES[raw] || STATUS_TONES.slate
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap text-xs font-medium ${color}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${bar}`} aria-hidden="true" />
      {t(String(children ?? value ?? '').replaceAll('_', ' '))}
    </span>
  )
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'default', loading, onClick }) {
  const accent = TONE_ALIASES[tone] || tone
  const valueTone =
    accent === 'emerald'
      ? 'text-emerald-200'
      : accent === 'amber'
        ? 'text-amber-200'
        : accent === 'red'
          ? 'text-rose-200'
          : 'text-slate-50'
  const inner = (
    <div className="flex h-full flex-col justify-between text-left">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        {Icon ? <Icon className="h-4 w-4 shrink-0 text-slate-500" /> : null}
      </div>
      <div className={`mt-2 font-display text-[26px] font-semibold leading-none tracking-tight tabular-nums ${valueTone}`}>
        {loading ? <span className="text-slate-300">--</span> : (value ?? 0)}
      </div>
      {hint ? <span className="mt-2.5 text-xs text-slate-500">{hint}</span> : null}
    </div>
  )
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="glass-panel w-full rounded-2xl p-4 text-left transition-all duration-150 hover:border-white/[0.14] hover:bg-white/[0.06] active:scale-[0.99] sm:p-5"
      >
        {inner}
      </button>
    )
  }
  return <div className="glass-panel rounded-2xl p-4 sm:p-5">{inner}</div>
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center gap-2.5 px-5 py-10 text-sm text-slate-400">
      <Loader2 className="h-4 w-4 animate-spin text-sky-300" />
      {label}
    </div>
  )
}

export function EmptyState({ title = 'Nothing here yet', hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-slate-400">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-base font-medium text-slate-100">{title}</h3>
      {hint ? <p className="mt-1.5 max-w-md text-sm text-slate-400">{hint}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-400/20 bg-rose-500/10 text-rose-300">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-base font-medium text-slate-100">{t("Could not load this data")}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{message}</p>
      {onRetry ? (
        <button className="btn-ghost mt-4" onClick={onRetry}>
          {t("Try again")}
        </button>
      ) : null}
    </div>
  )
}

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      {label ? <span className="block text-xs font-medium text-slate-300">{label}</span> : null}
      {children}
      {error ? <span className="block text-[11px] text-rose-300">{error}</span> : null}
      {hint && !error ? <span className="block text-[11px] text-slate-500">{hint}</span> : null}
    </label>
  )
}

export function Modal({ open, title, subtitle, onClose, children, footer, wide }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[900] flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-[#03050a]/75 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`glass-panel-elevated relative flex max-h-[90vh] w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} flex-col overflow-hidden rounded-2xl`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-50">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close dialog")}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer ? <div className="flex shrink-0 justify-end gap-2.5 border-t border-white/[0.08] px-6 py-4">{footer}</div> : null}
      </div>
    </div>
  )
}

export function Pagination({ page, pageSize, total, onPage }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  if (!total) return null
  const start = (page - 1) * pageSize + 1
  const end = Math.min(total, page * pageSize)
  return (
    <div className="flex items-center justify-between gap-4 border-t border-white/[0.07] px-5 py-3.5 text-xs text-slate-400">
      <span className="tabular-nums">
        Showing {start}-{end} of {total}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPage(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label={t("Previous page")}
          className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-1.5 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="px-2 tabular-nums text-slate-300">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPage(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          aria-label={t("Next page")}
          className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-1.5 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

export function formatDateTime(value) {
  if (!value) return '--'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '--'
  return d.toLocaleString(getLang() === 'kn' ? 'kn-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDate(value) {
  if (!value) return '--'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '--'
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatCurrency(value, currency = 'INR') {
  if (value === null || value === undefined) return '--'
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
}

export function relativeTime(value) {
  if (!value) return ''
  const diff = Date.now() - new Date(value).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}
