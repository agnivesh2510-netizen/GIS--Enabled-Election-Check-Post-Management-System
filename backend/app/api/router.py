from fastapi import APIRouter

from app.api import (
    alerts, audit, auth, cash_goods, checkposts, dashboard, documents, evidence, incidents,
    inspections, people, stations, users, vehicles, violations, ws,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(stations.router)
api_router.include_router(checkposts.router)
api_router.include_router(vehicles.router)
api_router.include_router(inspections.router)
api_router.include_router(people.router)
api_router.include_router(documents.router)
api_router.include_router(cash_goods.router)
api_router.include_router(violations.router)
api_router.include_router(incidents.router)
api_router.include_router(evidence.router)
api_router.include_router(dashboard.router)
api_router.include_router(alerts.router)
api_router.include_router(audit.router)
api_router.include_router(ws.router)
