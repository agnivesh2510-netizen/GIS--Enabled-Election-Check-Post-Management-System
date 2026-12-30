import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  Badge, Card, EmptyState, ErrorState, PageHeader, Pagination, Spinner, formatDate,
} from '../components/ui'
import { t } from '../i18n'

const VERIFIERS = ['SUPER_ADMIN', 'SENIOR_OFFICER', 'SUPERVISORY_OFFICER']

export default function Documents() {
  const { user } = useAuth()
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ status: 'PENDING', document_type: '', search: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const canVerify = VERIFIERS.includes(user?.role)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), page_size: '20' })
      if (filters.status) params.set('status', filters.status)
      if (filters.document_type) params.set('document_type', filters.document_type)
      if (filters.search) params.set('search', filters.search)
      const res = await api.get(`/documents?${params.toString()}`)
      setRows(res.data.items)
      setTotal(res.data.total)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filters.status, filters.document_type])

  async function act(id, status) {
    try {
      await api.patch(`/documents/${id}/verify`, { status })
      toast.success(`Document ${status.toLowerCase()}`)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Document verification")}
        subtitle={t("Licence, RC, insurance and permit records. Only supervisory or senior officers can verify manually.")}
      />

      <Card bodyClassName="p-3">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setPage(1)
            load()
          }}
        >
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
              {['PENDING', 'VERIFIED', 'EXPIRED', 'REJECTED'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="w-40">
            <label className="label">{t("Type")}</label>
            <select
              className="input"
              value={filters.document_type}
              onChange={(e) => {
                setPage(1)
                setFilters({ ...filters, document_type: e.target.value })
              }}
            >
              <option value="">{t("All")}</option>
              {['RC', 'INSURANCE', 'LICENCE', 'PERMIT', 'POLLUTION', 'OTHER'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="min-w-48 flex-1">
            <label className="label">{t("Search")}</label>
            <input
              className="input"
              placeholder={t("Document number or inspection reference")}
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <button className="btn-primary">{t("Search")}</button>
        </form>
      </Card>

      <Card bodyClassName="p-0">
        {loading ? (
          <Spinner label={t("Loading documents")} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : rows.length === 0 ? (
          <EmptyState title={t("No documents match")} hint={t("Change the status filter to see verified or expired documents.")} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("Type")}</th>
                    <th>{t("Number")}</th>
                    <th>{t("Authority")}</th>
                    <th>{t("Expiry")}</th>
                    <th>{t("Inspection")}</th>
                    <th>{t("Status")}</th>
                    <th>{t("Verified by")}</th>
                    {canVerify ? <th className="text-right">{t("Action")}</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="font-medium">{row.document_type}</td>
                      <td className="font-mono text-xs">{row.document_number || '--'}</td>
                      <td className="text-slate-500">{row.issuing_authority || '--'}</td>
                      <td className="text-xs text-slate-500">{row.expiry_date ? formatDate(row.expiry_date) : '--'}</td>
                      <td>
                        <Link to={`/inspections/${row.inspection_id}`} className="text-xs text-sky-400 hover:underline">
                          {t("Open inspection")}
                        </Link>
                      </td>
                      <td><Badge value={row.status} /></td>
                      <td className="text-xs text-slate-500">{row.verified_by_name || '--'}</td>
                      {canVerify ? (
                        <td className="text-right">
                          <div className="flex justify-end gap-1">
                            <button className="btn-ghost px-2 py-1 text-[11px] text-emerald-300" onClick={() => act(row.id, 'VERIFIED')}>
                              <CheckCircle2 size={12} /> {t("Verify")}
                            </button>
                            <button className="btn-ghost px-2 py-1 text-[11px] text-rose-300" onClick={() => act(row.id, 'REJECTED')}>
                              <XCircle size={12} /> {t("Reject")}
                            </button>
                          </div>
                        </td>
                      ) : null}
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
