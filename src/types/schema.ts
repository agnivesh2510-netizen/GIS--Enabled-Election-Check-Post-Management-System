/**
 * Normalized data model aligned with the planned FastAPI + PostgreSQL + PostGIS backend.
 * Covers all 15 relational tables: roles, users, check_posts, check_post_assignments,
 * vehicles, drivers, passengers, inspections, documents, cash_records, goods_records,
 * violations, incidents, notifications, audit_logs.
 */

export type RoleCode =
  | 'DISTRICT_ADMIN'
  | 'CHECKPOST_OFFICER'
  | 'SUPERVISORY_OFFICER'
  | 'READ_ONLY_VIEWER';

export type PermissionKey =
  | 'dashboard.view'
  | 'gis.view'
  | 'checkposts.view'
  | 'checkposts.manage'
  | 'inspections.view'
  | 'inspections.create'
  | 'inspections.update'
  | 'entities.view'
  | 'entities.manage'
  | 'entities.view_sensitive'
  | 'documents.view'
  | 'documents.upload'
  | 'documents.verify'
  | 'documents.download'
  | 'records.view'
  | 'records.manage'
  | 'violations.view'
  | 'violations.manage'
  | 'incidents.view'
  | 'incidents.manage'
  | 'monitoring.view'
  | 'analytics.view'
  | 'reports.export'
  | 'notifications.view'
  | 'admin.users'
  | 'admin.roles'
  | 'admin.audit'
  | 'admin.settings';

export type NavRoute =
  | 'dashboard'
  | 'gis-map'
  | 'check-posts'
  | 'inspections'
  | 'vehicles'
  | 'drivers'
  | 'passengers'
  | 'documents'
  | 'cash-records'
  | 'goods-records'
  | 'violations'
  | 'incidents'
  | 'live-monitoring'
  | 'analytics'
  | 'notifications'
  | 'users'
  | 'roles'
  | 'audit-logs'
  | 'settings'
  | 'profile';

export interface RoleRecord {
  id: string;
  code: RoleCode;
  name: string;
  description: string;
  permissions: PermissionKey[];
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  rank: string;
  station: string;
  phone: string;
  roleCode: RoleCode;
  status: 'Active' | 'Inactive';
  lastActive: string;
  assignedCheckPostIds: string[];
}

export type CheckPostStatus = 'Active' | 'Inactive';
export type CheckPostType = 'Inter-District' | 'Highway' | 'Taluk Entry' | 'Forest Corridor';

export interface CheckPost {
  id: string;
  name: string;
  locationLabel: string;
  taluk: string;
  corridor: string;
  type: CheckPostType;
  latitude: number;
  longitude: number;
  isDemoCoordinate: boolean;
  status: CheckPostStatus;
  shiftTiming: string;
  establishedDate: string;
  assignedOfficerIds: string[];
  notes: string;
  updatedAt: string;
}

export type VehicleType =
  | 'Two-Wheeler'
  | 'Car / SUV'
  | 'Commercial Van'
  | 'Goods Truck'
  | 'Bus'
  | 'Auto-Rickshaw'
  | 'Other';

export interface VehicleRecord {
  id: string;
  registrationNumber: string;
  vehicleType: VehicleType;
  makeModel: string;
  color: string;
  ownerName: string;
  stateRegistered: string;
  notes: string;
  createdAt: string;
}

export interface DriverRecord {
  id: string;
  fullName: string;
  licenseNumber: string;
  licenseState: string;
  phone: string;
  linkedVehicleIds: string[];
  addressDistrict: string;
  notes: string;
  createdAt: string;
}

export interface PassengerRecord {
  id: string;
  fullName: string;
  idDocumentType: 'Masked Govt ID' | 'Passport Ref' | 'Company ID' | 'Not Provided';
  idReferenceMasked: string;
  contactNumber: string;
  linkedVehicleId: string;
  linkedInspectionId: string;
  notes: string;
  createdAt: string;
}

export type InspectionStatus = 'Pending' | 'In Progress' | 'Completed';

export interface InspectionRecord {
  id: string;
  checkPostId: string;
  vehicleId: string;
  driverId: string;
  passengerIds: string[];
  officerId: string;
  inspectedAt: string;
  status: InspectionStatus;
  direction: 'Inbound' | 'Outbound';
  remarks: string;
  hasCashFinding: boolean;
  hasGoodsFinding: boolean;
  hasViolation: boolean;
  hasIncident: boolean;
  updatedAt: string;
}

export type DocumentCategory =
  | 'Inspection Form'
  | 'Vehicle RC Copy'
  | 'Driving Licence'
  | 'Cash Declaration'
  | 'Goods Manifest'
  | 'Incident Attachment'
  | 'Supporting Photo';

export type DocumentVerificationStatus = 'Pending Review' | 'Verified' | 'Needs Clarification';

export interface DocumentRecord {
  id: string;
  referenceCode: string;
  title: string;
  fileName: string;
  fileType: string;
  fileSizeKb: number;
  category: DocumentCategory;
  inspectionId: string;
  vehicleId?: string;
  uploadedByUserId: string;
  uploadedAt: string;
  verificationStatus: DocumentVerificationStatus;
  notes: string;
}

export type FindingStatus = 'Recorded' | 'Under Review' | 'Cleared' | 'Escalated';

export interface CashRecord {
  id: string;
  inspectionId: string;
  checkPostId: string;
  amount: number;
  currency: 'INR';
  sourceDeclared: string;
  description: string;
  recordedAt: string;
  recordedByUserId: string;
  status: FindingStatus;
  supportingDocumentIds: string[];
}

export type GoodsCategory =
  | 'Electronic Items'
  | 'Textiles & Apparel'
  | 'Print Materials'
  | 'Beverages & Ration'
  | 'Agricultural Goods'
  | 'Bulk Parcels'
  | 'Other';

export interface GoodsRecord {
  id: string;
  inspectionId: string;
  checkPostId: string;
  category: GoodsCategory;
  goodsDescription: string;
  quantity: string;
  estimatedValueInr?: number;
  remarks: string;
  recordedAt: string;
  recordedByUserId: string;
  status: FindingStatus;
  supportingDocumentIds: string[];
}

export type ViolationStatus = 'Open' | 'Under Review' | 'Resolved' | 'Referred';

export interface ViolationRecord {
  id: string;
  referenceId: string;
  inspectionId: string;
  checkPostId: string;
  category:
    | 'Documentation Missing'
    | 'Permit Mismatch'
    | 'Undeclared Cargo'
    | 'Traffic / Checkpoint Non-Compliance'
    | 'Cash Declaration Discrepancy'
    | 'Other';
  description: string;
  recordedAt: string;
  officerId: string;
  status: ViolationStatus;
  supportingDocumentIds: string[];
}

export type IncidentStatus = 'Reported' | 'Acknowledged' | 'In Review' | 'Closed';

export interface IncidentRecord {
  id: string;
  referenceId: string;
  category:
    | 'Traffic Congestion'
    | 'Refusal to Stop'
    | 'Document Dispute'
    | 'Public Gathering Near Post'
    | 'Equipment / Power Disruption'
    | 'Safety Hazard'
    | 'Other';
  description: string;
  location: string;
  checkPostId: string;
  inspectionId?: string;
  reportedAt: string;
  reportedByUserId: string;
  status: IncidentStatus;
  supportingDocumentIds: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'Inspection' | 'Violation' | 'Incident' | 'Check Post' | 'System';
  severity: 'info' | 'warning' | 'alert';
  createdAt: string;
  read: boolean;
  targetRoute: NavRoute;
  targetRecordId?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  roleCode: RoleCode;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  source: 'Web UI (Demo)';
}

export interface SystemSettings {
  districtName: string;
  demoModeBanner: boolean;
  sessionTimeoutMinutes: number;
  maskSensitiveFieldsByDefault: boolean;
  autoRefreshIntervalSeconds: number;
  mapDefaultStyle: 'dark' | 'osm' | 'topo';
  maxUploadSizeMb: number;
  dataRetentionDays: number;
}

export interface AppDatabase {
  roles: RoleRecord[];
  users: UserRecord[];
  checkPosts: CheckPost[];
  vehicles: VehicleRecord[];
  drivers: DriverRecord[];
  passengers: PassengerRecord[];
  inspections: InspectionRecord[];
  documents: DocumentRecord[];
  cashRecords: CashRecord[];
  goodsRecords: GoodsRecord[];
  violations: ViolationRecord[];
  incidents: IncidentRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
}
