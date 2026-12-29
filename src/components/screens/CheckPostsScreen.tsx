import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Edit2, MapPin, Plus, Power, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CheckPost, CheckPostStatus, CheckPostType } from '../../types/schema';
import {
  ActionButton,
  ConfirmDialog,
  DetailDrawer,
  EmptyState,
  Field,
  GlassPanel,
  Modal,
  PageHeader,
  PaginationBar,
  StatusLabel,
} from '../ui/GlassPrimitives';
import { formatDateTime } from '../../utils/rbac';

const TALUKS = ['Shivamogga', 'Bhadravathi', 'Sagar', 'Shikaripura', 'Thirthahalli', 'Soraba', 'Hosanagara'];
const TYPES: CheckPostType[] = ['Highway', 'Inter-District', 'Taluk Entry', 'Forest Corridor'];

export const CheckPostsScreen: React.FC = () => {
  const {
    db,
    can,
    navigate,
    routeIntent,
    clearRouteIntent,
    saveCheckPost,
    toggleCheckPostStatus,
    t,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CheckPostStatus>('All');
  const [talukFilter, setTalukFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'taluk' | 'inspections'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CheckPost | null>(null);
  const [confirmTogglePost, setConfirmTogglePost] = useState<CheckPost | null>(null);

  // Form fields
  const [formName, setFormName] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formTaluk, setFormTaluk] = useState(TALUKS[0]);
  const [formCorridor, setFormCorridor] = useState('');
  const [formType, setFormType] = useState<CheckPostType>('Highway');
  const [formLat, setFormLat] = useState('13.9300');
  const [formLng, setFormLng] = useState('75.5680');
  const [formShift, setFormShift] = useState('24x7 Rotating (3 Shifts)');
  const [formOfficers, setFormOfficers] = useState<string[]>([]);
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (routeIntent?.checkPostId) {
      setSelectedId(routeIntent.checkPostId);
      clearRouteIntent();
    }
  }, [routeIntent, clearRouteIntent]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const enriched = db.checkPosts.map((cp) => ({
      ...cp,
      inspectionCount: db.inspections.filter((i) => i.checkPostId === cp.id).length,
    }));
    const filtered = enriched.filter((cp) => {
      if (statusFilter !== 'All' && cp.status !== statusFilter) return false;
      if (talukFilter !== 'All' && cp.taluk !== talukFilter) return false;
      if (
        q &&
        !cp.name.toLowerCase().includes(q) &&
        !cp.id.toLowerCase().includes(q) &&
        !cp.corridor.toLowerCase().includes(q) &&
        !cp.taluk.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return filtered.sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortBy === 'inspections') return (a.inspectionCount - b.inspectionCount) * mul;
      return a[sortBy].localeCompare(b[sortBy]) * mul;
    });
  }, [db.checkPosts, db.inspections, search, statusFilter, talukFilter, sortBy, sortDir]);

  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const selectedPost = db.checkPosts.find((c) => c.id === selectedId) ?? null;

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const openAdd = () => {
    setEditingPost(null);
    setFormName('');
    setFormLocation('');
    setFormTaluk(TALUKS[0]);
    setFormCorridor('');
    setFormType('Highway');
    setFormLat('13.9300');
    setFormLng('75.5680');
    setFormShift('24x7 Rotating (3 Shifts)');
    setFormOfficers([]);
    setFormNotes('');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (cp: CheckPost) => {
    setEditingPost(cp);
    setFormName(cp.name);
    setFormLocation(cp.locationLabel);
    setFormTaluk(cp.taluk);
    setFormCorridor(cp.corridor);
    setFormType(cp.type);
    setFormLat(String(cp.latitude));
    setFormLng(String(cp.longitude));
    setFormShift(cp.shiftTiming);
    setFormOfficers(cp.assignedOfficerIds);
    setFormNotes(cp.notes);
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(formLat);
    const lng = Number(formLng);
    if (!formName.trim() || !formCorridor.trim()) {
      setFormError('Check-post name and corridor are required.');
      return;
    }
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < 12 || lat > 16 || lng < 73 || lng > 78) {
      setFormError('Enter valid Karnataka latitude (12–16) and longitude (73–78) coordinates.');
      return;
    }
    saveCheckPost({
      id: editingPost?.id,
      name: formName.trim(),
      locationLabel: formLocation.trim() || `${formCorridor.trim()} · Demo Marker`,
      taluk: formTaluk,
      corridor: formCorridor.trim(),
      type: formType,
      latitude: lat,
      longitude: lng,
      isDemoCoordinate: true,
      status: editingPost?.status ?? 'Active',
      shiftTiming: formShift.trim(),
      establishedDate: editingPost?.establishedDate ?? new Date().toISOString().slice(0, 10),
      assignedOfficerIds: formOfficers,
      notes: formNotes.trim(),
    });
    setFormOpen(false);
  };

  const toggleOfficerSelection = (uid: string) => {
    setFormOfficers((prev) => (prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.checkPostsTitle}
        subtitle={t.pages.checkPostsSubtitle}
        actions={
          <>
            <ActionButton variant="secondary" onClick={() => navigate('gis-map')}>
              <MapPin className="w-4 h-4" />
              {t.common.viewOnMap}
            </ActionButton>
            {can('checkposts.manage') && (
              <ActionButton variant="primary" onClick={openAdd}>
                <Plus className="w-4 h-4" />
                {t.common.addCheckPost}
              </ActionButton>
            )}
          </>
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search check-post name, ID, or corridor"
              className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
              className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
              aria-label="Filter by status"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <select
              value={talukFilter}
              onChange={(e) => {
                setTalukFilter(e.target.value);
                setPage(1);
              }}
              className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
              aria-label="Filter by taluk"
            >
              <option value="All">All Taluks</option>
              {TALUKS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={<MapPin className="w-5 h-5" />}
            title="No check posts found"
            description="Adjust your search or filters, or register a new demonstration check post."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                    <th className="py-3 px-5 font-medium">ID</th>
                    <th className="py-3 px-4 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-slate-100 cursor-pointer"
                      >
                        Check Post
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('taluk')}
                        className="inline-flex items-center gap-1 hover:text-slate-100 cursor-pointer"
                      >
                        Taluk
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 font-medium">Corridor</th>
                    <th className="py-3 px-4 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('inspections')}
                        className="inline-flex items-center gap-1 hover:text-slate-100 cursor-pointer"
                      >
                        Inspections
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {pagedRows.map((cp) => (
                    <tr
                      key={cp.id}
                      onClick={() => setSelectedId(cp.id)}
                      className="hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs text-sky-300 whitespace-nowrap">
                        {cp.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-100">{cp.name}</div>
                        <div className="text-xs text-slate-500">{cp.type}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">{cp.taluk}</td>
                      <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">{cp.corridor}</td>
                      <td className="py-3.5 px-4 tabular-nums text-slate-200">{cp.inspectionCount}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusLabel value={cp.status} />
                      </td>
                      <td
                        className="py-3.5 px-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate('gis-map', { checkPostId: cp.id })}
                            title="Locate on GIS Map"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-white/[0.07] cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                          </button>
                          {can('checkposts.manage') && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(cp)}
                                title="Edit Check Post"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.07] cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmTogglePost(cp)}
                                title={cp.status === 'Active' ? 'Deactivate' : 'Activate'}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-white/[0.07] cursor-pointer"
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              pageSize={pageSize}
              totalItems={rows.length}
              onPageChange={setPage}
            />
          </>
        )}
      </GlassPanel>

      {/* Check-post details drawer */}
      <DetailDrawer
        open={!!selectedPost}
        onClose={() => setSelectedId(null)}
        title={selectedPost?.name ?? ''}
        subtitle={selectedPost ? `${selectedPost.id} · ${selectedPost.taluk}` : ''}
      >
        {selectedPost && (
          <div className="space-y-6 text-sm">
            <div className="flex items-center justify-between">
              <StatusLabel value={selectedPost.status} />
              <div className="flex items-center gap-2">
                <ActionButton
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('gis-map', { checkPostId: selectedPost.id })}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Locate on Map
                </ActionButton>
                {can('checkposts.manage') && (
                  <ActionButton variant="secondary" size="sm" onClick={() => openEdit(selectedPost)}>
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </ActionButton>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/[0.08] text-xs">
              <div>
                <span className="text-slate-500 block">Location Label</span>
                <span className="text-slate-200 mt-0.5 block">{selectedPost.locationLabel}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Corridor & Type</span>
                <span className="text-slate-200 mt-0.5 block">
                  {selectedPost.corridor} · {selectedPost.type}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Demo Latitude / Longitude</span>
                <span className="font-mono text-slate-200 mt-0.5 block tabular-nums">
                  {selectedPost.latitude.toFixed(5)}, {selectedPost.longitude.toFixed(5)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Shift Timing</span>
                <span className="text-slate-200 mt-0.5 block">{selectedPost.shiftTiming}</span>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-medium text-slate-400 mb-2">Assigned Personnel</h3>
              <div className="space-y-2">
                {selectedPost.assignedOfficerIds.length === 0 ? (
                  <p className="text-xs text-slate-500">No officers assigned.</p>
                ) : (
                  selectedPost.assignedOfficerIds.map((uid) => {
                    const officer = db.users.find((u) => u.id === uid);
                    if (!officer) return null;
                    return (
                      <div
                        key={uid}
                        className="flex items-center justify-between text-xs py-2 border-b border-white/[0.06] last:border-b-0"
                      >
                        <div>
                          <div className="text-slate-100 font-medium">{officer.name}</div>
                          <div className="text-slate-500">{officer.rank}</div>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">
                          {officer.employeeCode}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-medium text-slate-400 mb-2">Operational History</h3>
              <div className="space-y-2">
                {db.inspections
                  .filter((i) => i.checkPostId === selectedPost.id)
                  .slice(0, 6)
                  .map((ins) => (
                    <button
                      key={ins.id}
                      type="button"
                      onClick={() => navigate('inspections', { inspectionId: ins.id })}
                      className="w-full text-left flex items-center justify-between py-2.5 px-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] cursor-pointer"
                    >
                      <div>
                        <div className="font-mono text-xs text-sky-300">{ins.id}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                          {formatDateTime(ins.inspectedAt)}
                        </div>
                      </div>
                      <StatusLabel value={ins.status} />
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Add / Edit Check Post Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingPost ? 'Edit Check Post' : 'Register New Check Post'}
        subtitle="Coordinates must be marked as demonstration data until verified via field survey."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Check-post name" required>
              <input
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Bhadravathi North Gate (Demo)"
              />
            </Field>
            <Field label="Taluk" required>
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={formTaluk}
                onChange={(e) => setFormTaluk(e.target.value)}
              >
                {TALUKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Corridor / Road" required>
              <input
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                value={formCorridor}
                onChange={(e) => setFormCorridor(e.target.value)}
                placeholder="e.g. NH-69 Eastbound"
              />
            </Field>
            <Field label="Classification">
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={formType}
                onChange={(e) => setFormType(e.target.value as CheckPostType)}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Latitude (Demo)" required>
              <input
                className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono tabular-nums"
                value={formLat}
                onChange={(e) => setFormLat(e.target.value)}
              />
            </Field>
            <Field label="Longitude (Demo)" required>
              <input
                className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono tabular-nums"
                value={formLng}
                onChange={(e) => setFormLng(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Location label">
            <input
              className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              value={formLocation}
              onChange={(e) => setFormLocation(e.target.value)}
              placeholder="Optional landmark description"
            />
          </Field>
          <Field label="Shift timing">
            <input
              className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              value={formShift}
              onChange={(e) => setFormShift(e.target.value)}
            />
          </Field>
          <Field label="Assigned officers">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {db.users
                .filter((u) => u.status === 'Active')
                .map((u) => {
                  const checked = formOfficers.includes(u.id);
                  return (
                    <label
                      key={u.id}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border cursor-pointer text-xs ${
                        checked
                          ? 'bg-blue-500/15 border-blue-400/35 text-slate-100'
                          : 'bg-white/[0.02] border-white/[0.07] text-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOfficerSelection(u.id)}
                        className="accent-blue-500"
                      />
                      <span className="truncate">{u.name}</span>
                    </label>
                  );
                })}
            </div>
          </Field>
          <Field label="Operational notes">
            <textarea
              rows={2}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
            />
          </Field>
          {formError && <p className="text-xs text-rose-300">{formError}</p>}
          <div className="flex justify-end gap-2.5 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setFormOpen(false)}>
              Cancel
            </ActionButton>
            <ActionButton variant="primary" type="submit">
              {editingPost ? 'Save Changes' : 'Register Check Post'}
            </ActionButton>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirmTogglePost}
        title={
          confirmTogglePost?.status === 'Active' ? 'Deactivate check post?' : 'Activate check post?'
        }
        message={`This changes operational status for ${confirmTogglePost?.name ?? ''} and records an entry in the audit log.`}
        confirmLabel={confirmTogglePost?.status === 'Active' ? 'Deactivate' : 'Activate'}
        danger={confirmTogglePost?.status === 'Active'}
        onCancel={() => setConfirmTogglePost(null)}
        onConfirm={() => {
          if (confirmTogglePost) toggleCheckPostStatus(confirmTogglePost.id);
          setConfirmTogglePost(null);
        }}
      />
    </div>
  );
};
