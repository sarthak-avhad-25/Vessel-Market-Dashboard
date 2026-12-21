const API_BASE = '/api';
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let cachedCsrfToken = '';

function readCsrfCookie() {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

function setCsrfToken(token) {
  if (typeof token === 'string' && token) {
    cachedCsrfToken = token;
  }
}

export async function fetchCsrf() {
  const response = await fetch(`${API_BASE}/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  });
  const payload = await response.json().catch(() => ({}));
  if (payload.csrfToken) {
    setCsrfToken(payload.csrfToken);
  }
  return cachedCsrfToken || readCsrfCookie();
}

async function ensureCsrfToken() {
  return cachedCsrfToken || readCsrfCookie() || fetchCsrf();
}

async function request(path, { method = 'GET', body } = {}) {
  const upperMethod = method.toUpperCase();
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (UNSAFE_METHODS.has(upperMethod)) {
    const token = await ensureCsrfToken();
    if (token) {
      headers['X-CSRFToken'] = token;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: upperMethod,
    credentials: 'include',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));

  if (payload && typeof payload.csrfToken === 'string' && payload.csrfToken) {
    setCsrfToken(payload.csrfToken);
  }

  if (!response.ok) {
    const message =
      payload.error ||
      payload.detail ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.details = payload.details;
    throw error;
  }

  return payload;
}

export function fetchAuthMe() {
  return request('/auth/me');
}

export function loginUser({ username, password }) {
  return request('/auth/login', {
    method: 'POST',
    body: { username, password },
  });
}

export function logoutUser() {
  return request('/auth/logout', { method: 'POST' });
}

export function fetchRegions() {
  return request('/regions');
}

export function fetchVessels({ region } = {}) {
  const params = new URLSearchParams();
  if (region) params.set('region', region);
  const query = params.toString();
  return request(`/vessels${query ? `?${query}` : ''}`);
}

export function fetchVesselRates({ vessel, region, from, to }) {
  const params = new URLSearchParams();
  if (vessel) params.set('vessel', vessel);
  if (region) params.set('region', region);
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();
  return request(`/rates${query ? `?${query}` : ''}`);
}

export function fetchAggregatedRates({ region, from, to } = {}) {
  const params = new URLSearchParams();
  if (region) params.set('region', region);
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();
  return request(`/rates/aggregate${query ? `?${query}` : ''}`);
}

export function createRate(entry) {
  return request('/rates', {
    method: 'POST',
    body: entry,
  });
}
