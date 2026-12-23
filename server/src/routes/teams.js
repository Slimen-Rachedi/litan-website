import { Router } from 'express';
import mongoose from 'mongoose';
import Team from '../models/Team.js';
import User from '../models/User.js';
import Publication from '../models/Publication.js';
import { News, Event, Project, Equipment } from '../models/Content.js';
import { Offer } from '../models/Offer.js';
import { ah, pick, slugify } from '../utils/helpers.js';
import { requireAuth, requireStaff, canManageTeam, isStaff } from '../middleware/auth.js';
import { cardProfile } from '../utils/visibility.js';
import { publish } from '../events/bus.js';

const router = Router();

router.get('/', ah(async (req, res) => {
  const filter = req.query.all && isStaff(req.user) ? {} : { active: true };
  const teams = await Team.find(filter).populate('leader', 'firstName lastName photo').sort({ order: 1, name: 1 }).lean();
  const counts = await User.aggregate([{ $match: { status: 'active', team: { $ne: null } } }, { $group: { _id: '$team', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [c._id.toString(), c.n]));
  res.json(teams.map((t) => ({ ...t, memberCount: map[t._id.toString()] || 0 })));
}));

router.get('/:slug', ah(async (req, res) => {
  const q = mongoose.isValidObjectId(req.params.slug) ? { _id: req.params.slug } : { slug: req.params.slug };
  const team = await Team.findOne(q).populate('leader', 'firstName lastName photo grade').populate('mergedInto', 'name slug');
  if (!team || (!team.active && !isStaff(req.user))) {
    if (team?.mergedInto) return res.status(301).json({ redirect: team.mergedInto.slug, message: 'Équipe fusionnée' });
    return res.status(404).json({ message: 'Équipe introuvable' });
  }
  const level = req.user ? 'internal' : 'public';
  const [members, publications, projects, news] = await Promise.all([
    User.find({ team: team._id, status: 'active' }).sort({ lastName: 1 }),
    Publication.find({ teams: team._id, hidden: false }).sort({ year: -1 }).limit(50),
    Project.find({ team: team._id }).sort({ startDate: -1 }),
    News.find({ team: team._id, published: true }).sort({ date: -1 }).limit(6)
  ]);
  res.json({
    ...team.toJSON(),
    members: members.map((m) => cardProfile(m, level)).filter(Boolean),
    publications,
    projects,
    news,
    canEdit: !!req.user && canManageTeam(req, team._id)
  });
}));

// Création : réservée à l'administration (administrateur / directeur)
router.post('/', requireAuth, requireStaff, ah(async (req, res) => {
  const data = pick(req.body, ['name', 'name_en', 'acronym', 'summary', 'summary_en', 'axes', 'axes_en', 'image', 'leader', 'order']);
  if (!data.name) return res.status(400).json({ message: 'Nom requis' });
  data.slug = slugify(req.body.slug || data.acronym || data.name);
  if (!data.leader) data.leader = null;
  const team = await Team.create(data);
  if (team.leader) await User.updateOne({ _id: team.leader }, { team: team._id });
  publish('team.created', { actor: req.user, target: { kind: 'team', id: team._id, label: team.name } });
  if (team.leader) publish('team.leader_assigned', { actor: req.user, target: { kind: 'team', id: team._id, label: team.name }, data: { leader: String(team.leader) } });
  res.status(201).json(team);
}));

// Mise à jour : le responsable modifie le contenu, la direction peut aussi renommer / changer de responsable
router.put('/:id', requireAuth, ah(async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) return res.status(404).json({ message: 'Équipe introuvable' });
  if (!canManageTeam(req, team._id)) return res.status(403).json({ message: 'Vous ne gérez pas cette équipe' });

  const editable = ['summary', 'summary_en', 'axes', 'axes_en', 'image', 'name_en'];
  const staffOnly = ['name', 'acronym', 'slug', 'leader', 'active', 'order'];
  const data = pick(req.body, isStaff(req.user) ? [...editable, ...staffOnly] : editable);
  if (data.slug) data.slug = slugify(data.slug);
  else delete data.slug;
  if (data.leader === '') data.leader = null;
  const previousLeader = team.leader ? String(team.leader) : null;
  Object.assign(team, data);
  await team.save();
  const tgt = { kind: 'team', id: team._id, label: team.name };
  publish('team.updated', { actor: req.user, target: tgt, data: { fields: Object.keys(data) } });
  if (team.leader && String(team.leader) !== previousLeader) publish('team.leader_assigned', { actor: req.user, target: tgt, data: { leader: String(team.leader) } });
  if (team.leader) await User.updateOne({ _id: team.leader, team: null }, { team: team._id });
  res.json(team);
}));

/** Le responsable ajoute/retire des membres de son équipe. */
router.put('/:id/members', requireAuth, ah(async (req, res) => {
  if (!canManageTeam(req, req.params.id)) return res.status(403).json({ message: 'Vous ne gérez pas cette équipe' });
  const { add = [], remove = [] } = req.body;
  if (add.length) await User.updateMany({ _id: { $in: add } }, { team: req.params.id });
  if (remove.length) await User.updateMany({ _id: { $in: remove }, team: req.params.id }, { team: null });
  res.json({ ok: true });
}));

/**
 * Fusion : tout le contenu de l'équipe source est rattaché à l'équipe cible,
 * puis la source est archivée (son ancienne URL redirige vers la cible).
 */
router.post('/:id/merge', requireAuth, requireStaff, ah(async (req, res) => {
  const { targetId } = req.body;
  if (!targetId || targetId === req.params.id) return res.status(400).json({ message: 'Équipe cible invalide' });
  const [source, target] = await Promise.all([Team.findById(req.params.id), Team.findById(targetId)]);
  if (!source || !target) return res.status(404).json({ message: 'Équipe introuvable' });

  const s = source._id, t = target._id;
  await Promise.all([
    User.updateMany({ team: s }, { team: t }),
    News.updateMany({ team: s }, { team: t }),
    Event.updateMany({ team: s }, { team: t }),
    Project.updateMany({ team: s }, { team: t }),
    Equipment.updateMany({ team: s }, { team: t }),
    Offer.updateMany({ team: s }, { team: t })
  ]);
  // publications : remplacer s par t sans créer de doublon
  await Publication.updateMany({ teams: s }, { $addToSet: { teams: t } });
  await Publication.updateMany({ teams: s }, { $pull: { teams: s } });

  target.axes = [...new Set([...(target.axes || []), ...(source.axes || [])])];
  await target.save();
  source.active = false;
  source.mergedInto = t;
  await source.save();
  publish('team.merged', { actor: req.user, target: { kind: 'team', id: source._id, label: source.name }, data: { targetId: String(t), targetName: target.name, targetSlug: target.slug } });
  res.json({ ok: true, target });
}));

router.delete('/:id', requireAuth, requireStaff, ah(async (req, res) => {
  const members = await User.countDocuments({ team: req.params.id });
  if (members > 0) {
    await Team.updateOne({ _id: req.params.id }, { active: false });
    return res.json({ ok: true, archived: true, message: 'L’équipe contient des membres : elle a été archivée' });
  }
  await Team.deleteOne({ _id: req.params.id });
  await Publication.updateMany({}, { $pull: { teams: new mongoose.Types.ObjectId(req.params.id) } });
  res.json({ ok: true });
}));

export default router;
