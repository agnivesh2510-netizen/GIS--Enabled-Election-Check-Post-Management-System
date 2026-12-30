import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Card, Field, PageHeader, Spinner } from '../components/ui'
import { t } from '../i18n'

const DOC_TYPES = ['RC', 'INSURANCE', 'LICENCE', 'PERMIT', 'POLLUTION']

function emptyPassenger() {
  return { full_name: '', id_type: 'AADHAAR', id_number: '', phone: '', seat_number: '', verification_status: 'PENDING' }
}

function emptyCash() {
  return {
    record_type: 'CASH',
    description: '',
    quantity: '',
    unit: '',
    estimated_value: '',
    detention_status: 'NONE',
    remarks: '',
  }
}

export default function InspectionNew() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    check_post_id: '',
    inspection_type: 'ROUTINE',
    direction: 'INBOUND',
    purpose_of_travel: '',
    origin: '',
    destination: '',
    status: 'COMPLETED',
    remarks: '',
    registration_number: '',
    vehicle_type: 'CAR',
    make: '',
    model: '',
    color: '',
    owner_name: '',
    owner_phone: '',
    driver_name: '',
    licence_number: '',
    licence_type: 'LMV',
    licence_expiry: '',
    driver_phone: '',
    driver_address: '',
    driver_status: 'PENDING',
  })
  const [passengers, setPassengers] = useState([])
  const [documents, setDocuments] = useState([
    { document_type: 'RC', document_number: '', issuing_authority: 'RTO Shivamogga (KA-14)', expiry_date: '', status: 'PENDING' },
    { document_type: 'INSURANCE', document_number: '', issuing_authority: '', expiry_date: '', status: 'PENDING' },
  ])
  const [cash, setCash] = useState([])

  useEffect(() => {
    api
      .get('/check-posts?page_size=100')
      .then((res) => {
        const active = res.data.items.filter((p) => p.operational_status === 'ACTIVE')
        setPosts(active)
        if (active.length === 1) setForm((f) => ({ ...f, check_post_id: String(active[0].id) }))
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false))
  }, [toast])

  const selectedPost = useMemo(
    () => posts.find((p) => String(p.id) === String(form.check_post_id)),
    [posts, form.check_post_id],
  )

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function validate() {
    const next = {}
    if (!form.check_post_id) next.check_post_id = 'Select a check post'
    if (form.registration_number.trim().length < 6) next.registration_number = 'Enter a valid registration number'
    if (!form.driver_name.trim()) next.driver_name = 'Driver name is required'
    if (form.licence_expiry && Number.isNaN(new Date(form.licence_expiry).getTime())) next.licence_expiry = 'Invalid date'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function submit(event) {
    event.preventDefault()
    if (!validate()) {
      toast.error('Please fix the highlighted fields')
      return
    }
    setSaving(true)
    const payload = {
      check_post_id: Number(form.check_post_id),
      inspection_type: form.inspection_type,
      direction: form.direction,
      purpose_of_travel: form.purpose_of_travel || null,
      origin: form.origin || null,
      destination: form.destination || null,
      status: form.status,
      remarks: form.remarks || null,
      vehicle: {
        registration_number: form.registration_number.trim().toUpperCase(),
        vehicle_type: form.vehicle_type,
        make: form.make || null,
        model: form.model || null,
        color: form.color || null,
        owner_name: form.owner_name || null,
        owner_phone: form.owner_phone || null,
      },
      drivers: [
        {
          full_name: form.driver_name,
          licence_number: form.licence_number || null,
          licence_type: form.licence_type || null,
          licence_expiry: form.licence_expiry || null,
          phone: form.driver_phone || null,
          address: form.driver_address || null,
          verification_status: form.driver_status,
        },
      ],
      passengers: passengers
        .filter((p) => p.full_name.trim())
        .map((p) => ({ ...p, seat_number: p.seat_number || null, id_number: p.id_number || null })),
      documents: documents
        .filter((d) => d.document_number || d.status !== 'PENDING')
        .map((d) => ({
          ...d,
          expiry_date: d.expiry_date || null,
          issuing_authority: d.issuing_authority || null,
        })),
      cash_goods: cash
        .filter((c) => c.description.trim())
        .map((c) => ({
          record_type: c.record_type,
          description: c.description,
          quantity: c.quantity === '' ? null : Number(c.quantity),
          unit: c.unit || null,
          estimated_value: c.estimated_value === '' ? null : Number(c.estimated_value),
          detention_status: c.detention_status,
          remarks: c.remarks || null,
        })),
    }
    try {
      const res = await api.post('/inspections', payload)
      toast.success(`Inspection ${res.data.reference_number} recorded`)
      navigate(`/inspections/${res.data.id}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Spinner label={t("Loading check posts")} />

  return (
    <form className="space-y-3" onSubmit={submit}>
      <PageHeader
        title={t("New vehicle inspection")}
        subtitle={t("Reference number, timestamp and officer identity are generated by the server.")}
        actions={
          <button className="btn-primary" disabled={saving}>
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? 'Saving' : 'Save inspection'}
          </button>
        }
      />

      <Card title={t("1. Check post and officer")}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t("Check post")} error={errors.check_post_id} className="sm:col-span-2">
            <select className="input" value={form.check_post_id} onChange={(e) => set('check_post_id', e.target.value)}>
              <option value="">{t("Select an active check post")}</option>
              {posts.map((post) => (
                <option key={post.id} value={post.id}>
                  {post.name} ({post.code})
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Station")}>
            <input className="input bg-white/[0.03]" value={selectedPost?.station_name || '--'} readOnly />
          </Field>
          <Field label={t("Recording officer")}>
            <input className="input bg-white/[0.03]" value={`${user?.full_name} (${user?.badge_number || '--'})`} readOnly />
          </Field>
          <Field label={t("Inspection type")}>
            <select className="input" value={form.inspection_type} onChange={(e) => set('inspection_type', e.target.value)}>
              {['ROUTINE', 'ELECTION_DUTY', 'SPECIAL_DRIVE', 'CHECKPOINT_ALERT'].map((t) => (
                <option key={t} value={t}>{t.replace('_', ' ')}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Direction")}>
            <select className="input" value={form.direction} onChange={(e) => set('direction', e.target.value)}>
              <option value="INBOUND">{t("Inbound")}</option>
              <option value="OUTBOUND">{t("Outbound")}</option>
            </select>
          </Field>
          <Field label={t("Status")}>
            <select className="input" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="COMPLETED">{t("Completed")}</option>
              <option value="PENDING">{t("Pending")}</option>
              <option value="IN_PROGRESS">{t("In progress")}</option>
            </select>
          </Field>
          <Field label={t("Purpose of travel")}>
            <input className="input" value={form.purpose_of_travel} onChange={(e) => set('purpose_of_travel', e.target.value)} />
          </Field>
          <Field label={t("Origin")}>
            <input className="input" value={form.origin} onChange={(e) => set('origin', e.target.value)} />
          </Field>
          <Field label={t("Destination")}>
            <input className="input" value={form.destination} onChange={(e) => set('destination', e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card title="2. Vehicle">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t("Registration number")} error={errors.registration_number}>
            <input
              className="input font-mono uppercase"
              placeholder={t("KA-14-MA-1234")}
              value={form.registration_number}
              onChange={(e) => set('registration_number', e.target.value.toUpperCase())}
            />
          </Field>
          <Field label={t("Vehicle type")}>
            <select className="input" value={form.vehicle_type} onChange={(e) => set('vehicle_type', e.target.value)}>
              {['CAR', 'BIKE', 'TRUCK', 'BUS', 'VAN', 'AUTO', 'OTHER'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Make")}>
            <input className="input" value={form.make} onChange={(e) => set('make', e.target.value)} />
          </Field>
          <Field label={t("Model")}>
            <input className="input" value={form.model} onChange={(e) => set('model', e.target.value)} />
          </Field>
          <Field label={t("Colour")}>
            <input className="input" value={form.color} onChange={(e) => set('color', e.target.value)} />
          </Field>
          <Field label={t("Owner name")}>
            <input className="input" value={form.owner_name} onChange={(e) => set('owner_name', e.target.value)} />
          </Field>
          <Field label={t("Owner phone")}>
            <input className="input" value={form.owner_phone} onChange={(e) => set('owner_phone', e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card title="3. Driver">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t("Driver name")} error={errors.driver_name}>
            <input className="input" value={form.driver_name} onChange={(e) => set('driver_name', e.target.value)} />
          </Field>
          <Field label={t("Licence number")}>
            <input className="input font-mono" value={form.licence_number} onChange={(e) => set('licence_number', e.target.value)} />
          </Field>
          <Field label={t("Licence type")}>
            <select className="input" value={form.licence_type} onChange={(e) => set('licence_type', e.target.value)}>
              {['LMV', 'HMV', 'MCWG', 'TRANS'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Licence expiry")}>
            <input className="input" type="date" value={form.licence_expiry} onChange={(e) => set('licence_expiry', e.target.value)} />
          </Field>
          <Field label={t("Phone")}>
            <input className="input" value={form.driver_phone} onChange={(e) => set('driver_phone', e.target.value)} />
          </Field>
          <Field label={t("Address")} className="sm:col-span-2">
            <input className="input" value={form.driver_address} onChange={(e) => set('driver_address', e.target.value)} />
          </Field>
          <Field label={t("Verification")}>
            <select className="input" value={form.driver_status} onChange={(e) => set('driver_status', e.target.value)}>
              <option value="PENDING">{t("Pending")}</option>
              <option value="VERIFIED">{t("Verified")}</option>
              <option value="REJECTED">{t("Rejected")}</option>
            </select>
          </Field>
        </div>
      </Card>

      <Card
        title={t("4. Passengers")}
        subtitle={t("Optional. Add each passenger travelling in the vehicle.")}
        actions={
          <button type="button" className="btn-ghost px-2 py-1 text-[11px]" onClick={() => setPassengers([...passengers, emptyPassenger()])}>
            <Plus size={12} /> {t("Add passenger")}
          </button>
        }
      >
        {passengers.length === 0 ? (
          <p className="text-xs text-slate-500">{t("No passengers recorded.")}</p>
        ) : (
          <div className="space-y-2">
            {passengers.map((passenger, index) => (
              <div key={index} className="grid gap-2 rounded border border-white/[0.08] p-2 sm:grid-cols-6">
                <input
                  className="input sm:col-span-2"
                  placeholder={t("Full name")}
                  value={passenger.full_name}
                  onChange={(e) => {
                    const next = [...passengers]
                    next[index] = { ...passenger, full_name: e.target.value }
                    setPassengers(next)
                  }}
                />
                <select
                  className="input"
                  value={passenger.id_type}
                  onChange={(e) => {
                    const next = [...passengers]
                    next[index] = { ...passenger, id_type: e.target.value }
                    setPassengers(next)
                  }}
                >
                  {['AADHAAR', 'VOTER_ID', 'DL', 'PAN', 'OTHER'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <input
                  className="input font-mono"
                  placeholder={t("ID number")}
                  value={passenger.id_number}
                  onChange={(e) => {
                    const next = [...passengers]
                    next[index] = { ...passenger, id_number: e.target.value }
                    setPassengers(next)
                  }}
                />
                <input
                  className="input"
                  placeholder={t("Seat")}
                  value={passenger.seat_number}
                  onChange={(e) => {
                    const next = [...passengers]
                    next[index] = { ...passenger, seat_number: e.target.value }
                    setPassengers(next)
                  }}
                />
                <button
                  type="button"
                  className="btn-ghost justify-center text-rose-300"
                  onClick={() => setPassengers(passengers.filter((_, i) => i !== index))}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card
        title={t("5. Documents")}
        actions={
          <button
            type="button"
            className="btn-ghost px-2 py-1 text-[11px]"
            onClick={() =>
              setDocuments([
                ...documents,
                { document_type: 'OTHER', document_number: '', issuing_authority: '', expiry_date: '', status: 'PENDING' },
              ])
            }
          >
            <Plus size={12} /> {t("Add document")}
          </button>
        }
      >
        <div className="space-y-2">
          {documents.map((doc, index) => (
            <div key={index} className="grid gap-2 rounded border border-white/[0.08] p-2 sm:grid-cols-6">
              <select
                className="input"
                value={doc.document_type}
                onChange={(e) => {
                  const next = [...documents]
                  next[index] = { ...doc, document_type: e.target.value }
                  setDocuments(next)
                }}
              >
                {DOC_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <input
                className="input font-mono sm:col-span-2"
                placeholder={t("Document number")}
                value={doc.document_number}
                onChange={(e) => {
                  const next = [...documents]
                  next[index] = { ...doc, document_number: e.target.value }
                  setDocuments(next)
                }}
              />
              <input
                className="input"
                type="date"
                value={doc.expiry_date}
                onChange={(e) => {
                  const next = [...documents]
                  next[index] = { ...doc, expiry_date: e.target.value }
                  setDocuments(next)
                }}
              />
              <select
                className="input"
                value={doc.status}
                onChange={(e) => {
                  const next = [...documents]
                  next[index] = { ...doc, status: e.target.value }
                  setDocuments(next)
                }}
              >
                {['PENDING', 'VERIFIED', 'EXPIRED', 'REJECTED'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn-ghost justify-center text-rose-300"
                onClick={() => setDocuments(documents.filter((_, i) => i !== index))}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <Card
        title={t("6. Cash, goods and prohibited material")}
        subtitle={t("Detained or referred items need supervisory approval afterwards.")}
        actions={
          <button type="button" className="btn-ghost px-2 py-1 text-[11px]" onClick={() => setCash([...cash, emptyCash()])}>
            <Plus size={12} /> {t("Add record")}
          </button>
        }
      >
        {cash.length === 0 ? (
          <p className="text-xs text-slate-500">{t("Nothing recorded. Most inspections have no cash or goods entry.")}</p>
        ) : (
          <div className="space-y-2">
            {cash.map((record, index) => (
              <div key={index} className="grid gap-2 rounded border border-white/[0.08] p-2 sm:grid-cols-7">
                <select
                  className="input"
                  value={record.record_type}
                  onChange={(e) => {
                    const next = [...cash]
                    next[index] = { ...record, record_type: e.target.value }
                    setCash(next)
                  }}
                >
                  {['CASH', 'GOODS', 'PROHIBITED'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <input
                  className="input sm:col-span-2"
                  placeholder={t("Description")}
                  value={record.description}
                  onChange={(e) => {
                    const next = [...cash]
                    next[index] = { ...record, description: e.target.value }
                    setCash(next)
                  }}
                />
                <input
                  className="input"
                  placeholder={t("Qty")}
                  value={record.quantity}
                  onChange={(e) => {
                    const next = [...cash]
                    next[index] = { ...record, quantity: e.target.value }
                    setCash(next)
                  }}
                />
                <input
                  className="input"
                  placeholder={t("Value (INR)")}
                  value={record.estimated_value}
                  onChange={(e) => {
                    const next = [...cash]
                    next[index] = { ...record, estimated_value: e.target.value }
                    setCash(next)
                  }}
                />
                <select
                  className="input"
                  value={record.detention_status}
                  onChange={(e) => {
                    const next = [...cash]
                    next[index] = { ...record, detention_status: e.target.value }
                    setCash(next)
                  }}
                >
                  {['NONE', 'DETAINED', 'REFERRED', 'RELEASED'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn-ghost justify-center text-rose-300"
                  onClick={() => setCash(cash.filter((_, i) => i !== index))}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="7. Remarks">
        <textarea
          className="input min-h-24"
          placeholder={t("Anything the next officer or supervisor should know.")}
          value={form.remarks}
          onChange={(e) => set('remarks', e.target.value)}
        />
      </Card>

      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={() => navigate('/inspections')}>
          {t("Cancel")}
        </button>
        <button className="btn-primary" disabled={saving}>
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? 'Saving' : 'Save inspection'}
        </button>
      </div>
    </form>
  )
}
