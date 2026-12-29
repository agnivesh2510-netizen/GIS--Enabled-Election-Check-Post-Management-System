import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Search,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DocumentCategory, DocumentVerificationStatus } from '../../types/schema';
import {
  ActionButton,
  DetailDrawer,
  EmptyState,
  Field,
  GlassPanel,
  Modal,
  PageHeader,
  StatusLabel,
} from '../ui/GlassPrimitives';
import { formatDateTime } from '../../utils/rbac';

const CATEGORIES: DocumentCategory[] = [
  'Inspection Form',
  'Vehicle RC Copy',
  'Driving Licence',
  'Cash Declaration',
  'Goods Manifest',
  'Incident Attachment',
  'Supporting Photo',
];

export const DocumentsScreen: React.FC = () => {
  const { db, currentUser, can, navigate, addDocument, updateDocumentStatus, pushToast, t } = useApp();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  // Upload form
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<{ name: string; type: string; sizeKb: number } | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Inspection Form');
  const [inspId, setInspId] = useState(db.inspections[0]?.id ?? '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.documents.filter((d) => {
      if (catFilter !== 'All' && d.category !== catFilter) return false;
      if (statusFilter !== 'All' && d.verificationStatus !== statusFilter) return false;
      if (
        q &&
        !d.title.toLowerCase().includes(q) &&
        !d.referenceCode.toLowerCase().includes(q) &&
        !d.fileName.toLowerCase().includes(q) &&
        !d.inspectionId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.documents, search, catFilter, statusFilter]);

  const selected = db.documents.find((d) => d.id === selectedId) ?? null;

  const validateAndPickFile = (picked: File | undefined) => {
    setError('');
    if (!picked) return;
    const maxBytes = db.settings.maxUploadSizeMb * 1024 * 1024;
    if (picked.size > maxBytes) {
      setError(`File exceeds configured limit (${db.settings.maxUploadSizeMb} MB).`);
      return;
    }
    setFile({
      name: picked.name,
      type: picked.type || 'application/octet-stream',
      sizeKb: Math.max(1, Math.round(picked.size / 1024)),
    });
    if (!title) setTitle(picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!file) {
      setError('Select or drop a file to upload.');
      return;
    }
    if (!title.trim()) {
      setError('Enter a document title.');
      return;
    }
    setUploading(true);
    setProgress(25);
    const timer = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 90) {
          window.clearInterval(timer);
          const ins = db.inspections.find((i) => i.id === inspId);
          addDocument({
            referenceCode: `REF-SMG-${Math.floor(100 + Math.random() * 899)}X`,
            title: title.trim(),
            fileName: file.name,
            fileType: file.type,
            fileSizeKb: file.sizeKb,
            category,
            inspectionId: inspId,
            vehicleId: ins?.vehicleId,
            uploadedByUserId: currentUser?.id ?? 'USR-02',
            verificationStatus: 'Pending Review',
            notes: notes.trim(),
          });
          setUploading(false);
          setProgress(0);
          setUploadOpen(false);
          setFile(null);
          setTitle('');
          setNotes('');
          return 100;
        }
        return p + 25;
      });
    }, 120);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.documentsTitle}
        subtitle={t.pages.documentsSubtitle}
        actions={
          can('documents.upload') && (
            <ActionButton variant="primary" onClick={() => setUploadOpen(true)}>
              <Upload className="w-4 h-4" />
              {t.common.uploadDocument}
            </ActionButton>
          )
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07] flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, reference, filename, or inspection"
              className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
              aria-label="Filter by verification status"
            >
              <option value="All">All Review States</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Verified">Verified</option>
              <option value="Needs Clarification">Needs Clarification</option>
            </select>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={<FileText className="w-5 h-5" />} title="No documents found" description="Upload a document or clear active filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">Reference / Title</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Inspection</th>
                  <th className="py-3 px-4 font-medium">Uploaded</th>
                  <th className="py-3 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((doc) => (
                  <tr key={doc.id} onClick={() => setSelectedId(doc.id)} className="hover:bg-white/[0.04] cursor-pointer">
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-slate-100">{doc.title}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {doc.referenceCode} · {doc.fileName} ({doc.fileSizeKb} KB)
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">{doc.category}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-sky-300 whitespace-nowrap">{doc.inspectionId}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDateTime(doc.uploadedAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <StatusLabel value={doc.verificationStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      {/* Document Preview & Review Drawer */}
      <DetailDrawer
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected?.title ?? ''}
        subtitle={selected ? `${selected.referenceCode} · ${selected.fileName}` : ''}
      >
        {selected && (() => {
          const uploader = db.users.find((u) => u.id === selected.uploadedByUserId);
          return (
            <div className="space-y-5 text-xs">
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-8 flex flex-col items-center justify-center text-center">
                <FileText className="w-10 h-10 text-slate-400 mb-3" />
                <div className="text-sm font-medium text-slate-100">{selected.fileName}</div>
                <div className="text-slate-500 mt-1">
                  {selected.fileType} · {selected.fileSizeKb} KB · Demonstration metadata preview
                </div>
                {can('documents.download') && (
                  <ActionButton
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    onClick={() =>
                      pushToast(
                        'Demo download prepared',
                        `Backend file-storage endpoint will serve ${selected.fileName}.`,
                        'info'
                      )
                    }
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download File
                  </ActionButton>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/[0.08]">
                <div><span className="text-slate-500 block">Category</span><span className="text-slate-200 mt-0.5 block">{selected.category}</span></div>
                <div><span className="text-slate-500 block">Review Status</span><div className="mt-1"><StatusLabel value={selected.verificationStatus} /></div></div>
                <div>
                  <span className="text-slate-500 block">Inspection</span>
                  <button
                    type="button"
                    onClick={() => navigate('inspections', { inspectionId: selected.inspectionId })}
                    className="font-mono text-sky-300 hover:underline mt-0.5 block cursor-pointer"
                  >
                    {selected.inspectionId}
                  </button>
                </div>
                <div><span className="text-slate-500 block">Uploaded By</span><span className="text-slate-200 mt-0.5 block">{uploader?.name ?? selected.uploadedByUserId}</span></div>
              </div>

              <p className="text-slate-300 leading-relaxed">{selected.notes || 'No remarks recorded.'}</p>

              {can('documents.verify') && (
                <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
                  <span className="font-medium text-slate-200 block">Update Verification Status</span>
                  <div className="flex flex-wrap gap-2">
                    {(['Verified', 'Pending Review', 'Needs Clarification'] as DocumentVerificationStatus[]).map((st) => (
                      <ActionButton
                        key={st}
                        size="sm"
                        variant={selected.verificationStatus === st ? 'primary' : 'secondary'}
                        onClick={() => updateDocumentStatus(selected.id, st)}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {st}
                      </ActionButton>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </DetailDrawer>

      {/* Drag & Drop Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Supporting Document"
        subtitle={`Max file size ${db.settings.maxUploadSizeMb} MB · Metadata persists locally in demonstration mode.`}
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              validateAndPickFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border border-dashed p-7 text-center cursor-pointer transition-colors ${
              dragActive
                ? 'border-blue-400 bg-blue-500/10'
                : 'border-white/[0.16] bg-white/[0.02] hover:bg-white/[0.04]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => validateAndPickFile(e.target.files?.[0])}
            />
            <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2.5" />
            {file ? (
              <div>
                <p className="text-sm font-medium text-emerald-300">{file.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{file.sizeKb} KB selected</p>
              </div>
            ) : (
              <div>
                <p className="text-sm text-slate-200">Drag and drop file here, or click to browse</p>
                <p className="text-xs text-slate-500 mt-1">PDF, JPG, PNG, or document scans</p>
              </div>
            )}
          </div>

          <Field label="Document Title" required>
            <input
              className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cash Declaration Slip"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Category">
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Associated Inspection">
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={inspId}
                onChange={(e) => setInspId(e.target.value)}
              >
                {db.inspections.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.id}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Notes">
            <textarea
              rows={2}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>

          {uploading && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Uploading document metadata...</span>
                <span className="tabular-nums">{progress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-blue-400 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setUploadOpen(false)}>
              Cancel
            </ActionButton>
            <ActionButton variant="primary" type="submit" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Save Document'}
            </ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
