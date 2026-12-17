import axios from "axios";

export const API_BASE = "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !window.location.pathname.includes("/login")) {
      localStorage.removeItem("token");
    }
    return Promise.reject(err);
  }
);

export const garmentImageUrl = (garmentId, clean = false) =>
  `${API_BASE}/api/garments/${garmentId}/image${clean ? "?clean=true" : ""}`;

export const authMediaUrl = (path) => {
  if (!path) return "";
  const token = localStorage.getItem("token") || "";
  const sep = path.includes("?") ? "&" : "?";
  return `${API_BASE}${path}${sep}token=${encodeURIComponent(token)}`;
};

export default api;