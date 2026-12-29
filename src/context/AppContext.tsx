import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  AppDatabase,
  AuditLogEntry,
  CashRecord,
  CheckPost,
  DocumentRecord,
  DocumentVerificationStatus,
  DriverRecord,
  FindingStatus,
  GoodsRecord,
  IncidentRecord,
  IncidentStatus,
  InspectionRecord,
  InspectionStatus,
  NavRoute,
  NotificationItem,
  PassengerRecord,
  PermissionKey,
  RoleCode,
  SystemSettings,
  UserRecord,
  VehicleRecord,
  ViolationRecord,
  ViolationStatus,
} from '../types/schema';
import { INITIAL_DATABASE } from '../data/demoData';
import { canAccessRoute, hasPermission } from '../utils/rbac';
import { Language, TRANSLATIONS, Translations } from '../utils/i18n';

const STORAGE_KEY = 'smg_ecpms_demo_db_v1';
const AUTH_KEY = 'smg_ecpms_auth_user_v1';
const LANG_KEY = 'smg_ecpms_lang_v1';
const THEME_KEY = 'smg_ecpms_theme_v1';

export type ThemeMode = 'dark' | 'light';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface RouteIntent {
  checkPostId?: string;
  inspectionId?: string;
  vehicleId?: string;
  driverId?: string;
  passengerId?: string;
  documentId?: string;
  cashId?: string;
  goodsId?: string;
  violationId?: string;
  incidentId?: string;
  openCreateModal?: boolean;
  preselectedCheckPostId?: string;
}

interface AppContextValue {
  db: AppDatabase;
  currentUser: UserRecord | null;
  activeRoute: NavRoute;
  routeIntent: RouteIntent | null;
  toasts: ToastMessage[];
  liveStreamActive: boolean;
  setLiveStreamActive: (active: boolean) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  t: Translations;
  navigate: (route: NavRoute, intent?: RouteIntent) => void;
  clearRouteIntent: () => void;
  login: (userId: string) => void;
  loginByEmail: (email: string) => UserRecord | null;
  logout: () => void;
  can: (permission: PermissionKey | null) => boolean;
  canViewRoute: (route: NavRoute) => boolean;
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;

  // CRUD actions (API-ready layer backed by localStorage)
  saveCheckPost: (post: Omit<CheckPost, 'id' | 'updatedAt'> & { id?: string }) => CheckPost;
  toggleCheckPostStatus: (id: string) => void;
  addVehicle: (vehicle: Omit<VehicleRecord, 'id' | 'createdAt'>) => VehicleRecord;
  addDriver: (driver: Omit<DriverRecord, 'id' | 'createdAt'>) => DriverRecord;
  addPassenger: (passenger: Omit<PassengerRecord, 'id' | 'createdAt'>) => PassengerRecord;
  createInspection: (
    data: Omit<InspectionRecord, 'id' | 'updatedAt' | 'hasCashFinding' | 'hasGoodsFinding' | 'hasViolation' | 'hasIncident'>
  ) => InspectionRecord;
  updateInspectionStatus: (id: string, status: InspectionStatus, remarks?: string) => void;
  addDocument: (doc: Omit<DocumentRecord, 'id' | 'uploadedAt'>) => DocumentRecord;
  updateDocumentStatus: (id: string, status: DocumentVerificationStatus, notes?: string) => void;
  addCashRecord: (record: Omit<CashRecord, 'id' | 'recordedAt' | 'recordedByUserId'>) => CashRecord;
  updateCashStatus: (id: string, status: FindingStatus) => void;
  addGoodsRecord: (record: Omit<GoodsRecord, 'id' | 'recordedAt' | 'recordedByUserId'>) => GoodsRecord;
  updateGoodsStatus: (id: string, status: FindingStatus) => void;
  addViolation: (record: Omit<ViolationRecord, 'id' | 'referenceId' | 'recordedAt' | 'officerId'>) => ViolationRecord;
  updateViolationStatus: (id: string, status: ViolationStatus) => void;
  addIncident: (record: Omit<IncidentRecord, 'id' | 'referenceId' | 'reportedAt' | 'reportedByUserId'>) => IncidentRecord;
  updateIncidentStatus: (id: string, status: IncidentStatus) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  saveUser: (user: Omit<UserRecord, 'id' | 'lastActive'> & { id?: string }) => void;
  toggleUserStatus: (id: string) => void;
  toggleRolePermission: (roleCode: RoleCode, permission: PermissionKey) => void;
  updateSettings: (partial: Partial<SystemSettings>) => void;
  logSensitiveReveal: (entityType: string, entityId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialDb(): AppDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDatabase;
      if (parsed && Array.isArray(parsed.checkPosts) && Array.isArray(parsed.roles)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial dataset
  }
  return INITIAL_DATABASE;
}

function makeId(prefix: string, count: number): string {
  return `${prefix}-${String(count + 1).padStart(4, '0')}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(loadInitialDb);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [routeIntent, setRouteIntent] = useState<RouteIntent | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [liveStreamActive, setLiveStreamActive] = useState(true);
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'kn' ? 'kn' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, []);

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, [theme]);

  const t = useMemo(() => TRANSLATIONS[language], [language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota errors
    }
  }, [db]);

  useEffect(() => {
    try {
      localStorage.removeItem(AUTH_KEY);
    } catch {
      // ignore
    }
  }, []);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === currentUserId) ?? null,
    [db.users, currentUserId]
  );

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendAudit = useCallback(
    (
      prev: AppDatabase,
      action: string,
      entityType: string,
      entityId: string,
      details: string
    ): AuditLogEntry[] => {
      const actor = currentUser ?? prev.users[0];
      const entry: AuditLogEntry = {
        id: `AUD-${Date.now().toString().slice(-6)}`,
        timestamp: new Date().toISOString(),
        userId: actor?.id ?? 'SYSTEM',
        userName: actor?.name ?? 'System',
        roleCode: actor?.roleCode ?? 'DISTRICT_ADMIN',
        action,
        entityType,
        entityId,
        details,
        source: 'Web UI (Demo)',
      };
      return [entry, ...prev.auditLogs].slice(0, 120);
    },
    [currentUser]
  );

  const navigate = useCallback((route: NavRoute, intent?: RouteIntent) => {
    setActiveRoute(route);
    setRouteIntent(intent ?? null);
  }, []);

  const clearRouteIntent = useCallback(() => setRouteIntent(null), []);

  const login = useCallback(
    (userId: string) => {
      const found = db.users.find((u) => u.id === userId);
      if (!found) return;
      setCurrentUserId(found.id);
      setActiveRoute('dashboard');
      setRouteIntent(null);
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === found.id ? { ...u, lastActive: new Date().toISOString() } : u
        ),
        auditLogs: [
          {
            id: `AUD-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            userId: found.id,
            userName: found.name,
            roleCode: found.roleCode,
            action: 'Session Started',
            entityType: 'Auth',
            entityId: found.id,
            details: `Authenticated as ${found.roleCode.replace('_', ' ')} (demo session).`,
            source: 'Web UI (Demo)' as const,
          },
          ...prev.auditLogs,
        ].slice(0, 120),
      }));
      pushToast(`Signed in as ${found.name}`, found.rank, 'success');
    },
    [db.users, pushToast]
  );

  const loginByEmail = useCallback(
    (email: string): UserRecord | null => {
      const normalized = email.trim().toLowerCase();
      const found = db.users.find(
        (u) => u.email.toLowerCase() === normalized || u.employeeCode.toLowerCase() === normalized
      );
      if (found) {
        login(found.id);
        return found;
      }
      return null;
    },
    [db.users, login]
  );

  const logout = useCallback(() => {
    if (currentUser) {
      setDb((prev) => ({
        ...prev,
        auditLogs: appendAudit(prev, 'Session Ended', 'Auth', currentUser.id, 'User signed out cleanly.'),
      }));
    }
    setCurrentUserId(null);
    setActiveRoute('dashboard');
    setRouteIntent(null);
  }, [currentUser, appendAudit]);

  const can = useCallback(
    (permission: PermissionKey | null) => {
      if (!currentUser) return false;
      return hasPermission(db.roles, currentUser.roleCode, permission);
    },
    [db.roles, currentUser]
  );

  const canViewRoute = useCallback(
    (route: NavRoute) => {
      if (!currentUser) return false;
      return canAccessRoute(db.roles, currentUser.roleCode, route);
    },
    [db.roles, currentUser]
  );

  const resetDemoData = useCallback(() => {
    setDb(INITIAL_DATABASE);
    pushToast('Demonstration dataset reset', 'All records restored to initial baseline.', 'info');
  }, [pushToast]);

  const saveCheckPost = useCallback(
    (post: Omit<CheckPost, 'id' | 'updatedAt'> & { id?: string }): CheckPost => {
      const now = new Date().toISOString();
      const existing = post.id ? db.checkPosts.find((p) => p.id === post.id) : undefined;
      const saved: CheckPost = {
        ...post,
        id: existing ? existing.id : `CP-DEMO-${String(db.checkPosts.length + 1).padStart(2, '0')}`,
        updatedAt: now,
      };
      setDb((prev) => ({
        ...prev,
        checkPosts: existing
          ? prev.checkPosts.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev.checkPosts],
        auditLogs: appendAudit(
          prev,
          existing ? 'Check Post Updated' : 'Check Post Registered',
          'CheckPost',
          saved.id,
          `${saved.name} (${saved.taluk})`
        ),
      }));
      pushToast(existing ? 'Check post updated' : 'Check post registered', saved.name, 'success');
      return saved;
    },
    [db.checkPosts, appendAudit, pushToast]
  );

  const toggleCheckPostStatus = useCallback(
    (id: string) => {
      setDb((prev) => {
        const target = prev.checkPosts.find((p) => p.id === id);
        if (!target) return prev;
        const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
        pushToast(`Check post set to ${nextStatus}`, target.name, 'info');
        return {
          ...prev,
          checkPosts: prev.checkPosts.map((p) =>
            p.id === id ? { ...p, status: nextStatus, updatedAt: new Date().toISOString() } : p
          ),
          auditLogs: appendAudit(
            prev,
            nextStatus === 'Active' ? 'Check Post Activated' : 'Check Post Deactivated',
            'CheckPost',
            id,
            `Changed status of ${target.name} to ${nextStatus}.`
          ),
        };
      });
    },
    [appendAudit, pushToast]
  );

  const addVehicle = useCallback(
    (vehicle: Omit<VehicleRecord, 'id' | 'createdAt'>): VehicleRecord => {
      const created: VehicleRecord = {
        ...vehicle,
        id: makeId('VEH', db.vehicles.length + 100),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        vehicles: [created, ...prev.vehicles],
        auditLogs: appendAudit(
          prev,
          'Vehicle Registered',
          'Vehicle',
          created.id,
          `${created.registrationNumber} (${created.vehicleType})`
        ),
      }));
      pushToast('Vehicle added', created.registrationNumber, 'success');
      return created;
    },
    [db.vehicles.length, appendAudit, pushToast]
  );

  const addDriver = useCallback(
    (driver: Omit<DriverRecord, 'id' | 'createdAt'>): DriverRecord => {
      const created: DriverRecord = {
        ...driver,
        id: makeId('DRV', db.drivers.length + 200),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        drivers: [created, ...prev.drivers],
        auditLogs: appendAudit(prev, 'Driver Registered', 'Driver', created.id, created.fullName),
      }));
      pushToast('Driver record saved', created.fullName, 'success');
      return created;
    },
    [db.drivers.length, appendAudit, pushToast]
  );

  const addPassenger = useCallback(
    (passenger: Omit<PassengerRecord, 'id' | 'createdAt'>): PassengerRecord => {
      const created: PassengerRecord = {
        ...passenger,
        id: makeId('PAS', db.passengers.length + 300),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        passengers: [created, ...prev.passengers],
        inspections: prev.inspections.map((ins) =>
          ins.id === created.linkedInspectionId && !ins.passengerIds.includes(created.id)
            ? { ...ins, passengerIds: [...ins.passengerIds, created.id] }
            : ins
        ),
        auditLogs: appendAudit(
          prev,
          'Passenger Linked',
          'Passenger',
          created.id,
          `${created.fullName} linked to ${created.linkedInspectionId}`
        ),
      }));
      pushToast('Passenger linked', created.fullName, 'success');
      return created;
    },
    [db.passengers.length, appendAudit, pushToast]
  );

  const createInspection = useCallback(
    (
      data: Omit<
        InspectionRecord,
        'id' | 'updatedAt' | 'hasCashFinding' | 'hasGoodsFinding' | 'hasViolation' | 'hasIncident'
      >
    ): InspectionRecord => {
      const nextNum = 101 + db.inspections.length;
      const created: InspectionRecord = {
        ...data,
        id: `INS-2026-${String(nextNum).padStart(4, '0')}`,
        hasCashFinding: false,
        hasGoodsFinding: false,
        hasViolation: false,
        hasIncident: false,
        updatedAt: new Date().toISOString(),
      };
      const cp = db.checkPosts.find((p) => p.id === created.checkPostId);
      const ntf: NotificationItem = {
        id: `NTF-${Date.now()}`,
        title: 'New Vehicle Inspection',
        message: `${created.id} registered at ${cp?.name ?? created.checkPostId} (${created.status}).`,
        category: 'Inspection',
        severity: 'info',
        createdAt: new Date().toISOString(),
        read: false,
        targetRoute: 'inspections',
        targetRecordId: created.id,
      };
      setDb((prev) => ({
        ...prev,
        inspections: [created, ...prev.inspections],
        notifications: [ntf, ...prev.notifications].slice(0, 40),
        auditLogs: appendAudit(
          prev,
          'Inspection Created',
          'Inspection',
          created.id,
          `Check post ${created.checkPostId}, status ${created.status}.`
        ),
      }));
      pushToast('Inspection registered', created.id, 'success');
      return created;
    },
    [db.inspections.length, db.checkPosts, appendAudit, pushToast]
  );

  const updateInspectionStatus = useCallback(
    (id: string, status: InspectionStatus, remarks?: string) => {
      setDb((prev) => ({
        ...prev,
        inspections: prev.inspections.map((ins) =>
          ins.id === id
            ? {
                ...ins,
                status,
                remarks: remarks !== undefined ? remarks : ins.remarks,
                updatedAt: new Date().toISOString(),
              }
            : ins
        ),
        auditLogs: appendAudit(prev, 'Inspection Updated', 'Inspection', id, `Status updated to ${status}.`),
      }));
      pushToast('Inspection updated', `${id} · ${status}`, 'success');
    },
    [appendAudit, pushToast]
  );

  const addDocument = useCallback(
    (doc: Omit<DocumentRecord, 'id' | 'uploadedAt'>): DocumentRecord => {
      const created: DocumentRecord = {
        ...doc,
        id: makeId('DOC', db.documents.length + 400),
        uploadedAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        documents: [created, ...prev.documents],
        auditLogs: appendAudit(
          prev,
          'Document Uploaded',
          'Document',
          created.id,
          `Uploaded ${created.fileName} (${created.category}) for ${created.inspectionId}.`
        ),
      }));
      pushToast('Document uploaded', created.fileName, 'success');
      return created;
    },
    [db.documents.length, appendAudit, pushToast]
  );

  const updateDocumentStatus = useCallback(
    (id: string, status: DocumentVerificationStatus, notes?: string) => {
      setDb((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === id ? { ...d, verificationStatus: status, notes: notes ?? d.notes } : d
        ),
        auditLogs: appendAudit(prev, 'Document Review Updated', 'Document', id, `Set status to ${status}.`),
      }));
      pushToast('Document review saved', `${id} · ${status}`, 'info');
    },
    [appendAudit, pushToast]
  );

  const addCashRecord = useCallback(
    (record: Omit<CashRecord, 'id' | 'recordedAt' | 'recordedByUserId'>): CashRecord => {
      const created: CashRecord = {
        ...record,
        id: makeId('CSH', db.cashRecords.length + 500),
        recordedAt: new Date().toISOString(),
        recordedByUserId: currentUser?.id ?? 'USR-02',
      };
      setDb((prev) => ({
        ...prev,
        cashRecords: [created, ...prev.cashRecords],
        inspections: prev.inspections.map((i) =>
          i.id === created.inspectionId ? { ...i, hasCashFinding: true } : i
        ),
        auditLogs: appendAudit(
          prev,
          'Cash Record Logged',
          'CashRecord',
          created.id,
          `INR ${created.amount.toLocaleString('en-IN')} linked to ${created.inspectionId}.`
        ),
      }));
      pushToast('Cash finding recorded', created.id, 'success');
      return created;
    },
    [db.cashRecords.length, currentUser, appendAudit, pushToast]
  );

  const updateCashStatus = useCallback(
    (id: string, status: FindingStatus) => {
      setDb((prev) => ({
        ...prev,
        cashRecords: prev.cashRecords.map((r) => (r.id === id ? { ...r, status } : r)),
        auditLogs: appendAudit(prev, 'Cash Status Updated', 'CashRecord', id, `Status set to ${status}.`),
      }));
      pushToast('Cash record updated', `${id} · ${status}`, 'info');
    },
    [appendAudit, pushToast]
  );

  const addGoodsRecord = useCallback(
    (record: Omit<GoodsRecord, 'id' | 'recordedAt' | 'recordedByUserId'>): GoodsRecord => {
      const created: GoodsRecord = {
        ...record,
        id: makeId('GDS', db.goodsRecords.length + 600),
        recordedAt: new Date().toISOString(),
        recordedByUserId: currentUser?.id ?? 'USR-02',
      };
      setDb((prev) => ({
        ...prev,
        goodsRecords: [created, ...prev.goodsRecords],
        inspections: prev.inspections.map((i) =>
          i.id === created.inspectionId ? { ...i, hasGoodsFinding: true } : i
        ),
        auditLogs: appendAudit(
          prev,
          'Goods Record Logged',
          'GoodsRecord',
          created.id,
          `${created.category} (${created.quantity}) linked to ${created.inspectionId}.`
        ),
      }));
      pushToast('Goods finding recorded', created.id, 'success');
      return created;
    },
    [db.goodsRecords.length, currentUser, appendAudit, pushToast]
  );

  const updateGoodsStatus = useCallback(
    (id: string, status: FindingStatus) => {
      setDb((prev) => ({
        ...prev,
        goodsRecords: prev.goodsRecords.map((r) => (r.id === id ? { ...r, status } : r)),
        auditLogs: appendAudit(prev, 'Goods Status Updated', 'GoodsRecord', id, `Status set to ${status}.`),
      }));
      pushToast('Goods record updated', `${id} · ${status}`, 'info');
    },
    [appendAudit, pushToast]
  );

  const addViolation = useCallback(
    (
      record: Omit<ViolationRecord, 'id' | 'referenceId' | 'recordedAt' | 'officerId'>
    ): ViolationRecord => {
      const seq = 42 + db.violations.length;
      const created: ViolationRecord = {
        ...record,
        id: makeId('VIO', db.violations.length + 700),
        referenceId: `VIO-SMG-2026-${String(seq).padStart(3, '0')}`,
        recordedAt: new Date().toISOString(),
        officerId: currentUser?.id ?? 'USR-02',
      };
      const ntf: NotificationItem = {
        id: `NTF-${Date.now()}`,
        title: 'Violation Registered',
        message: `${created.referenceId} (${created.category}) linked to ${created.inspectionId}.`,
        category: 'Violation',
        severity: 'alert',
        createdAt: new Date().toISOString(),
        read: false,
        targetRoute: 'violations',
        targetRecordId: created.id,
      };
      setDb((prev) => ({
        ...prev,
        violations: [created, ...prev.violations],
        inspections: prev.inspections.map((i) =>
          i.id === created.inspectionId ? { ...i, hasViolation: true } : i
        ),
        notifications: [ntf, ...prev.notifications].slice(0, 40),
        auditLogs: appendAudit(
          prev,
          'Violation Registered',
          'Violation',
          created.referenceId,
          `${created.category} at ${created.checkPostId}.`
        ),
      }));
      pushToast('Violation registered', created.referenceId, 'warning');
      return created;
    },
    [db.violations.length, currentUser, appendAudit, pushToast]
  );

  const updateViolationStatus = useCallback(
    (id: string, status: ViolationStatus) => {
      setDb((prev) => ({
        ...prev,
        violations: prev.violations.map((v) => (v.id === id ? { ...v, status } : v)),
        auditLogs: appendAudit(prev, 'Violation Status Updated', 'Violation', id, `Status set to ${status}.`),
      }));
      pushToast('Violation updated', `${id} · ${status}`, 'info');
    },
    [appendAudit, pushToast]
  );

  const addIncident = useCallback(
    (
      record: Omit<IncidentRecord, 'id' | 'referenceId' | 'reportedAt' | 'reportedByUserId'>
    ): IncidentRecord => {
      const seq = 19 + db.incidents.length;
      const created: IncidentRecord = {
        ...record,
        id: makeId('INC', db.incidents.length + 800),
        referenceId: `INC-SMG-2026-${String(seq).padStart(3, '0')}`,
        reportedAt: new Date().toISOString(),
        reportedByUserId: currentUser?.id ?? 'USR-02',
      };
      const ntf: NotificationItem = {
        id: `NTF-${Date.now()}`,
        title: 'Incident Reported',
        message: `${created.referenceId} (${created.category}) at ${created.location}.`,
        category: 'Incident',
        severity: 'warning',
        createdAt: new Date().toISOString(),
        read: false,
        targetRoute: 'incidents',
        targetRecordId: created.id,
      };
      setDb((prev) => ({
        ...prev,
        incidents: [created, ...prev.incidents],
        inspections: created.inspectionId
          ? prev.inspections.map((i) =>
              i.id === created.inspectionId ? { ...i, hasIncident: true } : i
            )
          : prev.inspections,
        notifications: [ntf, ...prev.notifications].slice(0, 40),
        auditLogs: appendAudit(
          prev,
          'Incident Reported',
          'Incident',
          created.referenceId,
          `${created.category} at ${created.checkPostId}.`
        ),
      }));
      pushToast('Incident reported', created.referenceId, 'warning');
      return created;
    },
    [db.incidents.length, currentUser, appendAudit, pushToast]
  );

  const updateIncidentStatus = useCallback(
    (id: string, status: IncidentStatus) => {
      setDb((prev) => ({
        ...prev,
        incidents: prev.incidents.map((inc) => (inc.id === id ? { ...inc, status } : inc)),
        auditLogs: appendAudit(prev, 'Incident Status Updated', 'Incident', id, `Status set to ${status}.`),
      }));
      pushToast('Incident updated', `${id} · ${status}`, 'info');
    },
    [appendAudit, pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast('All notifications marked read', undefined, 'info');
  }, [pushToast]);

  const saveUser = useCallback(
    (user: Omit<UserRecord, 'id' | 'lastActive'> & { id?: string }) => {
      const existing = user.id ? db.users.find((u) => u.id === user.id) : undefined;
      const saved: UserRecord = {
        ...user,
        id: existing ? existing.id : `USR-${String(db.users.length + 1).padStart(2, '0')}`,
        lastActive: existing ? existing.lastActive : new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        users: existing
          ? prev.users.map((u) => (u.id === saved.id ? saved : u))
          : [...prev.users, saved],
        auditLogs: appendAudit(
          prev,
          existing ? 'User Updated' : 'User Created',
          'User',
          saved.id,
          `${saved.name} (${saved.roleCode})`
        ),
      }));
      pushToast(existing ? 'User updated' : 'User added', saved.name, 'success');
    },
    [db.users, appendAudit, pushToast]
  );

  const toggleUserStatus = useCallback(
    (id: string) => {
      setDb((prev) => {
        const target = prev.users.find((u) => u.id === id);
        if (!target) return prev;
        const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
        return {
          ...prev,
          users: prev.users.map((u) => (u.id === id ? { ...u, status: nextStatus } : u)),
          auditLogs: appendAudit(prev, 'User Status Toggled', 'User', id, `Set ${target.name} to ${nextStatus}.`),
        };
      });
      pushToast('User account status updated', undefined, 'info');
    },
    [appendAudit, pushToast]
  );

  const toggleRolePermission = useCallback(
    (roleCode: RoleCode, permission: PermissionKey) => {
      setDb((prev) => ({
        ...prev,
        roles: prev.roles.map((role) => {
          if (role.code !== roleCode) return role;
          const exists = role.permissions.includes(permission);
          return {
            ...role,
            permissions: exists
              ? role.permissions.filter((p) => p !== permission)
              : [...role.permissions, permission],
            updatedAt: new Date().toISOString(),
          };
        }),
        auditLogs: appendAudit(
          prev,
          'Role Permission Changed',
          'Role',
          roleCode,
          `Toggled ${permission} for ${roleCode}.`
        ),
      }));
    },
    [appendAudit]
  );

  const updateSettings = useCallback(
    (partial: Partial<SystemSettings>) => {
      setDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
        auditLogs: appendAudit(
          prev,
          'Settings Updated',
          'Settings',
          'SYS-CFG',
          `Updated keys: ${Object.keys(partial).join(', ')}`
        ),
      }));
      pushToast('Settings saved', 'Changes applied to current workspace.', 'success');
    },
    [appendAudit, pushToast]
  );

  const logSensitiveReveal = useCallback(
    (entityType: string, entityId: string) => {
      setDb((prev) => ({
        ...prev,
        auditLogs: appendAudit(
          prev,
          'Sensitive Field Viewed',
          entityType,
          entityId,
          `Authorized user unmasked protected fields on ${entityId}.`
        ),
      }));
    },
    [appendAudit]
  );

  const value: AppContextValue = {
    db,
    currentUser,
    activeRoute,
    routeIntent,
    toasts,
    liveStreamActive,
    setLiveStreamActive,
    language,
    setLanguage,
    theme,
    setTheme,
    toggleTheme,
    t,
    navigate,
    clearRouteIntent,
    login,
    loginByEmail,
    logout,
    can,
    canViewRoute,
    pushToast,
    dismissToast,
    resetDemoData,
    saveCheckPost,
    toggleCheckPostStatus,
    addVehicle,
    addDriver,
    addPassenger,
    createInspection,
    updateInspectionStatus,
    addDocument,
    updateDocumentStatus,
    addCashRecord,
    updateCashStatus,
    addGoodsRecord,
    updateGoodsStatus,
    addViolation,
    updateViolationStatus,
    addIncident,
    updateIncidentStatus,
    markNotificationRead,
    markAllNotificationsRead,
    saveUser,
    toggleUserStatus,
    toggleRolePermission,
    updateSettings,
    logSensitiveReveal,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
