"""
socket_manager.py
-----------------------------------------------------------------------------
Initializes the Socket.IO async server used to push real-time packet
data, statistics, and capture status updates to the React frontend.

Events emitted to clients:
    - "packet": a single newly captured & parsed packet (dict)
    - "stats":  the current running totals (dict)
    - "status": connection/capture status messages (dict)
-----------------------------------------------------------------------------
"""

import socketio

# AsyncServer configured for ASGI so it can be mounted alongside FastAPI.
# cors_allowed_origins="*" is fine for local development; tighten in prod.
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",
)


@sio.event
async def connect(sid, environ):
    """Called automatically when a frontend client connects."""
    print(f"[Socket.IO] Client connected: {sid}")
    await sio.emit("status", {"connected": True, "message": "Connected to NIDS backend."}, to=sid)


@sio.event
async def disconnect(sid):
    """Called automatically when a frontend client disconnects."""
    print(f"[Socket.IO] Client disconnected: {sid}")


async def broadcast_status(message: str, is_error: bool = False) -> None:
    """
    Broadcast a status update (e.g. capture started/stopped/error)
    to every connected client.
    """
    await sio.emit("status", {"message": message, "error": is_error})
