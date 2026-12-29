import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Banknote,
  BarChart3,
  Bell,
  Car,
  ClipboardCheck,
  FileText,
  History,
  IdCard,
  LayoutDashboard,
  Lock,
  LogOut,
  Map,
  MapPin,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Shield,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { NavRoute } from '../../types/schema';
import { ActionButton, GlassPanel, LanguageToggle, ThemeToggle } from '../ui/GlassPrimitives';
import { DualEmblemLockup, KarnatakaEmblem } from '../ui/OfficialEmblems';

interface NavGroup {
  label: string;
  items: { route: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { route: 'gis-map', label: 'GIS Map', icon: Map },
    ],
  },
  {
    label: 'Operations',
    items: [
      { route: 'check-posts', label: 'Check Posts', icon: MapPin },
      { route: 'inspections', label: 'Vehicle Inspections', icon: ClipboardCheck },
      { route: 'vehicles', label: 'Vehicles', icon: Car },
      { route: 'drivers', label: 'Drivers', icon: IdCard },
      { route: 'passengers', label: 'Passengers', icon: Users },
    ],
  },
  {
    label: 'Record Management',
    items: [
      { route: 'documents', label: 'Documents', icon: FileText },
      { route: 'cash-records', label: 'Cash Records', icon: Banknote },
      { route: 'goods-records', label: 'Goods Records', icon: Package },
      { route: 'violations', label: 'Violations', icon: AlertTriangle },
      { route: 'incidents', label: 'Incidents', icon: ShieldAlert },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { route: 'live-monitoring', label: 'Live Monitoring', icon: Activity },
      { route: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
      { route: 'notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    label: 'Administration',
    items: [
      { route: 'users', label: 'User Management', icon: UserCheck },
      { route: 'roles', label: 'Role & Permissions', icon: Shield },
      { route: 'audit-logs', label: 'Audit Logs', icon: History },
      { route: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const ROUTE_TITLES: Record<NavRoute, { section: string; label: string }> = {
  dashboard: { section: 'Overview', label: 'Dashboard' },
  'gis-map': { section: 'Overview', label: 'GIS Map' },
  'check-posts': { section: 'Operations', label: 'Check Posts' },
  inspections: { section: 'Operations', label: 'Vehicle Inspections' },
  vehicles: { section: 'Operations', label: 'Vehicles' },
  drivers: { section: 'Operations', label: 'Drivers' },
  passengers: { section: 'Operations', label: 'Passengers' },
  documents: { section: 'Record Management', label: 'Documents' },
  'cash-records': { section: 'Record Management', label: 'Cash Records' },
  'goods-records': { section: 'Record Management', label: 'Goods Records' },
  violations: { section: 'Record Management', label: 'Violations' },
  incidents: { section: 'Record Management', label: 'Incidents' },
  'live-monitoring': { section: 'Monitoring', label: 'Live Monitoring' },
  analytics: { section: 'Monitoring', label: 'Analytics & Reports' },
  notifications: { section: 'Monitoring', label: 'Notifications' },
  users: { section: 'Administration', label: 'User Management' },
  roles: { section: 'Administration', label: 'Role & Permissions' },
  'audit-logs': { section: 'Administration', label: 'Audit Logs' },
  settings: { section: 'Administration', label: 'Settings' },
  profile: { section: 'Account', label: 'Profile & Session' },
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    db,
    currentUser,
    activeRoute,
    navigate,
    logout,
    can,
    canViewRoute,
    t,
  } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = db.notifications.filter((n) => !n.read).length;
  const currentRoleLabel = currentUser ? t.roles[currentUser.roleCode] : '';
  const breadcrumbSectionKey =
    activeRoute === 'dashboard' || activeRoute === 'gis-map'
      ? 'overview'
      : activeRoute === 'check-posts' ||
          activeRoute === 'inspections' ||
          activeRoute === 'vehicles' ||
          activeRoute === 'drivers' ||
          activeRoute === 'passengers'
        ? 'operations'
        : activeRoute === 'documents' ||
            activeRoute === 'cash-records' ||
            activeRoute === 'goods-records' ||
            activeRoute === 'violations' ||
            activeRoute === 'incidents'
          ? 'records'
          : activeRoute === 'live-monitoring' ||
              activeRoute === 'analytics' ||
              activeRoute === 'notifications'
            ? 'monitoring'
            : activeRoute === 'profile'
              ? 'account'
              : 'administration';
  const breadcrumbLabel = t.routes[activeRoute];
  const isMapScreen = activeRoute === 'gis-map';

  const groupKeyMap: Record<string, keyof typeof t.navGroups> = {
    Overview: 'overview',
    Operations: 'operations',
    'Record Management': 'records',
    Monitoring: 'monitoring',
    Administration: 'administration',
  };

  const handleNav = (route: NavRoute) => {
    navigate(route);
    setMobileOpen(false);
  };

  const renderNavContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full">
      <div
        className={`flex flex-col border-b border-white/[0.07] shrink-0 ${
          isCompact ? 'items-center justify-center py-3 px-2 h-16' : 'px-4 py-3.5 gap-2.5'
        }`}
      >
        {isCompact ? (
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            title="Shivamogga ECPMS — Government of Karnataka"
            className="cursor-pointer"
          >
            <KarnatakaEmblem size="xs" framed />
          </button>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className="cursor-pointer"
              >
                <DualEmblemLockup size="xs" />
              </button>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] cursor-pointer"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className="text-left cursor-pointer"
            >
              <div className="font-display font-semibold text-sm text-slate-100 leading-tight truncate">
                {t.brand.appName}
              </div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                {t.brand.deptShort}
              </div>
            </button>
          </>
        )}
      </div>

      {isCompact && (
        <div className="hidden lg:flex justify-center py-2 border-b border-white/[0.06]">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => canViewRoute(item.route));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              {!isCompact && (
                <div className="px-3 mb-1.5 text-[11px] font-medium text-slate-500">
                  {t.navGroups[groupKeyMap[group.label] ?? 'overview']}
                </div>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.route;
                  const itemLabel = t.routes[item.route];
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNav(item.route)}
                      title={isCompact ? itemLabel : undefined}
                      className={`relative w-full flex items-center gap-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                        isCompact ? 'justify-center px-2 py-2.5' : 'px-3 py-2'
                      } ${
                        active
                          ? 'text-white font-medium'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-nav-glass"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-xl bg-white/[0.09] border border-white/[0.11] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                        />
                      )}
                      <Icon className={`relative z-10 w-4 h-4 shrink-0 ${active ? 'text-sky-300' : ''}`} />
                      {!isCompact && (
                        <span className="relative z-10 truncate whitespace-nowrap">{itemLabel}</span>
                      )}
                      {!isCompact && item.route === 'notifications' && unreadCount > 0 && (
                        <span className="relative z-10 ml-auto text-[11px] font-mono tabular-nums text-sky-300">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom account block */}
      <div className="p-2.5 border-t border-white/[0.07] shrink-0 space-y-1">
        <button
          type="button"
          onClick={() => handleNav('profile')}
          className={`w-full flex items-center gap-2.5 rounded-xl hover:bg-white/[0.05] transition-colors cursor-pointer ${
            isCompact ? 'justify-center p-2' : 'px-3 py-2.5'
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/[0.12] flex items-center justify-center text-xs font-semibold text-sky-200 shrink-0">
            {currentUser?.name
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')}
          </div>
          {!isCompact && (
            <div className="min-w-0 text-left flex-1">
              <div className="text-xs font-medium text-slate-100 truncate">{currentUser?.name}</div>
              <div className="text-[11px] text-slate-400 truncate">{currentRoleLabel}</div>
            </div>
          )}
        </button>
        <button
          type="button"
          onClick={logout}
          title={isCompact ? t.common.signOut : undefined}
          aria-label={t.common.signOut}
          className={`w-full flex items-center gap-2.5 rounded-xl text-xs text-slate-400 hover:text-rose-200 hover:bg-rose-500/10 transition-colors cursor-pointer ${
            isCompact ? 'justify-center p-2' : 'px-3 py-2'
          }`}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          {!isCompact && <span>{t.common.signOut}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-full ambient-canvas flex overflow-hidden">
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:flex flex-col glass-sidebar shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[68px]' : 'w-[258px]'
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-[272px] max-w-[85vw] h-full glass-sidebar flex flex-col"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-3 z-20 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08]"
              >
                <X className="w-4 h-4" />
              </button>
              {renderNavContent(false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top bar */}
        <header className="h-16 glass-topbar flex items-center justify-between gap-4 px-4 sm:px-6 shrink-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-white/[0.07] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <DualEmblemLockup size="xs" className="hidden sm:inline-flex mr-1" />
            <span className="hidden sm:block h-5 w-px bg-white/[0.1] shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden md:inline whitespace-nowrap">
                {t.navGroups[breadcrumbSectionKey]}
              </span>
              <span className="text-slate-600 hidden md:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-100 truncate whitespace-nowrap">
                {breadcrumbLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {db.settings.demoModeBanner && (
              <span className="hidden xl:inline text-xs text-slate-400 whitespace-nowrap">
                {t.brand.demoDataBadge}
              </span>
            )}
            <ThemeToggle />
            <LanguageToggle />
            <button
              type="button"
              onClick={() => navigate('notifications')}
              aria-label={t.routes.notifications}
              className="relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-sky-400" />
              )}
            </button>
            {can('inspections.create') && (
              <ActionButton
                variant="primary"
                size="sm"
                onClick={() => navigate('inspections', { openCreateModal: true })}
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.common.newInspection}</span>
                <span className="sm:hidden">{t.common.logShort}</span>
              </ActionButton>
            )}
          </div>
        </header>

        {/* Active screen content */}
        <main
          className={`flex-1 min-h-0 ${
            isMapScreen ? 'overflow-hidden relative' : 'overflow-y-auto px-4 py-6 sm:px-6 lg:px-8'
          }`}
        >
          {!canViewRoute(activeRoute) ? (
            <div className="max-w-lg mx-auto py-16 px-4">
              <GlassPanel className="p-8 text-center">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-400/20 flex items-center justify-center text-rose-300 mx-auto mb-4">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-semibold text-slate-50">{t.common.accessRestricted}</h2>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  {currentRoleLabel} · {breadcrumbLabel}
                </p>
                <div className="mt-6">
                  <ActionButton variant="primary" onClick={() => navigate('dashboard')}>
                    {t.common.returnToDashboard}
                  </ActionButton>
                </div>
              </GlassPanel>
            </div>
          ) : (
            <div className={isMapScreen ? 'h-full w-full' : 'max-w-[1380px] mx-auto pb-8'}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeRoute}
                  initial={isMapScreen ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={isMapScreen ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  exit={isMapScreen ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={isMapScreen ? 'h-full w-full' : ''}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
