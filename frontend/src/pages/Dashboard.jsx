import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Navbar from "../components/Navbar.jsx";
import StatsCards from "../components/StatsCards.jsx";
import PacketTable from "../components/PacketTable.jsx";
import SearchBar from "../components/SearchBar.jsx";
import { socket } from "../services/socket.js";
import {
  getInterfaces,
  startCapture,
  stopCapture,
  pauseCapture,
  resumeCapture,
} from "../services/api.js";

const MAX_PACKETS = 500;

/**
 * Dashboard
 * ---------------------------------------------------------------------------
 * Main page of the NIDS Phase 1 app. Owns all top-level state:
 *   - Socket.IO connection status
 *   - list of packets (capped at MAX_PACKETS, newest first)
 *   - running stats (total/tcp/udp/icmp)
 *   - available interfaces + selected interface
 *   - capture running/paused state
 *   - search term + protocol filter
 * ---------------------------------------------------------------------------
 */
export default function Dashboard() {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [packets, setPackets] = useState([]);
  const [stats, setStats] = useState({ total_packets: 0, tcp: 0, udp: 0, icmp: 0 });

  const [interfaces, setInterfaces] = useState([]);
  const [selectedInterface, setSelectedInterface] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [protocolFilter, setProtocolFilter] = useState("ALL");

  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loadingInterfaces, setLoadingInterfaces] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Keep track of whether we've already attempted to fetch interfaces
  const hasFetchedInterfaces = useRef(false);

  // --- Fetch available interfaces on mount ---
  useEffect(() => {
    if (hasFetchedInterfaces.current) return;
    hasFetchedInterfaces.current = true;

    (async () => {
      try {
        setLoadingInterfaces(true);
        const res = await getInterfaces();
        setInterfaces(res.data || []);
        if (res.data && res.data.length > 0) {
          setSelectedInterface(res.data[0].name);
        }
      } catch (err) {
        setErrorMessage(
          err?.response?.data?.detail ||
            "Failed to load network interfaces. Is the backend running? Is Npcap installed?"
        );
      } finally {
        setLoadingInterfaces(false);
      }
    })();
  }, []);

  // --- Socket.IO event wiring ---
  useEffect(() => {
    function handleConnect() {
      setIsConnected(true);
    }
    function handleDisconnect() {
      setIsConnected(false);
    }
    function handlePacket(pkt) {
      setPackets((prev) => {
        const next = [pkt, ...prev];
        if (next.length > MAX_PACKETS) {
          next.length = MAX_PACKETS;
        }
        return next;
      });
    }
    function handleStats(newStats) {
      setStats(newStats);
    }
    function handleStatus(payload) {
      if (payload?.error) {
        setErrorMessage(payload.message || "An unknown error occurred.");
      } else if (payload?.message) {
        setStatusMessage(payload.message);
      }
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("packet", handlePacket);
    socket.on("stats", handleStats);
    socket.on("status", handleStatus);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("packet", handlePacket);
      socket.off("stats", handleStats);
      socket.off("status", handleStatus);
    };
  }, []);

  // --- Handlers ---
  const handleStartCapture = useCallback(async () => {
    if (!selectedInterface) {
      setErrorMessage("Please select a network interface first.");
      return;
    }
    setErrorMessage("");
    setActionLoading(true);
    try {
      await startCapture(selectedInterface);
      setIsCapturing(true);
      setIsPaused(false);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.detail ||
          "Failed to start capture. Ensure Npcap is installed and you're running as Administrator."
      );
    } finally {
      setActionLoading(false);
    }
  }, [selectedInterface]);

  const handleStopCapture = useCallback(async () => {
    setActionLoading(true);
    try {
      await stopCapture();
      setIsCapturing(false);
      setIsPaused(false);
    } catch (err) {
      setErrorMessage(err?.response?.data?.detail || "Failed to stop capture.");
    } finally {
      setActionLoading(false);
    }
  }, []);

  const handleTogglePause = useCallback(async () => {
    try {
      if (isPaused) {
        await resumeCapture();
        setIsPaused(false);
      } else {
        await pauseCapture();
        setIsPaused(true);
      }
    } catch (err) {
      setErrorMessage(err?.response?.data?.detail || "Failed to toggle pause state.");
    }
  }, [isPaused]);

  const handleClearTable = useCallback(() => {
    setPackets([]);
  }, []);

  // --- Derived / filtered packet list (search + protocol filter) ---
  const filteredPackets = useMemo(() => {
    return packets.filter((pkt) => {
      const matchesProtocol =
        protocolFilter === "ALL" || pkt.protocol === protocolFilter;

      const term = searchTerm.trim();
      const matchesSearch =
        term === "" ||
        pkt.src_ip.includes(term) ||
        pkt.dst_ip.includes(term);

      return matchesProtocol && matchesSearch;
    });
  }, [packets, searchTerm, protocolFilter]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar isConnected={isConnected} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* Error / status banners */}
        {errorMessage && (
          <div className="bg-red-950/60 border border-red-700 text-red-300 text-sm rounded-lg px-4 py-3 flex items-start justify-between gap-4">
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage("")}
              className="text-red-400 hover:text-red-200 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Interface selection + capture controls */}
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-sm text-slate-400 whitespace-nowrap">
            Network Interface:
          </label>
          <select
            value={selectedInterface}
            onChange={(e) => setSelectedInterface(e.target.value)}
            disabled={isCapturing || loadingInterfaces}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 disabled:opacity-50"
          >
            {loadingInterfaces && <option>Loading interfaces...</option>}
            {!loadingInterfaces && interfaces.length === 0 && (
              <option value="">No interfaces found</option>
            )}
            {interfaces.map((iface) => (
              <option key={iface.name} value={iface.name}>
                {iface.description ? `${iface.name} — ${iface.description}` : iface.name}
              </option>
            ))}
          </select>

          {!isCapturing ? (
            <button
              onClick={handleStartCapture}
              disabled={actionLoading || loadingInterfaces || !selectedInterface}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {actionLoading ? "Starting..." : "Start Capture"}
            </button>
          ) : (
            <button
              onClick={handleStopCapture}
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-red-700 hover:bg-red-600 text-white disabled:opacity-40 transition-colors"
            >
              {actionLoading ? "Stopping..." : "Stop Capture"}
            </button>
          )}

          <span
            className={`text-xs px-3 py-1.5 rounded-full border whitespace-nowrap ${
              isCapturing
                ? isPaused
                  ? "border-amber-600 text-amber-400 bg-amber-950/40"
                  : "border-emerald-600 text-emerald-400 bg-emerald-950/40"
                : "border-slate-600 text-slate-400 bg-slate-800/40"
            }`}
          >
            {isCapturing ? (isPaused ? "Paused" : "Capturing") : "Idle"}
          </span>
        </div>

        <StatsCards stats={stats} />

        <SearchBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          protocolFilter={protocolFilter}
          onProtocolFilterChange={setProtocolFilter}
          onClear={handleClearTable}
          isPaused={isPaused}
          onTogglePause={handleTogglePause}
          disablePauseButton={!isCapturing}
        />

        <PacketTable packets={filteredPackets} />
      </main>

      <footer className="text-center text-xs text-slate-600 py-4">
        NIDS Phase 1 — Real network packet capture only. No detection, storage, or alerts.
      </footer>
    </div>
  );
}
