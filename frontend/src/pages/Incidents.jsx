import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  Badge, Card, EmptyState, ErrorState, Field, Modal, PageHeader, Pagination, Spinner, formatDateTime,
} from '../components/ui'
import { t } from '../i18n'

const STATUSES = ['OPEN', 'IN_PROGRESS', 'PENDING_REVIEW', 'CLOSED']

export default function Incidents() {
  const { isCommand } = useAuth()
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ status: '', search: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [createModal, setCreateModal] = useState(false)
  const [detail, setDetail] = useState(null)
  const [violations, setViolations] = useState([])
  const [officers, setOfficers] = useState([])
  const [form, setForm] = useState({ violation_id: '', title: '', description: '', investigating_officer_id: '' })
  const [update, setUpdate] = useState({ status: '', investigation_remarks: '', actions_taken: '', note: '' })

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), page_size: '20' })
      if (filters.status) params.set('status', filters.status)
      if (filters.search) params.set('search', filters.search)
      const res = await api.get(`/incidents?${params.toString()}`)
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
  }, [page, filters.status])

  async function openCreate() {
    setCreateModal(true)
    try {
      const [vio, off] = await Promise.all([api.get('/violations?page_size=100'), api.get('/users/officers')])
      setViolations(vio.data.items)
      setOfficers(off.data)
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function create(event) {
    event.preventDefault()
    try {
      await api.post('/incidents', {
        violation_id: form.violation_id ? Number(form.violation_id) : null,
        title: form.title,
        description: form.description || null,
        investigating_officer_id: form.investigating_officer_id ? Number(form.investigating_officer_id) : null,
      })
      toast.success('Incident opened')
      setCreateModal(false)
      setForm({ violation_id: '', title: '', description: '', investigating_officer_id: '' })
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  function openDetail(row) {
    setDetail(row)
    setUpdate({
      status: row.status,
      investigation_remarks: row.investigation_remarks || '',
      actions_taken: row.actions_taken || '',
      note: '',
    })
  }

  async function saveUpdate(event) {
    event.preventDefault()
    try {
      const res = await api.patch(`/incidents/${detail.id}`, {
        status: update.status,
        investigation_remarks: update.investigation_remarks || null,
        actions_taken: update.actions_taken || null,
        note: update.note || null,
      })
      toast.success('Incident updated')
      setDetail(res.data)
      setUpdate({ ...update, note: '' })
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Incident management")}
        subtitle={t("Cases opened from a violation, with the investigating officer, remarks and a full status history.")}
        actions={
          isCommand ? (
            <button className="btn-primary" onClick={openCreate}>
              <Plus size={14} /> {t("Open incident")}
            </button>
          ) : null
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
          <div className="w-44">
            <label className="label">{t("Status")}</label>
            <select className="input" value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }) }}>
              <option value="">{t("All")}</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="min-w-48 flex-1">
            <label className="label">{t("Search")}</label>
            <input className="input" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder={t("Reference or title")} />
          </div>
          <button className="btn-primary">{t("Search")}</button>
        </form>
      </Card>

      <Card bodyClassName="p-0">
        {loading ? (
          <Spinner label={t("Loading incidents")} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : rows.length === 0 ? (
          <EmptyState title={t("No incidents found")} hint={t("Open an incident from a reported violation.")} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("Reference")}</th>
                    <th>{t("Title")}</th>
                    <th>{t("Violation")}</th>
                    <th>{t("Investigator")}</th>
                    <th>{t("Status")}</th>
                    <th>{t("Opened")}</th>
                    <th>{t("Closed")}</th>
                    <th className="text-right">{t("Action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap font-mono text-xs">{row.reference_number}</td>
                      <td className="max-w-64 font-medium text-slate-100">{row.title}</td>
                      <td className="font-mono text-xs text-slate-500">{row.violation_reference || '--'}</td>
                      <td className="text-slate-500">{row.investigating_officer_name || 'Unassigned'}</td>
                      <td><Badge value={row.status} /></td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.opened_at)}</td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{row.closed_at ? formatDateTime(row.closed_at) : '--'}</td>
                      <td className="text-right">
                        <button className="btn-ghost px-2 py-1 text-[11px]" onClick={() => openDetail(row)}>
                          {t("Open")}
                        </button>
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
        open={createModal}
        title={t("Open an incident")}
        onClose={() => setCreateModal(false)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setCreateModal(false)}>{t("Cancel")}</button>
            <button className="btn-primary" onClick={create}>{t("Open incident")}</button>
          </>
        }
      >
        <form className="space-y-3" onSubmit={create}>
          <Field label={t("Linked violation")}>
            <select className="input" value={form.violation_id} onChange={(e) => setForm({ ...form, violation_id: e.target.value })}>
              <option value="">{t("No linked violation")}</option>
              {violations.map((v) => (
                <option key={v.id} value={v.id}>{v.reference_number} · {v.category.replaceAll('_', ' ')}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Title")}>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </Field>
          <Field label={t("Description")}>
            <textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label={t("Investigating officer")}>
            <select className="input" value={form.investigating_officer_id} onChange={(e) => setForm({ ...form, investigating_officer_id: e.target.value })}>
              <option value="">{t("Unassigned")}</option>
              {officers.map((officer) => (
                <option key={officer.id} value={officer.id}>{officer.full_name} ({officer.role.replaceAll('_', ' ')})</option>
              ))}
            </select>
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(detail)}
        title={detail ? `${detail.reference_number} · ${detail.title}` : 'Incident'}
        onClose={() => setDetail(null)}
        wide
        footer={<button className="btn-ghost" onClick={() => setDetail(null)}>{t("Close")}</button>}
      >
        {detail ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              {[
                ['Status', detail.status],
                ['Violation', detail.violation_reference || '--'],
                ['Investigator', detail.investigating_officer_name || 'Unassigned'],
                ['Opened', formatDateTime(detail.opened_at)],
                ['Closed', detail.closed_at ? formatDateTime(detail.closed_at) : '--'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[11px] uppercase text-slate-500">{label}</dt>
                  <dd className="text-slate-100">{value}</dd>
                </div>
              ))}
              <div className="col-span-2 sm:col-span-3">
                <dt className="text-[11px] uppercase text-slate-500">{t("Description")}</dt>
                <dd className="text-slate-200">{detail.description || '--'}</dd>
              </div>
            </dl>

            {isCommand ? (
              <form className="space-y-3 rounded border border-white/[0.08] p-3" onSubmit={saveUpdate}>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("Update investigation")}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("Status")}>
                    <select className="input" value={update.status} onChange={(e) => setUpdate({ ...update, status: e.target.value })}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </Field>
                  <Field label={t("History note")} hint={t("Recorded in the incident history")}>
                    <input className="input" value={update.note} onChange={(e) => setUpdate({ ...update, note: e.target.value })} />
                  </Field>
                </div>
                <Field label={t("Investigation remarks")}>
                  <textarea className="input min-h-16" value={update.investigation_remarks} onChange={(e) => setUpdate({ ...update, investigation_remarks: e.target.value })} />
                </Field>
                <Field label={t("Actions taken")}>
                  <textarea className="input min-h-16" value={update.actions_taken} onChange={(e) => setUpdate({ ...update, actions_taken: e.target.value })} />
                </Field>
                <div className="flex justify-end">
                  <button className="btn-primary">{t("Save update")}</button>
                </div>
              </form>
            ) : null}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("History")}</p>
              {detail.history?.length ? (
                <ol className="space-y-2 border-l border-white/[0.08] pl-3">
                  {detail.history.map((entry) => (
                    <li key={entry.id} className="relative">
                      <span className="absolute -left-[19px] top-1 h-2 w-2 rounded-full bg-blue-500/90" />
                      <p className="text-xs font-medium text-slate-100">{entry.note}</p>
                      <p className="text-[11px] text-slate-500">
                        {entry.status ? `${entry.status.replace('_', ' ')} · ` : ''}
                        {entry.actor_name || 'System'} · {formatDateTime(entry.created_at)}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-slate-500">{t("No history recorded.")}</p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
