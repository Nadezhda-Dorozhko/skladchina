import axios from "axios";

const TOKEN_KEY = "token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
});

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Данные пользователя (email, role) из полезной нагрузки JWT
export function getUser() {
  const token = getToken();
  if (!token) return null;
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return null;
  }
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      clearToken();
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(err) {
  const data = err.response?.data;
  if (Array.isArray(data?.error)) return data.error.join(", ");
  if (data?.error) return data.error;
  if (err.code === "ECONNABORTED") return "Сервер слишком долго отвечает";
  if (!err.response) return "Сервер недоступен";
  return `Ошибка сервера (${err.response.status})`;
}

export const isCanceled = (err) => axios.isCancel(err);

const fromServer = (p) => ({
  id: p.id,
  title: p.title,
  organizer: p.organizer,
  targetAmount: Number(p.targetAmount),
  deadline: p.deadline,
  status: p.status,
});

const toServer = (p) => ({
  title: p.title,
  organizer: p.organizer,
  targetAmount: p.targetAmount,
  deadline: p.deadline,
  status: p.status,
});

export async function login(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  return data.token;
}

export async function register(email, password) {
  await api.post("/auth/register", { email, password });
  return login(email, password);
}

export const fetchPurchases = async ({ search = "" } = {}, signal) => {
  const params = search ? { search } : {};
  const { data } = await api.get("/purchases", { params, signal });
  return data.map(fromServer);
};

export const addPurchase = async (purchase) => {
  const { data } = await api.post("/purchases", toServer(purchase));
  return fromServer(data);
};

export const updatePurchase = async (id, purchase) => {
  const { data } = await api.put(`/purchases/${id}`, toServer(purchase));
  return fromServer(data);
};

export const deletePurchase = (id) => api.delete(`/purchases/${id}`);
