import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  Badge, Card, EmptyState, ErrorState, Field, Modal, PageHeader, Pagination, Spinner, formatDateTime,
} from '../components/ui'
import { t } from '../i18n'

const CATEGORIES = [
  'DOCUMENT_VIOLATION', 'OVERLOADING', 'CASH_CARRYING', 'PROHIBITED_GOODS',
  'MODEL_CODE_VIOLATION', 'SUSPICIOUS_MOVEMENT', 'TRANSPORT_VIOLATION', 'OTHER',
]
const STATUSES = ['REPORTED', 'UNDER_REVIEW', 'INVESTIGATION', 'RESOLVED', 'CLOSED']

export default function Violations() {
  const { user, isCommand } = useAuth()
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ status: '', severity: '', category: '', search: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const [inspections, setInspections] = useState([])
  const [officers, setOfficers] = useState([])
  const [form, setForm] = useState({
    inspection_id: '', category: 'DOCUMENT_VIOLATION', description: '', severity: 'MEDIUM', assigned_officer_id: '',
  })

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), page_size: '20' })
      Object.entries(filters).forEach(([key, value]) => value && params.set(key, value))
      const res = await api.get(`/violations?${params.toString()}`)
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
  }, [page, filters.status, filters.severity, filters.category])

  useEffect(() => {
    const preset = searchParams.get('inspection_id')
    if (preset) {
      openCreate(preset)
      setSearchParams({}, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function openCreate(presetInspection) {
    setModal(true)
    if (presetInspection) setForm((current) => ({ ...current, inspection_id: String(presetInspection) }))
    try {
      const [insp, off] = await Promise.all([api.get('/inspections?page_size=50'), api.get('/users/officers')])
      setInspections(insp.data.items)
      setOfficers(off.data)
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function create(event) {
    event.preventDefault()
    try {
      await api.post('/violations', {
        inspection_id: form.inspection_id ? Number(form.inspection_id) : null,
        category: form.category,
        description: form.description || null,
        severity: form.severity,
        assigned_officer_id: form.assigned_officer_id ? Number(form.assigned_officer_id) : null,
      })
      toast.success('Violation reported')
      setModal(false)
      setForm({ inspection_id: '', category: 'DOCUMENT_VIOLATION', description: '', severity: 'MEDIUM', assigned_officer_id: '' })
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function update(id, patch) {
    try {
      await api.patch(`/violations/${id}`, patch)
      toast.success('Violation updated')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Violations")}
        subtitle={t("Reported, reviewed, investigated and closed violations, each linked to an inspection.")}
        actions={
          <button className="btn-primary" onClick={() => openCreate()}>
            <Plus size={14} /> {t("Report violation")}
          </button>
        }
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
            <select className="input" value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }) }}>
              <option value="">{t("All")}</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="w-32">
            <label className="label">{t("Severity")}</label>
            <select className="input" value={filters.severity} onChange={(e) => { setPage(1); setFilters({ ...filters, severity: e.target.value }) }}>
              <option value="">{t("All")}</option>
              {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="w-52">
            <label className="label">{t("Category")}</label>
            <select className="input" value={filters.category} onChange={(e) => { setPage(1); setFilters({ ...filters, category: e.target.value }) }}>
              <option value="">{t("All")}</option>
              {CATEGORIES.map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
            </select>
          </div>
          <div className="min-w-40 flex-1">
            <label className="label">{t("Search")}</label>
            <input className="input" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder={t("Reference or description")} />
          </div>
          <button className="btn-primary">{t("Search")}</button>
        </form>
      </Card>

      <Card bodyClassName="p-0">
        {loading ? (
          <Spinner label={t("Loading violations")} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : rows.length === 0 ? (
          <EmptyState
            title={t("No violations recorded yet")}
            hint={t("Report the first one here, or raise it from an inspection so it stays linked to the vehicle and check post.")}
            action={
              <button className="btn-primary" onClick={() => openCreate()}>
                <Plus size={14} /> {t("Report violation")}
              </button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("Reference")}</th>
                    <th>{t("Category")}</th>
                    <th>{t("Severity")}</th>
                    <th>{t("Inspection")}</th>
                    <th>{t("Check post")}</th>
                    <th>{t("Assigned to")}</th>
                    <th>{t("Status")}</th>
                    <th>{t("Reported")}</th>
                    <th className="text-right">{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap font-mono text-xs">{row.reference_number}</td>
                      <td className="font-medium">{row.category.replaceAll('_', ' ')}</td>
                      <td><Badge value={row.severity} /></td>
                      <td>
                        {row.inspection_id ? (
                          <Link to={`/inspections/${row.inspection_id}`} className="font-mono text-xs text-sky-400 hover:underline">
                            {row.inspection_reference}
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">--</span>
                        )}
                      </td>
                      <td className="text-slate-500">{row.check_post_name || '--'}</td>
                      <td className="text-slate-500">{row.assigned_officer_name || 'Unassigned'}</td>
                      <td>
                        <select
                          className="rounded border border-white/[0.12] bg-white/[0.04] px-1.5 py-1 text-[11px]"
                          value={row.status}
                          onChange={(e) => update(row.id, { status: e.target.value })}
                          disabled={!isCommand && !['REPORTED', 'UNDER_REVIEW'].includes(row.status)}
                        >
                          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                        </select>
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.reported_at)}</td>
                      <td className="text-right">
                        {isCommand ? (
                          <select
                            className="rounded border border-white/[0.12] bg-white/[0.04] px-1.5 py-1 text-[11px]"
                            value={row.assigned_officer_id || ''}
                            onChange={(e) => update(row.id, { assigned_officer_id: e.target.value ? Number(e.target.value) : null })}
                          >
                            <option value="">{t("Unassigned")}</option>
                            {officers.map((officer) => (
                              <option key={officer.id} value={officer.id}>{officer.full_name}</option>
                            ))}
                          </select>
                        ) : null}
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

      <Modal
        open={modal}
        title={t("Report a violation")}
        onClose={() => setModal(false)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModal(false)}>{t("Cancel")}</button>
            <button className="btn-primary" onClick={create}>{t("Report violation")}</button>
          </>
        }
      >
        <form className="space-y-3" onSubmit={create}>
          {inspections.length === 0 ? (
            <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-200">
              No inspections exist yet. A violation is strongest when it is linked to one, so register an inspection first, or report it unlinked below.
              <Link to="/inspections/new" className="ml-1 underline">{t("Register an inspection")}</Link>
            </div>
          ) : null}
          <Field label={t("Linked inspection")} hint={user?.role === 'CHECKPOST_OFFICER' ? 'Required for your role' : 'Optional'}>
            <select className="input" value={form.inspection_id} onChange={(e) => setForm({ ...form, inspection_id: e.target.value })}>
              <option value="">{t("No inspection")}</option>
              {inspections.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.reference_number} · {row.vehicle?.registration_number} · {row.check_post_name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("Category")}>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.replaceAll('_', ' ')}</option>)}
              </select>
            </Field>
            <Field label={t("Severity")}>
              <select className="input" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label={t("Description")}>
            <textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label={t("Assign to officer")}>
            <select className="input" value={form.assigned_officer_id} onChange={(e) => setForm({ ...form, assigned_officer_id: e.target.value })}>
              <option value="">{t("Unassigned")}</option>
              {officers.map((officer) => (
                <option key={officer.id} value={officer.id}>{officer.full_name} ({officer.role.replaceAll('_', ' ')})</option>
              ))}
            </select>
          </Field>
        </form>
      </Modal>
    </div>
  )
}
