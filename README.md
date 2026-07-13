# NIDS — Phase 1: Real-Time Packet Capture Dashboard

A Network Intrusion Detection System foundation. **Phase 1 only** captures and
displays **real** network packets in real time — no detection logic, ML,
auth, database, or alerts yet.

```
nids-project/
├── backend/        FastAPI + Scapy + Socket.IO
└── frontend/        React (Vite) + Tailwind + Socket.IO client
```

---

## ⚠️ Requirements

- Python 3.9+
- Node.js 18+
- **Windows users: Npcap is required** (see below)
- Administrator / root privileges (raw packet capture needs elevated rights)

### Installing Npcap (Windows)

1. Download Npcap from the official site: https://npcap.com/#download
2. Run the installer.
3. **During installation, check "Install Npcap in WinPcap API-compatible Mode"** — Scapy relies on this.
4. Restart your machine if prompted.
5. Always run your terminal / IDE **as Administrator** before starting the backend — without this, `AsyncSniffer` will fail with a permissions error, and `/api/capture/start` will return a `403` with a clear message.

### Linux / macOS

- Run the backend with `sudo` (or grant `cap_net_raw` to your Python interpreter) since raw sockets require elevated privileges.

---

## 1. Backend Setup

```bash
cd backend
python -m venv venv

# Activate the virtual environment
venv\Scripts\activate        # Windows
source venv/bin/activate     # Linux / macOS

pip install -r requirements.txt
```

Run the server (Windows: terminal must be **Administrator**; Linux/macOS: use `sudo`):

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend will be available at `http://localhost:8000`.
Health check: `GET http://localhost:8000/`

### Backend API Reference

| Method | Endpoint             | Description                          |
|--------|-----------------------|--------------------------------------|
| GET    | `/api/interfaces`     | List available network interfaces    |
| POST   | `/api/capture/start`  | Body: `{ "interface": "Wi-Fi" }`     |
| POST   | `/api/capture/stop`   | Stop the active capture              |
| POST   | `/api/capture/pause`  | Pause packet processing              |
| POST   | `/api/capture/resume` | Resume packet processing             |
| GET    | `/api/stats`          | Current running packet statistics    |

### Socket.IO Events (emitted by backend)

- `packet` — a single newly parsed packet
- `stats` — updated running totals `{ total_packets, tcp, udp, icmp }`
- `status` — status/error messages, e.g. `{ message, error }`

---

## 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The dashboard will be available at `http://localhost:5173`.

The frontend expects the backend at `http://localhost:8000` (configured in
`src/services/api.js` and `src/services/socket.js`). Update those files if
you run the backend elsewhere.

---

## 3. Using the Dashboard

1. Start the backend (as Administrator on Windows).
2. Start the frontend (`npm run dev`) and open `http://localhost:5173`.
3. Select a network interface from the dropdown (e.g. `Wi-Fi`, `Ethernet`, `eth0`).
4. Click **Start Capture** — real packets flowing through that interface will
   appear in the table instantly, newest first.
5. Use the search box to filter by source/destination IP, the dropdown to
   filter by protocol, **Pause/Resume** to temporarily halt the table without
   stopping the sniffer, and **Clear Table** to empty the current view (stats
   keep accumulating server-side).

Row colors: **TCP = blue**, **UDP = green**, **ICMP = yellow**, other = gray.
The table keeps only the latest 500 packets client-side to stay performant.

---

## Troubleshooting

| Problem | Likely Cause | Fix |
|---|---|---|
| `/api/interfaces` returns 500 | Npcap not installed (Windows) | Install Npcap, restart |
| `/api/capture/start` returns 403 | Not running as Administrator/root | Restart terminal as Administrator, or use `sudo` |
| No packets appear | Wrong interface selected | Pick your active adapter (the one with real traffic) |
| Frontend shows "Disconnected" | Backend not running / wrong port | Confirm backend is running on port 8000 |

---

## What's intentionally NOT in Phase 1

- Intrusion / anomaly detection
- Machine learning
- Authentication
- Persistent storage / database
- Alerts and reports

These are planned for later phases, built on top of this real-time capture
foundation.
