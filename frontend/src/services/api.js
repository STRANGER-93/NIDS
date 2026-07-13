/**
 * api.js
 * ---------------------------------------------------------------------------
 * Thin Axios wrapper around the backend REST API for interface listing
 * and capture control.
 * ---------------------------------------------------------------------------
 */
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000/api",
  timeout: 10000,
});

export const getInterfaces = () => api.get("/interfaces");

export const startCapture = (iface) => api.post("/capture/start", { interface: iface });

export const stopCapture = () => api.post("/capture/stop");

export const pauseCapture = () => api.post("/capture/pause");

export const resumeCapture = () => api.post("/capture/resume");

export const getStats = () => api.get("/stats");

export default api;
