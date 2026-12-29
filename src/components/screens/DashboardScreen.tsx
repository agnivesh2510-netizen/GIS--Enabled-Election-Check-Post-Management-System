import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ArrowRight, Map, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ActionButton,
  GlassPanel,
  PageHeader,
  StatTile,
  StatusLabel,
} from '../ui/GlassPrimitives';
import { formatCurrencyINR, formatDateTime } from '../../utils/rbac';

export const DashboardScreen: React.FC = () => {
  const { db, navigate, can, t, theme } = useApp();
  const isLight = theme === 'light';

  const metrics = useMemo(() => {
    const activePosts = db.checkPosts.filter((p) => p.status === 'Active').length;
    const inactivePosts = db.checkPosts.length - activePosts;
    const completedInsp = db.inspections.filter((i) => i.status === 'Completed').length;
    const pendingInsp = db.inspections.filter(
      (i) => i.status === 'Pending' || i.status === 'In Progress'
    ).length;
    const totalCash = db.cashRecords.reduce((acc, c) => acc + c.amount, 0);
    return {
      totalPosts: db.checkPosts.length,
      activePosts,
      inactivePosts,
      totalInspections: db.inspections.length,
      completedInsp,
      pendingInsp,
      violations: db.violations.length,
      incidents: db.incidents.length,
      cashCount: db.cashRecords.length,
      totalCash,
      goodsCount: db.goodsRecords.length,
    };
  }, [db]);

  const dailySeries = useMemo(() => {
    const byDate: Record<string, { date: string; inspections: number; completed: number; findings: number }> = {};
    for (const ins of db.inspections) {
      const key = ins.inspectedAt.slice(0, 10);
      if (!byDate[key]) {
        const label = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(
          new Date(key)
        );
        byDate[key] = { date: label, inspections: 0, completed: 0, findings: 0 };
      }
      byDate[key].inspections += 1;
      if (ins.status === 'Completed') byDate[key].completed += 1;
      if (ins.hasCashFinding || ins.hasGoodsFinding || ins.hasViolation || ins.hasIncident) {
        byDate[key].findings += 1;
      }
    }
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [db.inspections]);

  const recentInspections = useMemo(
    () => [...db.inspections].sort((a, b) => b.inspectedAt.localeCompare(a.inspectedAt)).slice(0, 6),
    [db.inspections]
  );

  const checkPostLoad = useMemo(() => {
    return db.checkPosts.slice(0, 6).map((cp) => {
      const count = db.inspections.filter((i) => i.checkPostId === cp.id).length;
      const openVio = db.violations.filter((v) => v.checkPostId === cp.id && v.status !== 'Resolved').length;
      return { ...cp, count, openVio };
    });
  }, [db.checkPosts, db.inspections, db.violations]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.pages.dashboardTitle}
        subtitle={t.pages.dashboardSubtitle}
        actions={
          <>
            <ActionButton variant="secondary" onClick={() => navigate('gis-map')}>
              <Map className="w-4 h-4" />
              {t.common.openGisMap}
            </ActionButton>
            {can('inspections.create') && (
              <ActionButton
                variant="primary"
                onClick={() => navigate('inspections', { openCreateModal: true })}
              >
                <Plus className="w-4 h-4" />
                {t.common.registerInspection}
              </ActionButton>
            )}
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <StatTile
          label={t.pages.kpiCheckPosts}
          value={metrics.totalPosts}
          detail={`${metrics.activePosts} ${t.statuses.Active} · ${metrics.inactivePosts} ${t.statuses.Inactive}`}
          onClick={() => navigate('check-posts')}
        />
        <StatTile
          label={t.pages.kpiVehiclesInspected}
          value={metrics.totalInspections}
          detail={`${metrics.completedInsp} ${t.statuses.Completed} · ${metrics.pendingInsp} ${t.statuses.Pending}`}
          onClick={() => navigate('inspections')}
        />
        <StatTile
          label={t.pages.kpiViolations}
          value={metrics.violations}
          accent={metrics.violations > 0 ? 'red' : 'default'}
          detail={t.routes.inspections}
          onClick={() => navigate('violations')}
        />
        <StatTile
          label={t.pages.kpiIncidents}
          value={metrics.incidents}
          accent={metrics.incidents > 0 ? 'amber' : 'default'}
          detail={t.routes.incidents}
          onClick={() => navigate('incidents')}
        />
        <StatTile
          label={t.pages.kpiCashGoods}
          value={metrics.cashCount + metrics.goodsCount}
          detail={`${metrics.cashCount} · ${formatCurrencyINR(metrics.totalCash)}`}
          onClick={() => navigate('cash-records')}
        />
      </div>

      {/* Main Analytics + GIS Overview row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
        <GlassPanel className="xl:col-span-2 p-5 sm:p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-100">{t.pages.chartInspectionTrend}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {t.pages.chartInspectionTrendSub}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-400" />
                Total
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                With Findings
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradComp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke={isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  stroke={isLight ? '#475569' : '#64748b'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={isLight ? '#475569' : '#64748b'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(13, 18, 29, 0.94)',
                    border: isLight ? '1px solid rgba(15,23,42,0.12)' : '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: isLight ? '#0f172a' : '#e2e8f0',
                    boxShadow: isLight ? '0 10px 28px rgba(15,23,42,0.12)' : undefined,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="inspections"
                  name="Total Inspections"
                  stroke="#60a5fa"
                  strokeWidth={2}
                  fill="url(#gradTotal)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#34d399"
                  strokeWidth={1.75}
                  fill="url(#gradComp)"
                />
                <Area
                  type="monotone"
                  dataKey="findings"
                  name="With Findings"
                  stroke="#fbbf24"
                  strokeWidth={1.5}
                  fill="transparent"
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassPanel>

        {/* Check-Post Status Overview */}
        <GlassPanel className="p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-100">{t.pages.checkPostOverview}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {metrics.activePosts} {t.statuses.Active} · {metrics.inactivePosts} {t.statuses.Inactive}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('gis-map')}
              className="text-xs text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {t.common.viewMap}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-white/[0.06] flex-1">
            {checkPostLoad.map((cp) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => navigate('gis-map', { checkPostId: cp.id })}
                className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-100 truncate">{cp.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {cp.taluk} · {cp.count} inspections
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <StatusLabel value={cp.status} />
                </div>
              </button>
            ))}
          </div>
        </GlassPanel>
      </div>

      {/* Bottom Operational Tables & Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <GlassPanel className="xl:col-span-2 overflow-hidden flex flex-col">
          <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-white/[0.07]">
            <h2 className="text-base font-semibold text-slate-100">{t.pages.recentInspections}</h2>
            <button
              type="button"
              onClick={() => navigate('inspections')}
              className="text-xs text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {t.common.allInspections}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">ID</th>
                  <th className="py-3 px-4 font-medium">{t.routes.vehicles}</th>
                  <th className="py-3 px-4 font-medium">{t.routes['check-posts']}</th>
                  <th className="py-3 px-4 font-medium">{t.common.allStatus}</th>
                  <th className="py-3 px-5 font-medium text-right">{t.statuses.Recorded}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {recentInspections.map((ins) => {
                  const vehicle = db.vehicles.find((v) => v.id === ins.vehicleId);
                  const cp = db.checkPosts.find((c) => c.id === ins.checkPostId);
                  return (
                    <tr
                      key={ins.id}
                      onClick={() => navigate('inspections', { inspectionId: ins.id })}
                      className="hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5 font-mono text-xs text-sky-300 whitespace-nowrap">
                        {ins.id}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-100">
                          {vehicle?.registrationNumber ?? ins.vehicleId}
                        </div>
                        <div className="text-[11px] text-slate-500">{vehicle?.vehicleType}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300 max-w-[200px] truncate">
                        {cp?.name ?? ins.checkPostId}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel value={ins.status} />
                      </td>
                      <td className="py-3 px-5 text-right text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {formatDateTime(ins.inspectedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassPanel>

        <GlassPanel className="p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-100">{t.pages.alertsNotices}</h2>
            <button
              type="button"
              onClick={() => navigate('notifications')}
              className="text-xs text-sky-400 hover:text-sky-300 cursor-pointer whitespace-nowrap"
            >
              {t.common.viewAll}
            </button>
          </div>

          <div className="space-y-4">
            {db.notifications.slice(0, 5).map((ntf) => (
              <button
                key={ntf.id}
                type="button"
                onClick={() => navigate(ntf.targetRoute, { checkPostId: ntf.targetRecordId })}
                className="w-full text-left pb-3.5 border-b border-white/[0.06] last:border-b-0 last:pb-0 hover:opacity-90 transition-opacity cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-100 truncate">{ntf.title}</span>
                  <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                    {new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(
                      new Date(ntf.createdAt)
                    )}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed line-clamp-2">
                  {ntf.message}
                </p>
              </button>
            ))}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
};
