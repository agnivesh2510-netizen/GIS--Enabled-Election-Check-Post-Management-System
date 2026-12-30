import { useCallback, useEffect, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { api, downloadCsv } from '../api/client'
import { useToast } from '../context/ToastContext'
import { Card, EmptyState, ErrorState, PageHeader, Spinner, StatCard } from '../components/ui'
import { t } from '../i18n'

const COLORS = ['#2f6bff', '#12a150', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#64748b']

export default function Analytics() {
  const toast = useToast()
  const [range, setRange] = useState('30d')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [stationId, setStationId] = useState('')
  const [checkPostId, setCheckPostId] = useState('')
  const [stations, setStations] = useState([])
  const [posts, setPosts] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const query = useCallback(() => {
    const params = new URLSearchParams({ range })
    if (range === 'custom' && dateFrom && dateTo) {
      params.set('date_from', dateFrom)
      params.set('date_to', dateTo)
    }
    if (stationId) params.set('station_id', stationId)
    if (checkPostId) params.set('check_post_id', checkPostId)
    return params
  }, [range, dateFrom, dateTo, stationId, checkPostId])

  const load = useCallback(() => {
    if (range === 'custom' && (!dateFrom || !dateTo)) return
    setLoading(true)
    setError('')
    api
      .get(`/dashboard/analytics?${query().toString()}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [query, range, dateFrom, dateTo])

  useEffect(() => {
    Promise.all([api.get('/stations'), api.get('/check-posts?page_size=100')])
      .then(([s, p]) => {
        setStations(s.data)
        setPosts(p.data.items)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function exportCsv() {
    try {
      const res = await downloadCsv(`?${query().toString()}`)
      const url = URL.createObjectURL(res.data)
      const link = document.createElement('a')
      link.href = url
      link.download = `ecp-analytics-${range}.csv`
      link.click()
      URL.revokeObjectURL(url)
      toast.success('CSV exported')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const summary = data?.summary

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Reports and analytics")}
        subtitle={t("Every figure is computed from the database for the selected window and filters.")}
        actions={
          <>
            <button className="btn-ghost" onClick={load}>
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {t("Refresh")}
            </button>
            <button className="btn-primary" onClick={exportCsv} disabled={!data}>
              <Download size={14} /> {t("Export CSV")}
            </button>
          </>
        }
      />

      <Card bodyClassName="p-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-36">
            <label className="label">{t("Range")}</label>
            <select className="input" value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="today">{t("Today")}</option>
              <option value="7d">{t("Last 7 days")}</option>
              <option value="30d">{t("Last 30 days")}</option>
              <option value="custom">{t("Custom")}</option>
            </select>
          </div>
          {range === 'custom' ? (
            <>
              <div className="w-40">
                <label className="label">{t("From")}</label>
                <input className="input" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="w-40">
                <label className="label">{t("To")}</label>
                <input className="input" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </>
          ) : null}
          <div className="w-48">
            <label className="label">{t("Station")}</label>
            <select
              className="input"
              value={stationId}
              onChange={(e) => {
                setStationId(e.target.value)
                setCheckPostId('')
              }}
            >
              <option value="">{t("All stations")}</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="w-52">
            <label className="label">{t("Check post")}</label>
            <select className="input" value={checkPostId} onChange={(e) => setCheckPostId(e.target.value)}>
              <option value="">{t("All check posts")}</option>
              {posts
                .filter((p) => !stationId || String(p.assigned_station_id) === String(stationId))
                .map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
            </select>
          </div>
          <button className="btn-primary" onClick={load}>{t("Apply")}</button>
        </div>
      </Card>

      {loading ? (
        <Spinner label={t("Computing analytics")} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !data ? (
        <EmptyState title={t("Pick a date range")} hint={t("Choose a custom start and end date to run the report.")} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label={t("Vehicles inspected")} value={summary.vehicles_inspected} />
            <StatCard label={t("Pending inspections")} value={summary.pending_inspections} tone="amber" />
            <StatCard label={t("Violations")} value={summary.total_violations} tone="red" />
            <StatCard label={t("Open incidents")} value={summary.open_incidents} tone="red" />
            <StatCard label={t("Docs pending")} value={summary.pending_document_verifications} tone="amber" />
            <StatCard label={t("Cash & goods")} value={summary.cash_goods_records} tone="green" />
          </div>

          {summary.vehicles_inspected + summary.total_violations + summary.open_incidents + summary.cash_goods_records + summary.pending_document_verifications === 0 ? (
            <Card title={t("No records in this window")} subtitle={t("Every figure here is computed from the database, so it stays at zero until records exist.")}>
              <p className="text-sm leading-relaxed text-slate-400">
                Register an inspection, file a document or report a violation, then reload this page. Every chart and
                every tile is an aggregate over records entered in the application, so they stay at zero until that work happens.
              </p>
            </Card>
          ) : null}

          <div className="grid gap-3 lg:grid-cols-2">
            <Card title={t("Daily inspection trend")} subtitle={t("Inspections and violations per day")}>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.inspection_trend} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#64748b" allowDecimals={false} />
                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(13,18,29,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, color: '#e8edf5' }} />
                    <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                    <Line type="monotone" dataKey="inspections" stroke="#2f6bff" strokeWidth={2} dot={false} name="Inspections" />
                    <Line type="monotone" dataKey="violations" stroke="#dc2626" strokeWidth={2} dot={false} name="Violations" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title={t("Check post comparison")} subtitle={t("Inspections per check post")}>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.checkpost_comparison} layout="vertical" margin={{ top: 5, right: 20, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} stroke="#64748b" />
                    <YAxis type="category" dataKey="label" tick={{ fontSize: 10 }} width={150} stroke="#64748b" />
                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(13,18,29,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, color: '#e8edf5' }} />
                    <Bar dataKey="value" fill="#2f6bff" name="Inspections" radius={[0, 2, 2, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title={t("Vehicle category")} subtitle={t("Inspected vehicles by type")}>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.vehicle_category} dataKey="value" nameKey="label" outerRadius={90} label={{ fontSize: 11, fill: '#cbd5e1' }}>
                      {data.vehicle_category.map((entry, index) => (
                        <Cell key={entry.label} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(13,18,29,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, color: '#e8edf5' }} />
                    <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title={t("Violation category")} subtitle={t("Violations in this window")}>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.violation_category} layout="vertical" margin={{ top: 5, right: 24, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} stroke="#64748b" />
                    <YAxis
                      type="category"
                      dataKey="label"
                      tick={{ fontSize: 9 }}
                      interval={0}
                      width={170}
                      stroke="#64748b"
                      tickFormatter={(v) => v.replaceAll('_', ' ')}
                    />
                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(13,18,29,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, color: '#e8edf5' }} formatter={(value, name, props) => [value, props.payload.label]} />
                    <Bar dataKey="value" fill="#dc2626" radius={[0, 2, 2, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title={t("Incident status")} subtitle={t("Incidents opened in this window")}>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.incident_status} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#64748b" tickFormatter={(v) => v.replaceAll('_', ' ')} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} stroke="#64748b" />
                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(13,18,29,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, color: '#e8edf5' }} />
                    <Bar dataKey="value" fill="#d97706" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title={t("Violation severity")} subtitle={t("Severity mix in this window")}>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.severity_breakdown} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} stroke="#64748b" />
                    <Tooltip contentStyle={{ fontSize: 12, background: 'rgba(13,18,29,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, color: '#e8edf5' }} />
                    <Bar dataKey="value" fill="#7c3aed" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
