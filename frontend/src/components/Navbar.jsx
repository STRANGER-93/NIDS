import React from "react";

/**
 * Navbar
 * ---------------------------------------------------------------------------
 * Top bar showing the project title and live Socket.IO connection status.
 * ---------------------------------------------------------------------------
 */
export default function Navbar({ isConnected }) {
  return (
    <nav className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-700 shadow-md">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white">
          N
        </div>
        <div>
          <h1 className="text-lg font-semibold text-slate-100 leading-tight">
            Network Intrusion Detection System
          </h1>
          <p className="text-xs text-slate-400 leading-tight">
            Phase 1 &mdash; Real-Time Packet Capture
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700">
        <span
          className={`w-2.5 h-2.5 rounded-full ${
            isConnected ? "bg-emerald-400 animate-pulse" : "bg-red-500"
          }`}
        />
        <span
          className={`text-sm font-medium ${
            isConnected ? "text-emerald-400" : "text-red-400"
          }`}
        >
          {isConnected ? "Connected" : "Disconnected"}
        </span>
      </div>
    </nav>
  );
}
