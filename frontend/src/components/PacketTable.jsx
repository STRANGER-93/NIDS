import React from "react";

/**
 * Maps a protocol name to a Tailwind row-highlight class.
 */
function getRowClass(protocol) {
  switch (protocol) {
    case "TCP":
      return "bg-blue-950/40 hover:bg-blue-950/60 border-l-2 border-blue-500";
    case "UDP":
      return "bg-emerald-950/40 hover:bg-emerald-950/60 border-l-2 border-emerald-500";
    case "ICMP":
      return "bg-yellow-950/40 hover:bg-yellow-950/60 border-l-2 border-yellow-500";
    default:
      return "bg-slate-800/40 hover:bg-slate-800/60 border-l-2 border-slate-500";
  }
}

function getProtocolBadgeClass(protocol) {
  switch (protocol) {
    case "TCP":
      return "bg-blue-600/20 text-blue-300 border border-blue-600/40";
    case "UDP":
      return "bg-emerald-600/20 text-emerald-300 border border-emerald-600/40";
    case "ICMP":
      return "bg-yellow-600/20 text-yellow-300 border border-yellow-600/40";
    default:
      return "bg-slate-600/20 text-slate-300 border border-slate-600/40";
  }
}

/**
 * PacketTable
 * ---------------------------------------------------------------------------
 * Renders the list of captured packets (already filtered/searched by the
 * parent). Newest packets are expected to already be first in the array.
 * Auto-scroll is intentionally NOT implemented, per spec.
 * ---------------------------------------------------------------------------
 */
export default function PacketTable({ packets }) {
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-200">
          Live Packet Stream
        </h2>
        <span className="text-xs text-slate-500">
          Showing {packets.length} packet{packets.length !== 1 ? "s" : ""} (max 500)
        </span>
      </div>

      <div className="overflow-auto packet-scroll max-h-[560px]">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="sticky top-0 bg-slate-800 text-slate-300 text-xs uppercase z-10">
            <tr>
              <th className="px-4 py-2 font-medium">Timestamp</th>
              <th className="px-4 py-2 font-medium">Source IP</th>
              <th className="px-4 py-2 font-medium">Destination IP</th>
              <th className="px-4 py-2 font-medium">Protocol</th>
              <th className="px-4 py-2 font-medium">Src Port</th>
              <th className="px-4 py-2 font-medium">Dst Port</th>
              <th className="px-4 py-2 font-medium">Length (bytes)</th>
            </tr>
          </thead>
          <tbody>
            {packets.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  No packets captured yet. Select an interface and start capture.
                </td>
              </tr>
            ) : (
              packets.map((pkt, idx) => (
                <tr
                  key={`${pkt.timestamp}-${idx}`}
                  className={`${getRowClass(pkt.protocol)} transition-colors`}
                >
                  <td className="px-4 py-2 text-slate-300 font-mono text-xs whitespace-nowrap">
                    {pkt.timestamp}
                  </td>
                  <td className="px-4 py-2 text-slate-200 font-mono text-xs">{pkt.src_ip}</td>
                  <td className="px-4 py-2 text-slate-200 font-mono text-xs">{pkt.dst_ip}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${getProtocolBadgeClass(
                        pkt.protocol
                      )}`}
                    >
                      {pkt.protocol}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-slate-300 font-mono text-xs">
                    {pkt.src_port ?? "-"}
                  </td>
                  <td className="px-4 py-2 text-slate-300 font-mono text-xs">
                    {pkt.dst_port ?? "-"}
                  </td>
                  <td className="px-4 py-2 text-slate-300 font-mono text-xs">{pkt.length}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
