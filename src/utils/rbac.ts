import { NavRoute, PermissionKey, RoleCode, RoleRecord } from '../types/schema';

export const ROUTE_REQUIRED_PERMISSION: Record<NavRoute, PermissionKey | null> = {
  dashboard: 'dashboard.view',
  'gis-map': 'gis.view',
  'check-posts': 'checkposts.view',
  inspections: 'inspections.view',
  vehicles: 'entities.view',
  drivers: 'entities.view',
  passengers: 'entities.view',
  documents: 'documents.view',
  'cash-records': 'records.view',
  'goods-records': 'records.view',
  violations: 'violations.view',
  incidents: 'incidents.view',
  'live-monitoring': 'monitoring.view',
  analytics: 'analytics.view',
  notifications: 'notifications.view',
  users: 'admin.users',
  roles: 'admin.roles',
  'audit-logs': 'admin.audit',
  settings: 'admin.settings',
  profile: null,
};

export function hasPermission(
  roles: RoleRecord[],
  roleCode: RoleCode,
  permission: PermissionKey | null
): boolean {
  if (!permission) return true;
  const role = roles.find((r) => r.code === roleCode);
  return role ? role.permissions.includes(permission) : false;
}

export function canAccessRoute(
  roles: RoleRecord[],
  roleCode: RoleCode,
  route: NavRoute
): boolean {
  return hasPermission(roles, roleCode, ROUTE_REQUIRED_PERMISSION[route]);
}

export function maskPhone(phone: string, unmasked: boolean): string {
  if (unmasked) return phone;
  const digits = phone.replace(/\s+/g, '');
  if (digits.length < 6) return '••••••';
  return `${digits.slice(0, 6)} •••• ${digits.slice(-2)}`;
}

export function maskLicense(license: string, unmasked: boolean): string {
  if (unmasked) return license;
  if (license.length < 8) return '••••••••';
  return `${license.slice(0, 4)}••••••••${license.slice(-3)}`;
}

export function formatCurrencyINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
