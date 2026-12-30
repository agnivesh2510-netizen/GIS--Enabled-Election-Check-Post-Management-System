import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  Badge, Card, EmptyState, ErrorState, PageHeader, Pagination, Spinner, formatCurrency, formatDateTime,
} from '../components/ui'
import { t } from '../i18n'

const APPROVERS = ['SUPER_ADMIN', 'SENIOR_OFFICER', 'SUPERVISORY_OFFICER']

export default function CashGoods() {
  const { user } = useAuth()
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ record_type: '', approval_status: '', detention_status: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const canApprove = APPROVERS.includes(user?.role)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), page_size: '20' })
      Object.entries(filters).forEach(([key, value]) => value && params.set(key, value))
      const res = await api.get(`/cash-goods?${params.toString()}`)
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
  }, [page, filters.record_type, filters.approval_status, filters.detention_status])

  async function decide(id, status) {
    try {
      await api.patch(`/cash-goods/${id}/approval`, { approval_status: status })
      toast.success(`Record ${status.toLowerCase()}`)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function detention(id, status) {
    try {
      await api.patch(`/cash-goods/${id}/detention`, { detention_status: status })
      toast.success(`Detention set to ${status.toLowerCase()}`)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const totals = rows.reduce((acc, row) => acc + (row.estimated_value || 0), 0)

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Cash, goods and prohibited material")}
        subtitle={t("Every record captured during an inspection. Detention or referral needs supervisory approval.")}
      />

      <Card bodyClassName="p-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-36">
            <label className="label">{t("Type")}</label>
            <select className="input" value={filters.record_type} onChange={(e) => setFilters({ ...filters, record_type: e.target.value })}>
              <option value="">{t("All")}</option>
              {['CASH', 'GOODS', 'PROHIBITED'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="w-40">
            <label className="label">{t("Approval")}</label>
            <select className="input" value={filters.approval_status} onChange={(e) => setFilters({ ...filters, approval_status: e.target.value })}>
              <option value="">{t("All")}</option>
              {['PENDING', 'APPROVED', 'REJECTED'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="w-40">
            <label className="label">{t("Detention")}</label>
            <select className="input" value={filters.detention_status} onChange={(e) => setFilters({ ...filters, detention_status: e.target.value })}>
              <option value="">{t("All")}</option>
              {['NONE', 'DETAINED', 'REFERRED', 'RELEASED'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="ml-auto rounded border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-slate-300">
            {t("Page value:")} <span className="font-semibold tabular-nums text-slate-50">{formatCurrency(totals)}</span>
          </div>
        </div>
      </Card>

      <Card bodyClassName="p-0">
        {loading ? (
          <Spinner label={t("Loading records")} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : rows.length === 0 ? (
          <EmptyState title={t("No cash or goods records")} hint={t("Records are added from an inspection.")} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("Type")}</th>
                    <th>{t("Description")}</th>
                    <th className="text-right">{t("Quantity")}</th>
                    <th className="text-right">{t("Value")}</th>
                    <th>{t("Inspection")}</th>
                    <th>{t("Detention")}</th>
                    <th>{t("Approval")}</th>
                    <th>{t("Recorded")}</th>
                    <th className="text-right">{t("Action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="font-medium">{row.record_type}</td>
                      <td className="max-w-64 text-slate-300">{row.description}</td>
                      <td className="text-right tabular-nums">{row.quantity ?? '--'} {row.unit || ''}</td>
                      <td className="text-right tabular-nums">{formatCurrency(row.estimated_value, row.currency)}</td>
                      <td>
                        <Link to={`/inspections/${row.inspection_id}`} className="text-xs text-sky-400 hover:underline">
                          {t("Open inspection")}
                        </Link>
                      </td>
                      <td>
                        {canApprove ? (
                          <select
                            className="rounded border border-white/[0.12] bg-white/[0.04] px-1.5 py-1 text-[11px]"
                            value={row.detention_status}
                            onChange={(e) => detention(row.id, e.target.value)}
                          >
                            {['NONE', 'DETAINED', 'REFERRED', 'RELEASED'].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          <Badge value={row.detention_status} />
                        )}
                      </td>
                      <td><Badge value={row.approval_status} /></td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.created_at)}</td>
                      <td className="text-right">
                        {canApprove ? (
                          <div className="flex justify-end gap-1">
                            <button className="btn-ghost px-2 py-1 text-[11px] text-emerald-300" onClick={() => decide(row.id, 'APPROVED')}>
                              {t("Approve")}
                            </button>
                            <button className="btn-ghost px-2 py-1 text-[11px] text-rose-300" onClick={() => decide(row.id, 'REJECTED')}>
                              {t("Reject")}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">{t("Supervisory approval")}</span>
                        )}
                      </td>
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
