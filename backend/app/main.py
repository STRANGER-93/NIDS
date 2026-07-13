"""
main.py
-----------------------------------------------------------------------------
Application entrypoint.

- Creates the FastAPI app (REST API).
- Mounts the Socket.IO server as a combined ASGI app.
- Wires up CORS for local frontend development.
- Captures the running event loop so the background capture thread
  can safely emit Socket.IO events.

Run with (from the backend/ directory):
    uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

On Windows, run your terminal AS ADMINISTRATOR -- raw packet capture
requires elevated privileges even with Npcap installed.
-----------------------------------------------------------------------------
"""

import asyncio

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.capture import capture_manager
from app.routes import router
from app.socket_manager import sio

# --- Core FastAPI app (handles REST endpoints) ---
fastapi_app = FastAPI(
    title="NIDS - Phase 1 (Real-Time Packet Capture)",
    description="Backend for capturing and streaming REAL network packets to the dashboard.",
    version="1.0.0",
)

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

fastapi_app.include_router(router, prefix="/api")


@fastapi_app.on_event("startup")
async def on_startup() -> None:
    """Capture the running event loop so background threads can emit events safely."""
    loop = asyncio.get_event_loop()
    capture_manager.set_loop(loop)
    print("[Startup] NIDS backend ready. Waiting for capture to be started via /api/capture/start")


@fastapi_app.on_event("shutdown")
async def on_shutdown() -> None:
    """Ensure the sniffer thread is cleanly stopped when the server shuts down."""
    capture_manager.stop()


@fastapi_app.get("/")
async def root():
    """Simple health-check endpoint."""
    return {"status": "ok", "message": "NIDS backend is running."}


# --- Combine FastAPI (REST) + Socket.IO (real-time) into a single ASGI app ---
# This is the object uvicorn should point to: `app.main:app`
app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)
