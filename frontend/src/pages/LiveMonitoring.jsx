import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Radio, RefreshCw, Wifi, WifiOff } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../hooks/useSocket'
import { Badge, Card, EmptyState, PageHeader, Spinner, formatDateTime, relativeTime } from '../components/ui'
import { t } from '../i18n'

const EVENT_LABELS = {
  inspection_created: 'New inspection',
  inspection_updated: 'Inspection updated',
  violation_created: 'New violation',
  violation_updated: 'Violation updated',
  incident_created: 'Incident opened',
  incident_updated: 'Incident updated',
  checkpost_status_changed: 'Check post status changed',
  checkpost_created: 'Check post created',
  document_verified: 'Document verified',
  cash_goods_detained: 'Cash or goods detained',
  cash_goods_approved: 'Cash or goods approved',
  evidence_uploaded: 'Evidence uploaded',
}

const TONES = {
  inspection_created: 'blue',
  violation_created: 'amber',
  incident_created: 'red',
  checkpost_status_changed: 'violet',
}

export default function LiveMonitoring() {
  const { token } = useAuth()
  const [snapshot, setSnapshot] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(() => {
    api
      .get('/dashboard/live')
      .then((res) => setSnapshot(res.data))
      .catch(() => setSnapshot(null))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    refresh()
    const timer = window.setInterval(refresh, 30000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const { connected, events } = useSocket({
    token,
    onEvent: (payload) => {
      if (payload.type !== 'connected' && payload.type !== 'pong') refresh()
    },
  })

  const counts = events.reduce((acc, event) => {
    acc[event.type] = (acc[event.type] || 0) + 1
    return acc
  }, {})

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Live monitoring")}
        subtitle={t("Events pushed from the API over a WebSocket as inspections, violations, incidents and status changes happen.")}
        actions={
          <>
            <span
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
                connected ? 'bg-emerald-50 text-emerald-300' : 'bg-red-50 text-rose-300'
              }`}
            >
              {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
              {connected ? 'Connected' : 'Reconnecting'}
            </span>
            <button className="btn-ghost" onClick={refresh}>
              <RefreshCw size={14} /> {t("Refresh")}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {['inspection_created', 'violation_created', 'incident_created', 'checkpost_status_changed'].map((type) => (
          <div key={type} className="card p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{EVENT_LABELS[type]}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-50">{counts[type] || 0}</p>
            <p className="text-[11px] text-slate-400">this session</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title={t("Event stream")} subtitle={t("Newest first. Events come from real API actions, not simulated timers.")}>
          {events.length === 0 ? (
            <EmptyState
              title={t("Listening for events")}
              hint={t("Register an inspection or report a violation in another tab and it will appear here immediately.")}
            />
          ) : (
            <ul className="max-h-96 divide-y divide-white/[0.06] overflow-y-auto">
              {events.map((event, index) => (
                <li key={`${event.timestamp}-${index}`} className="flex items-start gap-3 py-2">
                  <span className="mt-1 rounded bg-white/[0.05] p-1.5 text-slate-500">
                    <Activity size={13} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-slate-100">{EVENT_LABELS[event.type] || event.type}</p>
                      <Badge tone={TONES[event.type] || 'slate'}>{event.type.split('_')[0]}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {event.data?.reference_number || event.data?.name || event.data?.title || 'Update received'}
                      {event.data?.vehicle ? ` · ${event.data.vehicle}` : ''}
                      {event.data?.check_post_name ? ` · ${event.data.check_post_name}` : ''}
                    </p>
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">{relativeTime(event.timestamp)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={t("Latest inspections")} subtitle={`${snapshot?.connected_clients ?? 0} clients connected`}>
          {loading ? (
            <Spinner />
          ) : snapshot?.recent_inspections?.length ? (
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
                  {snapshot.recent_inspections.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <Link to={`/inspections/${row.id}`} className="font-mono text-xs text-sky-400 hover:underline">
                          {row.reference_number}
                        </Link>
                      </td>
                      <td className="font-medium">{row.vehicle}</td>
                      <td className="text-slate-500">{row.check_post}</td>
                      <td><Badge value={row.status} /></td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.inspected_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title={t("No inspections yet")} />
          )}
          <div className="mt-3 flex items-center gap-2 rounded border border-white/[0.08] bg-white/[0.03] p-2 text-[11px] text-slate-500">
            <Radio size={13} /> {t("The socket reconnects with exponential backoff if the connection drops.")}
          </div>
        </Card>
      </div>
    </div>
  )
}
