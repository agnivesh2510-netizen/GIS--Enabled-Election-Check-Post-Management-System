import React, { useMemo, useState } from 'react';
import { LogOut, Plus, RotateCcw, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ALL_PERMISSIONS } from '../../data/demoData';
import { RoleCode } from '../../types/schema';
import {
  ActionButton,
  ConfirmDialog,
  Field,
  GlassPanel,
  LanguageToggle,
  Modal,
  PageHeader,
  StatusLabel,
  ThemeToggle,
} from '../ui/GlassPrimitives';
import { formatDateTime } from '../../utils/rbac';

/* ===================== USER MANAGEMENT ===================== */
export const UsersScreen: React.FC = () => {
  const { db, saveUser, toggleUserStatus, t } = useApp();
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rank, setRank] = useState('');
  const [station, setStation] = useState('');
  const [roleCode, setRoleCode] = useState<RoleCode>('CHECKPOST_OFFICER');

  const rows = db.users.filter((u) => {
    const q = search.trim().toLowerCase();
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.employeeCode.toLowerCase().includes(q);
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    saveUser({
      employeeCode: `SMG-USR-${String(db.users.length + 10)}`,
      name: name.trim(),
      email: email.trim(),
      rank: rank.trim() || 'Authorized Officer',
      station: station.trim() || 'Shivamogga District',
      phone: '+91 98450 00000',
      roleCode,
      status: 'Active',
      assignedCheckPostIds: [],
    });
    setAddOpen(false);
    setName('');
    setEmail('');
    setRank('');
    setStation('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.usersTitle}
        subtitle={t.pages.usersSubtitle}
        actions={
          <ActionButton variant="primary" onClick={() => setAddOpen(true)}>
            <Plus className="w-4 h-4" />
            {t.common.addUser}
          </ActionButton>
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07]">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, or employee code" className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                <th className="py-3 px-5 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Code</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Station</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.03]">
                  <td className="py-3.5 px-5">
                    <div className="font-medium text-slate-100">{u.name}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">{u.employeeCode}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-200 whitespace-nowrap">{db.roles.find((r) => r.code === u.roleCode)?.name ?? u.roleCode}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-400">{u.station}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap"><StatusLabel value={u.status} /></td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <ActionButton variant="ghost" size="sm" onClick={() => toggleUserStatus(u.id)}>
                      {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </ActionButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add User Account" size="md">
        <form onSubmit={handleAdd} className="space-y-4">
          <Field label="Full Name" required><input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Official Email" required><input type="email" className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Rank"><input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={rank} onChange={(e) => setRank(e.target.value)} placeholder="Sub-Inspector" /></Field>
            <Field label="Role">
              <select className="glass-input w-full rounded-xl px-3 py-2 text-sm bg-[#0d121d]" value={roleCode} onChange={(e) => setRoleCode(e.target.value as RoleCode)}>
                {db.roles.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Station / Unit"><input className="glass-input w-full rounded-xl px-3 py-2 text-sm" value={station} onChange={(e) => setStation(e.target.value)} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</ActionButton>
            <ActionButton variant="primary" type="submit">Create User</ActionButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== ROLE & PERMISSIONS ===================== */
export const RolesScreen: React.FC = () => {
  const { db, toggleRolePermission, t } = useApp();

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.rolesTitle}
        subtitle={t.pages.rolesSubtitle}
      />
      <GlassPanel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-400 border-b border-white/[0.08]">
                <th className="py-3.5 px-5 font-medium min-w-[240px]">Permission</th>
                {db.roles.map((r) => (
                  <th key={r.code} className="py-3.5 px-4 font-medium text-center whitespace-nowrap">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {ALL_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-5">
                    <div className="text-slate-100 font-medium">{perm.label}</div>
                    <div className="text-[11px] text-slate-500">{perm.group}</div>
                  </td>
                  {db.roles.map((role) => {
                    const checked = role.permissions.includes(perm.key);
                    const lockedAdmin = role.code === 'DISTRICT_ADMIN' && (perm.key === 'admin.roles' || perm.key === 'dashboard.view');
                    return (
                      <td key={role.code} className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={lockedAdmin}
                          onChange={() => toggleRolePermission(role.code, perm.key)}
                          aria-label={`${role.name} - ${perm.label}`}
                          className="w-4 h-4 accent-blue-500 cursor-pointer disabled:opacity-40"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </div>
  );
};

/* ===================== AUDIT LOGS ===================== */
export const AuditLogsScreen: React.FC = () => {
  const { db, t } = useApp();
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.auditLogs.filter(
      (a) =>
        !q ||
        a.action.toLowerCase().includes(q) ||
        a.userName.toLowerCase().includes(q) ||
        a.entityId.toLowerCase().includes(q) ||
        a.details.toLowerCase().includes(q)
    );
  }, [db.auditLogs, search]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.pages.auditTitle}
        subtitle={t.pages.auditSubtitle}
      />
      <GlassPanel className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.07]">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search action, user, entity ID, or detail" className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-white/[0.06]">
                <th className="py-3 px-5 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Entity</th>
                <th className="py-3 px-5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-5 font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">{formatDateTime(a.timestamp)}</td>
                  <td className="py-3 px-4 text-xs text-slate-200 whitespace-nowrap">{a.userName}</td>
                  <td className="py-3 px-4 text-xs font-medium text-sky-300 whitespace-nowrap">{a.action}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">{a.entityId}</td>
                  <td className="py-3 px-5 text-xs text-slate-300">{a.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </div>
  );
};

/* ===================== SETTINGS ===================== */
export const SettingsScreen: React.FC = () => {
  const { db, updateSettings, resetDemoData, t } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title={t.pages.settingsTitle}
        subtitle={t.pages.settingsSubtitle}
      />
      <GlassPanel className="p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div>
            <div className="text-sm font-medium text-slate-100">{t.common.language}</div>
            <div className="text-xs text-slate-500 mt-0.5">English / ಕನ್ನಡ</div>
          </div>
          <LanguageToggle />
        </div>
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div>
            <div className="text-sm font-medium text-slate-100">{t.common.theme}</div>
            <div className="text-xs text-slate-500 mt-0.5">
              {t.common.lightMode} / {t.common.darkMode}
            </div>
          </div>
          <ThemeToggle showLabels />
        </div>
        <Field label="District Label">
          <input
            className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
            value={db.settings.districtName}
            onChange={(e) => updateSettings({ districtName: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Default GIS Basemap">
            <select
              className="glass-input w-full rounded-xl px-3.5 py-2 text-sm bg-[#0d121d]"
              value={db.settings.mapDefaultStyle}
              onChange={(e) => updateSettings({ mapDefaultStyle: e.target.value as 'dark' | 'osm' | 'topo' })}
            >
              <option value="dark">Dark Canvas (CartoDB)</option>
              <option value="osm">OpenStreetMap Standard</option>
              <option value="topo">OpenTopoMap</option>
            </select>
          </Field>
          <Field label="Max Upload Size (MB)">
            <input
              type="number"
              min={1}
              max={50}
              className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono tabular-nums"
              value={db.settings.maxUploadSizeMb}
              onChange={(e) => updateSettings({ maxUploadSizeMb: Math.max(1, Number(e.target.value) || 10) })}
            />
          </Field>
        </div>
        <div className="space-y-3 pt-2 border-t border-white/[0.08]">
          <label className="flex items-center justify-between gap-4 cursor-pointer py-1">
            <div>
              <div className="text-sm text-slate-100">Show demonstration data indicator</div>
              <div className="text-xs text-slate-500">Keeps demonstration notice visible in the top header.</div>
            </div>
            <input
              type="checkbox"
              checked={db.settings.demoModeBanner}
              onChange={(e) => updateSettings({ demoModeBanner: e.target.checked })}
              className="w-4 h-4 accent-blue-500"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer py-1">
            <div>
              <div className="text-sm text-slate-100">Mask sensitive fields by default</div>
              <div className="text-xs text-slate-500">Masks driving licence and contact details until explicitly revealed.</div>
            </div>
            <input
              type="checkbox"
              checked={db.settings.maskSensitiveFieldsByDefault}
              onChange={(e) => updateSettings({ maskSensitiveFieldsByDefault: e.target.checked })}
              className="w-4 h-4 accent-blue-500"
            />
          </label>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Reset Demonstration Dataset</h3>
          <p className="text-xs text-slate-400 mt-1">
            Restore check posts, inspections, findings, documents, and audit logs to initial baseline.
          </p>
        </div>
        <ActionButton variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Data
        </ActionButton>
      </GlassPanel>

      <ConfirmDialog
        open={confirmReset}
        title="Reset demonstration dataset?"
        message="Any records created or modified in this browser session will be replaced with the original baseline dataset."
        confirmLabel="Reset Dataset"
        danger
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
      />
    </div>
  );
};

/* ===================== PROFILE & SESSION ===================== */
export const ProfileScreen: React.FC = () => {
  const { db, currentUser, login, logout, t } = useApp();
  if (!currentUser) return null;

  const demoSwitchers = [
    db.users.find((u) => u.roleCode === 'DISTRICT_ADMIN'),
    db.users.find((u) => u.roleCode === 'CHECKPOST_OFFICER'),
    db.users.find((u) => u.roleCode === 'SUPERVISORY_OFFICER'),
    db.users.find((u) => u.roleCode === 'READ_ONLY_VIEWER'),
  ].filter(Boolean) as typeof db.users;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title={t.pages.profileTitle}
        subtitle={t.pages.profileSubtitle}
        actions={
          <ActionButton variant="danger" size="sm" onClick={logout}>
            <LogOut className="w-3.5 h-3.5" />
            {t.common.signOut}
          </ActionButton>
        }
      />

      <GlassPanel className="p-6 space-y-5">
        <div className="flex items-center gap-4 pb-5 border-b border-white/[0.08]">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-lg font-semibold text-sky-200">
            {currentUser.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-50">{currentUser.name}</h2>
            <p className="text-xs text-slate-400">{currentUser.rank} · {t.roles[currentUser.roleCode]}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div><span className="text-slate-500 block">Employee Code</span><span className="font-mono text-slate-100 mt-0.5 block">{currentUser.employeeCode}</span></div>
          <div><span className="text-slate-500 block">Email</span><span className="text-slate-100 mt-0.5 block">{currentUser.email}</span></div>
          <div><span className="text-slate-500 block">Station</span><span className="text-slate-100 mt-0.5 block">{currentUser.station}</span></div>
          <div><span className="text-slate-500 block">Active Permissions</span><span className="text-slate-100 mt-0.5 block tabular-nums">{db.roles.find((r) => r.code === currentUser.roleCode)?.permissions.length ?? 0} assigned</span></div>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6">
        <h3 className="text-sm font-semibold text-slate-100">Switch Demonstration Role</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4">
          Preview how navigation menus, field masking, and action controls adapt per role.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {demoSwitchers.map((u) => {
            const r = db.roles.find((item) => item.code === u.roleCode);
            const active = u.id === currentUser.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => login(u.id)}
                className={`text-left rounded-xl px-4 py-3 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-500/15 border-blue-400/35 text-slate-50'
                    : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.07] text-slate-200'
                }`}
              >
                <div className="text-xs font-medium">{r?.name}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{u.name}</div>
              </button>
            );
          })}
        </div>
      </GlassPanel>
    </div>
  );
};
