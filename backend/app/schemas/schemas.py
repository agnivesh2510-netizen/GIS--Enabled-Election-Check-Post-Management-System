from datetime import date, datetime
from typing import Any, Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, EmailStr, Field

T = TypeVar("T")


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int


# ---------- auth / users ----------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4, max_length=128)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(ORMBase):
    id: int
    email: EmailStr
    full_name: str
    badge_number: str | None = None
    phone: str | None = None
    role: str
    rank: str | None = None
    police_station_id: int | None = None
    is_active: bool
    created_at: datetime


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=6, max_length=128)
    role: str
    badge_number: str | None = None
    phone: str | None = None
    rank: str | None = None
    police_station_id: int | None = None


class UserUpdate(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    role: str | None = None
    badge_number: str | None = None
    phone: str | None = None
    rank: str | None = None
    police_station_id: int | None = None
    is_active: bool | None = None
    password: str | None = None


# ---------- stations ----------
class StationBase(BaseModel):
    name: str
    code: str
    district: str = "Shivamogga"
    address: str | None = None
    phone: str | None = None
    latitude: float | None = None
    longitude: float | None = None


class StationCreate(StationBase):
    pass


class StationOut(ORMBase, StationBase):
    id: int
    created_at: datetime
    check_post_count: int | None = None


# ---------- check posts ----------
class CheckPostBase(BaseModel):
    name: str
    code: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    jurisdiction: str | None = None
    category: str = "HIGHWAY"
    assigned_station_id: int | None = None
    operational_status: str = "ACTIVE"
    address: str | None = None
    contact_number: str | None = None


class CheckPostCreate(CheckPostBase):
    pass


class CheckPostUpdate(BaseModel):
    name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    jurisdiction: str | None = None
    category: str | None = None
    assigned_station_id: int | None = None
    operational_status: str | None = None
    address: str | None = None
    contact_number: str | None = None


class CheckPostOut(ORMBase, CheckPostBase):
    id: int
    station_name: str | None = None
    officer_name: str | None = None
    inspection_count: int = 0
    violation_count: int = 0
    open_incident_count: int = 0
    last_inspection_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class NearbyQuery(BaseModel):
    latitude: float
    longitude: float
    radius_km: float = 10


# ---------- vehicles ----------
class VehicleBase(BaseModel):
    registration_number: str
    vehicle_type: str = "CAR"
    make: str | None = None
    model: str | None = None
    color: str | None = None
    owner_name: str | None = None
    owner_phone: str | None = None


class VehicleCreate(VehicleBase):
    pass


class VehicleOut(ORMBase, VehicleBase):
    id: int
    created_at: datetime
    inspection_count: int | None = None


# ---------- nested inspection pieces ----------
class DriverIn(BaseModel):
    full_name: str
    licence_number: str | None = None
    licence_type: str | None = None
    licence_expiry: date | None = None
    phone: str | None = None
    address: str | None = None
    verification_status: str = "PENDING"


class DriverOut(ORMBase, DriverIn):
    id: int
    inspection_id: int


class PassengerIn(BaseModel):
    full_name: str
    id_type: str | None = None
    id_number: str | None = None
    phone: str | None = None
    seat_number: str | None = None
    verification_status: str = "PENDING"


class PassengerOut(ORMBase, PassengerIn):
    id: int
    inspection_id: int


class DocumentIn(BaseModel):
    document_type: str
    document_number: str | None = None
    issuing_authority: str | None = None
    expiry_date: date | None = None
    status: str = "PENDING"
    remarks: str | None = None


class DocumentOut(ORMBase, DocumentIn):
    id: int
    inspection_id: int
    verified_by_id: int | None = None
    verified_at: datetime | None = None
    verified_by_name: str | None = None


class DocumentVerify(BaseModel):
    status: Literal["VERIFIED", "EXPIRED", "REJECTED", "PENDING"]
    remarks: str | None = None


class CashGoodsIn(BaseModel):
    record_type: Literal["CASH", "GOODS", "PROHIBITED"]
    description: str
    quantity: float | None = None
    unit: str | None = None
    estimated_value: float | None = None
    currency: str = "INR"
    detention_status: Literal["NONE", "DETAINED", "REFERRED", "RELEASED"] = "NONE"
    remarks: str | None = None


class CashGoodsOut(ORMBase, CashGoodsIn):
    id: int
    inspection_id: int
    approval_status: str
    approved_by_id: int | None = None
    approved_at: datetime | None = None
    created_at: datetime


class CashGoodsApproval(BaseModel):
    approval_status: Literal["APPROVED", "REJECTED", "PENDING"]
    remarks: str | None = None


# ---------- inspections ----------
class InspectionCreate(BaseModel):
    check_post_id: int
    vehicle: VehicleBase
    vehicle_id: int | None = None
    inspection_type: str = "ROUTINE"
    direction: str = "INBOUND"
    purpose_of_travel: str | None = None
    origin: str | None = None
    destination: str | None = None
    status: Literal["IN_PROGRESS", "PENDING", "COMPLETED"] = "COMPLETED"
    remarks: str | None = None
    drivers: list[DriverIn] = []
    passengers: list[PassengerIn] = []
    documents: list[DocumentIn] = []
    cash_goods: list[CashGoodsIn] = []


class InspectionUpdate(BaseModel):
    inspection_type: str | None = None
    direction: str | None = None
    purpose_of_travel: str | None = None
    origin: str | None = None
    destination: str | None = None
    status: Literal["IN_PROGRESS", "PENDING", "COMPLETED", "CANCELLED"] | None = None
    remarks: str | None = None


class InspectionOut(ORMBase):
    id: int
    reference_number: str
    check_post_id: int
    check_post_name: str | None = None
    officer_id: int
    officer_name: str | None = None
    vehicle_id: int
    vehicle: VehicleOut | None = None
    inspection_type: str
    direction: str
    purpose_of_travel: str | None = None
    origin: str | None = None
    destination: str | None = None
    status: str
    remarks: str | None = None
    inspected_at: datetime
    created_at: datetime
    driver_count: int = 0
    passenger_count: int = 0
    violation_count: int = 0
    evidence_count: int = 0


class InspectionDetail(InspectionOut):
    drivers: list[DriverOut] = []
    passengers: list[PassengerOut] = []
    documents: list[DocumentOut] = []
    cash_goods: list[CashGoodsOut] = []
    violations: list["ViolationOut"] = []


# ---------- violations ----------
class ViolationCreate(BaseModel):
    inspection_id: int | None = None
    category: str
    description: str | None = None
    severity: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"] = "MEDIUM"
    assigned_officer_id: int | None = None
    status: Literal["REPORTED", "UNDER_REVIEW", "INVESTIGATION", "RESOLVED", "CLOSED"] = "REPORTED"


class ViolationUpdate(BaseModel):
    category: str | None = None
    description: str | None = None
    severity: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"] | None = None
    status: Literal["REPORTED", "UNDER_REVIEW", "INVESTIGATION", "RESOLVED", "CLOSED"] | None = None
    assigned_officer_id: int | None = None


class ViolationOut(ORMBase):
    id: int
    reference_number: str
    inspection_id: int | None = None
    inspection_reference: str | None = None
    check_post_name: str | None = None
    category: str
    description: str | None = None
    severity: str
    status: str
    assigned_officer_id: int | None = None
    assigned_officer_name: str | None = None
    reported_by_id: int | None = None
    reported_by_name: str | None = None
    reported_at: datetime
    resolved_at: datetime | None = None
    incident_count: int = 0


# ---------- incidents ----------
class IncidentCreate(BaseModel):
    violation_id: int | None = None
    title: str
    description: str | None = None
    investigating_officer_id: int | None = None
    status: Literal["OPEN", "IN_PROGRESS", "PENDING_REVIEW", "CLOSED"] = "OPEN"


class IncidentUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    investigating_officer_id: int | None = None
    investigation_remarks: str | None = None
    actions_taken: str | None = None
    status: Literal["OPEN", "IN_PROGRESS", "PENDING_REVIEW", "CLOSED"] | None = None
    note: str | None = None


class IncidentHistoryOut(ORMBase):
    id: int
    status: str | None = None
    note: str
    actor_name: str | None = None
    created_at: datetime


class IncidentOut(ORMBase):
    id: int
    reference_number: str
    violation_id: int | None = None
    violation_reference: str | None = None
    title: str
    description: str | None = None
    investigating_officer_id: int | None = None
    investigating_officer_name: str | None = None
    investigation_remarks: str | None = None
    actions_taken: str | None = None
    status: str
    opened_at: datetime
    closed_at: datetime | None = None
    history: list[IncidentHistoryOut] = []


# ---------- evidence / alerts / audit ----------
class EvidenceOut(ORMBase):
    id: int
    inspection_id: int | None = None
    incident_id: int | None = None
    violation_id: int | None = None
    evidence_type: str
    original_name: str
    content_type: str
    size_bytes: int
    description: str | None = None
    uploaded_by_id: int | None = None
    uploaded_by_name: str | None = None
    uploaded_at: datetime


class AlertOut(ORMBase):
    id: int
    title: str
    message: str
    severity: str
    check_post_id: int | None = None
    is_read: bool
    created_at: datetime


class AuditOut(ORMBase):
    id: int
    user_id: int | None = None
    user_name: str | None = None
    action: str
    entity_type: str
    entity_id: str | None = None
    details: dict[str, Any] | None = None
    ip_address: str | None = None
    created_at: datetime


class DashboardSummary(BaseModel):
    active_check_posts: int
    total_check_posts: int
    vehicles_inspected: int
    pending_inspections: int
    total_violations: int
    open_violations: int
    open_incidents: int
    pending_document_verifications: int
    cash_goods_records: int
    pending_cash_goods_approvals: int
    detained_records: int
    officers_on_duty: int


class TrendPoint(BaseModel):
    date: str
    inspections: int
    violations: int


class NamedCount(BaseModel):
    label: str
    value: int


class AnalyticsOut(BaseModel):
    summary: DashboardSummary
    inspection_trend: list[TrendPoint]
    checkpost_comparison: list[NamedCount]
    vehicle_category: list[NamedCount]
    violation_category: list[NamedCount]
    incident_status: list[NamedCount]
    severity_breakdown: list[NamedCount]


class Message(BaseModel):
    detail: str


Token.model_rebuild()
InspectionDetail.model_rebuild()
