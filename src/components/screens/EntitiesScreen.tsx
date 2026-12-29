import React, { useEffect, useMemo, useState } from 'react';
import { Car, Eye, EyeOff, IdCard, Plus, Search, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PassengerRecord, VehicleType } from '../../types/schema';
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
import { formatDateTime, maskLicense, maskPhone } from '../../utils/rbac';

/* ===================== VEHICLES ===================== */
export const VehiclesScreen: React.FC = () => {
  const { db, can, navigate, routeIntent, clearRouteIntent, addVehicle, t } = useApp();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [reg, setReg] = useState('');
  const [type, setType] = useState<VehicleType>('Car / SUV');
  const [make, setMake] = useState('');
  const [color, setColor] = useState('');
  const [owner, setOwner] = useState('');

  useEffect(() => {
    if (routeIntent?.vehicleId) {
      setSelectedId(routeIntent.vehicleId);
      clearRouteIntent();
    }
  }, [routeIntent, clearRouteIntent]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.vehicles.filter(
      (v) =>
        !q ||
        v.registrationNumber.toLowerCase().includes(q) ||
        v.makeModel.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q)
    );
  }, [db.vehicles, search]);

  const selected = db.vehicles.find((v) => v.id === selectedId) ?? null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reg.trim()) return;
    const v = addVehicle({
      registrationNumber: reg.trim().toUpperCase(),
      vehicleType: type,
      makeModel: make.trim() || 'Not specified',
      color: color.trim() || 'Not specified',
      ownerName: owner.trim() || 'Not specified',
      stateRegistered: 'Karnataka',
      notes: 'Added via Vehicle Registry',
    });
    setAddOpen(false);
    setReg('');
    setMake('');
    setColor('');
    setOwner('');
    setSelectedId(v.id);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.vehiclesTitle}
        subtitle={t.pages.vehiclesSubtitle}
        actions={
          can('entities.manage') && (
            <ActionButton variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" />
              {t.common.addVehicle}
            </ActionButton>
          )
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07]">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search registration number, model, or owner"
              className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<Car className="w-5 h-5" />} title="No vehicles found" description="No records match your search query." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">Registration No.</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Make / Model</th>
                  <th className="py-3 px-4 font-medium">Registered Owner</th>
                  <th className="py-3 px-5 font-medium text-right">Inspections</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((v) => {
                  const count = db.inspections.filter((i) => i.vehicleId === v.id).length;
                  return (
                    <tr key={v.id} onClick={() => setSelectedId(v.id)} className="hover:bg-white/[0.04] cursor-pointer">
                      <td className="py-3.5 px-5 font-mono text-xs text-sky-300 whitespace-nowrap">{v.registrationNumber}</td>
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">{v.vehicleType}</td>
                      <td className="py-3.5 px-4 text-slate-200">{v.makeModel}</td>
                      <td className="py-3.5 px-4 text-slate-400">{v.ownerName}</td>
                      <td className="py-3.5 px-5 text-right tabular-nums text-slate-200">{count}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <DetailDrawer
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected?.registrationNumber ?? ''}
        subtitle={selected ? `${selected.id} · ${selected.vehicleType}` : ''}
      >
        {selected && (
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-white/[0.08]">
              <div><span className="text-slate-500 block">Make / Model</span><span className="text-slate-100 mt-0.5 block">{selected.makeModel}</span></div>
              <div><span className="text-slate-500 block">Color</span><span className="text-slate-100 mt-0.5 block">{selected.color}</span></div>
              <div><span className="text-slate-500 block">Owner Name</span><span className="text-slate-100 mt-0.5 block">{selected.ownerName}</span></div>
              <div><span className="text-slate-500 block">State</span><span className="text-slate-100 mt-0.5 block">{selected.stateRegistered}</span></div>
            </div>

            <div>
              <h3 className="font-medium text-slate-300 mb-2">Linked Drivers</h3>
              {db.drivers.filter((d) => d.linkedVehicleIds.includes(selected.id)).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => navigate('drivers', { driverId: d.id })}
                  className="w-full text-left py-2.5 px-3 mb-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] cursor-pointer flex justify-between"
                >
                  <span className="text-slate-100">{d.fullName}</span>
                  <span className="text-slate-500">{d.addressDistrict}</span>
                </button>
              ))}
            </div>

            <div>
              <h3 className="font-medium text-slate-300 mb-2">Inspection History</h3>
              <div className="space-y-2">
                {db.inspections.filter((i) => i.vehicleId === selected.id).map((ins) => (
                  <button
                    key={ins.id}
                    type="button"
                    onClick={() => navigate('inspections', { inspectionId: ins.id })}
                    className="w-full text-left py-2.5 px-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono text-sky-300">{ins.id}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">{formatDateTime(ins.inspectedAt)}</div>
                    </div>
                    <StatusLabel value={ins.status} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Vehicle Record" size="md">
        <form onSubmit={handleAdd} className="space-y-4">
          <Field label="Registration Number" required>
            <input className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono uppercase" value={reg} onChange={(e) => setReg(e.target.value)} placeholder="KA-14-XX-0000" />
          </Field>
          <Field label="Vehicle Type">
            <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={type} onChange={(e) => setType(e.target.value as VehicleType)}>
              {['Two-Wheeler', 'Car / SUV', 'Commercial Van', 'Goods Truck', 'Bus', 'Auto-Rickshaw', 'Other'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Make / Model">
            <input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={make} onChange={(e) => setMake(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Color">
              <input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={color} onChange={(e) => setColor(e.target.value)} />
            </Field>
            <Field label="Owner Name">
              <input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={owner} onChange={(e) => setOwner(e.target.value)} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</ActionButton>
            <ActionButton variant="primary" type="submit">Save Vehicle</ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== DRIVERS ===================== */
export const DriversScreen: React.FC = () => {
  const { db, can, navigate, routeIntent, clearRouteIntent, logSensitiveReveal, t } = useApp();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const canUnmask = can('entities.view_sensitive');

  useEffect(() => {
    if (routeIntent?.driverId) {
      setSelectedId(routeIntent.driverId);
      clearRouteIntent();
    }
  }, [routeIntent, clearRouteIntent]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.drivers.filter(
      (d) =>
        !q ||
        d.fullName.toLowerCase().includes(q) ||
        d.addressDistrict.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q)
    );
  }, [db.drivers, search]);

  const selected = db.drivers.find((d) => d.id === selectedId) ?? null;

  const toggleReveal = (id: string) => {
    if (!canUnmask) return;
    setRevealedIds((prev) => {
      const next = !prev[id];
      if (next) logSensitiveReveal('Driver', id);
      return { ...prev, [id]: next };
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.driversTitle}
        subtitle={t.pages.driversSubtitle}
      />
      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07]">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search driver name, ID, or district"
              className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<IdCard className="w-5 h-5" />} title="No drivers found" description="Try another search term." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">Driver Name</th>
                  <th className="py-3 px-4 font-medium">Licence Reference</th>
                  <th className="py-3 px-4 font-medium">Contact</th>
                  <th className="py-3 px-4 font-medium">District</th>
                  <th className="py-3 px-5 font-medium text-right">Inspections</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((d) => {
                  const unmasked = !!revealedIds[d.id] && !db.settings.maskSensitiveFieldsByDefault ? true : !!revealedIds[d.id];
                  const inspCount = db.inspections.filter((i) => i.driverId === d.id).length;
                  return (
                    <tr key={d.id} onClick={() => setSelectedId(d.id)} className="hover:bg-white/[0.04] cursor-pointer">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-100">{d.fullName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{d.id}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-300 whitespace-nowrap">
                        {maskLicense(d.licenseNumber, unmasked)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                        {maskPhone(d.phone, unmasked)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">{d.addressDistrict}</td>
                      <td className="py-3.5 px-5 text-right tabular-nums text-slate-200">{inspCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <DetailDrawer
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected?.fullName ?? ''}
        subtitle={selected ? `${selected.id} · ${selected.addressDistrict}` : ''}
      >
        {selected && (
          <div className="space-y-6 text-xs">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <span className="text-slate-400">
                {canUnmask ? 'Protected fields require logged reveal.' : 'Sensitive fields masked for your role.'}
              </span>
              {canUnmask && (
                <ActionButton variant="secondary" size="sm" onClick={() => toggleReveal(selected.id)}>
                  {revealedIds[selected.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {revealedIds[selected.id] ? 'Mask' : 'Reveal'}
                </ActionButton>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><span className="text-slate-500 block">Driving Licence</span><span className="font-mono text-slate-100 mt-0.5 block">{maskLicense(selected.licenseNumber, !!revealedIds[selected.id])}</span></div>
              <div><span className="text-slate-500 block">Contact Number</span><span className="font-mono text-slate-100 mt-0.5 block">{maskPhone(selected.phone, !!revealedIds[selected.id])}</span></div>
              <div><span className="text-slate-500 block">Issuing State</span><span className="text-slate-100 mt-0.5 block">{selected.licenseState}</span></div>
              <div><span className="text-slate-500 block">District</span><span className="text-slate-100 mt-0.5 block">{selected.addressDistrict}</span></div>
            </div>
            <div>
              <h3 className="font-medium text-slate-300 mb-2">Linked Vehicles</h3>
              {selected.linkedVehicleIds.map((vid) => {
                const v = db.vehicles.find((item) => item.id === vid);
                return (
                  <button
                    key={vid}
                    type="button"
                    onClick={() => navigate('vehicles', { vehicleId: vid })}
                    className="w-full text-left py-2.5 px-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] cursor-pointer flex justify-between"
                  >
                    <span className="font-mono text-sky-300">{v?.registrationNumber ?? vid}</span>
                    <span className="text-slate-500">{v?.vehicleType}</span>
                  </button>
                );
              })}
            </div>
            <div>
              <h3 className="font-medium text-slate-300 mb-2">Linked Inspections</h3>
              <div className="space-y-2">
                {db.inspections.filter((i) => i.driverId === selected.id).map((ins) => (
                  <button
                    key={ins.id}
                    type="button"
                    onClick={() => navigate('inspections', { inspectionId: ins.id })}
                    className="w-full text-left py-2.5 px-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] cursor-pointer flex justify-between items-center"
                  >
                    <span className="font-mono text-sky-300">{ins.id}</span>
                    <StatusLabel value={ins.status} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};

/* ===================== PASSENGERS ===================== */
export const PassengersScreen: React.FC = () => {
  const { db, can, navigate, addPassenger, t } = useApp();
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [idType, setIdType] = useState<PassengerRecord['idDocumentType']>('Masked Govt ID');
  const [idRef, setIdRef] = useState('');
  const [inspId, setInspId] = useState(db.inspections[0]?.id ?? '');
  const [notes, setNotes] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.passengers.filter(
      (p) =>
        !q ||
        p.fullName.toLowerCase().includes(q) ||
        p.linkedInspectionId.toLowerCase().includes(q)
    );
  }, [db.passengers, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !inspId) return;
    const ins = db.inspections.find((i) => i.id === inspId);
    addPassenger({
      fullName: name.trim(),
      idDocumentType: idType,
      idReferenceMasked: idRef.trim() || 'XXXX-XXXX-0000',
      contactNumber: 'Masked',
      linkedVehicleId: ins?.vehicleId ?? '',
      linkedInspectionId: inspId,
      notes: notes.trim(),
    });
    setAddOpen(false);
    setName('');
    setIdRef('');
    setNotes('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.passengersTitle}
        subtitle={t.pages.passengersSubtitle}
        actions={
          can('entities.manage') && (
            <ActionButton variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" />
              {t.common.linkPassenger}
            </ActionButton>
          )
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07]">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search passenger name or inspection ID"
              className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<Users className="w-5 h-5" />} title="No passenger records" description="No records match your search." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                  <th className="py-3 px-5 font-medium">Passenger Name</th>
                  <th className="py-3 px-4 font-medium">ID Category</th>
                  <th className="py-3 px-4 font-medium">Masked Reference</th>
                  <th className="py-3 px-4 font-medium">Vehicle</th>
                  <th className="py-3 px-5 font-medium text-right">Inspection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((p) => {
                  const v = db.vehicles.find((item) => item.id === p.linkedVehicleId);
                  return (
                    <tr key={p.id} className="hover:bg-white/[0.04]">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-100">{p.fullName}</div>
                        <div className="text-[11px] text-slate-500">{p.notes || p.id}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">{p.idDocumentType}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">{p.idReferenceMasked}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-200 whitespace-nowrap">{v?.registrationNumber ?? p.linkedVehicleId}</td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate('inspections', { inspectionId: p.linkedInspectionId })}
                          className="font-mono text-xs text-sky-300 hover:underline cursor-pointer"
                        >
                          {p.linkedInspectionId}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Link Passenger Record" size="md">
        <form onSubmit={handleAdd} className="space-y-4">
          <Field label="Passenger Name" required>
            <input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Associated Inspection" required>
            <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={inspId} onChange={(e) => setInspId(e.target.value)}>
              {db.inspections.map((i) => <option key={i.id} value={i.id}>{i.id}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="ID Type">
              <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={idType} onChange={(e) => setIdType(e.target.value as PassengerRecord['idDocumentType'])}>
                <option value="Masked Govt ID">Masked Govt ID</option>
                <option value="Passport Ref">Passport Ref</option>
                <option value="Company ID">Company ID</option>
                <option value="Not Provided">Not Provided</option>
              </select>
            </Field>
            <Field label="Masked Reference">
              <input className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono" value={idRef} onChange={(e) => setIdRef(e.target.value)} placeholder="XXXX-XXXX-4821" />
            </Field>
          </div>
          <Field label="Notes">
            <input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</ActionButton>
            <ActionButton variant="primary" type="submit">Link Passenger</ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
