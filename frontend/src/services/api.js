// import axios from 'axios';

// // Base API instance matching your Django server URL
// const API = axios.create({
//   baseURL: 'http://127.0.0.1:8000/api/',
//   headers: {
//     'Content-Type': 'application/json',
//   },
// });

// // Request interceptor to attach JWT Access Token dynamically
// API.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem('access_token');
//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`;
//     }
//     return config;
//   },
//   (error) => Promise.reject(error)
// );

// export const getSentiment = async () => {
//   const response = await API.get('sentiment/');
//   return response.data;
// };
// export const getModelComparison = () => API.get('compare/');
// export const getBacktestData = (days = 30) => API.get(`backtest/?days=${days}`);
// export const getPrediction = () => API.get('predict/');

// export default API;
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/";

const API = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

export function setTokens(access, refresh) {
  localStorage.setItem("access_token", access);
  if (refresh) localStorage.setItem("refresh_token", refresh);
}

export function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// One refresh at a time: parallel 401s share the same request.
let refreshPromise = null;

function refreshAccessToken() {
  const refresh = localStorage.getItem("refresh_token");
  if (!refresh) return Promise.reject(new Error("No refresh token"));
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${BASE_URL}token/refresh/`, { refresh })
      .then(({ data }) => {
        setTokens(data.access, data.refresh); // the backend rotates refresh tokens
        return data.access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

const AUTH_PATHS = ["token/", "token/refresh/", "register/"];

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response, config } = error;
    const isAuthCall = AUTH_PATHS.includes(config?.url);
    if (response?.status === 401 && config && !config._retry && !isAuthCall) {
      config._retry = true;
      try {
        const access = await refreshAccessToken();
        config.headers.Authorization = `Bearer ${access}`;
        return API(config);
      } catch {
        clearTokens();
        window.dispatchEvent(new Event("auth:logout")); // AuthProvider listens
      }
    }
    return Promise.reject(error);
  }
);

export const getSentiment = async () => (await API.get("sentiment/")).data;
export const getModelComparison = () => API.get("compare/");
export const getBacktestData = (days = 30, model = "") =>
  API.get("backtest/", { params: { days, page_size: 1000, ...(model ? { model } : {}) } });
export const getPrediction = () => API.get("predict/");

export default API;