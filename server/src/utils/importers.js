/**
 * Import de publications depuis des sources ouvertes :
 *  - Crossref (par DOI)        https://api.crossref.org
 *  - ORCID public API (par ID) https://pub.orcid.org
 * Utilise le fetch natif de Node >= 18.
 */

const UA = 'LITAN-website/1.0 (mailto:contact@estin.dz)';

const CROSSREF_TYPES = {
  'journal-article': 'article',
  'proceedings-article': 'conference',
  'book-chapter': 'chapter',
  book: 'book',
  monograph: 'book',
  dissertation: 'thesis',
  report: 'report',
  'posted-content': 'preprint'
};

export function normalizeDoi(input = '') {
  return input
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .toLowerCase();
}

export async function fetchByDoi(rawDoi) {
  const doi = normalizeDoi(rawDoi);
  if (!/^10\.\d{4,9}\/\S+$/.test(doi)) throw new Error('DOI invalide');
  const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
    headers: { 'User-Agent': UA }
  });
  if (res.status === 404) throw new Error('DOI introuvable sur Crossref');
  if (!res.ok) throw new Error(`Crossref a répondu ${res.status}`);
  const { message: m } = await res.json();

  const dateParts = m.issued?.['date-parts']?.[0] || m.published?.['date-parts']?.[0] || [];
  return {
    title: (m.title && m.title[0]) || 'Sans titre',
    authors: (m.author || []).map((a) => ({ name: [a.given, a.family].filter(Boolean).join(' ') || a.name })),
    year: dateParts[0] || new Date().getFullYear(),
    type: CROSSREF_TYPES[m.type] || 'other',
    venue: (m['container-title'] && m['container-title'][0]) || m.publisher,
    volume: m.volume,
    issue: m.issue,
    pages: m.page,
    publisher: m.publisher,
    doi,
    url: m.URL,
    abstract: m.abstract ? m.abstract.replace(/<[^>]+>/g, '').trim() : undefined,
    source: 'doi'
  };
}

const ORCID_TYPES = {
  'journal-article': 'article',
  'conference-paper': 'conference',
  'book-chapter': 'chapter',
  book: 'book',
  'dissertation-thesis': 'thesis',
  dissertation: 'thesis',
  report: 'report',
  preprint: 'preprint'
};

export function normalizeOrcid(input = '') {
  const m = input.match(/(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/i);
  return m ? m[1].toUpperCase() : null;
}

/** Liste résumée des travaux d'un chercheur ORCID. */
export async function fetchOrcidWorks(rawId) {
  const id = normalizeOrcid(rawId);
  if (!id) throw new Error('Identifiant ORCID invalide (format 0000-0000-0000-0000)');
  const res = await fetch(`https://pub.orcid.org/v3.0/${id}/works`, {
    headers: { Accept: 'application/json', 'User-Agent': UA }
  });
  if (!res.ok) throw new Error(`ORCID a répondu ${res.status}`);
  const data = await res.json();

  return (data.group || []).map((g) => {
    const s = g['work-summary'][0];
    const ids = s['external-ids']?.['external-id'] || [];
    const doi = ids.find((x) => x['external-id-type'] === 'doi')?.['external-id-value'];
    return {
      title: s.title?.title?.value || 'Sans titre',
      year: Number(s['publication-date']?.year?.value) || null,
      type: ORCID_TYPES[s.type] || 'other',
      venue: s['journal-title']?.value,
      doi: doi ? normalizeDoi(doi) : undefined,
      url: s.url?.value,
      source: 'orcid'
    };
  });
}
