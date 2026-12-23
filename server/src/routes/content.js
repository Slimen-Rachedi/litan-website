/**
 * Routes CRUD génériques pour les contenus éditoriaux.
 * Règle commune : la direction peut tout gérer ; un responsable d'équipe ne gère
 * que les contenus rattachés à son équipe.
 */
import { Router } from 'express';
import mongoose from 'mongoose';
import { News, Event, Project, Equipment, Link } from '../models/Content.js';
import { ah, pick } from '../utils/helpers.js';
import { requireAuth, requireStaff, requireEditor, canManageTeam, isStaff } from '../middleware/auth.js';
import { publish } from '../events/bus.js';

function crud(Model, { entity, fields, populate = '', sort = { createdAt: -1 }, publicFilter = () => ({}), queryFilter = () => ({}), staffOnly = false, transform = (d) => d }) {
  const r = Router();

  const label = (d) => d.title || d.name || String(d._id);
  const emit = (req, action, d) =>
    publish(`${entity}.${action}`, {
      actor: req.user,
      target: { kind: entity, id: d._id, label: label(d) },
      data: { team: d.team ? String(d.team._id || d.team) : null, start: d.start, published: d.published }
    });

  const canWrite = (req, teamId) => (staffOnly ? isStaff(req.user) : canManageTeam(req, teamId));

  r.get('/', ah(async (req, res) => {
    const filter = { ...publicFilter(req), ...queryFilter(req.query) };
    if (req.query.team && mongoose.isValidObjectId(req.query.team)) filter.team = req.query.team;
    if (req.query.q) filter.$text = { $search: req.query.q };
    // Vue de gestion : ce que l'utilisateur peut modifier
    if (req.query.manage && req.user) {
      delete filter.published;
      if (!isStaff(req.user)) filter.team = { $in: req.ledTeams || [] };
    }
    const limit = Math.min(Number(req.query.limit) || 100, 200);
    const items = await Model.find(filter).populate(populate).sort(sort).limit(limit);
    res.json(items.map((d) => transform(d.toJSON(), req)));
  }));

  r.get('/:id', ah(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Introuvable' });
    const doc = await Model.findOne({ _id: req.params.id, ...publicFilter(req) }).populate(populate);
    if (!doc) return res.status(404).json({ message: 'Introuvable' });
    res.json({ ...transform(doc.toJSON(), req), canEdit: !!req.user && canWrite(req, doc.team) });
  }));

  r.post('/', requireAuth, staffOnly ? requireStaff : requireEditor, ah(async (req, res) => {
    const data = pick(req.body, fields);
    if (data.team === '') data.team = null;
    if (!canWrite(req, data.team)) return res.status(403).json({ message: 'Choisissez une équipe dont vous êtes responsable' });
    if (Model.schema.path('author')) data.author = req.user._id;
    const doc = await Model.create(data);
    emit(req, 'created', doc);
    res.status(201).json(doc);
  }));

  r.put('/:id', requireAuth, ah(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Introuvable' });
    const data = pick(req.body, fields);
    if (data.team === '') data.team = null;
    if (!canWrite(req, doc.team) || (data.team !== undefined && !canWrite(req, data.team))) {
      return res.status(403).json({ message: 'Modification non autorisée' });
    }
    Object.assign(doc, data);
    await doc.save();
    emit(req, 'updated', doc);
    res.json(doc);
  }));

  r.delete('/:id', requireAuth, ah(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Introuvable' });
    if (!canWrite(req, doc.team)) return res.status(403).json({ message: 'Suppression non autorisée' });
    await doc.deleteOne();
    emit(req, 'deleted', doc);
    res.json({ ok: true });
  }));

  return r;
}

export const newsRouter = crud(News, {
  entity: 'news',
  fields: ['title', 'title_en', 'summary', 'summary_en', 'content', 'content_en', 'image', 'team', 'published', 'date'],
  populate: [{ path: 'team', select: 'name slug' }, { path: 'author', select: 'firstName lastName' }],
  sort: { date: -1 },
  publicFilter: () => ({ published: true })
});

export const eventsRouter = crud(Event, {
  entity: 'event',
  fields: ['title', 'title_en', 'type', 'start', 'end', 'location', 'speaker', 'description', 'description_en', 'team'],
  populate: { path: 'team', select: 'name slug' },
  sort: { start: 1 },
  queryFilter: (q) => {
    const f = {};
    if (q.type) f.type = q.type;
    if (q.upcoming) f.start = { $gte: new Date(new Date().setHours(0, 0, 0, 0)) };
    if (q.from || q.to) {
      f.start = {};
      if (q.from) f.start.$gte = new Date(q.from);
      if (q.to) f.start.$lte = new Date(q.to);
    }
    return f;
  }
});

export const projectsRouter = crud(Project, {
  entity: 'project',
  fields: ['title', 'title_en', 'acronym', 'summary', 'summary_en', 'description', 'description_en', 'team', 'members', 'partners', 'funding', 'startDate', 'endDate', 'status', 'image', 'url'],
  populate: [{ path: 'team', select: 'name slug' }, { path: 'members', select: 'firstName lastName photo' }],
  sort: { startDate: -1 },
  queryFilter: (q) => (q.status ? { status: q.status } : {})
});

/**
 * Équipements : le lien de réservation n'est transmis qu'aux membres connectés
 * (permanents et associés). Les visiteurs ne voient jamais le bouton « Réserver ».
 */
export const equipmentRouter = crud(Equipment, {
  entity: 'equipment',
  fields: ['name', 'name_en', 'category', 'description', 'description_en', 'specs', 'photos', 'team', 'location', 'quantity', 'reservable', 'reservationUrl'],
  populate: { path: 'team', select: 'name slug' },
  sort: { name: 1 },
  queryFilter: (q) => (q.category ? { category: q.category } : {}),
  transform: (d, req) => {
    const member = req.user && ['permanent', 'associate'].includes(req.user.memberType);
    const base = process.env.RESERVATION_BASE_URL;
    d.reserveUrl = member && d.reservable ? d.reservationUrl || (base ? `${base.replace(/\/$/, '')}/${d._id}` : null) : null;
    if (!member) delete d.reservationUrl;
    return d;
  }
});

export const linksRouter = crud(Link, {
  entity: 'link',
  fields: ['title', 'title_en', 'url', 'description', 'description_en', 'category', 'visibility', 'order'],
  sort: { category: 1, order: 1, title: 1 },
  staffOnly: true,
  // les liens « internes » ne sont visibles que par les membres connectés
  publicFilter: (req) => (req.user ? {} : { visibility: 'public' })
});

