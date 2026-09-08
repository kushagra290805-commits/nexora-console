import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Set
from adapters.odoo_client import get_odoo_client
from adapters.session_adapter import SessionAdapter
from adapters.ai_operations_adapter import AIOperationsAdapter
from security.auth import decode_token

router = APIRouter()

# Phase 47.35.x (F1 remediation): the /ws/events hub is an AGENCY-ONLY
# channel. Browsers cannot attach an Authorization header to a WebSocket
# handshake, so authentication uses an in-band first message carrying the
# SAME canonical Console JWT (security.auth.decode_token — no second
# validator, no second credential class). The socket is accepted (protocol
# requirement) but NOTHING is broadcast to it and NO subscription is
# served until a valid Console JWT arrives; invalid/missing/malformed
# credentials close the connection immediately (fail closed).
#
# Security properties:
#   * unauthenticated sockets never receive SESSIONS_UPDATE / AI_OPS /
#     SYSTEM_HEALTH / any event payload;
#   * client API tokens (nex_cli_*) are NOT JWTs and cannot authenticate
#     this channel — they are rejected by the canonical decoder;
#   * JWT validation happens in a worker-compatible way (decode_token is
#     sync) — run_in_executor keeps the event loop responsive.
AUTH_TIMEOUT_SECONDS = 10.0
WS_AUTH_PENDING = 'auth_pending'
WS_AUTHENTICATED = 'authenticated'


class ConnectionManager:
    def __init__(self):
        # Only AUTHENTICATED sockets are ever registered here; anything
        # else is invisible to broadcast()/send_to().
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        # NOTE: deliberately NOT registered — see class docstring.

    def disconnect(self, websocket: WebSocket):
        self.active_connections.discard(websocket)

    def register(self, websocket: WebSocket):
        """Register an AUTHENTICATED console connection (agency events flow)."""
        self.active_connections.add(websocket)

    async def broadcast(self, message: dict):
        dead = set()
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                dead.add(connection)
        self.active_connections -= dead

    async def send_to(self, websocket: WebSocket, message: dict):
        try:
            await websocket.send_json(message)
        except Exception:
            self.disconnect(websocket)


manager = ConnectionManager()


async def _authenticate_console_socket(websocket: WebSocket) -> bool:
    """Fail-closed in-band authentication using the canonical Console JWT.

    Returns True only for a valid Console JWT. Any other credential class
    (client token, garbage, absent) closes the socket before any event
    access. Tokens are never logged.
    """
    loop = asyncio.get_event_loop()
    try:
        raw = await asyncio.wait_for(websocket.receive_text(),
                                     timeout=AUTH_TIMEOUT_SECONDS)
    except Exception:
        # Timeout, disconnect, or transport error: fail closed.
        return False
    try:
        msg = json.loads(raw)
    except json.JSONDecodeError:
        return False
    if not isinstance(msg, dict) or msg.get('type') != 'AUTH':
        # Only AUTH is accepted while unauthenticated; anything else
        # fails closed (do not let unauthenticated sockets probe).
        return False
    token = msg.get('token')
    if not isinstance(token, str) or not token:
        return False
    try:
        # Canonical decoder (same as get_current_user): rejects
        # expired/invalid JWTs — and structurally rejects any non-JWT
        # credential class, including client API tokens (nex_cli_*).
        await loop.run_in_executor(None, decode_token, token)
        return True
    except Exception:
        # Invalid Console credential (includes client tokens): fail closed.
        return False


async def broadcast_system_health():
    """Periodically broadcast system health to all connected clients."""
    while True:
        await asyncio.sleep(15)  # Every 15 seconds
        if manager.active_connections:
            client = get_odoo_client()
            try:
                ai_adapter = AIOperationsAdapter()
                token_usage = ai_adapter.get_token_usage(hours=24)
                running_jobs = ai_adapter.get_running_jobs()

                await manager.broadcast({
                    "type": "SYSTEM_HEALTH",
                    "payload": {
                        "odooConnected": client.is_connected(),
                        "activeConnections": len(manager.active_connections),
                        "runningJobs": len(running_jobs),
                        "tokenUsage": token_usage,
                        "timestamp": asyncio.get_event_loop().time(),
                    }
                })
            except Exception:
                await manager.broadcast({
                    "type": "SYSTEM_HEALTH",
                    "payload": {"odooConnected": False, "timestamp": asyncio.get_event_loop().time()}
                })


async def broadcast_session_updates():
    """Periodically broadcast active session states."""
    while True:
        await asyncio.sleep(10)  # Every 10 seconds
        if manager.active_connections:
            try:
                session_adapter = SessionAdapter()
                sessions_data = session_adapter.get_all_sessions()
                await manager.broadcast({
                    "type": "SESSIONS_UPDATE",
                    "payload": sessions_data
                })
            except Exception:
                pass


@router.websocket("/ws/events")
async def websocket_endpoint(websocket: WebSocket):
    # Phase 47.35.x (F1): authenticate BEFORE any event access.
    await manager.connect(websocket)
    authenticated = await _authenticate_console_socket(websocket)
    if not authenticated:
        # Fail closed: no welcome payload, no registration, no events.
        await websocket.close(code=4401, reason="Unauthorized")
        return
    manager.register(websocket)
    await websocket.send_json({
        "type": "CONNECTION_ESTABLISHED",
        "payload": {"status": "connected", "message": "Nexora Live Events connected"}
    })

    # Start background tasks if not already running
    asyncio.create_task(broadcast_system_health())
    asyncio.create_task(broadcast_session_updates())

    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                msg_type = msg.get("type", "")

                if msg_type == "ping":
                    await websocket.send_json({"type": "pong", "timestamp": asyncio.get_event_loop().time()})

                elif msg_type == "SUBSCRIBE_SESSIONS":
                    try:
                        session_adapter = SessionAdapter()
                        sessions = session_adapter.get_all_sessions()
                        await websocket.send_json({"type": "SESSIONS_UPDATE", "payload": sessions})
                    except Exception as e:
                        await websocket.send_json({"type": "ERROR", "payload": {"message": str(e)}})

                elif msg_type == "SUBSCRIBE_AI_OPS":
                    try:
                        ai_adapter = AIOperationsAdapter()
                        running = ai_adapter.get_running_jobs()
                        tokens = ai_adapter.get_token_usage()
                        await websocket.send_json({
                            "type": "AI_OPS_UPDATE",
                            "payload": {"runningJobs": running, "tokenUsage": tokens}
                        })
                    except Exception as e:
                        await websocket.send_json({"type": "ERROR", "payload": {"message": str(e)}})

                elif msg_type == "REQUEST_HEALTH":
                    client = get_odoo_client()
                    await websocket.send_json({
                        "type": "SYSTEM_HEALTH",
                        "payload": {
                            "odooConnected": client.is_connected(),
                            "activeConnections": len(manager.active_connections),
                        }
                    })

            except json.JSONDecodeError:
                pass
            except Exception:
                pass

    except WebSocketDisconnect:
        manager.disconnect(websocket)


def get_manager() -> ConnectionManager:
    return manager
