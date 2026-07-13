/**
 * socket.js
 * ---------------------------------------------------------------------------
 * Creates a single shared Socket.IO client instance used across the app.
 * Import `socket` wherever real-time events need to be subscribed to.
 * ---------------------------------------------------------------------------
 */
import { io } from "socket.io-client";

export const SOCKET_URL = "http://localhost:8000";

export const socket = io(SOCKET_URL, {
  transports: ["websocket"],
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});
