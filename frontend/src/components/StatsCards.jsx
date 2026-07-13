import React from "react";

/**
 * StatCard
 * A single reusable statistic card.
 */
function StatCard({ label, value, accentClass }) {
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col gap-1 shadow-sm">
      <span className="text-xs uppercase tracking-wide text-slate-400">{label}</span>
      <span className={`text-2xl font-bold ${accentClass}`}>{value}</span>
    </div>
  );
}

/**
 * StatsCards
 * ---------------------------------------------------------------------------
 * Displays running totals for captured packets by protocol.
 * ---------------------------------------------------------------------------
 */
export default function StatsCards({ stats }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatCard label="Total Packets" value={stats.total_packets} accentClass="text-slate-100" />
      <StatCard label="TCP Packets" value={stats.tcp} accentClass="text-blue-400" />
      <StatCard label="UDP Packets" value={stats.udp} accentClass="text-emerald-400" />
      <StatCard label="ICMP Packets" value={stats.icmp} accentClass="text-yellow-400" />
    </div>
  );
}
