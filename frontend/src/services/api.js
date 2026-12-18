const BASE = import.meta.env.VITE_API || 'http://localhost:5000/api';
export async function api(path, { method = 'GET', body } = {}) {
  const t = localStorage.getItem('cc_token');
  let r;
  try {
    r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error('Cannot reach the server. Is the backend running?'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || 'Request failed');
  return d;
}
