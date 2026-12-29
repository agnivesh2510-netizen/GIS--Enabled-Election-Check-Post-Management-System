import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Bell,
  CheckCheck,
  Download,
  Pause,
  Play,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ActionButton,
  EmptyState,
  GlassPanel,
  PageHeader,
  SegmentedControl,
  StatTile,
  StatusLabel,
} from '../ui/GlassPrimitives';
import { formatCurrencyINR, formatDateTime } from '../../utils/rbac';
import { downloadCsv } from '../../utils/exportCsv';

const CHART_COLORS = ['#60a5fa', '#34d399', '#fbbf24', '#f87171', '#a78bfa', '#38bdf8', '#94a3b8'];

/* ===================== LIVE MONITORING ===================== */
export const LiveMonitoringScreen: React.FC = () => {
  const { db, liveStreamActive, setLiveStreamActive, navigate, t } = useApp();

  const timeline = useMemo(() => {
    const events: {
      id: string;
      time: string;
      kind: string;
      title: string;
      detail: string;
      status?: string;
      route: Parameters<typeof navigate>[0];
    }[] = [];

    db.inspections.slice(0, 6).forEach((i) => {
      const cp = db.checkPosts.find((c) => c.id === i.checkPostId);
      const veh = db.vehicles.find((v) => v.id === i.vehicleId);
      events.push({
        id: `ev-ins-${i.id}`,
        time: i.updatedAt,
        kind: 'Inspection',
        title: `${i.id} · ${veh?.registrationNumber ?? i.vehicleId}`,
        detail: `${cp?.name ?? i.checkPostId} · ${i.direction}`,
        status: i.status,
        route: 'inspections',
      });
    });

    db.violations.slice(0, 4).forEach((v) => {
      events.push({
        id: `ev-vio-${v.id}`,
        time: v.recordedAt,
        kind: 'Violation',
        title: `${v.referenceId} · ${v.category}`,
        detail: v.description,
        status: v.status,
        route: 'violations',
      });
    });

    db.incidents.slice(0, 4).forEach((inc) => {
      events.push({
        id: `ev-inc-${inc.id}`,
        time: inc.reportedAt,
        kind: 'Incident',
        title: `${inc.referenceId} · ${inc.category}`,
        detail: inc.location,
        status: inc.status,
        route: 'incidents',
      });
    });

    return events.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 14);
  }, [db]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.pages.monitoringTitle}
        subtitle={t.pages.monitoringSubtitle}
        actions={
          <ActionButton
            variant={liveStreamActive ? 'secondary' : 'primary'}
            onClick={() => setLiveStreamActive(!liveStreamActive)}
          >
            {liveStreamActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {liveStreamActive ? t.common.pauseStream : t.common.resumeStream}
          </ActionButton>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <GlassPanel className="xl:col-span-2 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Activity className="w-4 h-4 text-sky-300" />
              <h2 className="text-base font-semibold text-slate-100">Check-Post Event Stream</h2>
            </div>
            <span className="text-xs text-slate-400">
              {liveStreamActive ? 'WebSocket-ready · Demo feed active' : 'Paused'}
            </span>
          </div>
          <div className="divide-y divide-white/[0.05]">
            {timeline.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => navigate(ev.route)}
                className="w-full text-left px-5 py-3.5 hover:bg-white/[0.04] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-sky-300 font-medium">{ev.kind}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-100 font-medium truncate">{ev.title}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{ev.detail}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  {ev.status && <StatusLabel value={ev.status} />}
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {formatDateTime(ev.time)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel className="p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">Check-Post Activity</h2>
          <div className="space-y-2.5">
            {db.checkPosts.map((cp) => {
              const count = db.inspections.filter((i) => i.checkPostId === cp.id).length;
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => navigate('gis-map', { checkPostId: cp.id })}
                  className="w-full text-left flex items-center justify-between gap-3 py-2 border-b border-white/[0.05] last:border-b-0 hover:opacity-85 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-100 truncate">{cp.name}</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">{count} inspections logged</div>
                  </div>
                  <StatusLabel value={cp.status} />
                </button>
              );
            })}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
};

/* ===================== ANALYTICS & REPORTS ===================== */
export const AnalyticsScreen: React.FC = () => {
  const { db, can, pushToast, t, theme } = useApp();
  const isLight = theme === 'light';
  const [rangeDays, setRangeDays] = useState('30');

  const scopedInspections = useMemo(() => {
    const days = Number(rangeDays);
    if (!days) return db.inspections;
    const cutoff = Date.now() - days * 86400000;
    return db.inspections.filter((i) => new Date(i.inspectedAt).getTime() >= cutoff);
  }, [db.inspections, rangeDays]);

  const byCheckPost = useMemo(
    () =>
      db.checkPosts
        .map((cp) => ({
          name: cp.name.replace(' (Demo)', ''),
          inspections: scopedInspections.filter((i) => i.checkPostId === cp.id).length,
          violations: db.violations.filter((v) => v.checkPostId === cp.id).length,
        }))
        .sort((a, b) => b.inspections - a.inspections)
        .slice(0, 8),
    [db.checkPosts, scopedInspections, db.violations]
  );

  const byVehicleType = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedInspections.forEach((ins) => {
      const v = db.vehicles.find((veh) => veh.id === ins.vehicleId);
      const t = v?.vehicleType ?? 'Other';
      counts[t] = (counts[t] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [scopedInspections, db.vehicles]);

  const byStatus = useMemo(() => {
    const counts: Record<string, number> = { Completed: 0, 'In Progress': 0, Pending: 0 };
    scopedInspections.forEach((i) => {
      counts[i.status] = (counts[i.status] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [scopedInspections]);

  const totalCash = db.cashRecords.reduce((s, c) => s + c.amount, 0);

  const handleExport = () => {
    downloadCsv(
      `shivamogga-checkpost-inspections-${rangeDays}d-demo.csv`,
      ['Inspection ID', 'Check Post', 'Vehicle Reg', 'Status', 'Direction', 'Recorded At', 'Remarks'],
      scopedInspections.map((i) => [
        i.id,
        db.checkPosts.find((c) => c.id === i.checkPostId)?.name ?? i.checkPostId,
        db.vehicles.find((v) => v.id === i.vehicleId)?.registrationNumber ?? i.vehicleId,
        i.status,
        i.direction,
        i.inspectedAt,
        i.remarks,
      ])
    );
    pushToast('CSV report downloaded', `${scopedInspections.length} demonstration records exported.`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.pages.analyticsTitle}
        subtitle={t.pages.analyticsSubtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              value={rangeDays}
              onChange={setRangeDays}
              options={[
                { value: '7', label: '7 Days' },
                { value: '14', label: '14 Days' },
                { value: '30', label: '30 Days' },
              ]}
            />
            {can('reports.export') && (
              <ActionButton variant="primary" size="sm" onClick={handleExport}>
                <Download className="w-3.5 h-3.5" />
                {t.common.exportCsv}
              </ActionButton>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatTile label="Inspections in Range" value={scopedInspections.length} detail={`Last ${rangeDays} days`} />
        <StatTile label="Total Violations" value={db.violations.length} detail="Across all posts" />
        <StatTile label="Total Cash Recorded" value={formatCurrencyINR(totalCash)} detail={`${db.cashRecords.length} entries (demo)`} />
        <StatTile label="Goods Findings" value={db.goodsRecords.length} detail={`${db.incidents.length} incidents reported`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <GlassPanel className="xl:col-span-2 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-100 mb-1">Inspections by Check Post</h2>
          <p className="text-xs text-slate-400 mb-5">Volume comparison across demonstration check-post corridors</p>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCheckPost} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid
                  stroke={isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)'}
                  horizontal={false}
                />
                <XAxis type="number" stroke={isLight ? '#475569' : '#64748b'} fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="name" stroke={isLight ? '#334155' : '#94a3b8'} fontSize={11} width={155} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(13, 18, 29, 0.95)',
                    border: isLight ? '1px solid rgba(15,23,42,0.12)' : '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: isLight ? '#0f172a' : '#e2e8f0',
                    boxShadow: isLight ? '0 10px 28px rgba(15,23,42,0.12)' : undefined,
                  }}
                />
                <Bar dataKey="inspections" name="Inspections" fill={isLight ? '#2563eb' : '#60a5fa'} radius={[0, 6, 6, 0]} />
                <Bar dataKey="violations" name="Violations" fill={isLight ? '#e11d48' : '#f87171'} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassPanel>

        <GlassPanel className="p-5 sm:p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-100 mb-1">Vehicle Categories</h2>
          <p className="text-xs text-slate-400 mb-4">Distribution within selected window</p>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byVehicleType} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                  {byVehicleType.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(13, 18, 29, 0.95)',
                    border: isLight ? '1px solid rgba(15,23,42,0.12)' : '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: isLight ? '#0f172a' : '#e2e8f0',
                    boxShadow: isLight ? '0 10px 28px rgba(15,23,42,0.12)' : undefined,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-auto space-y-1.5 text-xs">
            {byVehicleType.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                  {item.name}
                </span>
                <span className="font-mono tabular-nums text-slate-200">{item.value}</span>
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>

      <GlassPanel className="p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-100 mb-4">Inspection Status Distribution</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {byStatus.map((s) => (
            <div key={s.name} className="py-3 px-4 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between">
              <StatusLabel value={s.name} />
              <span className="text-xl font-semibold font-display tabular-nums text-slate-100">{s.value}</span>
            </div>
          ))}
        </div>
      </GlassPanel>
    </div>
  );
};

/* ===================== NOTIFICATIONS ===================== */
export const NotificationsScreen: React.FC = () => {
  const { db, markNotificationRead, markAllNotificationsRead, navigate, t } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const rows = db.notifications.filter((n) => filter === 'all' || !n.read);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.notificationsTitle}
        subtitle={t.pages.notificationsSubtitle}
        actions={
          <ActionButton variant="secondary" size="sm" onClick={markAllNotificationsRead}>
            <CheckCheck className="w-4 h-4" />
            {t.common.markAllRead}
          </ActionButton>
        }
      />

      <div className="mb-2">
        <SegmentedControl
          value={filter}
          onChange={(v) => setFilter(v as 'all' | 'unread')}
          options={[
            { value: 'all', label: `All (${db.notifications.length})` },
            { value: 'unread', label: `Unread (${db.notifications.filter((n) => !n.read).length})` },
          ]}
        />
      </div>

      <GlassPanel className="divide-y divide-white/[0.06] overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<Bell className="w-5 h-5" />} title="All caught up" description="No unread notifications right now." />
        ) : (
          rows.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markNotificationRead(n.id);
                navigate(n.targetRoute);
              }}
              className={`w-full text-left px-5 py-4 flex items-start justify-between gap-4 hover:bg-white/[0.04] transition-colors cursor-pointer ${
                n.read ? 'opacity-70' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-100">{n.title}</span>
                  {!n.read && <span className="text-[11px] text-sky-300 font-medium">New</span>}
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{n.message}</p>
              </div>
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                {formatDateTime(n.createdAt)}
              </span>
            </button>
          ))
        )}
      </GlassPanel>
    </div>
  );
};
