import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, RefreshCw, Search } from 'lucide-react'
import { api } from '../api/client'
import {
  Badge, Card, EmptyState, ErrorState, PageHeader, Pagination, Spinner, formatDateTime,
} from '../components/ui'
import { t } from '../i18n'

export default function Inspections() {
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [posts, setPosts] = useState([])
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    check_post_id: params.get('check_post_id') || '',
  })

  async function load() {
    setLoading(true)
    setError('')
    try {
      const query = new URLSearchParams({ page: String(page), page_size: '20' })
      if (filters.search) query.set('search', filters.search)
      if (filters.status) query.set('status', filters.status)
      if (filters.check_post_id) query.set('check_post_id', filters.check_post_id)
      const res = await api.get(`/inspections?${query.toString()}`)
      setRows(res.data.items)
      setTotal(res.data.total)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api.get('/check-posts?page_size=100').then((res) => setPosts(res.data.items)).catch(() => setPosts([]))
  }, [])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filters.status, filters.check_post_id])

  function submit(event) {
    event.preventDefault()
    setPage(1)
    if (filters.check_post_id) params.set('check_post_id', filters.check_post_id)
    else params.delete('check_post_id')
    setParams(params)
    load()
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Vehicle inspections")}
        subtitle={t("Every inspection recorded at a check post, with its driver, passengers, documents and cash records.")}
        actions={
          <>
            <button className="btn-ghost" onClick={load}>
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {t("Refresh")}
            </button>
            <Link to="/inspections/new" className="btn-primary">
              <Plus size={14} /> {t("New inspection")}
            </Link>
          </>
        }
      />

      <Card bodyClassName="p-3">
        <form className="flex flex-wrap items-end gap-2" onSubmit={submit}>
          <div className="min-w-48 flex-1">
            <label className="label">{t("Registration number or reference")}</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                className="input pl-9"
                placeholder={t("KA-14-MA-1234 or INS-2026...")}
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>
          <div className="w-40">
            <label className="label">{t("Status")}</label>
            <select
              className="input"
              value={filters.status}
              onChange={(e) => {
                setPage(1)
                setFilters({ ...filters, status: e.target.value })
              }}
            >
              <option value="">{t("All")}</option>
              {['COMPLETED', 'PENDING', 'IN_PROGRESS', 'CANCELLED'].map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="w-56">
            <label className="label">{t("Check post")}</label>
            <select
              className="input"
              value={filters.check_post_id}
              onChange={(e) => {
                setPage(1)
                setFilters({ ...filters, check_post_id: e.target.value })
              }}
            >
              <option value="">{t("All check posts")}</option>
              {posts.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <button className="btn-primary">{t("Search")}</button>
        </form>
      </Card>

      <Card bodyClassName="p-0">
        {loading ? (
          <Spinner label={t("Loading inspections")} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : rows.length === 0 ? (
          <EmptyState
            title={t("No inspections found")}
            hint={t("Try a different registration number, or register a new inspection.")}
            action={<Link to="/inspections/new" className="btn-primary mt-2"><Plus size={14} /> {t("New inspection")}</Link>}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("Reference")}</th>
                    <th>{t("Vehicle")}</th>
                    <th>{t("Check post")}</th>
                    <th>{t("Officer")}</th>
                    <th>{t("Type")}</th>
                    <th>{t("Driver")}</th>
                    <th>{t("Violations")}</th>
                    <th>{t("Status")}</th>
                    <th>{t("Inspected at")}</th>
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
                      <td>
                        <p className="font-medium text-slate-100">{row.vehicle?.registration_number}</p>
                        <p className="text-[11px] text-slate-500">
                          {[row.vehicle?.make, row.vehicle?.model].filter(Boolean).join(' ') || row.vehicle?.vehicle_type}
                        </p>
                      </td>
                      <td className="text-slate-500">{row.check_post_name}</td>
                      <td className="whitespace-nowrap text-slate-500">{row.officer_name}</td>
                      <td className="text-xs text-slate-500">{row.inspection_type.replace('_', ' ')}</td>
                      <td className="text-right tabular-nums">{row.driver_count}</td>
                      <td className="text-right tabular-nums">{row.violation_count}</td>
                      <td><Badge value={row.status} /></td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.inspected_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={20} total={total} onPage={setPage} />
          </>
        )}
      </Card>
    </div>
  )
}
