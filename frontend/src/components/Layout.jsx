import { useCallback, useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity, AlertTriangle, Banknote, BarChart3, Bell, Car, ClipboardCheck, FileText, FolderOpen,
  IdCard, LayoutDashboard, LogOut, Map, MapPin, Menu, Moon, PanelLeftClose, PanelLeftOpen, Plus,
  Languages, Settings, Shield, ShieldAlert, Sun, X,
} from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useLanguage } from '../context/LanguageContext'
import { DualEmblemLockup, KarnatakaEmblem } from './OfficialEmblems'
import { relativeTime } from './ui'
import { t } from '../i18n'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/map', label: 'GIS Map', icon: Map },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/check-posts', label: 'Check Posts', icon: MapPin },
      { to: '/inspections', label: 'Vehicle Inspections', icon: ClipboardCheck },
      { to: '/drivers', label: 'Drivers & Passengers', icon: IdCard },
    ],
  },
  {
    label: 'Record Management',
    items: [
      { to: '/documents', label: 'Documents', icon: FileText },
      { to: '/cash-goods', label: 'Cash & Goods', icon: Banknote },
      { to: '/violations', label: 'Violations', icon: AlertTriangle },
      { to: '/incidents', label: 'Incidents', icon: ShieldAlert },
      { to: '/evidence', label: 'Evidence', icon: FolderOpen },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { to: '/live', label: 'Live Monitoring', icon: Activity },
      { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Administration',
    items: [{ to: '/admin', label: 'Administration', icon: Settings, adminOnly: true }],
  },
]

function sectionFor(pathname) {
  if (pathname === '/' || pathname.startsWith('/map')) return { section: 'Overview', label: pathname.startsWith('/map') ? 'GIS Map' : 'Dashboard' }
  if (pathname.startsWith('/check-posts')) return { section: 'Operations', label: 'Check Posts' }
  if (pathname.startsWith('/inspections/new')) return { section: 'Operations', label: 'New Inspection' }
  if (pathname.startsWith('/inspections')) return { section: 'Operations', label: 'Vehicle Inspections' }
  if (pathname.startsWith('/drivers')) return { section: 'Operations', label: 'Drivers & Passengers' }
  if (pathname.startsWith('/documents')) return { section: 'Record Management', label: 'Documents' }
  if (pathname.startsWith('/cash-goods')) return { section: 'Record Management', label: 'Cash & Goods' }
  if (pathname.startsWith('/violations')) return { section: 'Record Management', label: 'Violations' }
  if (pathname.startsWith('/incidents')) return { section: 'Record Management', label: 'Incidents' }
  if (pathname.startsWith('/evidence')) return { section: 'Record Management', label: 'Evidence' }
  if (pathname.startsWith('/live')) return { section: 'Monitoring', label: 'Live Monitoring' }
  if (pathname.startsWith('/analytics')) return { section: 'Monitoring', label: 'Analytics & Reports' }
  if (pathname.startsWith('/admin')) return { section: 'Administration', label: 'Administration' }
  return { section: 'Overview', label: 'Dashboard' }
}

export default function Layout() {
  const { user, logout, roleLabel, isAdmin, isCommand } = useAuth()
  const { theme, setTheme } = useTheme()
  const { lang, toggle: toggleLanguage } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [alerts, setAlerts] = useState([])

  const loadAlerts = useCallback(() => {
    api
      .get('/alerts')
      .then((res) => setAlerts(res.data))
      .catch(() => setAlerts([]))
  }, [])

  useEffect(() => {
    loadAlerts()
    const timer = window.setInterval(loadAlerts, 60000)
    return () => window.clearInterval(timer)
  }, [loadAlerts])

  useEffect(() => {
    setMobileOpen(false)
    setNotificationsOpen(false)
  }, [location.pathname])

  const unread = alerts.filter((a) => !a.is_read).length
  const crumb = useMemo(() => sectionFor(location.pathname), [location.pathname])
  const initials = (user?.full_name || '')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')

  async function markRead(id) {
    try {
      await api.patch(`/alerts/${id}/read`)
      setAlerts((current) => current.map((a) => (a.id === id ? { ...a, is_read: true } : a)))
    } catch {
      /* notification state is best effort */
    }
  }

  async function markAllRead() {
    try {
      await api.post('/alerts/read-all')
      setAlerts((current) => current.map((a) => ({ ...a, is_read: true })))
    } catch {
      /* ignore */
    }
  }

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const navContent = (compact) => (
    <div className="flex h-full flex-col">
      <div className={`flex shrink-0 flex-col border-b border-white/[0.07] ${compact ? 'h-16 items-center justify-center px-2 py-3' : 'gap-2 px-4 py-3'}`}>
        {compact ? (
          <NavLink to="/" title={t("Shivamogga Election Check Post Management System")}>
            <KarnatakaEmblem size="xs" framed />
          </NavLink>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <NavLink to="/">
                <DualEmblemLockup size="xs" />
              </NavLink>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label={t("Collapse sidebar")}
                className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 lg:inline-flex"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
            <NavLink to="/" className="text-left">
              <div className="truncate font-display text-sm font-semibold leading-tight text-slate-100">
                {t("Shivamogga ECPMS")}
              </div>
              <div className="truncate text-[11px] leading-tight text-slate-400">{t("Shivamogga District Police")}</div>
            </NavLink>
          </>
        )}
      </div>

      {compact ? (
        <div className="hidden justify-center border-b border-white/[0.06] py-2 lg:flex">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label={t("Expand sidebar")}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <nav className="nav-scroll flex-1 space-y-1.5 overflow-y-auto px-2.5 py-1.5" aria-label={t("Main navigation")}>
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => !item.adminOnly || isAdmin)
          if (!items.length) return null
          return (
            <div key={group.label}>
              {!compact ? <div className="mb-1 px-3 text-[10px] font-medium uppercase tracking-wide text-slate-500">{t(group.label)}</div> : null}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      title={compact ? item.label : undefined}
                      className={({ isActive }) =>
                        `relative flex w-full items-center gap-2.5 rounded-xl text-sm transition-colors ${
                          compact ? 'justify-center px-2 py-2' : 'px-3 py-[5px]'
                        } ${
                          isActive
                            ? 'border border-white/[0.11] bg-white/[0.09] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                            : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-sky-300' : ''}`} />
                          {!compact ? <span className="truncate whitespace-nowrap">{t(item.label)}</span> : null}
                        </>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {!compact ? (
        <div className="mx-2.5 mb-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-0.5 text-[10px] leading-snug text-slate-500">
          {t("Demo posts at real junctions. Not official check posts, no police database link.")}
        </div>
      ) : null}

      <div className="shrink-0 space-y-0.5 border-t border-white/[0.07] p-2">
        <div className={`flex items-center gap-2.5 rounded-xl ${compact ? 'justify-center p-2' : 'px-3 py-1.5'}`}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-slate-800 text-xs font-semibold text-sky-200">
            {initials}
          </div>
          {!compact ? (
            <div className="min-w-0 flex-1 text-left">
              <div className="truncate text-xs font-medium text-slate-100">{user?.full_name}</div>
              <div className="truncate text-[11px] text-slate-400">{t(roleLabel)}</div>
            </div>
          ) : null}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title={compact ? 'Sign out' : undefined}
          aria-label={t("Sign out")}
          className={`flex w-full items-center gap-2.5 rounded-xl text-xs text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-200 ${
            compact ? 'justify-center p-2' : 'px-3 py-1.5'
          }`}
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {!compact ? <span>{t("Sign out")}</span> : null}
        </button>
      </div>
    </div>
  )

  return (
    <div className="ambient-canvas flex h-screen w-full overflow-hidden">
      <aside className={`glass-sidebar hidden shrink-0 flex-col transition-[width] duration-200 ease-out lg:flex ${collapsed ? 'w-[68px]' : 'w-[258px]'}`}>
        {navContent(collapsed)}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="glass-sidebar relative flex h-full w-[272px] max-w-[85vw] flex-col">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={t("Close navigation menu")}
              className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {navContent(false)}
          </aside>
        </div>
      ) : null}

      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="glass-topbar z-20 flex h-16 shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t("Open navigation menu")}
              className="rounded-lg p-2 text-slate-300 hover:bg-white/[0.07] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <DualEmblemLockup size="xs" className="mr-1 hidden sm:inline-flex" />
            <span className="hidden h-5 w-px shrink-0 bg-white/[0.1] sm:block" aria-hidden="true" />
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden whitespace-nowrap text-slate-500 md:inline">{t(crumb.section)}</span>
              <span className="hidden text-slate-300 md:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate whitespace-nowrap font-medium text-slate-100">{t(crumb.label)}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t("Change language")}
              title={lang === 'kn' ? 'Switch to English' : 'ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.045] px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            >
              <Languages className="h-3.5 w-3.5" />
              {lang === 'kn' ? 'EN' : 'ಕನ್ನಡ'}
            </button>
            <div className="inline-flex items-center rounded-xl border border-white/[0.1] bg-white/[0.045] p-0.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-label={t("Light mode")}
                aria-pressed={theme === 'light'}
                className={`inline-flex items-center rounded-lg p-1.5 transition-colors ${
                  theme === 'light' ? 'bg-white/[0.14] text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-label={t("Dark mode")}
                aria-pressed={theme === 'dark'}
                className={`inline-flex items-center rounded-lg p-1.5 transition-colors ${
                  theme === 'dark' ? 'bg-white/[0.14] text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label={t("Notifications")}
                className="relative rounded-xl p-2 text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {unread > 0 ? <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-sky-400" /> : null}
              </button>
              {notificationsOpen ? (
                <div className="glass-panel-elevated absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl">
                  <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                    <h3 className="text-sm font-semibold text-slate-100">{t("Notifications")}</h3>
                    <button className="text-xs text-sky-400 hover:text-sky-300" onClick={markAllRead}>
                      {t("Mark all read")}
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {alerts.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">{t("No notifications yet.")}</p>
                    ) : (
                      alerts.map((alert) => (
                        <button
                          key={alert.id}
                          onClick={() => markRead(alert.id)}
                          className={`block w-full border-b border-white/[0.06] px-4 py-3 text-left transition-colors hover:bg-white/[0.05] ${
                            alert.is_read ? 'opacity-55' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-100">{alert.title}</span>
                            {alert.severity !== 'INFO' ? (
                              <span className="text-[10px] uppercase tracking-wide text-amber-300">{alert.severity}</span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{alert.message}</p>
                          <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-500">{relativeTime(alert.created_at)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {isCommand ? (
              <button type="button" onClick={() => navigate('/inspections/new')} className="btn-primary px-3 py-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t("New inspection")}</span>
                <span className="sm:hidden">{t("Log")}</span>
              </button>
            ) : null}
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1380px] pb-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
