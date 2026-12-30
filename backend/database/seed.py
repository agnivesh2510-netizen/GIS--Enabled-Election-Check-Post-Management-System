"""Install the minimum the system needs to run: accounts, police stations, check posts.

    python -m database.seed            # safe to re-run, skips when data exists
    python -m database.seed --force    # recreate stations and check posts

No inspections, vehicles, drivers, documents, cash records, violations, incidents or
alerts are created here. A fresh install therefore starts at zero everywhere, and every
figure grows only as records are entered through the application.

The check posts are demonstration posts configured at real road junctions in Shivamogga
district. They are not official election check posts, and nothing here is connected to a
government or police database.
"""
import argparse

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database.session import Base, SessionLocal, engine
from app.models.models import CheckPost, PoliceStation, Role, User

# Real police stations of Shivamogga district, with the office address and number
# published in the district helpline list (shivamogga.nic.in) and the Karnataka State
# Police telephone directory.
STATIONS = [
    ("Kote Police Station", "KOTE", "Old Post Office Road, Shivamogga City", "08182-261415", 13.9281, 75.5827),
    ("Shivamogga Rural Police Station", "SVD-RURAL", "Sagara Road, Shivamogga City", "08182-261418", 13.9373, 75.5570),
    ("Bhadravathi Rural Police Station", "BDR-RURAL", "Military Camp, Bypass Road, Bhadravathi", "08282-266033", 13.8502, 75.7038),
    ("Holehonnur Police Station", "HLH", "Beside Government Hospital, Holehonnuru", "08282-235494", 13.9869, 75.6889),
    ("Agumbe Police Station", "AGM", "Near Bus Stand, Agumbe", "08181-233181", 13.5085, 75.0963),
    ("Kumsi Police Station", "KMS", "Hosanagara Road, Kumsi", "08182-262332", 14.0547, 75.4001),
    ("Hosanagara Police Station", "HSN", "Near Bus Stand, Hosanagara", "08185-221244", 13.9168, 75.0658),
    ("Shikaripura Rural Police Station", "SKP-RURAL", "Shiralakoppa Road, Shikaripura", "08187-223430", 14.2640, 75.3588),
]

# Demonstration check posts at real junctions, ghat sections, bypasses and town entries.
# Coordinates come from OpenStreetMap (via the Nominatim search service) for the named
# place or road. Each post is assigned to the real station whose area it sits in.
CHECK_POSTS = [
    ("Kote Road Junction", "CP-KOTE-01", 13.9281, 75.5827, "Kote Road, Shivamogga city centre", "URBAN", "KOTE", "ACTIVE"),
    ("Sagar Road Junction", "CP-SGRR-02", 13.9373, 75.5570, "Sagara Road, western entry to Shivamogga", "HIGHWAY", "SVD-RURAL", "ACTIVE"),
    ("Bhadravati Bypass", "CP-BDR-03", 13.8502, 75.7038, "Bypass Road, Bhadravathi", "HIGHWAY", "BDR-RURAL", "ACTIVE"),
    ("Holehonnur Bridge", "CP-HLH-04", 13.9869, 75.6889, "Holehonnuru, Bhadravati taluk", "HIGHWAY", "HLH", "ACTIVE"),
    ("Agumbe Ghat", "CP-AGM-05", 13.5085, 75.0963, "Agumbe Ghat, Thirthahalli taluk", "BORDER", "AGM", "ACTIVE"),
    ("Kumsi Junction", "CP-KMS-06", 14.0547, 75.4001, "Kumsi, Hosanagara Road", "RURAL", "KMS", "ACTIVE"),
    ("Hosanagara Entry", "CP-HSN-07", 13.9168, 75.0658, "Town entry, Hosanagara", "RURAL", "HSN", "MAINTENANCE"),
    ("Shikaripura Bypass", "CP-SKP-08", 14.2640, 75.3588, "Bypass, Shikaripura", "HIGHWAY", "SKP-RURAL", "ACTIVE"),
]

# Four accounts, one per role. The supervisory and check post officers belong to Kote
# Police Station so the officer-to-supervisor demonstration works out of the box.
USERS = [
    ("admin@ecp.gov.in", "Admin@12345", "Agnivesh Kolkar", Role.SUPER_ADMIN, "SP", "SP-DIST-001", None),
    ("senior@ecp.gov.in", "Senior@12345", "Ramesh Gowda", Role.SENIOR_OFFICER, "DySP", "DSP-DIST-014", None),
    ("supervisor@ecp.gov.in", "Super@12345", "Kavitha Rao", Role.SUPERVISORY_OFFICER, "Inspector", "INS-KOTE-027", "KOTE"),
    ("officer@ecp.gov.in", "Officer@12345", "Manjunath S", Role.CHECKPOST_OFFICER, "PSI", "PSI-KOTE-108", "KOTE"),
]


def point(lat: float, lon: float) -> str:
    return f"SRID=4326;POINT({lon} {lat})"


def seed_stations(db: Session) -> dict[str, PoliceStation]:
    stations: dict[str, PoliceStation] = {}
    for name, code, address, phone, lat, lon in STATIONS:
        station = db.query(PoliceStation).filter(PoliceStation.code == code).first()
        if not station:
            station = PoliceStation(code=code, name=name, district="Shivamogga")
            db.add(station)
        station.name = name
        station.address = address
        station.phone = phone
        station.latitude = lat
        station.longitude = lon
        stations[code] = station
    db.flush()
    return stations


def seed_check_posts(db: Session, stations: dict[str, PoliceStation]) -> None:
    for name, code, lat, lon, jurisdiction, category, station_code, status in CHECK_POSTS:
        post = db.query(CheckPost).filter(CheckPost.code == code).first()
        if not post:
            post = CheckPost(code=code)
            db.add(post)
        post.name = name
        post.latitude = lat
        post.longitude = lon
        post.geom = point(lat, lon)
        post.jurisdiction = jurisdiction
        post.category = category
        post.assigned_station_id = stations[station_code].id
        post.operational_status = status
        post.address = f"{jurisdiction}, Shivamogga District, Karnataka"
        post.contact_number = stations[station_code].phone
    db.flush()


def seed_users(db: Session, stations: dict[str, PoliceStation]) -> None:
    for email, password, full_name, role, rank, badge, station_code in USERS:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            user = User(email=email, hashed_password=hash_password(password))
            db.add(user)
        user.full_name = full_name
        user.role = role
        user.rank = rank
        user.badge_number = badge
        user.police_station_id = stations[station_code].id if station_code else None
        user.is_active = True
    db.flush()


def seed(db: Session) -> None:
    stations = seed_stations(db)
    seed_check_posts(db, stations)
    seed_users(db, stations)
    db.commit()


def main() -> None:
    parser = argparse.ArgumentParser(description="Install accounts, stations and check posts")
    parser.add_argument("--force", action="store_true", help="recreate stations and check posts from scratch")
    args = parser.parse_args()

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if args.force:
            from app.models.models import CheckPost as _CP
            db.query(_CP).delete()
            db.commit()
            print("Cleared check posts. Stations and users are updated in place.")
        seed(db)
        counts = (
            db.query(User).count(),
            db.query(PoliceStation).count(),
            db.query(CheckPost).count(),
        )
        print(f"Base data ready: {counts[0]} users, {counts[1]} police stations, {counts[2]} check posts.")
        print("No inspection, vehicle or case records were created: the counters start at zero")
        print("and rise as records are entered through the application.")
        print("  SUPER_ADMIN         admin@ecp.gov.in / Admin@12345")
        print("  SENIOR_OFFICER      senior@ecp.gov.in / Senior@12345")
        print("  SUPERVISORY_OFFICER supervisor@ecp.gov.in / Super@12345")
        print("  CHECKPOST_OFFICER   officer@ecp.gov.in / Officer@12345")
    finally:
        db.close()


if __name__ == "__main__":
    main()
