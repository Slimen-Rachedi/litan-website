/** Enveloppe un handler async pour transmettre les erreurs à Express. */
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Ne garde que les clés autorisées d'un objet (protection contre l'affectation de masse). */
export function pick(obj = {}, keys = []) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

export function slugify(s = '') {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/** Échappe une chaîne pour l'utiliser dans une RegExp (recherche). */
export const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
