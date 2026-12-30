import { useEffect, useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { api } from '../api/client'
import { useToast } from '../context/ToastContext'
import {
  Badge, Card, EmptyState, ErrorState, Field, Modal, PageHeader, Pagination, Spinner, formatDateTime,
} from '../components/ui'
import { t } from '../i18n'

const ROLES = ['SUPER_ADMIN', 'SENIOR_OFFICER', 'SUPERVISORY_OFFICER', 'CHECKPOST_OFFICER']

const EMPTY_USER = {
  email: '', full_name: '', password: '', role: 'CHECKPOST_OFFICER', badge_number: '', phone: '',
  rank: '', police_station_id: '',
}

export default function Administration() {
  const toast = useToast()
  const [tab, setTab] = useState('users')

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Administration")}
        subtitle={t("Officer accounts, police stations and the audit trail. Add or edit an officer's name, email, role, station, password or active state. Restricted to the super admin role.")}
      />
      <div className="flex gap-1 rounded border border-white/[0.12] bg-white/[0.04] p-0.5 text-xs">
        {[
          ['users', 'Officers & users'],
          ['stations', 'Police stations'],
          ['audit', 'Audit log'],
        ].map(([value, label]) => (
          <button
            key={value}
            className={`rounded px-3 py-1.5 font-medium ${tab === value ? 'bg-blue-500/90 text-white' : 'text-slate-300 hover:bg-white/[0.05]'}`}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'users' ? <Users /> : null}
      {tab === 'stations' ? <Stations /> : null}
      {tab === 'audit' ? <AuditLog /> : null}
    </div>
  )
}

function Users() {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY_USER)

  async function load() {
    setLoading(true)
    try {
      const [users, stationRes] = await Promise.all([api.get('/users?page_size=100'), api.get('/stations')])
      setRows(users.data.items)
      setStations(stationRes.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function openCreate() {
    setForm(EMPTY_USER)
    setModal({ mode: 'create' })
  }

  function openEdit(row) {
    setForm({
      email: row.email,
      full_name: row.full_name,
      password: '',
      role: row.role,
      badge_number: row.badge_number || '',
      phone: row.phone || '',
      rank: row.rank || '',
      police_station_id: row.police_station_id || '',
      is_active: row.is_active,
    })
    setModal({ mode: 'edit', row })
  }

  async function save(event) {
    event.preventDefault()
    try {
      if (modal.mode === 'create') {
        await api.post('/users', {
          email: form.email,
          full_name: form.full_name,
          password: form.password,
          role: form.role,
          badge_number: form.badge_number || null,
          phone: form.phone || null,
          rank: form.rank || null,
          police_station_id: form.police_station_id ? Number(form.police_station_id) : null,
        })
        toast.success('User created')
      } else {
        const payload = {
          full_name: form.full_name,
          email: form.email,
          role: form.role,
          badge_number: form.badge_number || null,
          phone: form.phone || null,
          rank: form.rank || null,
          police_station_id: form.police_station_id ? Number(form.police_station_id) : null,
          is_active: form.is_active,
        }
        if (form.password) payload.password = form.password
        await api.patch(`/users/${modal.row.id}`, payload)
        toast.success('User updated')
      }
      setModal(null)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <Card
      title={t("User accounts")}
      subtitle={t("Roles are enforced on the API; changing a role takes effect on the next sign-in.")}
      actions={
        <>
          <button className="btn-ghost px-2 py-1 text-[11px]" onClick={load}>
            <RefreshCw size={12} /> {t("Refresh")}
          </button>
          <button className="btn-primary px-2 py-1 text-[11px]" onClick={openCreate}>
            <Plus size={12} /> {t("Add officer")}
          </button>
        </>
      }
      bodyClassName="p-0"
    >
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t("Name")}</th>
                <th>{t("Email")}</th>
                <th>{t("Role")}</th>
                <th>{t("Badge")}</th>
                <th>{t("Station")}</th>
                <th>{t("Active")}</th>
                <th>{t("Created")}</th>
                <th className="text-right">{t("Action")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="font-medium">{row.full_name}</td>
                  <td className="text-slate-500">{row.email}</td>
                  <td><Badge tone="blue">{row.role.replaceAll('_', ' ')}</Badge></td>
                  <td className="font-mono text-xs">{row.badge_number || '--'}</td>
                  <td className="text-slate-500">
                    {stations.find((s) => s.id === row.police_station_id)?.name || '--'}
                  </td>
                  <td><Badge value={row.is_active ? 'ACTIVE' : 'INACTIVE'}>{row.is_active ? 'YES' : 'NO'}</Badge></td>
                  <td className="text-xs text-slate-500">{formatDateTime(row.created_at)}</td>
                  <td className="text-right">
                    <button className="btn-ghost px-2 py-1 text-[11px]" onClick={() => openEdit(row)}>
                      {t("Edit")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(modal)}
        title={modal?.mode === 'create' ? 'New officer account' : 'Edit officer account'}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModal(null)}>{t("Cancel")}</button>
            <button className="btn-primary" onClick={save}>{t("Save user")}</button>
          </>
        }
      >
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
          <Field label={t("Full name")} className="sm:col-span-2">
            <input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
          </Field>
          <Field label={t("Email")}>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </Field>
          <Field label={t("Password")} hint={modal?.mode === 'edit' ? 'Leave blank to keep the current password' : 'At least 6 characters'}>
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required={modal?.mode === 'create'}
            />
          </Field>
          <Field label={t("Role")}>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((role) => (
                <option key={role} value={role}>{role.replaceAll('_', ' ')}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Badge number")}>
            <input className="input" value={form.badge_number} onChange={(e) => setForm({ ...form, badge_number: e.target.value })} />
          </Field>
          <Field label={t("Rank")}>
            <input className="input" value={form.rank} onChange={(e) => setForm({ ...form, rank: e.target.value })} />
          </Field>
          <Field label={t("Phone")}>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label={t("Police station")}>
            <select
              className="input"
              value={form.police_station_id}
              onChange={(e) => setForm({ ...form, police_station_id: e.target.value })}
            >
              <option value="">{t("Unassigned")}</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          {modal?.mode === 'edit' ? (
            <Field label={t("Account active")}>
              <select
                className="input"
                value={String(form.is_active)}
                onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })}
              >
                <option value="true">{t("Active")}</option>
                <option value="false">{t("Disabled")}</option>
              </select>
            </Field>
          ) : null}
        </form>
      </Modal>
    </Card>
  )
}

function Stations() {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ name: '', code: '', district: 'Shivamogga', address: '', phone: '', latitude: '', longitude: '' })

  async function load() {
    setLoading(true)
    try {
      const res = await api.get('/stations')
      setRows(res.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function save(event) {
    event.preventDefault()
    try {
      await api.post('/stations', {
        ...form,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
        address: form.address || null,
        phone: form.phone || null,
      })
      toast.success('Police station created')
      setModal(false)
      setForm({ name: '', code: '', district: 'Shivamogga', address: '', phone: '', latitude: '', longitude: '' })
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <Card
      title={t("Police stations")}
      subtitle={t("Stations own check posts and officers. Super admin only.")}
      actions={
        <button className="btn-primary px-2 py-1 text-[11px]" onClick={() => setModal(true)}>
          <Plus size={12} /> {t("New station")}
        </button>
      }
      bodyClassName="p-0"
    >
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t("Station")}</th>
                <th>{t("Code")}</th>
                <th>{t("District")}</th>
                <th>{t("Phone")}</th>
                <th className="text-right">{t("Check posts")}</th>
                <th>{t("Address")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="font-medium">{row.name}</td>
                  <td className="font-mono text-xs">{row.code}</td>
                  <td className="text-slate-500">{row.district}</td>
                  <td className="text-slate-500">{row.phone || '--'}</td>
                  <td className="text-right tabular-nums">{row.check_post_count ?? 0}</td>
                  <td className="text-slate-500">{row.address || '--'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modal}
        title={t("New police station")}
        onClose={() => setModal(false)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModal(false)}>{t("Cancel")}</button>
            <button className="btn-primary" onClick={save}>{t("Create station")}</button>
          </>
        }
      >
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
          <Field label={t("Name")} className="sm:col-span-2">
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label={t("Code")}>
            <input className="input font-mono" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
          </Field>
          <Field label={t("District")}>
            <input className="input" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
          </Field>
          <Field label={t("Phone")}>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label={t("Address")}>
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label={t("Latitude")}>
            <input className="input" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
          </Field>
          <Field label={t("Longitude")}>
            <input className="input" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
          </Field>
        </form>
      </Modal>
    </Card>
  )
}

function AuditLog() {
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), page_size: '30' })
      if (action) params.set('action', action)
      const res = await api.get(`/audit-logs?${params.toString()}`)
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
  }, [page, action])

  return (
    <Card
      title={t("Audit log")}
      subtitle={t("Every sign-in and write action, with the actor, entity and request IP.")}
      actions={
        <select className="input w-44 py-1 text-xs" value={action} onChange={(e) => { setPage(1); setAction(e.target.value) }}>
          <option value="">{t("All actions")}</option>
          {['LOGIN', 'LOGIN_FAILED', 'CREATE', 'UPDATE', 'VERIFY', 'APPROVE', 'UPLOAD', 'DELETE', 'LOGOUT_ALL', 'SEED'].map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      }
      bodyClassName="p-0"
    >
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <EmptyState title={t("No audit entries")} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("When")}</th>
                  <th>{t("User")}</th>
                  <th>{t("Action")}</th>
                  <th>{t("Entity")}</th>
                  <th>{t("Entity ID")}</th>
                  <th>{t("IP")}</th>
                  <th>{t("Details")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.created_at)}</td>
                    <td className="font-medium">{row.user_name || 'system'}</td>
                    <td><Badge tone="blue">{row.action}</Badge></td>
                    <td className="text-slate-500">{row.entity_type}</td>
                    <td className="font-mono text-xs text-slate-500">{row.entity_id || '--'}</td>
                    <td className="font-mono text-xs text-slate-400">{row.ip_address || '--'}</td>
                    <td className="max-w-64 truncate text-[11px] text-slate-500">
                      {row.details ? JSON.stringify(row.details) : '--'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={30} total={total} onPage={setPage} />
        </>
      )}
    </Card>
  )
}
