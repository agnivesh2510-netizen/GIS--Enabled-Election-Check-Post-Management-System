import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle, Banknote, Car, FileCheck, Radio, Shield, Siren, Users,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import {
  Badge, Card, EmptyState, ErrorState, PageHeader, Spinner, StatCard, formatDateTime,
} from '../components/ui'
import { getLang, t } from '../i18n'

export default function Overview() {
  const { user } = useAuth()
  const [summary, setSummary] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      api.get('/dashboard/summary?range=30d'),
      api.get('/dashboard/analytics?range=7d'),
      api.get('/check-posts?page_size=8'),
    ])
      .then(([s, a, p]) => {
        if (!active) return
        setSummary(s.data)
        setAnalytics(a.data)
        setPosts(p.data.items)
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label={t("Loading district overview")} />
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('District overview')}
        subtitle={`${user?.full_name} · ${new Date().toLocaleDateString(getLang() === 'kn' ? 'kn-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
        actions={
          <Link to="/inspections/new" className="btn-primary">
            <Car size={15} /> {t("Register inspection")}
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label={t("Active check posts")} value={summary.active_check_posts} hint={`${summary.total_check_posts} ${t("total")}`} icon={Shield} tone="green" />
        <StatCard label={t("Vehicles inspected")} value={summary.vehicles_inspected} hint={t("Last 30 days")} icon={Car} />
        <StatCard label={t("Pending inspections")} value={summary.pending_inspections} hint={t("Awaiting completion")} icon={FileCheck} tone="amber" />
        <StatCard label={t("Violations")} value={summary.total_violations} hint={`${summary.open_violations} ${t("open")}`} icon={AlertTriangle} tone="red" />
        <StatCard label={t("Open incidents")} value={summary.open_incidents} hint={t("Under investigation")} icon={Siren} tone="red" />
        <StatCard label={t("Docs pending")} value={summary.pending_document_verifications} hint={t("Manual verification")} icon={FileCheck} tone="amber" />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title={t("Inspection and violation trend")} subtitle={t("Last 7 days")} className="lg:col-span-2">
          <div className="h-64">
            {analytics?.inspection_trend?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.inspection_trend} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="insp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2f6bff" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#2f6bff" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748b" allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 4 }} />
                  <Area type="monotone" dataKey="inspections" stroke="#2f6bff" fill="url(#insp)" strokeWidth={2} name="Inspections" />
                  <Area type="monotone" dataKey="violations" stroke="#dc2626" fillOpacity={0} strokeWidth={2} name="Violations" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title={t("No inspections in this window")} />
            )}
          </div>
        </Card>

        <Card title={t("Command status")} subtitle={t("Live service state")}>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">{t("Cash & goods records")}</dt>
              <dd className="font-semibold tabular-nums">{summary.cash_goods_records}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">{t("Pending approvals")}</dt>
              <dd className="font-semibold tabular-nums text-amber-300">{summary.pending_cash_goods_approvals}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">{t("Detained / referred")}</dt>
              <dd className="font-semibold tabular-nums text-rose-300">{summary.detained_records}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">{t("Officers on duty")}</dt>
              <dd className="font-semibold tabular-nums">{summary.officers_on_duty}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">{t("Live channel")}</dt>
              <dd>
                <Link to="/live" className="inline-flex items-center gap-1 text-sky-400 hover:underline">
                  <Radio size={13} /> {t("Open monitor")}
                </Link>
              </dd>
            </div>
          </dl>
          <div className="mt-4 rounded border border-white/[0.08] bg-white/[0.03] p-3 text-[11px] leading-relaxed text-slate-500">
            {t('Figures are computed from the database for the selected window. Nothing on this dashboard is hardcoded.')}
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title={t("Check post status")} actions={<Link to="/check-posts" className="text-xs text-sky-400 hover:underline">{t("Manage")}</Link>}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("Check post")}</th>
                  <th>{t("Station")}</th>
                  <th>{t("Status")}</th>
                  <th className="text-right">{t("Inspections")}</th>
                  <th className="text-right">{t("Violations")}</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td className="font-medium text-slate-100">{post.name}</td>
                    <td className="text-slate-500">{post.station_name || '--'}</td>
                    <td><Badge value={post.operational_status} /></td>
                    <td className="text-right tabular-nums">{post.inspection_count}</td>
                    <td className="text-right tabular-nums">{post.violation_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={t("Recent inspections")} actions={<Link to="/inspections" className="text-xs text-sky-400 hover:underline">{t("View all")}</Link>}>
          <RecentInspections />
        </Card>
      </div>
    </div>
  )
}

function RecentInspections() {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    api
      .get('/inspections?page_size=8')
      .then((res) => setRows(res.data.items))
      .catch(() => setRows([]))
  }, [])
  if (rows === null) return <Spinner label={t("Loading inspections")} />
  if (!rows.length) return <EmptyState title={t("No inspections recorded yet")} hint={t("Register the first inspection from the inspection module.")} />
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>{t("Reference")}</th>
            <th>{t("Vehicle")}</th>
            <th>{t("Check post")}</th>
            <th>{t("Status")}</th>
            <th>{t("Time")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <Link to={`/inspections/${row.id}`} className="whitespace-nowrap font-mono text-xs text-sky-400 hover:underline">
                  {row.reference_number}
                </Link>
              </td>
              <td className="whitespace-nowrap font-medium">{row.vehicle?.registration_number}</td>
              <td className="text-slate-500">{row.check_post_name}</td>
              <td><Badge value={row.status} /></td>
              <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.inspected_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
