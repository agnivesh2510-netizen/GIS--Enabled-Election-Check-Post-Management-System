import React, { useMemo, useState } from 'react';
import { Banknote, Package, Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FindingStatus, GoodsCategory } from '../../types/schema';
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
import { formatCurrencyINR, formatDateTime } from '../../utils/rbac';

const FINDING_STATUSES: FindingStatus[] = ['Recorded', 'Under Review', 'Cleared', 'Escalated'];
const GOODS_CATEGORIES: GoodsCategory[] = [
  'Electronic Items',
  'Textiles & Apparel',
  'Print Materials',
  'Beverages & Ration',
  'Agricultural Goods',
  'Bulk Parcels',
  'Other',
];

/* ===================== CASH RECORDS ===================== */
export const CashRecordsScreen: React.FC = () => {
  const { db, can, navigate, addCashRecord, updateCashStatus, t } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [inspId, setInspId] = useState(db.inspections[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [desc, setDesc] = useState('');
  const [status, setStatus] = useState<FindingStatus>('Recorded');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.cashRecords.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (q && !r.id.toLowerCase().includes(q) && !r.inspectionId.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.cashRecords, search, statusFilter]);

  const selected = db.cashRecords.find((r) => r.id === selectedId) ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!inspId || Number.isNaN(num) || num <= 0) return;
    const ins = db.inspections.find((i) => i.id === inspId);
    addCashRecord({
      inspectionId: inspId,
      checkPostId: ins?.checkPostId ?? 'CP-DEMO-01',
      amount: num,
      currency: 'INR',
      sourceDeclared: source.trim() || 'Not specified',
      description: desc.trim() || 'Cash finding documented during inspection.',
      status,
      supportingDocumentIds: [],
    });
    setAddOpen(false);
    setAmount('');
    setSource('');
    setDesc('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.cashTitle}
        subtitle={t.pages.cashSubtitle}
        actions={
          can('records.manage') && (
            <ActionButton variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" />
              {t.common.recordCash}
            </ActionButton>
          )
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search record ID, inspection, or description" className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]">
            <option value="All">All Statuses</option>
            {FINDING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={<Banknote className="w-5 h-5" />} title="No cash records" description="No findings match the current filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">Record ID</th>
                  <th className="py-3 px-4 font-medium">Inspection</th>
                  <th className="py-3 px-4 font-medium">Amount (INR)</th>
                  <th className="py-3 px-4 font-medium">Declared Source</th>
                  <th className="py-3 px-4 font-medium">Recorded</th>
                  <th className="py-3 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((r) => (
                  <tr key={r.id} onClick={() => setSelectedId(r.id)} className="hover:bg-white/[0.04] cursor-pointer">
                    <td className="py-3.5 px-5 font-mono text-xs text-sky-300 whitespace-nowrap">{r.id}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-300 whitespace-nowrap">{r.inspectionId}</td>
                    <td className="py-3.5 px-4 font-mono text-sm font-medium text-slate-100 tabular-nums whitespace-nowrap">{formatCurrencyINR(r.amount)}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-300">{r.sourceDeclared}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 tabular-nums whitespace-nowrap">{formatDateTime(r.recordedAt)}</td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap"><StatusLabel value={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <DetailDrawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.id ?? ''} subtitle={selected ? `Linked to ${selected.inspectionId}` : ''}>
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="pb-4 border-b border-white/[0.08]">
              <div className="text-slate-500">Recorded Amount</div>
              <div className="text-3xl font-semibold font-display tabular-nums text-slate-50 mt-1">{formatCurrencyINR(selected.amount)}</div>
              <div className="mt-2"><StatusLabel value={selected.status} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><span className="text-slate-500 block">Declared Source</span><span className="text-slate-100 mt-0.5 block">{selected.sourceDeclared}</span></div>
              <div><span className="text-slate-500 block">Recorded Time</span><span className="text-slate-100 mt-0.5 block tabular-nums">{formatDateTime(selected.recordedAt)}</span></div>
              <div>
                <span className="text-slate-500 block">Inspection</span>
                <button type="button" onClick={() => navigate('inspections', { inspectionId: selected.inspectionId })} className="font-mono text-sky-300 hover:underline mt-0.5 block cursor-pointer">{selected.inspectionId}</button>
              </div>
              <div>
                <span className="text-slate-500 block">Check Post</span>
                <button type="button" onClick={() => navigate('gis-map', { checkPostId: selected.checkPostId })} className="text-sky-300 hover:underline mt-0.5 block cursor-pointer">{db.checkPosts.find((c) => c.id === selected.checkPostId)?.name ?? selected.checkPostId}</button>
              </div>
            </div>
            <p className="text-slate-300 leading-relaxed">{selected.description}</p>
            {can('records.manage') && (
              <div className="pt-4 border-t border-white/[0.08] space-y-2">
                <span className="font-medium text-slate-200 block">Update Record Status</span>
                <div className="flex flex-wrap gap-2">
                  {FINDING_STATUSES.map((s) => (
                    <ActionButton key={s} size="sm" variant={selected.status === s ? 'primary' : 'secondary'} onClick={() => updateCashStatus(selected.id, s)}>{s}</ActionButton>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Record Cash Finding" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Associated Inspection" required>
            <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={inspId} onChange={(e) => setInspId(e.target.value)}>
              {db.inspections.map((i) => <option key={i.id} value={i.id}>{i.id}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (INR)" required>
              <input type="number" min="1" className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono tabular-nums" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="Record Status">
              <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={status} onChange={(e) => setStatus(e.target.value as FindingStatus)}>
                {FINDING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Declared Source">
            <input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={source} onChange={(e) => setSource(e.target.value)} placeholder="e.g. Retail deposit, trade proceeds" />
          </Field>
          <Field label="Description">
            <textarea rows={2} className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</ActionButton>
            <ActionButton variant="primary" type="submit">Save Finding</ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== GOODS RECORDS ===================== */
export const GoodsRecordsScreen: React.FC = () => {
  const { db, can, navigate, addGoodsRecord, updateGoodsStatus, t } = useApp();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [inspId, setInspId] = useState(db.inspections[0]?.id ?? '');
  const [category, setCategory] = useState<GoodsCategory>('Bulk Parcels');
  const [desc, setDesc] = useState('');
  const [quantity, setQuantity] = useState('');
  const [remarks, setRemarks] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.goodsRecords.filter((r) => {
      if (catFilter !== 'All' && r.category !== catFilter) return false;
      if (q && !r.id.toLowerCase().includes(q) && !r.goodsDescription.toLowerCase().includes(q) && !r.inspectionId.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.goodsRecords, search, catFilter]);

  const selected = db.goodsRecords.find((r) => r.id === selectedId) ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspId || !desc.trim() || !quantity.trim()) return;
    const ins = db.inspections.find((i) => i.id === inspId);
    addGoodsRecord({
      inspectionId: inspId,
      checkPostId: ins?.checkPostId ?? 'CP-DEMO-01',
      category,
      goodsDescription: desc.trim(),
      quantity: quantity.trim(),
      remarks: remarks.trim(),
      status: 'Recorded',
      supportingDocumentIds: [],
    });
    setAddOpen(false);
    setDesc('');
    setQuantity('');
    setRemarks('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.goodsTitle}
        subtitle={t.pages.goodsSubtitle}
        actions={
          can('records.manage') && (
            <ActionButton variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" />
              {t.common.recordGoods}
            </ActionButton>
          )
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search record ID, goods, or inspection" className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm" />
          </div>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]">
            <option value="All">All Categories</option>
            {GOODS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={<Package className="w-5 h-5" />} title="No goods records" description="No goods findings match active filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">Record ID</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Description</th>
                  <th className="py-3 px-4 font-medium">Quantity</th>
                  <th className="py-3 px-4 font-medium">Inspection</th>
                  <th className="py-3 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((r) => (
                  <tr key={r.id} onClick={() => setSelectedId(r.id)} className="hover:bg-white/[0.04] cursor-pointer">
                    <td className="py-3.5 px-5 font-mono text-xs text-sky-300 whitespace-nowrap">{r.id}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">{r.category}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-200 max-w-[260px] truncate">{r.goodsDescription}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">{r.quantity}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">{r.inspectionId}</td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap"><StatusLabel value={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <DetailDrawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.id ?? ''} subtitle={selected?.category}>
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="pb-4 border-b border-white/[0.08] space-y-2">
              <StatusLabel value={selected.status} />
              <p className="text-sm text-slate-100 leading-relaxed">{selected.goodsDescription}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><span className="text-slate-500 block">Quantity</span><span className="text-slate-100 mt-0.5 block">{selected.quantity}</span></div>
              <div>
                <span className="text-slate-500 block">Inspection</span>
                <button type="button" onClick={() => navigate('inspections', { inspectionId: selected.inspectionId })} className="font-mono text-sky-300 hover:underline mt-0.5 block cursor-pointer">{selected.inspectionId}</button>
              </div>
              <div><span className="text-slate-500 block">Recorded</span><span className="text-slate-100 mt-0.5 block tabular-nums">{formatDateTime(selected.recordedAt)}</span></div>
              <div><span className="text-slate-500 block">Est. Value</span><span className="text-slate-100 mt-0.5 block tabular-nums">{selected.estimatedValueInr ? formatCurrencyINR(selected.estimatedValueInr) : 'Not recorded'}</span></div>
            </div>
            <p className="text-slate-300 leading-relaxed">{selected.remarks || 'No remarks.'}</p>
            {can('records.manage') && (
              <div className="pt-4 border-t border-white/[0.08] space-y-2">
                <span className="font-medium text-slate-200 block">Update Record Status</span>
                <div className="flex flex-wrap gap-2">
                  {FINDING_STATUSES.map((s) => (
                    <ActionButton key={s} size="sm" variant={selected.status === s ? 'primary' : 'secondary'} onClick={() => updateGoodsStatus(selected.id, s)}>{s}</ActionButton>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Record Goods Finding" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Associated Inspection" required>
            <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={inspId} onChange={(e) => setInspId(e.target.value)}>
              {db.inspections.map((i) => <option key={i.id} value={i.id}>{i.id}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={category} onChange={(e) => setCategory(e.target.value as GoodsCategory)}>
                {GOODS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Quantity" required>
              <input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 10 cartons" />
            </Field>
          </div>
          <Field label="Description" required>
            <textarea rows={2} className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
          <Field label="Remarks">
            <input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</ActionButton>
            <ActionButton variant="primary" type="submit">Save Finding</ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
