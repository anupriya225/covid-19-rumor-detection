const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('veroscope_token');
}

export async function apiFetch(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.detail || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => apiFetch('/health'),
  modelsStatus: () => apiFetch('/models/status'),
  research: () => apiFetch('/research'),
  predict: (text, model_id = 'xgb_proposed', save_to_history = true) =>
    apiFetch('/predict', {
      method: 'POST',
      body: JSON.stringify({ text, model_id, save_to_history }),
    }),
  predictBatch: (texts, model_id = 'xgb_proposed') =>
    apiFetch('/predict/batch', {
      method: 'POST',
      body: JSON.stringify({ texts, model_id }),
    }),
  predictBatchCsv: (file, model_id = 'xgb_proposed') => {
    const fd = new FormData();
    fd.append('file', file);
    return apiFetch(`/predict/batch-csv?model_id=${encodeURIComponent(model_id)}`, {
      method: 'POST',
      body: fd,
    });
  },
  history: (limit = 100) => apiFetch(`/history?limit=${limit}`),
  deleteHistory: (id) => apiFetch(`/history/${id}`, { method: 'DELETE' }),
  contact: (payload) =>
    apiFetch('/contact', { method: 'POST', body: JSON.stringify(payload) }),
  assistant: (message) =>
    apiFetch('/assistant', { method: 'POST', body: JSON.stringify({ message }) }),
  login: (email, password) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name, email, password) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  me: () => apiFetch('/auth/me'),
};
