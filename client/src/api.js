/**
 * Petit client HTTP autour de fetch.
 * Le jeton de session est stocké dans un cookie httpOnly (inaccessible au JavaScript).
 */
const BASE = import.meta.env.VITE_API_URL || '';

async function request(method, url, body) {
  const opts = { method, credentials: 'include', headers: {} };
  if (body instanceof FormData) opts.body = body;
  else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(BASE + '/api' + url, opts);
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    const err = new Error((data && data.message) || `Erreur ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b) => request('POST', u, b),
  put: (u, b) => request('PUT', u, b),
  patch: (u, b) => request('PATCH', u, b),
  del: (u) => request('DELETE', u)
};

/** URL absolue d'un fichier/endpoint (PDF, BibTeX, images). */
export const fileUrl = (p) => (!p ? '' : /^https?:/.test(p) ? p : BASE + p);
export const apiUrl = (p) => BASE + '/api' + p;

/** Construit une query string en ignorant les valeurs vides. */
export const qs = (obj = {}) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export async function uploadImage(file) {
  const fd = new FormData();
  fd.append('image', file);
  const { url } = await api.post('/upload/image', fd);
  return url;
}
