import json
import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.deps import visible_checkpost_ids
from app.core.security import decode_token
from app.database.session import SessionLocal
from app.models.models import User
from app.websocket.manager import manager

logger = logging.getLogger("ecp.ws")
router = APIRouter(tags=["Realtime"])


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str | None = None):
    if not token:
        await websocket.close(code=4401, reason="Missing token")
        return
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        await websocket.close(code=4401, reason="Invalid token")
        return
    db = SessionLocal()
    try:
        user = db.get(User, int(payload.get("sub", 0)))
        if not user or not user.is_active or int(payload.get("tv", -1)) != user.token_version:
            await websocket.close(code=4401, reason="Invalid session")
            return
        allowed = visible_checkpost_ids(db, user)
        await manager.connect(websocket, user.id, user.role, allowed)
        await websocket.send_text(
            json.dumps({"type": "connected", "data": {"role": user.role, "user": user.full_name}})
        )
        try:
            while True:
                message = await websocket.receive_text()
                if message == "ping":
                    await websocket.send_text(json.dumps({"type": "pong", "data": {}}))
        except WebSocketDisconnect:
            manager.disconnect(websocket)
        except Exception:  # noqa: BLE001
            manager.disconnect(websocket)
    finally:
        db.close()
