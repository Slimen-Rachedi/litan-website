const TYPE_MAP = {
  article: 'article',
  conference: 'inproceedings',
  chapter: 'incollection',
  book: 'book',
  thesis: 'phdthesis',
  report: 'techreport',
  preprint: 'misc',
  other: 'misc'
};

const escape = (s = '') =>
  String(s)
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([{}&%$#_])/g, '\\$1');

function citeKey(pub) {
  const first = pub.authors?.[0]?.name || 'anon';
  const last = first.split(/[ ,]+/).filter(Boolean).pop() || 'anon';
  const word = (pub.title || '').split(/\s+/).find((w) => w.length > 3) || 'pub';
  return `${last}${pub.year || ''}${word}`.normalize('NFD').replace(/[^\w]/g, '').toLowerCase();
}

export function toBibtex(pub) {
  const type = TYPE_MAP[pub.type] || 'misc';
  const fields = {
    title: pub.title,
    author: (pub.authors || []).map((a) => a.name).join(' and '),
    year: pub.year,
    doi: pub.doi,
    url: pub.url,
    volume: pub.volume,
    number: pub.issue,
    pages: pub.pages,
    publisher: pub.publisher
  };
  if (type === 'article') fields.journal = pub.venue;
  else if (['inproceedings', 'incollection'].includes(type)) fields.booktitle = pub.venue;
  else if (type === 'phdthesis') fields.school = pub.venue;
  else if (type === 'techreport') fields.institution = pub.venue;
  else if (pub.venue) fields.howpublished = pub.venue;

  const body = Object.entries(fields)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `  ${k} = {${k === 'url' || k === 'doi' ? v : escape(v)}}`)
    .join(',\n');
  return `@${type}{${citeKey(pub)},\n${body}\n}`;
}

export const toBibtexList = (pubs) => pubs.map(toBibtex).join('\n\n') + '\n';
