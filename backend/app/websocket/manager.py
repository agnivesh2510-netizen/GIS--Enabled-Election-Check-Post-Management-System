import asyncio
import json
import logging
from datetime import datetime, timezone

from fastapi import WebSocket

logger = logging.getLogger("ecp.websocket")


class ConnectionManager:
    """Tracks authenticated websocket clients and fans events out by role / check post."""

    def __init__(self) -> None:
        self.active: dict[WebSocket, dict] = {}
        self.loop: asyncio.AbstractEventLoop | None = None

    def bind_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self.loop = loop

    async def connect(self, websocket: WebSocket, user_id: int, role: str, check_post_ids: list[int] | None) -> None:
        await websocket.accept()
        self.active[websocket] = {"user_id": user_id, "role": role, "check_post_ids": check_post_ids}

    def disconnect(self, websocket: WebSocket) -> None:
        self.active.pop(websocket, None)

    def online_count(self) -> int:
        return len(self.active)

    def _should_receive(self, client: dict, roles: list[str] | None, check_post_id: int | None) -> bool:
        if roles and client["role"] not in roles:
            return False
        if check_post_id is not None and client["check_post_ids"] is not None:
            if check_post_id not in client["check_post_ids"]:
                return False
        return True

    async def _broadcast(self, payload: dict, roles: list[str] | None, check_post_id: int | None) -> None:
        dead: list[WebSocket] = []
        for ws, client in list(self.active.items()):
            if not self._should_receive(client, roles, check_post_id):
                continue
            try:
                await ws.send_text(json.dumps(payload))
            except Exception:  # noqa: BLE001 - a broken socket is dropped
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)

    def publish(
        self,
        event_type: str,
        data: dict,
        roles: list[str] | None = None,
        check_post_id: int | None = None,
    ) -> None:
        """Thread-safe publish from sync request handlers."""
        payload = {
            "type": event_type,
            "data": data,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        if self.loop is None or self.loop.is_closed():
            return
        try:
            asyncio.run_coroutine_threadsafe(self._broadcast(payload, roles, check_post_id), self.loop)
        except RuntimeError:  # pragma: no cover - loop shutting down
            logger.warning("websocket broadcast skipped for %s", event_type)


manager = ConnectionManager()
