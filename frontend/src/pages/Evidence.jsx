import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, FileUp, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Card, EmptyState, ErrorState, Field, PageHeader, Spinner, formatDateTime } from '../components/ui'
import { t } from '../i18n'

export default function Evidence() {
  const [params] = useSearchParams()
  const { user } = useAuth()
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [inspections, setInspections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [inspectionFilter, setInspectionFilter] = useState(params.get('inspection_id') || '')
  const [evidenceType, setEvidenceType] = useState('VEHICLE_PHOTO')
  const [file, setFile] = useState(null)
  const [uploadFor, setUploadFor] = useState(params.get('inspection_id') || '')
  const [uploading, setUploading] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const query = new URLSearchParams({ page_size: '50' })
      if (inspectionFilter) query.set('inspection_id', inspectionFilter)
      const res = await api.get(`/evidence?${query.toString()}`)
      setRows(res.data.items)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api
      .get('/inspections?page_size=50')
      .then((res) => setInspections(res.data.items))
      .catch(() => setInspections([]))
  }, [])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectionFilter])

  async function upload(event) {
    event.preventDefault()
    if (!file || !uploadFor) {
      toast.error('Choose an inspection and a file')
      return
    }
    const body = new FormData()
    body.append('file', file)
    body.append('evidence_type', evidenceType)
    body.append('inspection_id', uploadFor)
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

  async function download(row) {
    try {
      const res = await api.get(`/evidence/${row.id}/file`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const link = document.createElement('a')
      link.href = url
      link.download = row.original_name
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function remove(row) {
    if (!window.confirm(`Delete ${row.original_name}? This cannot be undone.`)) return
    try {
      await api.delete(`/evidence/${row.id}`)
      toast.success('Evidence deleted')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("Evidence management")}
        subtitle={t("Vehicle photographs, scanned documents and incident evidence. Files are never exposed on a public URL.")}
      />

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title={t("Upload evidence")} className="lg:col-span-1">
          <form className="space-y-3" onSubmit={upload}>
            <Field label={t("Inspection")}>
              <select className="input" value={uploadFor} onChange={(e) => setUploadFor(e.target.value)} required>
                <option value="">{t("Select an inspection")}</option>
                {inspections.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.reference_number} · {row.vehicle?.registration_number}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("Evidence type")}>
              <select className="input" value={evidenceType} onChange={(e) => setEvidenceType(e.target.value)}>
                {['VEHICLE_PHOTO', 'DOCUMENT', 'INCIDENT', 'OTHER'].map((t) => (
                  <option key={t} value={t}>{t.replace('_', ' ')}</option>
                ))}
              </select>
            </Field>
            <Field label={t("File")} hint={t("JPEG, PNG, WebP or PDF up to 10 MB")}>
              <input
                type="file"
                className="input py-1.5"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </Field>
            <button className="btn-primary w-full" disabled={uploading || !file}>
              <FileUp size={14} /> {uploading ? 'Uploading' : 'Upload'}
            </button>
          </form>
        </Card>

        <Card
          title={t("Evidence library")}
          className="lg:col-span-2"
          actions={
            <select className="input w-56 py-1 text-xs" value={inspectionFilter} onChange={(e) => setInspectionFilter(e.target.value)}>
              <option value="">{t("All inspections")}</option>
              {inspections.map((row) => (
                <option key={row.id} value={row.id}>{row.reference_number}</option>
              ))}
            </select>
          }
        >
          {loading ? (
            <Spinner label={t("Loading evidence")} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : rows.length === 0 ? (
            <EmptyState title={t("No evidence files")} hint={t("Upload a photograph or a scanned document for an inspection.")} />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("File")}</th>
                    <th>{t("Type")}</th>
                    <th className="text-right">{t("Size")}</th>
                    <th>{t("Inspection")}</th>
                    <th>{t("Uploaded by")}</th>
                    <th>{t("When")}</th>
                    <th className="text-right">{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="max-w-56 truncate font-medium">{row.original_name}</td>
                      <td className="text-slate-500">{row.evidence_type.replace('_', ' ')}</td>
                      <td className="text-right tabular-nums">{(row.size_bytes / 1024).toFixed(0)} KB</td>
                      <td className="font-mono text-xs">{row.inspection_id || '--'}</td>
                      <td className="text-slate-500">{row.uploaded_by_name || '--'}</td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.uploaded_at)}</td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <button className="btn-ghost px-2 py-1 text-[11px]" onClick={() => download(row)}>
                            <Download size={12} /> {t("Open")}
                          </button>
                          {user?.role === 'SUPER_ADMIN' || user?.role === 'SENIOR_OFFICER' || row.uploaded_by_id === user?.id ? (
                            <button className="btn-ghost px-2 py-1 text-[11px] text-rose-300" onClick={() => remove(row)}>
                              <Trash2 size={12} />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
