import asyncio
import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict, Set, Optional, Any
from adapters.odoo_client import get_odoo_client
from adapters.session_adapter import SessionAdapter
from adapters.ai_operations_adapter import AIOperationsAdapter
from security.auth import decode_token, require_console_staff
from utils.runtime_events import event_observation

router = APIRouter()
_logger = logging.getLogger(__name__)

# ─── Constants ──────────────────────────────────────────────────────────────
AUTH_TIMEOUT_SECONDS = 10.0

# ─── Per-Socket Context ────────────────────────────────────────────────────
# Phase 54.2: Each authenticated socket carries the user identity extracted
# from the canonical Console JWT and a set of authorized subscriptions.
# Events are delivered ONLY to sockets that hold a matching subscription.

class SocketContext:
    """Immutable identity + mutable subscriptions for one authenticated socket."""
    __slots__ = ('websocket', 'uid', 'role', 'username', 'subscriptions')

    def __init__(self, websocket: WebSocket, uid: int, role: str, username: str):
        self.websocket = websocket
        self.uid = uid
        self.role = role
        self.username = username
        # Subscriptions: set of (scope, id) tuples, e.g. ('project', 123)
        self.subscriptions: Set[tuple] = set()


# ─── Connection Manager ────────────────────────────────────────────────────

class ConnectionManager:
    def __init__(self):
        # Map WebSocket -> SocketContext (only authenticated sockets).
        self._contexts: Dict[WebSocket, SocketContext] = {}

    async def accept(self, websocket: WebSocket):
        """Accept the TCP upgrade — does NOT register for events."""
        await websocket.accept()

    def register(self, ctx: SocketContext):
        """Register an authenticated socket context."""
        self._contexts[ctx.websocket] = ctx

    def disconnect(self, websocket: WebSocket):
        """Remove socket and all its subscriptions."""
        self._contexts.pop(websocket, None)

    def get_context(self, websocket: WebSocket) -> Optional[SocketContext]:
        return self._contexts.get(websocket)

    @property
    def active_count(self) -> int:
        return len(self._contexts)

    @property
    def active_sockets(self):
        return list(self._contexts.values())

    async def send_to(self, websocket: WebSocket, message: dict):
        try:
            await websocket.send_json(message)
        except Exception:
            self.disconnect(websocket)

    async def broadcast_to_subscribers(self, scope: str, resource_id: int, message: dict):
        """Deliver a message ONLY to sockets that hold (scope, resource_id)."""
        dead = []
        key = (scope, resource_id)
        for ctx in list(self._contexts.values()):
            if key in ctx.subscriptions:
                try:
                    await ctx.websocket.send_json(message)
                except Exception:
                    dead.append(ctx.websocket)
        for ws in dead:
            self._contexts.pop(ws, None)

    async def broadcast_system(self, message: dict):
        """Broadcast system-level info (connection count, Odoo health) to
        all authenticated sockets. This is aggregate/non-resource data that
        does not contain per-user/per-project payloads."""
        dead = []
        for ctx in list(self._contexts.values()):
            try:
                await ctx.websocket.send_json(message)
            except Exception:
                dead.append(ctx.websocket)
        for ws in dead:
            self._contexts.pop(ws, None)


manager = ConnectionManager()

# Track whether the global background loops are already running.
_background_loops_started = False


# ─── Authentication ─────────────────────────────────────────────────────────

async def _authenticate_console_socket(websocket: WebSocket) -> Optional[dict]:
    """Fail-closed in-band authentication using the canonical Console JWT.

    Returns the decoded JWT payload dict on success, or None on failure.
    The payload contains {sub, uid, role, ...}.
    """
    loop = asyncio.get_event_loop()
    try:
        raw = await asyncio.wait_for(websocket.receive_text(),
                                     timeout=AUTH_TIMEOUT_SECONDS)
    except Exception:
        return None
    try:
        msg = json.loads(raw)
    except json.JSONDecodeError:
        return None
    if not isinstance(msg, dict) or msg.get('type') != 'AUTH':
        return None
    token = msg.get('token')
    if not isinstance(token, str) or not token:
        return None
    try:
        payload = await loop.run_in_executor(None, decode_token, token)
        require_console_staff(payload)
        return payload
    except Exception:
        return None


# ─── Subscription Authorization ─────────────────────────────────────────────

def _authorize_project_subscription(uid: int, role: str, project_id: int) -> bool:
    """Reuse the canonical Phase 53B.2 authorization model.

    Admins/super_admins have global visibility.
    Developers must be assigned to the project.
    All other roles are denied.
    """
    if role in ('super_admin', 'admin'):
        return True
    if role == 'developer':
        try:
            client = get_odoo_client()
            assigned = client.call('nexora.project', 'get_assigned_project_ids', [uid])
            return project_id in assigned
        except Exception:
            return False
    return False


def _authorize_session_subscription(uid: int, role: str, session_id: int) -> bool:
    """Delegate session ownership to the canonical owner behind the WS role gate."""
    if role in ('super_admin', 'admin'):
        return True
    if role != 'developer':
        return False
    try:
        return SessionAdapter().verify_session_access(session_id, uid, role) is True
    except Exception:
        return False


async def _handle_subscribe(ctx: SocketContext, msg: dict):
    """Process a SUBSCRIBE message with server-side authorization."""
    scope = msg.get('scope')
    resource_id = msg.get('id')

    if scope not in ('project', 'session'):
        await manager.send_to(ctx.websocket, {
            "type": "SUBSCRIBE_ERROR",
            "payload": {"message": "Invalid subscription scope"}
        })
        return

    if not isinstance(resource_id, int) or resource_id <= 0:
        await manager.send_to(ctx.websocket, {
            "type": "SUBSCRIBE_ERROR",
            "payload": {"message": "Invalid resource identifier"}
        })
        return

    # Run authorization in executor to avoid blocking the event loop
    loop = asyncio.get_event_loop()
    if scope == 'project':
        authorized = await loop.run_in_executor(
            None, _authorize_project_subscription, ctx.uid, ctx.role, resource_id
        )
    else:  # session
        authorized = await loop.run_in_executor(
            None, _authorize_session_subscription, ctx.uid, ctx.role, resource_id
        )

    if not authorized:
        # Generic denial — do NOT reveal whether the resource exists.
        await manager.send_to(ctx.websocket, {
            "type": "SUBSCRIBE_ERROR",
            "payload": {"scope": scope, "message": "Subscription denied"}
        })
        return

    key = (scope, resource_id)
    ctx.subscriptions.add(key)
    await manager.send_to(ctx.websocket, {
        "type": "SUBSCRIBED",
        "payload": {"scope": scope, "id": resource_id}
    })


async def _handle_unsubscribe(ctx: SocketContext, msg: dict):
    """Process an UNSUBSCRIBE message — always succeeds (idempotent)."""
    scope = msg.get('scope')
    resource_id = msg.get('id')
    key = (scope, resource_id)
    ctx.subscriptions.discard(key)
    await manager.send_to(ctx.websocket, {
        "type": "UNSUBSCRIBED",
        "payload": {"scope": scope, "id": resource_id}
    })


# ─── Background Loops ───────────────────────────────────────────────────────
# Phase 54.2: SYSTEM_HEALTH is aggregate non-resource data (connection count,
# Odoo connectivity). It is safe to broadcast to all authenticated sockets.
# SESSIONS_UPDATE was previously broadcast globally with full session data.
# It is now REMOVED from global broadcast — session data must be obtained
# through authorized REST queries or future scoped event subscriptions.

async def _broadcast_system_health_loop():
    """Periodically broadcast system health to all authenticated sockets."""
    while True:
        await asyncio.sleep(15)
        if manager.active_count > 0:
            client = get_odoo_client()
            try:
                payload: Dict[str, Any] = {
                    "odooConnected": client.is_connected(),
                    "activeConnections": manager.active_count,
                    "timestamp": asyncio.get_event_loop().time(),
                }
                # Include running job count (aggregate, non-user-specific)
                try:
                    ai_adapter = AIOperationsAdapter()
                    running_jobs = ai_adapter.get_running_jobs()
                    token_usage = ai_adapter.get_token_usage(hours=24)
                    payload["runningJobs"] = len(running_jobs)
                    payload["tokenUsage"] = token_usage
                except Exception:
                    payload["runningJobs"] = 0
                await manager.broadcast_system({
                    "type": "SYSTEM_HEALTH",
                    "payload": payload
                })
            except Exception:
                await manager.broadcast_system({
                    "type": "SYSTEM_HEALTH",
                    "payload": {"odooConnected": False,
                                "timestamp": asyncio.get_event_loop().time()}
                })


from collections import OrderedDict

class IdempotentEventFilter:
    def __init__(self, capacity=2000):
        self.capacity = capacity
        self.cache = OrderedDict()
        self.max_id = 0

    def is_new(self, event_id: int) -> bool:
        if event_id in self.cache:
            return False
        self.cache[event_id] = True
        if len(self.cache) > self.capacity:
            self.cache.popitem(last=False)
        if event_id > self.max_id:
            self.max_id = event_id
        return True

async def _event_poller_loop():
    """Poll Odoo for new nexora.runtime_event records and route to authorized subscribers."""
    event_filter = IdempotentEventFilter(capacity=2000)
    initialized = False
    
    while True:
        await asyncio.sleep(2)
        if manager.active_count == 0:
            continue
            
        client = get_odoo_client()
        if not client.is_connected():
            continue
            
        try:
            loop = asyncio.get_event_loop()
            if not initialized:
                records = await loop.run_in_executor(
                    None,
                    lambda: client.search_read(
                        'nexora.runtime_event', [], ['id'], limit=1, order='id desc'
                    )
                )
                event_filter.max_id = records[0]['id'] if records else 0
                initialized = True
                continue

            # Bounded overlapping scan to catch delayed commits (up to 500 IDs ago)
            min_id_to_check = max(0, event_filter.max_id - 500)
            new_events = await loop.run_in_executor(
                None,
                lambda: client.search_read(
                    'nexora.runtime_event',
                    [['id', '>', min_id_to_check]],
                    ['id', 'event_type', 'message', 'project_id', 'builder_session_id', 'client_environment_id', 'runtime_type', 'create_date'],
                    limit=1000, order='id asc'
                )
            )
            if new_events:
                _logger.info(f"Poller found {len(new_events)} events > {min_id_to_check}")

            for event in new_events:
                if not event_filter.is_new(event['id']):
                    continue
                
                _logger.info(f"Poller processing new event {event['id']} ({event.get('event_type')})")
                message, metadata = event_observation(event)
                payload = {
                    "id": event['id'],
                    "eventType": event['event_type'],
                    "message": message,
                    "runtimeType": event['runtime_type'],
                    "createdAt": event.get('create_date'),
                    "metadata": metadata,
                }
                
                if event.get('client_environment_id'):
                    env_id = event['client_environment_id'][0] if isinstance(event['client_environment_id'], list) else event['client_environment_id']
                    payload["clientEnvironmentId"] = env_id

                if event.get('builder_session_id'):
                    session_id = event['builder_session_id'][0] if isinstance(event['builder_session_id'], list) else event['builder_session_id']
                    payload["sessionId"] = session_id
                    await manager.broadcast_to_subscribers('session', session_id, {
                        "type": "RUNTIME_EVENT",
                        "payload": payload
                    })
                
                if event.get('project_id'):
                    project_id = event['project_id'][0] if isinstance(event['project_id'], list) else event['project_id']
                    payload["projectId"] = project_id
                    await manager.broadcast_to_subscribers('project', project_id, {
                        "type": "RUNTIME_EVENT",
                        "payload": payload
                    })

        except Exception as e:
            _logger.error(f"Event poller error: {e}")

# ─── WebSocket Endpoint ─────────────────────────────────────────────────────

@router.websocket("/ws/events")
async def websocket_endpoint(websocket: WebSocket):
    global _background_loops_started

    await manager.accept(websocket)

    # Authenticate — extract identity from JWT
    jwt_payload = await _authenticate_console_socket(websocket)
    if jwt_payload is None:
        await websocket.close(code=4401, reason="Unauthorized")
        return

    uid = jwt_payload.get('uid')
    role = jwt_payload.get('role', 'none')
    username = jwt_payload.get('sub', '')

    ctx = SocketContext(websocket, uid=uid, role=role, username=username)
    manager.register(ctx)

    await websocket.send_json({
        "type": "CONNECTION_ESTABLISHED",
        "payload": {"status": "connected", "message": "Nexora Live Events connected"}
    })

    # Start background loops once
    if not _background_loops_started:
        _background_loops_started = True
        asyncio.create_task(_broadcast_system_health_loop())
        asyncio.create_task(_event_poller_loop())

    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                msg_type = msg.get("type", "")

                if msg_type == "ping":
                    await websocket.send_json({
                        "type": "pong",
                        "timestamp": asyncio.get_event_loop().time()
                    })

                elif msg_type == "SUBSCRIBE":
                    await _handle_subscribe(ctx, msg)

                elif msg_type == "UNSUBSCRIBE":
                    await _handle_unsubscribe(ctx, msg)

                # ── Legacy compatibility: translate old SUBSCRIBE_SESSIONS into
                # a SESSIONS_UPDATE response scoped to the user's authorized
                # sessions (via the REST adapter with role domain).
                elif msg_type == "SUBSCRIBE_SESSIONS":
                    try:
                        uid = ctx.uid
                        if type(uid) is not int or uid <= 0 or not isinstance(ctx.role, str):
                            raise ValueError("Invalid session list identity")
                        user_ctx = require_console_staff({"uid": uid, "role": ctx.role})
                        loop = asyncio.get_event_loop()
                        session_adapter = SessionAdapter()
                        all_sessions = await loop.run_in_executor(
                            None, session_adapter.get_all_sessions, None, None, user_ctx
                        )
                        
                        await manager.send_to(ctx.websocket, {
                            "type": "SESSIONS_UPDATE",
                            "payload": all_sessions
                        })
                    except Exception as e:
                        await manager.send_to(ctx.websocket, {
                            "type": "ERROR",
                            "payload": {"message": str(e)}
                        })

                elif msg_type == "SUBSCRIBE_AI_OPS":
                    # AI ops are aggregate operational data (admin-scoped).
                    # For non-admin roles, return an empty set.
                    if ctx.role in ('super_admin', 'admin'):
                        try:
                            loop = asyncio.get_event_loop()
                            ai_adapter = AIOperationsAdapter()
                            running = await loop.run_in_executor(None, ai_adapter.get_running_jobs)
                            tokens = await loop.run_in_executor(None, ai_adapter.get_token_usage)
                            await manager.send_to(ctx.websocket, {
                                "type": "AI_OPS_UPDATE",
                                "payload": {"runningJobs": running, "tokenUsage": tokens}
                            })
                        except Exception as e:
                            await manager.send_to(ctx.websocket, {
                                "type": "ERROR",
                                "payload": {"message": str(e)}
                            })
                    else:
                        await manager.send_to(ctx.websocket, {
                            "type": "AI_OPS_UPDATE",
                            "payload": {"runningJobs": [], "tokenUsage": None}
                        })

                elif msg_type == "REQUEST_HEALTH":
                    client = get_odoo_client()
                    await manager.send_to(ctx.websocket, {
                        "type": "SYSTEM_HEALTH",
                        "payload": {
                            "odooConnected": client.is_connected(),
                            "activeConnections": manager.active_count,
                        }
                    })

            except json.JSONDecodeError:
                pass
            except Exception:
                pass

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)


def get_manager() -> ConnectionManager:
    return manager
