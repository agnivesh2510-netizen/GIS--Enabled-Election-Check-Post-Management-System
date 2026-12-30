import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronDown, Eye, Pencil, Plus, RefreshCw, ShieldCheck } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  Badge, Card, EmptyState, ErrorState, Field, Modal, PageHeader, Pagination, Spinner, formatDateTime,
} from '../components/ui'
import { t } from '../i18n'

const STATUS_OPTIONS = ['ACTIVE', 'MAINTENANCE', 'INACTIVE', 'SEASONAL']
const STATUS_DOT = {
  ACTIVE: '#12a150',
  MAINTENANCE: '#d97706',
  INACTIVE: '#94a3b8',
  SEASONAL: '#7c3aed',
}

function StatusMenu({ value, onSelect }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onDoc = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={t("Change operational status")}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-slate-100 transition-colors hover:border-white/40 hover:bg-white/[0.1]"
      >
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS_DOT[value] || '#94a3b8' }} />
        {value}
        <ChevronDown size={12} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>
      {open ? (
        <div
          role="listbox"
          className="absolute left-0 top-full z-40 mt-1 w-44 overflow-hidden rounded-lg border border-white/15 bg-slate-900/95 py-1 shadow-2xl backdrop-blur"
        >
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              role="option"
              aria-selected={status === value}
              className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors hover:bg-white/10 ${
                status === value ? 'text-sky-300' : 'text-slate-200'
              }`}
              onClick={() => {
                setOpen(false)
                if (status !== value) onSelect(status)
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS_DOT[status] }} />
              {status}
              {status === value ? <Check size={12} className="ml-auto" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

const EMPTY = {
  name: '',
  code: '',
  latitude: '13.9299',
  longitude: '75.5681',
  jurisdiction: '',
  category: 'HIGHWAY',
  assigned_station_id: '',
  operational_status: 'ACTIVE',
  address: '',
  contact_number: '',
}

export default function CheckPosts() {
  const { isAdmin, user } = useAuth()
  const toast = useToast()
  const canEditStatus = ['SUPER_ADMIN', 'SENIOR_OFFICER'].includes(user?.role)
  const [rows, setRows] = useState([])
  const [stations, setStations] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ status: '', station_id: '', search: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), page_size: '25' })
      if (filters.status) params.set('status', filters.status)
      if (filters.station_id) params.set('station_id', filters.station_id)
      if (filters.search) params.set('search', filters.search)
      const [posts, stationRes] = await Promise.all([
        api.get(`/check-posts?${params.toString()}`),
        api.get('/stations'),
      ])
      setRows(posts.data.items)
      setTotal(posts.data.total)
      setStations(stationRes.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filters.status, filters.station_id])

  function openCreate() {
    setForm(EMPTY)
    setModal({ mode: 'create' })
  }

  function openEdit(row) {
    setForm({
      name: row.name,
      code: row.code,
      latitude: String(row.latitude),
      longitude: String(row.longitude),
      jurisdiction: row.jurisdiction || '',
      category: row.category,
      assigned_station_id: row.assigned_station_id || '',
      operational_status: row.operational_status,
      address: row.address || '',
      contact_number: row.contact_number || '',
    })
    setModal({ mode: 'edit', row })
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    const payload = {
      name: form.name,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      jurisdiction: form.jurisdiction || null,
      category: form.category,
      assigned_station_id: form.assigned_station_id ? Number(form.assigned_station_id) : null,
      operational_status: form.operational_status,
      address: form.address || null,
      contact_number: form.contact_number || null,
    }
    try {
      if (modal.mode === 'create') {
        await api.post('/check-posts', { ...payload, code: form.code })
        toast.success('Check post created')
      } else {
        await api.patch(`/check-posts/${modal.row.id}`, payload)
        toast.success('Check post updated')
      }
      setModal(null)
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function quickStatus(row, status) {
    try {
      await api.patch(`/check-posts/${row.id}`, { operational_status: status })
      toast.success(`${row.name} is now ${status}`)
      setModal((current) => (current && current.row && current.row.id === row.id
        ? { ...current, row: { ...current.row, operational_status: status } }
        : current))
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Check posts")}
        subtitle={t("Master records for every check post in the district. Change a post's status from the Status column or open View for the full record.")}
        actions={
          <>
            <button className="btn-ghost" onClick={load}>
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {t("Refresh")}
            </button>
            {isAdmin ? (
              <button className="btn-primary" onClick={openCreate}>
                <Plus size={14} /> {t("New check post")}
              </button>
            ) : null}
          </>
        }
      />

      <Card bodyClassName="p-3">
        <div className="flex flex-wrap items-end gap-2">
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
              {['ACTIVE', 'MAINTENANCE', 'INACTIVE', 'SEASONAL'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="w-56">
            <label className="label">{t("Station")}</label>
            <select
              className="input"
              value={filters.station_id}
              onChange={(e) => {
                setPage(1)
                setFilters({ ...filters, station_id: e.target.value })
              }}
            >
              <option value="">{t("All stations")}</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <form
            className="flex flex-1 items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              setPage(1)
              load()
            }}
          >
            <div className="min-w-40 flex-1">
              <label className="label">{t("Search")}</label>
              <input
                className="input"
                placeholder={t("Name or code")}
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            <button className="btn-ghost">{t("Search")}</button>
          </form>
        </div>
      </Card>

      <Card bodyClassName="p-0">
        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : rows.length === 0 ? (
          <EmptyState title={t("No check posts match these filters")} hint={t("Clear the filters or create a new check post.")} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("Check post")}</th>
                    <th>{t("Station")}</th>
                    <th>{t("Officer")}</th>
                    <th>{t("Jurisdiction")}</th>
                    <th>{t("Status")}</th>
                    <th className="text-right">{t("Inspections")}</th>
                    <th className="text-right">{t("Violations")}</th>
                    <th>{t("Last inspection")}</th>
                    <th className="text-right">{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <p className="font-medium text-slate-100">{row.name}</p>
                        <p className="font-mono text-[10px] text-slate-500">{row.code}</p>
                      </td>
                      <td className="text-slate-500">{row.station_name || '--'}</td>
                      <td className="text-slate-500">{row.officer_name || 'Unassigned'}</td>
                      <td className="text-slate-500">{row.jurisdiction || '--'}</td>
                      <td>
                        {canEditStatus ? (
                          <StatusMenu value={row.operational_status} onSelect={(status) => quickStatus(row, status)} />
                        ) : (
                          <Badge value={row.operational_status} />
                        )}
                      </td>
                      <td className="text-right tabular-nums">{row.inspection_count}</td>
                      <td className="text-right tabular-nums">{row.violation_count}</td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button className="btn-ghost px-2 py-1 text-[11px]" onClick={() => setModal({ mode: 'view', row })}>
                            <Eye size={12} /> {t("View")}
                          </button>
                          <Link to={`/inspections?check_post_id=${row.id}`} className="btn-ghost px-2 py-1 text-[11px]">
                            {t("Inspections")}
                          </Link>
                          {isAdmin ? (
                            <button className="btn-ghost px-2 py-1 text-[11px]" onClick={() => openEdit(row)}>
                              <Pencil size={12} /> {t("Edit")}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={25} total={total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={modal?.mode === 'view'}
        title={modal?.row ? modal.row.name : 'Check post'}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModal(null)}>{t("Close")}</button>
            {canEditStatus && modal?.row ? (
              <button className="btn-primary" onClick={() => openEdit(modal.row)}>
                <Pencil size={14} /> {t("Edit details")}
              </button>
            ) : null}
          </>
        }
        wide
      >
        {modal?.row ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{t("Operational status")}</span>
              {canEditStatus ? (
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_OPTIONS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => quickStatus(modal.row, status)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                        modal.row.operational_status === status
                          ? 'border-sky-400/60 bg-sky-400/15 text-sky-200'
                          : 'border-white/[0.14] bg-white/[0.04] text-slate-300 hover:border-white/35 hover:text-white'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS_DOT[status] }} />
                      {status}
                    </button>
                  ))}
                </div>
              ) : (
                <Badge value={modal.row.operational_status} />
              )}
            </div>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{t("Code")}</p>
                <p className="font-mono text-xs text-slate-200">{modal.row.code}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{t("Assigned station")}</p>
                <p className="text-slate-200">{modal.row.station_name || '--'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{t("Officer in charge")}</p>
                <p className="text-slate-200">{modal.row.officer_name || 'Unassigned'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{t("Jurisdiction")}</p>
                <p className="text-slate-200">{modal.row.jurisdiction || '--'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{t("Coordinates")}</p>
                <p className="font-mono text-xs text-slate-200">
                  {modal.row.latitude?.toFixed(4)}, {modal.row.longitude?.toFixed(4)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{t("Last inspection")}</p>
                <p className="text-slate-200">
                  {modal.row.last_inspection_at ? formatDateTime(modal.row.last_inspection_at) : 'None yet'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{t("Inspections recorded")}</p>
                <p className="tabular-nums text-slate-200">{modal.row.inspection_count}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{t("Violations linked")}</p>
                <p className="tabular-nums text-slate-200">{modal.row.violation_count}</p>
              </div>
            </div>
            <p className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[11px] text-slate-400">
              Status changes take effect immediately and appear on the GIS map marker colours and on the live monitoring feed.
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(modal) && modal?.mode !== 'view'}
        title={modal?.mode === 'create' ? 'New check post' : 'Edit check post'}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModal(null)}>{t("Cancel")}</button>
            <button className="btn-primary" onClick={save} disabled={saving}>
              <ShieldCheck size={14} /> {saving ? 'Saving' : 'Save check post'}
            </button>
          </>
        }
        wide
      >
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
          <Field label={t("Name")} className="sm:col-span-2">
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label={t("Code")} hint={modal?.mode === 'edit' ? 'Code cannot be changed after creation' : 'Unique, e.g. CP-SVD-09'}>
            <input
              className="input font-mono"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              disabled={modal?.mode === 'edit'}
              required
            />
          </Field>
          <Field label={t("Category")}>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['URBAN', 'RURAL', 'HIGHWAY', 'BORDER'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Latitude")}>
            <input className="input" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} required />
          </Field>
          <Field label={t("Longitude")}>
            <input className="input" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} required />
          </Field>
          <Field label={t("Jurisdiction")} className="sm:col-span-2">
            <input className="input" value={form.jurisdiction} onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })} />
          </Field>
          <Field label={t("Assigned station")}>
            <select
              className="input"
              value={form.assigned_station_id}
              onChange={(e) => setForm({ ...form, assigned_station_id: e.target.value })}
            >
              <option value="">{t("Unassigned")}</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Operational status")}>
            <select
              className="input"
              value={form.operational_status}
              onChange={(e) => setForm({ ...form, operational_status: e.target.value })}
            >
              {['ACTIVE', 'MAINTENANCE', 'INACTIVE', 'SEASONAL'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Address")} className="sm:col-span-2">
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label={t("Contact number")}>
            <input className="input" value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} />
          </Field>
        </form>
      </Modal>
    </div>
  )
}
