"""
packet_parser.py
-----------------------------------------------------------------------------
Extracts relevant fields from a raw Scapy packet into a clean,
JSON-serializable dictionary that the frontend can consume directly.

Design goal: NEVER raise/crash the capture loop. Any packet that is
malformed, truncated, or lacks an IP layer is safely ignored by
returning None.
-----------------------------------------------------------------------------
"""

from datetime import datetime
from typing import Optional

from scapy.layers.inet import IP, TCP, UDP, ICMP
from scapy.packet import Packet


def parse_packet(packet: Packet) -> Optional[dict]:
    """
    Parse a raw Scapy packet and extract standardized fields.

    Args:
        packet: A raw packet object captured by Scapy's AsyncSniffer.

    Returns:
        A dict with timestamp, src_ip, dst_ip, protocol, src_port,
        dst_port, and length -- or None if the packet is unsupported
        (no IP layer) or fails to parse for any reason.
    """
    try:
        # Phase 1 only supports IP-based traffic (TCP/UDP/ICMP over IPv4).
        if not packet.haslayer(IP):
            return None

        ip_layer = packet[IP]
        src_ip: str = ip_layer.src
        dst_ip: str = ip_layer.dst
        length: int = len(packet)
        timestamp: str = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]

        protocol: str = "OTHER"
        src_port: Optional[int] = None
        dst_port: Optional[int] = None

        if packet.haslayer(TCP):
            protocol = "TCP"
            src_port = int(packet[TCP].sport)
            dst_port = int(packet[TCP].dport)
        elif packet.haslayer(UDP):
            protocol = "UDP"
            src_port = int(packet[UDP].sport)
            dst_port = int(packet[UDP].dport)
        elif packet.haslayer(ICMP):
            protocol = "ICMP"
            # ICMP has no ports; leave as None.

        return {
            "timestamp": timestamp,
            "src_ip": src_ip,
            "dst_ip": dst_ip,
            "protocol": protocol,
            "src_port": src_port,
            "dst_port": dst_port,
            "length": length,
        }

    except Exception:
        # Defensive catch-all: a single malformed packet must never
        # take down the capture thread.
        return None
