import { Router } from 'express';
import mongoose from 'mongoose';
import Publication, { PUB_TYPES } from '../models/Publication.js';
import User from '../models/User.js';
import { ah, pick, escapeRegex } from '../utils/helpers.js';
import { requireAuth, isStaff, canManageTeam } from '../middleware/auth.js';
import { toBibtex, toBibtexList } from '../utils/bibtex.js';
import { fetchByDoi, fetchOrcidWorks, normalizeDoi } from '../utils/importers.js';
import { publish } from '../events/bus.js';

const announce = (req, pub, source) =>
  publish('publication.created', {
    actor: req.user,
    target: { kind: 'publication', id: pub._id, label: pub.title },
    data: { source, year: pub.year, authorIds: pub.authors.map((a) => a.user && String(a.user)).filter(Boolean) }
  });

const router = Router();
const FIELDS = ['title', 'authors', 'teams', 'year', 'type', 'venue', 'volume', 'issue', 'pages', 'publisher', 'doi', 'url', 'abstract', 'keywords', 'source'];

const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Associe les noms d'auteurs aux membres du labo (nom de famille + initiale du prénom). */
async function matchAuthors(authors) {
  const members = await User.find({ status: 'active' }).select('firstName lastName team');
  return authors.map((a) => {
    if (a.user) return a;
    const n = norm(a.name);
    const m = members.find((u) => {
      const ln = norm(u.lastName), fn = norm(u.firstName);
      return ln && n.includes(ln) && (!fn || n.startsWith(fn[0]) || n.includes(fn));
    });
    return { name: a.name, user: m ? m._id : null };
  });
}

/** Équipes = équipes des auteurs membres. */
async function teamsFromAuthors(authors) {
  const ids = authors.map((a) => a.user).filter(Boolean);
  if (!ids.length) return [];
  const users = await User.find({ _id: { $in: ids }, team: { $ne: null } }).select('team');
  return [...new Set(users.map((u) => u.team.toString()))];
}

function buildFilter(q) {
  const f = { hidden: false };
  if (q.team && mongoose.isValidObjectId(q.team)) f.teams = q.team;
  if (q.author && mongoose.isValidObjectId(q.author)) f['authors.user'] = q.author;
  if (q.year) f.year = Number(q.year);
  if (q.type && PUB_TYPES.includes(q.type)) f.type = q.type;
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    f.$or = [{ title: rx }, { 'authors.name': rx }, { venue: rx }, { keywords: rx }];
  }
  return f;
}

/** Peut modifier : direction, créateur, auteur membre, ou responsable d'une équipe concernée. */
function canEdit(req, pub) {
  if (!req.user) return false;
  if (isStaff(req.user)) return true;
  const uid = req.user._id.toString();
  if (pub.createdBy?.toString() === uid) return true;
  if (pub.authors.some((a) => a.user?.toString() === uid)) return true;
  return pub.teams.some((t) => canManageTeam(req, t));
}

router.get('/', ah(async (req, res) => {
  const filter = buildFilter(req.query);
  const limit = Math.min(Number(req.query.limit) || 20, 200);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const [items, total, years] = await Promise.all([
    Publication.find(filter).populate('teams', 'name slug acronym').sort({ year: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Publication.countDocuments(filter),
    Publication.distinct('year', { hidden: false })
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit), years: years.sort((a, b) => b - a), types: PUB_TYPES });
}));

/** Export BibTeX de la sélection courante (mêmes filtres que la liste). */
router.get('/export.bib', ah(async (req, res) => {
  const pubs = await Publication.find(buildFilter(req.query)).sort({ year: -1 });
  res.setHeader('Content-Type', 'application/x-bibtex; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="litan-publications.bib"');
  res.send(toBibtexList(pubs));
}));

router.get('/mine', requireAuth, ah(async (req, res) => {
  const pubs = await Publication.find({ $or: [{ 'authors.user': req.user._id }, { createdBy: req.user._id }] }).populate('teams', 'name slug acronym').sort({ year: -1 });
  res.json(pubs);
}));

router.get('/:id.bib', ah(async (req, res) => {
  const pub = await Publication.findById(req.params.id);
  if (!pub || pub.hidden) return res.status(404).end();
  res.type('text/plain').send(toBibtex(pub));
}));

router.get('/:id', ah(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Introuvable' });
  const pub = await Publication.findById(req.params.id).populate('teams', 'name slug').populate('authors.user', 'firstName lastName photo');
  if (!pub || (pub.hidden && !isStaff(req.user))) return res.status(404).json({ message: 'Introuvable' });
  res.json({ ...pub.toJSON(), canEdit: canEdit(req, pub) });
}));

/** Prévisualisation d'une publication à partir de son DOI (Crossref). */
router.post('/import/doi', requireAuth, ah(async (req, res) => {
  const doi = normalizeDoi(req.body.doi);
  const existing = await Publication.findOne({ doi });
  if (existing) return res.status(409).json({ message: 'Cette publication existe déjà', existing });
  try {
    const data = await fetchByDoi(doi);
    data.authors = await matchAuthors(data.authors);
    data.teams = await teamsFromAuthors(data.authors);
    res.json(data);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
}));

/** Liste des travaux d'un identifiant ORCID, en signalant ceux déjà présents. */
router.post('/import/orcid', requireAuth, ah(async (req, res) => {
  try {
    const works = await fetchOrcidWorks(req.body.orcid || req.user.links?.orcid || '');
    const dois = works.map((w) => w.doi).filter(Boolean);
    const existing = new Set((await Publication.find({ doi: { $in: dois } }).select('doi')).map((p) => p.doi));
    res.json(works.map((w) => ({ ...w, exists: !!(w.doi && existing.has(w.doi)) })));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
}));

/** Enregistre une sélection de travaux ORCID (enrichis via Crossref quand un DOI existe). */
router.post('/import/orcid/save', requireAuth, ah(async (req, res) => {
  const works = Array.isArray(req.body.works) ? req.body.works.slice(0, 100) : [];
  const me = { name: `${req.user.firstName} ${req.user.lastName}`, user: req.user._id };
  const created = [];
  for (const w of works) {
    if (w.doi && (await Publication.exists({ doi: w.doi }))) continue;
    let data = { ...pick(w, FIELDS), authors: [me], source: 'orcid' };
    if (w.doi) {
      try { data = { ...(await fetchByDoi(w.doi)), source: 'orcid' }; } catch { /* garder le résumé ORCID */ }
    }
    data.authors = await matchAuthors(data.authors?.length ? data.authors : [me]);
    if (!data.authors.some((a) => a.user?.toString() === req.user._id.toString())) data.authors.push(me);
    data.teams = await teamsFromAuthors(data.authors);
    data.year = data.year || new Date().getFullYear();
    data.createdBy = req.user._id;
    const pub = await Publication.create(data);
    announce(req, pub, 'orcid');
    created.push(pub);
  }
  res.status(201).json({ created: created.length });
}));

router.post('/', requireAuth, ah(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (!data.title || !data.year) return res.status(400).json({ message: 'Titre et année requis' });
  if (typeof data.authors === 'string') data.authors = data.authors.split(/,| and /).map((n) => ({ name: n.trim() })).filter((a) => a.name);
  data.authors = await matchAuthors(data.authors || []);
  if (!data.teams?.length) data.teams = await teamsFromAuthors(data.authors);
  if (data.doi) data.doi = normalizeDoi(data.doi);
  else delete data.doi;
  data.createdBy = req.user._id;
  try {
    const pub = await Publication.create(data);
    announce(req, pub, data.source || 'manual');
    res.status(201).json(pub);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'Une publication avec ce DOI existe déjà' });
    throw e;
  }
}));

router.put('/:id', requireAuth, ah(async (req, res) => {
  const pub = await Publication.findById(req.params.id);
  if (!pub) return res.status(404).json({ message: 'Introuvable' });
  if (!canEdit(req, pub)) return res.status(403).json({ message: 'Modification non autorisée' });
  const data = pick(req.body, FIELDS);
  if (data.authors) data.authors = await matchAuthors(data.authors);
  if (data.doi) data.doi = normalizeDoi(data.doi);
  if (data.doi === '') data.doi = undefined;
  Object.assign(pub, data);
  if (!pub.teams?.length) pub.teams = await teamsFromAuthors(pub.authors);
  await pub.save();
  res.json(pub);
}));

/** La direction peut masquer une publication sans la supprimer. */
router.patch('/:id/hide', requireAuth, ah(async (req, res) => {
  if (!isStaff(req.user)) return res.status(403).json({ message: 'Réservé à la direction' });
  const pub = await Publication.findByIdAndUpdate(req.params.id, { hidden: !!req.body.hidden }, { new: true });
  res.json(pub);
}));

router.delete('/:id', requireAuth, ah(async (req, res) => {
  const pub = await Publication.findById(req.params.id);
  if (!pub) return res.status(404).json({ message: 'Introuvable' });
  if (!canEdit(req, pub)) return res.status(403).json({ message: 'Suppression non autorisée' });
  await pub.deleteOne();
  res.json({ ok: true });
}));

export default router;
