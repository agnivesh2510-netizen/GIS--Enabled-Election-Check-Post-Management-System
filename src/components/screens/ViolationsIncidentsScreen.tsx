import React, { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Search, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  IncidentRecord,
  IncidentStatus,
  ViolationRecord,
  ViolationStatus,
} from '../../types/schema';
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

const VIOLATION_CATS: ViolationRecord['category'][] = [
  'Documentation Missing',
  'Permit Mismatch',
  'Undeclared Cargo',
  'Traffic / Checkpoint Non-Compliance',
  'Cash Declaration Discrepancy',
  'Other',
];
const VIOLATION_STATUSES: ViolationStatus[] = ['Open', 'Under Review', 'Resolved', 'Referred'];

const INCIDENT_CATS: IncidentRecord['category'][] = [
  'Traffic Congestion',
  'Refusal to Stop',
  'Document Dispute',
  'Public Gathering Near Post',
  'Equipment / Power Disruption',
  'Safety Hazard',
  'Other',
];
const INCIDENT_STATUSES: IncidentStatus[] = ['Reported', 'Acknowledged', 'In Review', 'Closed'];

/* ===================== VIOLATIONS ===================== */
export const ViolationsScreen: React.FC = () => {
  const { db, can, navigate, addViolation, updateViolationStatus, t } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [inspId, setInspId] = useState(db.inspections[0]?.id ?? '');
  const [category, setCategory] = useState<ViolationRecord['category']>('Documentation Missing');
  const [desc, setDesc] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.violations.filter((v) => {
      if (statusFilter !== 'All' && v.status !== statusFilter) return false;
      if (q && !v.referenceId.toLowerCase().includes(q) && !v.category.toLowerCase().includes(q) && !v.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.violations, search, statusFilter]);

  const selected = db.violations.find((v) => v.id === selectedId) ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspId || !desc.trim()) return;
    const ins = db.inspections.find((i) => i.id === inspId);
    addViolation({
      inspectionId: inspId,
      checkPostId: ins?.checkPostId ?? 'CP-DEMO-01',
      category,
      description: desc.trim(),
      status: 'Open',
      supportingDocumentIds: [],
    });
    setAddOpen(false);
    setDesc('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.violationsTitle}
        subtitle={t.pages.violationsSubtitle}
        actions={
          can('violations.manage') && (
            <ActionButton variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" />
              {t.common.registerViolation}
            </ActionButton>
          )
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reference ID, category, or description" className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]">
            <option value="All">All Statuses</option>
            {VIOLATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={<AlertTriangle className="w-5 h-5" />} title="No violations recorded" description="No entries match active filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">Reference ID</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Check Post</th>
                  <th className="py-3 px-4 font-medium">Inspection</th>
                  <th className="py-3 px-4 font-medium">Recorded</th>
                  <th className="py-3 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((v) => {
                  const cp = db.checkPosts.find((c) => c.id === v.checkPostId);
                  return (
                    <tr key={v.id} onClick={() => setSelectedId(v.id)} className="hover:bg-white/[0.04] cursor-pointer">
                      <td className="py-3.5 px-5 font-mono text-xs text-rose-300 whitespace-nowrap">{v.referenceId}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-200 whitespace-nowrap">{v.category}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-400 max-w-[190px] truncate">{cp?.name ?? v.checkPostId}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-sky-300 whitespace-nowrap">{v.inspectionId}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-400 tabular-nums whitespace-nowrap">{formatDateTime(v.recordedAt)}</td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap"><StatusLabel value={v.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <DetailDrawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.referenceId ?? ''} subtitle={selected?.category}>
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="pb-4 border-b border-white/[0.08] space-y-2">
              <StatusLabel value={selected.status} />
              <p className="text-sm text-slate-100 leading-relaxed">{selected.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-slate-500 block">Inspection</span>
                <button type="button" onClick={() => navigate('inspections', { inspectionId: selected.inspectionId })} className="font-mono text-sky-300 hover:underline mt-0.5 block cursor-pointer">{selected.inspectionId}</button>
              </div>
              <div>
                <span className="text-slate-500 block">Check Post</span>
                <button type="button" onClick={() => navigate('gis-map', { checkPostId: selected.checkPostId })} className="text-sky-300 hover:underline mt-0.5 block cursor-pointer">{db.checkPosts.find((c) => c.id === selected.checkPostId)?.name ?? selected.checkPostId}</button>
              </div>
              <div><span className="text-slate-500 block">Recorded By</span><span className="text-slate-100 mt-0.5 block">{db.users.find((u) => u.id === selected.officerId)?.name ?? selected.officerId}</span></div>
              <div><span className="text-slate-500 block">Date & Time</span><span className="text-slate-100 mt-0.5 block tabular-nums">{formatDateTime(selected.recordedAt)}</span></div>
            </div>
            {can('violations.manage') && (
              <div className="pt-4 border-t border-white/[0.08] space-y-2">
                <span className="font-medium text-slate-200 block">Update Status</span>
                <div className="flex flex-wrap gap-2">
                  {VIOLATION_STATUSES.map((s) => (
                    <ActionButton key={s} size="sm" variant={selected.status === s ? 'primary' : 'secondary'} onClick={() => updateViolationStatus(selected.id, s)}>{s}</ActionButton>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Register Violation" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Related Inspection" required>
            <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={inspId} onChange={(e) => setInspId(e.target.value)}>
              {db.inspections.map((i) => <option key={i.id} value={i.id}>{i.id}</option>)}
            </select>
          </Field>
          <Field label="Violation Category">
            <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={category} onChange={(e) => setCategory(e.target.value as ViolationRecord['category'])}>
              {VIOLATION_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Factual Description" required>
            <textarea rows={3} className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</ActionButton>
            <ActionButton variant="primary" type="submit">Register Violation</ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== INCIDENTS ===================== */
export const IncidentsScreen: React.FC = () => {
  const { db, can, navigate, addIncident, updateIncidentStatus, t } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [cpId, setCpId] = useState(db.checkPosts[0]?.id ?? '');
  const [inspId, setInspId] = useState('');
  const [category, setCategory] = useState<IncidentRecord['category']>('Traffic Congestion');
  const [desc, setDesc] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.incidents.filter((i) => {
      if (statusFilter !== 'All' && i.status !== statusFilter) return false;
      if (q && !i.referenceId.toLowerCase().includes(q) && !i.category.toLowerCase().includes(q) && !i.location.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.incidents, search, statusFilter]);

  const selected = db.incidents.find((i) => i.id === selectedId) ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpId || !desc.trim()) return;
    const cp = db.checkPosts.find((c) => c.id === cpId);
    addIncident({
      checkPostId: cpId,
      inspectionId: inspId || undefined,
      category,
      location: cp?.name ?? cpId,
      description: desc.trim(),
      status: 'Reported',
      supportingDocumentIds: [],
    });
    setAddOpen(false);
    setDesc('');
    setInspId('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.incidentsTitle}
        subtitle={t.pages.incidentsSubtitle}
        actions={
          can('incidents.manage') && (
            <ActionButton variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" />
              {t.common.reportIncident}
            </ActionButton>
          )
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reference ID, category, or location" className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]">
            <option value="All">All Statuses</option>
            {INCIDENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={<ShieldAlert className="w-5 h-5" />} title="No incidents reported" description="No entries match active filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">Reference ID</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Location</th>
                  <th className="py-3 px-4 font-medium">Reported</th>
                  <th className="py-3 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((inc) => (
                  <tr key={inc.id} onClick={() => setSelectedId(inc.id)} className="hover:bg-white/[0.04] cursor-pointer">
                    <td className="py-3.5 px-5 font-mono text-xs text-amber-300 whitespace-nowrap">{inc.referenceId}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-200 whitespace-nowrap">{inc.category}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-400">{inc.location}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 tabular-nums whitespace-nowrap">{formatDateTime(inc.reportedAt)}</td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap"><StatusLabel value={inc.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <DetailDrawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.referenceId ?? ''} subtitle={selected?.category}>
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="pb-4 border-b border-white/[0.08] space-y-2">
              <StatusLabel value={selected.status} />
              <p className="text-sm text-slate-100 leading-relaxed">{selected.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-slate-500 block">Check Post</span>
                <button type="button" onClick={() => navigate('gis-map', { checkPostId: selected.checkPostId })} className="text-sky-300 hover:underline mt-0.5 block cursor-pointer">{selected.location}</button>
              </div>
              <div>
                <span className="text-slate-500 block">Related Inspection</span>
                {selected.inspectionId ? (
                  <button type="button" onClick={() => navigate('inspections', { inspectionId: selected.inspectionId })} className="font-mono text-sky-300 hover:underline mt-0.5 block cursor-pointer">{selected.inspectionId}</button>
                ) : (
                  <span className="text-slate-400 mt-0.5 block">Not linked</span>
                )}
              </div>
              <div><span className="text-slate-500 block">Reported By</span><span className="text-slate-100 mt-0.5 block">{db.users.find((u) => u.id === selected.reportedByUserId)?.name ?? selected.reportedByUserId}</span></div>
              <div><span className="text-slate-500 block">Reported At</span><span className="text-slate-100 mt-0.5 block tabular-nums">{formatDateTime(selected.reportedAt)}</span></div>
            </div>
            {can('incidents.manage') && (
              <div className="pt-4 border-t border-white/[0.08] space-y-2">
                <span className="font-medium text-slate-200 block">Update Incident Status</span>
                <div className="flex flex-wrap gap-2">
                  {INCIDENT_STATUSES.map((s) => (
                    <ActionButton key={s} size="sm" variant={selected.status === s ? 'primary' : 'secondary'} onClick={() => updateIncidentStatus(selected.id, s)}>{s}</ActionButton>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Report Incident" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Associated Check Post" required>
            <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={cpId} onChange={(e) => setCpId(e.target.value)}>
              {db.checkPosts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Incident Category">
              <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={category} onChange={(e) => setCategory(e.target.value as IncidentRecord['category'])}>
                {INCIDENT_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Related Inspection (optional)">
              <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={inspId} onChange={(e) => setInspId(e.target.value)}>
                <option value="">None</option>
                {db.inspections.map((i) => <option key={i.id} value={i.id}>{i.id}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Description" required>
            <textarea rows={3} className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</ActionButton>
            <ActionButton variant="primary" type="submit">Report Incident</ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
