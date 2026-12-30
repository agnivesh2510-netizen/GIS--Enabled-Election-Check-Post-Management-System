import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, FileUp, Pencil, Plus, XCircle } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  Badge, Card, EmptyState, ErrorState, Field, Modal, PageHeader, Spinner, formatCurrency,
  formatDate, formatDateTime,
} from '../components/ui'
import { t } from '../i18n'

const VERIFIERS = ['SUPER_ADMIN', 'SENIOR_OFFICER', 'SUPERVISORY_OFFICER']

export default function InspectionDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const [data, setData] = useState(null)
  const [evidence, setEvidence] = useState([])
  const [officers, setOfficers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [violationModal, setViolationModal] = useState(false)
  const [violationForm, setViolationForm] = useState({ category: 'DOCUMENT_VIOLATION', description: '', severity: 'MEDIUM', assigned_officer_id: '' })
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState(null)
  const [evidenceType, setEvidenceType] = useState('VEHICLE_PHOTO')
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState(null)
  const [savingEdit, setSavingEdit] = useState(false)

  const canVerify = VERIFIERS.includes(user?.role)

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([
      api.get(`/inspections/${id}`),
      api.get(`/evidence?inspection_id=${id}&page_size=50`),
      api.get('/users/officers'),
    ])
      .then(([detail, ev, off]) => {
        setData(detail.data)
        setEvidence(ev.data.items)
        setOfficers(off.data)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  async function verifyDocument(docId, status) {
    try {
      await api.patch(`/documents/${docId}/verify`, { status })
      toast.success(`Document marked ${status.toLowerCase()}`)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function approveCash(recordId, status) {
    try {
      await api.patch(`/cash-goods/${recordId}/approval`, { approval_status: status })
      toast.success(`Record ${status.toLowerCase()}`)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function reportViolation(event) {
    event.preventDefault()
    try {
      await api.post('/violations', {
        inspection_id: Number(id),
        category: violationForm.category,
        description: violationForm.description || null,
        severity: violationForm.severity,
        assigned_officer_id: violationForm.assigned_officer_id ? Number(violationForm.assigned_officer_id) : null,
      })
      toast.success('Violation reported')
      setViolationModal(false)
      setViolationForm({ category: 'DOCUMENT_VIOLATION', description: '', severity: 'MEDIUM', assigned_officer_id: '' })
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function upload(event) {
    event.preventDefault()
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    body.append('evidence_type', evidenceType)
    body.append('inspection_id', id)
    setUploading(true)
    try {
      await api.post('/evidence', body, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Evidence uploaded')
      setFile(null)
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function saveEdit(event) {
    event.preventDefault()
    setSavingEdit(true)
    try {
      await api.patch(`/inspections/${id}`, {
        ...editForm,
        purpose_of_travel: editForm.purpose_of_travel || null,
        origin: editForm.origin || null,
        destination: editForm.destination || null,
        remarks: editForm.remarks || null,
      })
      toast.success('Inspection updated')
      setEditOpen(false)
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSavingEdit(false)
    }
  }

  if (loading) return <Spinner label={t("Loading inspection")} />
  if (error) return <ErrorState message={error} onRetry={load} />
  if (!data) return null

  const canEdit =
    ['SUPER_ADMIN', 'SENIOR_OFFICER', 'SUPERVISORY_OFFICER'].includes(user?.role) || data.officer_id === user?.id

  return (
    <div className="space-y-3">
      <PageHeader
        title={data.reference_number}
        subtitle={`${data.check_post_name} · recorded by ${data.officer_name} · ${formatDateTime(data.inspected_at)}`}
        actions={
          <>
            <Link to="/inspections" className="btn-ghost">
              <ArrowLeft size={14} /> {t("Back")}
            </Link>
            {canEdit ? (
              <button
                className="btn-ghost"
                onClick={() => {
                  setEditForm({
                    status: data.status,
                    inspection_type: data.inspection_type,
                    direction: data.direction,
                    purpose_of_travel: data.purpose_of_travel || '',
                    origin: data.origin || '',
                    destination: data.destination || '',
                    remarks: data.remarks || '',
                  })
                  setEditOpen(true)
                }}
              >
                <Pencil size={14} /> {t("Edit inspection")}
              </button>
            ) : (
              <Badge value={data.status} />
            )}
            <button className="btn-primary" onClick={() => setViolationModal(true)}>
              <Plus size={14} /> {t("Report violation")}
            </button>
          </>
        }
      />

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title={t("Vehicle")} className="lg:col-span-1">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div className="col-span-2">
              <dt className="text-[11px] uppercase text-slate-500">{t("Registration")}</dt>
              <dd className="font-mono text-lg font-semibold text-slate-50">{data.vehicle?.registration_number}</dd>
            </div>
            {[
              ['Type', data.vehicle?.vehicle_type],
              ['Make', data.vehicle?.make],
              ['Model', data.vehicle?.model],
              ['Colour', data.vehicle?.color],
              ['Owner', data.vehicle?.owner_name],
              ['Owner phone', data.vehicle?.owner_phone],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] uppercase text-slate-500">{label}</dt>
                <dd className="text-slate-100">{value || '--'}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title={t("Inspection")} className="lg:col-span-2">
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {[
              ['Status', data.status],
              ['Type', data.inspection_type?.replace('_', ' ')],
              ['Direction', data.direction],
              ['Purpose', data.purpose_of_travel],
              ['Origin', data.origin],
              ['Destination', data.destination],
              ['Inspected at', formatDateTime(data.inspected_at)],
              ['Check post', data.check_post_name],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] uppercase text-slate-500">{label}</dt>
                <dd className="text-slate-100">{value || '--'}</dd>
              </div>
            ))}
            <div className="col-span-2 sm:col-span-4">
              <dt className="text-[11px] uppercase text-slate-500">{t("Remarks")}</dt>
              <dd className="text-slate-200">{data.remarks || '--'}</dd>
            </div>
          </dl>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title={t("Driver")}>
          {data.drivers?.length ? (
            <div className="space-y-3">
              {data.drivers.map((driver) => (
                <div key={driver.id} className="rounded border border-white/[0.08] p-3">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-slate-100">{driver.full_name}</p>
                    <Badge value={driver.verification_status} />
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    {[
                      ['Licence', driver.licence_number],
                      ['Type', driver.licence_type],
                      ['Expiry', driver.licence_expiry ? formatDate(driver.licence_expiry) : null],
                      ['Phone', driver.phone],
                      ['Address', driver.address],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-[10px] uppercase text-slate-500">{label}</dt>
                        <dd className="text-slate-200">{value || '--'}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title={t("No driver recorded")} />
          )}
        </Card>

        <Card title={t("Passengers")} subtitle={`${data.passengers?.length || 0} recorded`}>
          {data.passengers?.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("Name")}</th>
                    <th>{t("ID")}</th>
                    <th>{t("Seat")}</th>
                    <th>{t("Status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.passengers.map((passenger) => (
                    <tr key={passenger.id}>
                      <td className="font-medium">{passenger.full_name}</td>
                      <td className="font-mono text-[11px] text-slate-500">
                        {passenger.id_type}: {passenger.id_number || '--'}
                      </td>
                      <td>{passenger.seat_number || '--'}</td>
                      <td><Badge value={passenger.verification_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title={t("No passengers recorded")} hint={t("Passengers are optional for a private vehicle.")} />
          )}
        </Card>
      </div>

      <Card title={t("Documents")} subtitle={t("Manual verification is restricted to supervisory and senior officers.")}>
        {data.documents?.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("Type")}</th>
                  <th>{t("Number")}</th>
                  <th>{t("Authority")}</th>
                  <th>{t("Expiry")}</th>
                  <th>{t("Status")}</th>
                  <th>{t("Verified by")}</th>
                  {canVerify ? <th className="text-right">{t("Action")}</th> : null}
                </tr>
              </thead>
              <tbody>
                {data.documents.map((doc) => (
                  <tr key={doc.id}>
                    <td className="font-medium">{doc.document_type}</td>
                    <td className="font-mono text-xs">{doc.document_number || '--'}</td>
                    <td className="text-slate-500">{doc.issuing_authority || '--'}</td>
                    <td className="text-xs text-slate-500">{doc.expiry_date ? formatDate(doc.expiry_date) : '--'}</td>
                    <td><Badge value={doc.status} /></td>
                    <td className="text-xs text-slate-500">{doc.verified_by_name || '--'}</td>
                    {canVerify ? (
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <button className="btn-ghost px-2 py-1 text-[11px] text-emerald-300" onClick={() => verifyDocument(doc.id, 'VERIFIED')}>
                            <CheckCircle2 size={12} /> {t("Verify")}
                          </button>
                          <button className="btn-ghost px-2 py-1 text-[11px] text-rose-300" onClick={() => verifyDocument(doc.id, 'REJECTED')}>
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
        ) : (
          <EmptyState title={t("No documents recorded for this inspection")} />
        )}
      </Card>

      <Card title={t("Cash, goods and prohibited material")}>
        {data.cash_goods?.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("Type")}</th>
                  <th>{t("Description")}</th>
                  <th className="text-right">{t("Quantity")}</th>
                  <th className="text-right">{t("Value")}</th>
                  <th>{t("Detention")}</th>
                  <th>{t("Approval")}</th>
                  {canVerify ? <th className="text-right">{t("Action")}</th> : null}
                </tr>
              </thead>
              <tbody>
                {data.cash_goods.map((record) => (
                  <tr key={record.id}>
                    <td className="font-medium">{record.record_type}</td>
                    <td className="text-slate-300">{record.description}</td>
                    <td className="text-right tabular-nums">
                      {record.quantity ?? '--'} {record.unit || ''}
                    </td>
                    <td className="text-right tabular-nums">{formatCurrency(record.estimated_value, record.currency)}</td>
                    <td><Badge value={record.detention_status} /></td>
                    <td><Badge value={record.approval_status} /></td>
                    {canVerify ? (
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <button className="btn-ghost px-2 py-1 text-[11px] text-emerald-300" onClick={() => approveCash(record.id, 'APPROVED')}>
                            {t("Approve")}
                          </button>
                          <button className="btn-ghost px-2 py-1 text-[11px] text-rose-300" onClick={() => approveCash(record.id, 'REJECTED')}>
                            {t("Reject")}
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={t("No cash or goods recorded")} />
        )}
      </Card>

      <Card title={t("Violations")} subtitle={t("Linked to this inspection")}>
        {data.violations?.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("Reference")}</th>
                  <th>{t("Category")}</th>
                  <th>{t("Severity")}</th>
                  <th>{t("Status")}</th>
                  <th>{t("Assigned to")}</th>
                  <th>{t("Reported")}</th>
                </tr>
              </thead>
              <tbody>
                {data.violations.map((violation) => (
                  <tr key={violation.id}>
                    <td className="font-mono text-xs">{violation.reference_number}</td>
                    <td>{violation.category.replaceAll('_', ' ')}</td>
                    <td><Badge value={violation.severity} /></td>
                    <td><Badge value={violation.status} /></td>
                    <td className="text-slate-500">{violation.assigned_officer_name || '--'}</td>
                    <td className="text-xs text-slate-500">{formatDateTime(violation.reported_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={t("No violations reported for this inspection")} />
        )}
      </Card>

      <Card
        title={t("Evidence")}
        subtitle={t("Files are stored on the server and served only to authorised users.")}
        actions={<Link to={`/evidence?inspection_id=${data.id}`} className="text-xs text-sky-400 hover:underline">{t("Open evidence module")}</Link>}
      >
        <form className="mb-3 flex flex-wrap items-end gap-2" onSubmit={upload}>
          <Field label={t("File")} className="min-w-56 flex-1">
            <input
              type="file"
              className="input py-1.5"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </Field>
          <Field label={t("Type")}>
            <select className="input" value={evidenceType} onChange={(e) => setEvidenceType(e.target.value)}>
              {['VEHICLE_PHOTO', 'DOCUMENT', 'INCIDENT', 'OTHER'].map((t) => (
                <option key={t} value={t}>{t.replace('_', ' ')}</option>
              ))}
            </select>
          </Field>
          <button className="btn-primary" disabled={!file || uploading}>
            <FileUp size={14} /> {uploading ? 'Uploading' : 'Upload'}
          </button>
        </form>
        {evidence.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("File")}</th>
                  <th>{t("Type")}</th>
                  <th className="text-right">{t("Size")}</th>
                  <th>{t("Uploaded by")}</th>
                  <th>{t("When")}</th>
                </tr>
              </thead>
              <tbody>
                {evidence.map((item) => (
                  <tr key={item.id}>
                    <td className="font-medium">{item.original_name}</td>
                    <td className="text-slate-500">{item.evidence_type.replace('_', ' ')}</td>
                    <td className="text-right tabular-nums">{(item.size_bytes / 1024).toFixed(0)} KB</td>
                    <td className="text-slate-500">{item.uploaded_by_name || '--'}</td>
                    <td className="text-xs text-slate-500">{formatDateTime(item.uploaded_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={t("No evidence uploaded")} hint={t("Attach vehicle photographs or scanned documents.")} />
        )}
      </Card>

      <Modal
        open={editOpen}
        title={t("Edit inspection")}
        subtitle={data.reference_number}
        onClose={() => setEditOpen(false)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setEditOpen(false)}>{t("Cancel")}</button>
            <button className="btn-primary" onClick={saveEdit} disabled={savingEdit}>
              {savingEdit ? 'Saving' : 'Save changes'}
            </button>
          </>
        }
      >
        {editForm ? (
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={saveEdit}>
            <Field label={t("Status")}>
              <select
                className="input"
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              >
                {['IN_PROGRESS', 'PENDING', 'COMPLETED', 'CANCELLED'].map((option) => (
                  <option key={option} value={option}>{option.replace('_', ' ')}</option>
                ))}
              </select>
            </Field>
            <Field label={t("Inspection type")}>
              <select
                className="input"
                value={editForm.inspection_type}
                onChange={(e) => setEditForm({ ...editForm, inspection_type: e.target.value })}
              >
                {['ROUTINE', 'ELECTION_DUTY', 'SPECIAL_DRIVE', 'CHECKPOINT_ALERT'].map((option) => (
                  <option key={option} value={option}>{option.replace('_', ' ')}</option>
                ))}
              </select>
            </Field>
            <Field label={t("Direction")}>
              <select
                className="input"
                value={editForm.direction}
                onChange={(e) => setEditForm({ ...editForm, direction: e.target.value })}
              >
                <option value="INBOUND">{t("Inbound")}</option>
                <option value="OUTBOUND">{t("Outbound")}</option>
              </select>
            </Field>
            <Field label={t("Purpose of travel")}>
              <input
                className="input"
                value={editForm.purpose_of_travel}
                onChange={(e) => setEditForm({ ...editForm, purpose_of_travel: e.target.value })}
              />
            </Field>
            <Field label={t("Origin")}>
              <input className="input" value={editForm.origin} onChange={(e) => setEditForm({ ...editForm, origin: e.target.value })} />
            </Field>
            <Field label={t("Destination")}>
              <input
                className="input"
                value={editForm.destination}
                onChange={(e) => setEditForm({ ...editForm, destination: e.target.value })}
              />
            </Field>
            <Field label={t("Remarks")} className="sm:col-span-2">
              <textarea
                className="input min-h-20"
                value={editForm.remarks}
                onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
              />
            </Field>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={violationModal}
        title={t("Report a violation")}
        onClose={() => setViolationModal(false)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setViolationModal(false)}>{t("Cancel")}</button>
            <button className="btn-primary" onClick={reportViolation}>{t("Report violation")}</button>
          </>
        }
      >
        <form className="space-y-3" onSubmit={reportViolation}>
          <Field label={t("Category")}>
            <select
              className="input"
              value={violationForm.category}
              onChange={(e) => setViolationForm({ ...violationForm, category: e.target.value })}
            >
              {[
                'DOCUMENT_VIOLATION', 'OVERLOADING', 'CASH_CARRYING', 'PROHIBITED_GOODS',
                'MODEL_CODE_VIOLATION', 'SUSPICIOUS_MOVEMENT', 'TRANSPORT_VIOLATION', 'OTHER',
              ].map((c) => (
                <option key={c} value={c}>{c.replaceAll('_', ' ')}</option>
              ))}
            </select>
          </Field>
          <Field label={t("Description")}>
            <textarea
              className="input min-h-20"
              value={violationForm.description}
              onChange={(e) => setViolationForm({ ...violationForm, description: e.target.value })}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("Severity")}>
              <select
                className="input"
                value={violationForm.severity}
                onChange={(e) => setViolationForm({ ...violationForm, severity: e.target.value })}
              >
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label={t("Assign to officer")}>
              <select
                className="input"
                value={violationForm.assigned_officer_id}
                onChange={(e) => setViolationForm({ ...violationForm, assigned_officer_id: e.target.value })}
              >
                <option value="">{t("Unassigned")}</option>
                {officers.map((officer) => (
                  <option key={officer.id} value={officer.id}>{officer.full_name} ({officer.role.replaceAll('_', ' ')})</option>
                ))}
              </select>
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  )
}
