import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InspectionStatus, VehicleType } from '../../types/schema';
import {
  ActionButton,
  DetailDrawer,
  EmptyState,
  Field,
  GlassPanel,
  Modal,
  PageHeader,
  PaginationBar,
  StatusLabel,
} from '../ui/GlassPrimitives';
import { formatCurrencyINR, formatDateTime, maskLicense } from '../../utils/rbac';

const VEHICLE_TYPES: VehicleType[] = [
  'Two-Wheeler',
  'Car / SUV',
  'Commercial Van',
  'Goods Truck',
  'Bus',
  'Auto-Rickshaw',
  'Other',
];

export const InspectionsScreen: React.FC = () => {
  const {
    db,
    currentUser,
    can,
    navigate,
    routeIntent,
    clearRouteIntent,
    createInspection,
    updateInspectionStatus,
    addVehicle,
    addDriver,
    t,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | InspectionStatus>('All');
  const [checkPostFilter, setCheckPostFilter] = useState('All');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create form state
  const [cpId, setCpId] = useState(db.checkPosts[0]?.id ?? '');
  const [vehicleMode, setVehicleMode] = useState<'existing' | 'new'>('existing');
  const [selectedVehicleId, setSelectedVehicleId] = useState(db.vehicles[0]?.id ?? '');
  const [newReg, setNewReg] = useState('');
  const [newVehType, setNewVehType] = useState<VehicleType>('Car / SUV');
  const [newMake, setNewMake] = useState('');
  const [driverMode, setDriverMode] = useState<'existing' | 'new'>('existing');
  const [selectedDriverId, setSelectedDriverId] = useState(db.drivers[0]?.id ?? '');
  const [newDriverName, setNewDriverName] = useState('');
  const [newLicense, setNewLicense] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [direction, setDirection] = useState<'Inbound' | 'Outbound'>('Inbound');
  const [status, setStatus] = useState<InspectionStatus>('Pending');
  const [remarks, setRemarks] = useState('');
  const [formError, setFormError] = useState('');

  // Status update draft inside drawer
  const [draftStatus, setDraftStatus] = useState<InspectionStatus>('Pending');
  const [draftRemarks, setDraftRemarks] = useState('');

  useEffect(() => {
    if (routeIntent?.inspectionId) {
      setSelectedId(routeIntent.inspectionId);
      clearRouteIntent();
    } else if (routeIntent?.openCreateModal) {
      if (routeIntent.preselectedCheckPostId) setCpId(routeIntent.preselectedCheckPostId);
      setCreateOpen(true);
      clearRouteIntent();
    }
  }, [routeIntent, clearRouteIntent]);

  const selectedInspection = db.inspections.find((i) => i.id === selectedId) ?? null;

  useEffect(() => {
    if (selectedInspection) {
      setDraftStatus(selectedInspection.status);
      setDraftRemarks(selectedInspection.remarks);
    }
  }, [selectedInspection]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...db.inspections]
      .sort((a, b) => b.inspectedAt.localeCompare(a.inspectedAt))
      .filter((ins) => {
        if (statusFilter !== 'All' && ins.status !== statusFilter) return false;
        if (checkPostFilter !== 'All' && ins.checkPostId !== checkPostFilter) return false;
        if (q) {
          const vehicle = db.vehicles.find((v) => v.id === ins.vehicleId);
          const driver = db.drivers.find((d) => d.id === ins.driverId);
          const cp = db.checkPosts.find((c) => c.id === ins.checkPostId);
          const blob = `${ins.id} ${vehicle?.registrationNumber ?? ''} ${driver?.fullName ?? ''} ${cp?.name ?? ''}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      });
  }, [db, search, statusFilter, checkPostFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!cpId) {
      setFormError('Select a check post.');
      return;
    }

    let finalVehicleId = selectedVehicleId;
    if (vehicleMode === 'new') {
      if (!newReg.trim()) {
        setFormError('Enter the vehicle registration number.');
        return;
      }
      const createdV = addVehicle({
        registrationNumber: newReg.trim().toUpperCase(),
        vehicleType: newVehType,
        makeModel: newMake.trim() || 'Not specified',
        color: 'Not recorded',
        ownerName: 'To be verified',
        stateRegistered: 'Karnataka',
        notes: 'Registered during inspection workflow',
      });
      finalVehicleId = createdV.id;
    }

    let finalDriverId = selectedDriverId;
    if (driverMode === 'new') {
      if (!newDriverName.trim()) {
        setFormError('Enter the driver name.');
        return;
      }
      const createdD = addDriver({
        fullName: newDriverName.trim(),
        licenseNumber: newLicense.trim() || 'PENDING-VERIFY',
        licenseState: 'Karnataka',
        phone: newPhone.trim() || 'Not provided',
        linkedVehicleIds: [finalVehicleId],
        addressDistrict: 'Shivamogga',
        notes: 'Registered during inspection workflow',
      });
      finalDriverId = createdD.id;
    }

    const ins = createInspection({
      checkPostId: cpId,
      vehicleId: finalVehicleId,
      driverId: finalDriverId,
      passengerIds: [],
      officerId: currentUser?.id ?? 'USR-02',
      inspectedAt: new Date().toISOString(),
      status,
      direction,
      remarks: remarks.trim() || 'Inspection recorded via operational workspace.',
    });
    setCreateOpen(false);
    setSelectedId(ins.id);
    setRemarks('');
    setNewReg('');
    setNewDriverName('');
  };

  const canUnmask = can('entities.view_sensitive');

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.inspectionsTitle}
        subtitle={t.pages.inspectionsSubtitle}
        actions={
          can('inspections.create') && (
            <ActionButton variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              {t.common.newInspection}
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
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search inspection ID, registration no., or driver"
              className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
              className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
            <select
              value={checkPostFilter}
              onChange={(e) => {
                setCheckPostFilter(e.target.value);
                setPage(1);
              }}
              className="glass-input rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
              aria-label="Filter by check post"
            >
              <option value="All">All Check Posts</option>
              {db.checkPosts.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="w-5 h-5" />}
            title="No inspections match filters"
            description="Try clearing search filters or register a new inspection record."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                    <th className="py-3 px-5 font-medium">Inspection ID</th>
                    <th className="py-3 px-4 font-medium">Vehicle</th>
                    <th className="py-3 px-4 font-medium">Driver</th>
                    <th className="py-3 px-4 font-medium">Check Post</th>
                    <th className="py-3 px-4 font-medium">Findings</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium text-right">Date & Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {paged.map((ins) => {
                    const vehicle = db.vehicles.find((v) => v.id === ins.vehicleId);
                    const driver = db.drivers.find((d) => d.id === ins.driverId);
                    const cp = db.checkPosts.find((c) => c.id === ins.checkPostId);
                    const flags = [
                      ins.hasCashFinding ? 'Cash' : null,
                      ins.hasGoodsFinding ? 'Goods' : null,
                      ins.hasViolation ? 'Violation' : null,
                      ins.hasIncident ? 'Incident' : null,
                    ].filter(Boolean);
                    return (
                      <tr
                        key={ins.id}
                        onClick={() => setSelectedId(ins.id)}
                        className="hover:bg-white/[0.04] transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-5 font-mono text-xs text-sky-300 whitespace-nowrap">
                          {ins.id}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono text-xs text-slate-100">
                            {vehicle?.registrationNumber ?? ins.vehicleId}
                          </div>
                          <div className="text-[11px] text-slate-500">{vehicle?.vehicleType}</div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-200 whitespace-nowrap">
                          {driver?.fullName ?? ins.driverId}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-300 max-w-[200px] truncate">
                          {cp?.name ?? ins.checkPostId}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                          {flags.length ? flags.join(' · ') : 'None logged'}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusLabel value={ins.status} />
                        </td>
                        <td className="py-3.5 px-5 text-right text-xs text-slate-400 tabular-nums whitespace-nowrap">
                          {formatDateTime(ins.inspectedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              pageSize={pageSize}
              totalItems={filtered.length}
              onPageChange={setPage}
            />
          </>
        )}
      </GlassPanel>

      {/* Inspection Details Drawer */}
      <DetailDrawer
        open={!!selectedInspection}
        onClose={() => setSelectedId(null)}
        title={selectedInspection?.id ?? ''}
        subtitle={
          selectedInspection
            ? `${formatDateTime(selectedInspection.inspectedAt)} · ${selectedInspection.direction}`
            : ''
        }
      >
        {selectedInspection && (() => {
          const cp = db.checkPosts.find((c) => c.id === selectedInspection.checkPostId);
          const vehicle = db.vehicles.find((v) => v.id === selectedInspection.vehicleId);
          const driver = db.drivers.find((d) => d.id === selectedInspection.driverId);
          const passengers = db.passengers.filter((p) => p.linkedInspectionId === selectedInspection.id);
          const docs = db.documents.filter((d) => d.inspectionId === selectedInspection.id);
          const cash = db.cashRecords.filter((c) => c.inspectionId === selectedInspection.id);
          const goods = db.goodsRecords.filter((g) => g.inspectionId === selectedInspection.id);
          const violations = db.violations.filter((v) => v.inspectionId === selectedInspection.id);
          const incidents = db.incidents.filter((i) => i.inspectionId === selectedInspection.id);

          return (
            <div className="space-y-6 text-xs">
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-white/[0.08]">
                <div>
                  <span className="text-slate-500 block">Check Post</span>
                  <button
                    type="button"
                    onClick={() => navigate('gis-map', { checkPostId: cp?.id })}
                    className="text-sky-300 hover:underline mt-0.5 block text-left cursor-pointer"
                  >
                    {cp?.name ?? selectedInspection.checkPostId}
                  </button>
                </div>
                <div>
                  <span className="text-slate-500 block">Current Status</span>
                  <div className="mt-1">
                    <StatusLabel value={selectedInspection.status} />
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 block">Vehicle</span>
                  <button
                    type="button"
                    onClick={() => navigate('vehicles', { vehicleId: vehicle?.id })}
                    className="font-mono text-sky-300 hover:underline mt-0.5 block cursor-pointer"
                  >
                    {vehicle?.registrationNumber} ({vehicle?.vehicleType})
                  </button>
                </div>
                <div>
                  <span className="text-slate-500 block">Driver</span>
                  <button
                    type="button"
                    onClick={() => navigate('drivers', { driverId: driver?.id })}
                    className="text-sky-300 hover:underline mt-0.5 block cursor-pointer"
                  >
                    {driver?.fullName}
                  </button>
                  <span className="font-mono text-[11px] text-slate-500 block">
                    {driver ? maskLicense(driver.licenseNumber, canUnmask) : ''}
                  </span>
                </div>
              </div>

              {/* Status update controls */}
              {can('inspections.update') && (
                <div className="space-y-3 pb-4 border-b border-white/[0.08]">
                  <span className="font-medium text-slate-200 block">Update Inspection Status</span>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as InspectionStatus)}
                      className="glass-input rounded-xl px-3 py-2 text-xs bg-[#0d121d]"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <ActionButton
                      variant="primary"
                      size="sm"
                      onClick={() => updateInspectionStatus(selectedInspection.id, draftStatus, draftRemarks)}
                    >
                      Save Update
                    </ActionButton>
                  </div>
                  <textarea
                    rows={2}
                    value={draftRemarks}
                    onChange={(e) => setDraftRemarks(e.target.value)}
                    className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                    placeholder="Inspection remarks..."
                  />
                </div>
              )}

              {/* Linked Passengers */}
              <div>
                <h3 className="font-medium text-slate-300 mb-2">
                  Linked Passengers ({passengers.length})
                </h3>
                {passengers.length === 0 ? (
                  <p className="text-slate-500">No passenger records linked.</p>
                ) : (
                  <div className="space-y-1.5">
                    {passengers.map((p) => (
                      <div key={p.id} className="flex justify-between py-1.5 border-b border-white/[0.05]">
                        <span className="text-slate-200">{p.fullName}</span>
                        <span className="font-mono text-slate-400">{p.idReferenceMasked}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linked Findings */}
              <div className="space-y-3">
                <h3 className="font-medium text-slate-300">Linked Findings & Records</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate('cash-records')}
                    className="text-left rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 hover:bg-white/[0.06] cursor-pointer"
                  >
                    <div className="text-slate-400">Cash Records</div>
                    <div className="text-sm font-semibold text-slate-100 mt-0.5 tabular-nums">
                      {cash.length > 0
                        ? `${cash.length} (${formatCurrencyINR(cash.reduce((s, c) => s + c.amount, 0))})`
                        : '0 recorded'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('goods-records')}
                    className="text-left rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 hover:bg-white/[0.06] cursor-pointer"
                  >
                    <div className="text-slate-400">Goods Records</div>
                    <div className="text-sm font-semibold text-slate-100 mt-0.5 tabular-nums">
                      {goods.length} recorded
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('violations')}
                    className="text-left rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 hover:bg-white/[0.06] cursor-pointer"
                  >
                    <div className="text-slate-400">Violations</div>
                    <div className="text-sm font-semibold text-slate-100 mt-0.5 tabular-nums">
                      {violations.length} linked
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('incidents')}
                    className="text-left rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 hover:bg-white/[0.06] cursor-pointer"
                  >
                    <div className="text-slate-400">Incidents</div>
                    <div className="text-sm font-semibold text-slate-100 mt-0.5 tabular-nums">
                      {incidents.length} linked
                    </div>
                  </button>
                </div>
              </div>

              {/* Linked Documents */}
              <div>
                <h3 className="font-medium text-slate-300 mb-2">
                  Supporting Documents ({docs.length})
                </h3>
                {docs.length === 0 ? (
                  <p className="text-slate-500">No documents attached yet.</p>
                ) : (
                  <div className="space-y-2">
                    {docs.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between py-2 px-3 rounded-xl bg-white/[0.03] border border-white/[0.06]"
                      >
                        <div className="min-w-0">
                          <div className="text-slate-200 truncate">{d.title}</div>
                          <div className="font-mono text-[11px] text-slate-500">{d.fileName}</div>
                        </div>
                        <StatusLabel value={d.verificationStatus} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </DetailDrawer>

      {/* New Inspection Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register Vehicle Inspection"
        subtitle="Record inspection details and link existing or new vehicle and driver records."
      >
        <form onSubmit={handleCreate} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Check post" required>
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={cpId}
                onChange={(e) => setCpId(e.target.value)}
              >
                {db.checkPosts.map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    {cp.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Travel direction">
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={direction}
                onChange={(e) => setDirection(e.target.value as 'Inbound' | 'Outbound')}
              >
                <option value="Inbound">Inbound</option>
                <option value="Outbound">Outbound</option>
              </select>
            </Field>
          </div>

          {/* Vehicle selection */}
          <div className="pt-3 border-t border-white/[0.07] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-200">Vehicle Record</span>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setVehicleMode('existing')}
                  className={`cursor-pointer ${vehicleMode === 'existing' ? 'text-sky-300 font-medium' : 'text-slate-500'}`}
                >
                  Select Existing
                </button>
                <span className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() => setVehicleMode('new')}
                  className={`cursor-pointer ${vehicleMode === 'new' ? 'text-sky-300 font-medium' : 'text-slate-500'}`}
                >
                  Add New Vehicle
                </button>
              </div>
            </div>
            {vehicleMode === 'existing' ? (
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={selectedVehicleId}
                onChange={(e) => setSelectedVehicleId(e.target.value)}
              >
                {db.vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registrationNumber} — {v.vehicleType} ({v.makeModel})
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Registration No." required>
                  <input
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono uppercase"
                    value={newReg}
                    onChange={(e) => setNewReg(e.target.value)}
                    placeholder="KA-14-AB-1234"
                  />
                </Field>
                <Field label="Vehicle Type">
                  <select
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                    value={newVehType}
                    onChange={(e) => setNewVehType(e.target.value as VehicleType)}
                  >
                    {VEHICLE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Make / Model">
                  <input
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    value={newMake}
                    onChange={(e) => setNewMake(e.target.value)}
                    placeholder="e.g. Maruti Swift"
                  />
                </Field>
              </div>
            )}
          </div>

          {/* Driver selection */}
          <div className="pt-3 border-t border-white/[0.07] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-200">Driver Record</span>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setDriverMode('existing')}
                  className={`cursor-pointer ${driverMode === 'existing' ? 'text-sky-300 font-medium' : 'text-slate-500'}`}
                >
                  Select Existing
                </button>
                <span className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() => setDriverMode('new')}
                  className={`cursor-pointer ${driverMode === 'new' ? 'text-sky-300 font-medium' : 'text-slate-500'}`}
                >
                  Add New Driver
                </button>
              </div>
            </div>
            {driverMode === 'existing' ? (
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
              >
                {db.drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} ({d.addressDistrict})
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Full Name" required>
                  <input
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    value={newDriverName}
                    onChange={(e) => setNewDriverName(e.target.value)}
                  />
                </Field>
                <Field label="Driving Licence">
                  <input
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono"
                    value={newLicense}
                    onChange={(e) => setNewLicense(e.target.value)}
                  />
                </Field>
                <Field label="Contact Number">
                  <input
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                  />
                </Field>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/[0.07]">
            <Field label="Initial Status">
              <select
                className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]"
                value={status}
                onChange={(e) => setStatus(e.target.value as InspectionStatus)}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </Field>
            <Field label="Remarks">
              <input
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Brief factual inspection note"
              />
            </Field>
          </div>

          {formError && <p className="text-xs text-rose-300">{formError}</p>}
          <div className="flex justify-end gap-2.5 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </ActionButton>
            <ActionButton variant="primary" type="submit">
              Register Inspection
            </ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
