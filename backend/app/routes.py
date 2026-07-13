"""
routes.py
-----------------------------------------------------------------------------
REST API endpoints:
    GET  /api/interfaces      -> list available network interfaces
    POST /api/capture/start   -> start capturing on a given interface
    POST /api/capture/stop    -> stop the current capture
    POST /api/capture/pause   -> pause packet processing
    POST /api/capture/resume  -> resume packet processing
    GET  /api/stats           -> current packet statistics
-----------------------------------------------------------------------------
"""

from fastapi import APIRouter, HTTPException

from app.capture import capture_manager
from app.models import CaptureStartRequest, GenericResponse, StatsResponse
from app.socket_manager import broadcast_status

router = APIRouter()


@router.get("/interfaces", response_model=list)
async def list_interfaces():
    """
    Return the list of network interfaces available on this machine
    for packet capture. Uses Scapy's interface registry, which works
    across Windows (via Npcap), Linux, and macOS.
    """
    try:
        from scapy.all import ifaces  # local import keeps startup fast

        result = []
        for iface in ifaces.values():
            result.append(
                {
                    "name": getattr(iface, "name", str(iface)),
                    "description": getattr(iface, "description", "") or "",
                }
            )
        if not result:
            raise RuntimeError("No interfaces detected.")
        return result
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=(
                f"Failed to list network interfaces: {exc}. "
                f"On Windows, make sure Npcap is installed "
                f"(https://npcap.com/#download) and try running as Administrator."
            ),
        )


@router.post("/capture/start", response_model=GenericResponse)
async def start_capture(payload: CaptureStartRequest):
    """Start REAL packet capture on the specified interface."""
    try:
        capture_manager.start(payload.interface)
        await broadcast_status(f"Capture started on '{payload.interface}'.")
        return GenericResponse(success=True, message="Capture started.")
    except PermissionError as exc:
        await broadcast_status(str(exc), is_error=True)
        raise HTTPException(status_code=403, detail=str(exc))
    except RuntimeError as exc:
        await broadcast_status(str(exc), is_error=True)
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        await broadcast_status(f"Unexpected error starting capture: {exc}", is_error=True)
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/capture/stop", response_model=GenericResponse)
async def stop_capture():
    """Stop the currently running capture."""
    try:
        capture_manager.stop()
        await broadcast_status("Capture stopped.")
        return GenericResponse(success=True, message="Capture stopped.")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/capture/pause", response_model=GenericResponse)
async def pause_capture():
    """Pause packet processing (sniffer keeps running, but output is held)."""
    capture_manager.pause()
    await broadcast_status("Capture paused.")
    return GenericResponse(success=True, message="Capture paused.")


@router.post("/capture/resume", response_model=GenericResponse)
async def resume_capture():
    """Resume packet processing after a pause."""
    capture_manager.resume()
    await broadcast_status("Capture resumed.")
    return GenericResponse(success=True, message="Capture resumed.")


@router.get("/stats", response_model=StatsResponse)
async def get_stats():
    """Return the current running packet statistics."""
    return capture_manager.get_stats()
