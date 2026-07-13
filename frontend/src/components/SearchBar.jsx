import React from "react";

/**
 * SearchBar
 * ---------------------------------------------------------------------------
 * Toolbar above the packet table:
 *   - free-text search by source/destination IP
 *   - protocol filter dropdown
 *   - clear table button
 *   - pause/resume capture button
 * ---------------------------------------------------------------------------
 */
export default function SearchBar({
  searchTerm,
  onSearchChange,
  protocolFilter,
  onProtocolFilterChange,
  onClear,
  isPaused,
  onTogglePause,
  disablePauseButton,
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-slate-900 border border-slate-700 rounded-xl p-4">
      {/* Search by IP */}
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search by IP address..."
        className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
      />

      {/* Protocol filter */}
      <select
        value={protocolFilter}
        onChange={(e) => onProtocolFilterChange(e.target.value)}
        className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
      >
        <option value="ALL">All Protocols</option>
        <option value="TCP">TCP</option>
        <option value="UDP">UDP</option>
        <option value="ICMP">ICMP</option>
        <option value="OTHER">Other</option>
      </select>

      {/* Pause / Resume */}
      <button
        onClick={onTogglePause}
        disabled={disablePauseButton}
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
          isPaused
            ? "bg-emerald-600 hover:bg-emerald-500 text-white"
            : "bg-amber-600 hover:bg-amber-500 text-white"
        }`}
      >
        {isPaused ? "Resume Capture" : "Pause Capture"}
      </button>

      {/* Clear table */}
      <button
        onClick={onClear}
        className="px-4 py-2 rounded-lg text-sm font-medium bg-red-700 hover:bg-red-600 text-white transition-colors"
      >
        Clear Table
      </button>
    </div>
  );
}
