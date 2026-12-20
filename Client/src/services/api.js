
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://server-umber-theta.vercel.app/api/v1",
});

// Send token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Get readable error message
export const errMsg = (err) =>
  err.response?.data?.message || err.message;

export default api;
