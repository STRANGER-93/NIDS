"""
capture.py
-----------------------------------------------------------------------------
Manages the lifecycle of real packet capture using Scapy's AsyncSniffer.

Important implementation detail:
    AsyncSniffer runs its callback (`prn`) on a background thread, NOT
    on the asyncio event loop. Socket.IO's AsyncServer.emit(...) is a
    coroutine that must run on the event loop. We bridge the two using
    `asyncio.run_coroutine_threadsafe`, with a reference to the loop
    captured at FastAPI startup.
-----------------------------------------------------------------------------
"""

import asyncio
import threading
from typing import Optional

from scapy.all import AsyncSniffer

from app.packet_parser import parse_packet
from app.socket_manager import sio


class CaptureManager:
    """
    Encapsulates:
      - starting/stopping/pausing the Scapy AsyncSniffer
      - tracking running packet statistics
      - broadcasting captured packets and stats to connected clients
    """

    def __init__(self) -> None:
        self.sniffer: Optional[AsyncSniffer] = None
        self.is_running: bool = False
        self.is_paused: bool = False
        self.interface: Optional[str] = None
        self.loop: Optional[asyncio.AbstractEventLoop] = None
        self.lock = threading.Lock()

        # Running totals, reset only via reset_stats()
        self.stats = {
            "total_packets": 0,
            "tcp": 0,
            "udp": 0,
            "icmp": 0,
        }

    def set_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        """Store a reference to the main asyncio event loop (called on app startup)."""
        self.loop = loop

    def _packet_callback(self, packet) -> None:
        """
        Executed by Scapy on a background thread for every captured packet.
        Parses the packet, updates stats, and schedules emission of
        'packet' and 'stats' events on the main event loop.
        """
        if self.is_paused:
            return

        parsed = parse_packet(packet)
        if parsed is None:
            # Unsupported / unparseable packet -- ignore safely, never crash.
            return

        with self.lock:
            self.stats["total_packets"] += 1
            proto = parsed["protocol"]
            if proto == "TCP":
                self.stats["tcp"] += 1
            elif proto == "UDP":
                self.stats["udp"] += 1
            elif proto == "ICMP":
                self.stats["icmp"] += 1
            stats_snapshot = dict(self.stats)

        if self.loop and self.loop.is_running():
            asyncio.run_coroutine_threadsafe(sio.emit("packet", parsed), self.loop)
            asyncio.run_coroutine_threadsafe(sio.emit("stats", stats_snapshot), self.loop)

    def start(self, interface: str) -> None:
        """Start capturing REAL packets on the given network interface."""
        if self.is_running:
            raise RuntimeError("Capture is already running. Stop it before starting a new one.")

        self.interface = interface
        self.is_paused = False

        try:
            self.sniffer = AsyncSniffer(
                iface=interface,
                prn=self._packet_callback,
                store=False,  # never buffer packets in memory server-side
            )
            self.sniffer.start()
            self.is_running = True
        except OSError as exc:
            # Common on Windows when Npcap is missing, or when the
            # process lacks Administrator privileges.
            self.is_running = False
            self.sniffer = None
            raise PermissionError(
                f"Unable to start capture on interface '{interface}'. "
                f"Make sure Npcap is installed and the backend is run as "
                f"Administrator. Original error: {exc}"
            ) from exc
        except Exception as exc:
            self.is_running = False
            self.sniffer = None
            raise RuntimeError(f"Failed to start capture on '{interface}': {exc}") from exc

    def stop(self) -> None:
        """Stop the currently running capture, if any."""
        if self.sniffer and self.is_running:
            try:
                self.sniffer.stop()
            except Exception:
                pass
        self.is_running = False
        self.is_paused = False
        self.sniffer = None

    def pause(self) -> None:
        """Pause processing of incoming packets without stopping the sniffer."""
        self.is_paused = True

    def resume(self) -> None:
        """Resume processing of incoming packets."""
        self.is_paused = False

    def reset_stats(self) -> None:
        with self.lock:
            self.stats = {"total_packets": 0, "tcp": 0, "udp": 0, "icmp": 0}

    def get_stats(self) -> dict:
        with self.lock:
            return dict(self.stats)


# Singleton instance shared across the whole app (routes + main)
capture_manager = CaptureManager()
