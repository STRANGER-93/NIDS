"""
models.py
-----------------------------------------------------------------------------
Pydantic models used for request/response validation across the API.
Keeping these centralised makes it easy to extend the schema later
(Phase 2+: detection, alerts, auth) without touching route logic.
-----------------------------------------------------------------------------
"""

from typing import Optional
from pydantic import BaseModel


class InterfaceInfo(BaseModel):
    """Represents a single network interface available for capture."""
    name: str
    description: Optional[str] = None


class CaptureStartRequest(BaseModel):
    """Body payload for POST /capture/start."""
    interface: str


class StatsResponse(BaseModel):
    """Shape of the aggregated packet statistics."""
    total_packets: int
    tcp: int
    udp: int
    icmp: int


class PacketData(BaseModel):
    """Shape of a single parsed packet broadcast over Socket.IO."""
    timestamp: str
    src_ip: str
    dst_ip: str
    protocol: str
    src_port: Optional[int] = None
    dst_port: Optional[int] = None
    length: int


class GenericResponse(BaseModel):
    """Generic success/failure response wrapper for simple actions."""
    success: bool
    message: str
