const API_BASE = '/api';

async function request(path, { method = 'GET', role = 'user', body } = {}) {
  const headers = {
    'x-role': role,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(payload.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = payload.details;
    throw error;
  }

  return payload;
}

export function fetchVessels(role) {
  return request('/vessels', { role });
}

export function fetchVesselRates({ vessel, from, to, role }) {
  const params = new URLSearchParams({ vessel });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return request(`/rates?${params.toString()}`, { role });
}

export function fetchAggregatedRates({ from, to, role }) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();
  return request(`/rates/aggregate${query ? `?${query}` : ''}`, { role });
}

export function createRate(entry, role) {
  return request('/rates', {
    method: 'POST',
    role,
    body: entry,
  });
}
