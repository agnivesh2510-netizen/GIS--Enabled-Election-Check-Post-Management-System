import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { api } from '../api/client'
import { Badge, Card, EmptyState, ErrorState, PageHeader, Spinner, formatDate, formatDateTime } from '../components/ui'
import { t } from '../i18n'

export default function Drivers() {
  const [tab, setTab] = useState('drivers')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  async function load(nextTab = tab) {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (status) params.set('verification_status', status)
      const res = await api.get(`/people/${nextTab}?${params.toString()}`)
      setRows(res.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(tab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Driver and passenger verification")}
        subtitle={t("Identification records captured at inspection, with their verification state.")}
      />

      <Card bodyClassName="p-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex rounded border border-white/[0.12] p-0.5">
            {['drivers', 'passengers'].map((value) => (
              <button
                key={value}
                className={`rounded px-3 py-1.5 text-xs font-medium capitalize ${
                  tab === value ? 'bg-blue-500/90 text-white' : 'text-slate-300 hover:bg-white/[0.05]'
                }`}
                onClick={() => setTab(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <form
            className="flex flex-1 flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              load()
            }}
          >
            <div className="min-w-48 flex-1">
              <label className="label">{t("Search")}</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  className="input pl-9"
                  placeholder={tab === 'drivers' ? 'Name, licence or vehicle' : 'Name or vehicle'}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="w-40">
              <label className="label">{t("Verification")}</label>
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">{t("All")}</option>
                {['PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <button className="btn-primary">{t("Filter")}</button>
          </form>
        </div>
      </Card>

      <Card bodyClassName="p-0">
        {loading ? (
          <Spinner label={`Loading ${tab}`} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => load()} />
        ) : rows.length === 0 ? (
          <EmptyState title={`No ${tab} found`} hint={t("Records appear here once an inspection is registered.")} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("Name")}</th>
                  {tab === 'drivers' ? <th>{t("Licence")}</th> : <th>{t("ID")}</th>}
                  <th>{t("Vehicle")}</th>
                  <th>{t("Inspection")}</th>
                  <th>{t("Check post")}</th>
                  {tab === 'drivers' ? <th>{t("Expiry")}</th> : <th>{t("Seat")}</th>}
                  <th>{t("Status")}</th>
                  <th>{t("Inspected")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="font-medium text-slate-100">{row.full_name}</td>
                    {tab === 'drivers' ? (
                      <td className="font-mono text-xs">
                        {row.licence_number || '--'}
                        <span className="ml-1 text-slate-400">{row.licence_type}</span>
                      </td>
                    ) : (
                      <td className="font-mono text-xs">{row.id_type}: {row.id_number || '--'}</td>
                    )}
                    <td className="font-mono text-xs">{row.vehicle}</td>
                    <td>
                      <Link to={`/inspections/${row.inspection_id}`} className="font-mono text-xs text-sky-400 hover:underline">
                        {row.inspection_reference}
                      </Link>
                    </td>
                    <td className="text-slate-500">{row.check_post_name}</td>
                    {tab === 'drivers' ? (
                      <td className="text-xs text-slate-500">{row.licence_expiry ? formatDate(row.licence_expiry) : '--'}</td>
                    ) : (
                      <td className="text-xs text-slate-500">{row.seat_number || '--'}</td>
                    )}
                    <td><Badge value={row.verification_status} /></td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.inspected_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
