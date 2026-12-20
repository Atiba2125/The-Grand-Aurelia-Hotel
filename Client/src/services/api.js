import axios from "axios";

const api = axios.create({ baseURL: "/api/v1" });

// send the token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// get a readable message from an error
export const errMsg = (err) => err.response?.data?.message || err.message;

export default api;
