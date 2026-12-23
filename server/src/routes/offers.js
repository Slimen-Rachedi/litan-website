import { Router } from 'express';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import rateLimit from 'express-rate-limit';
import { Offer, Application } from '../models/Offer.js';
import { ah, pick } from '../utils/helpers.js';
import { requireAuth, requireEditor, canManageTeam, isStaff } from '../middleware/auth.js';
import { uploadCV, APPLICATIONS_DIR } from '../middleware/upload.js';
import { publish } from '../events/bus.js';

const offerTarget = (o) => ({ kind: 'offer', id: o._id, label: o.title });

const router = Router();
const FIELDS = ['type', 'title', 'title_en', 'description', 'description_en', 'requirements', 'supervisor', 'coSupervisors', 'contactEmail', 'team', 'duration', 'deadline', 'allowApplications'];
const POP = [{ path: 'supervisor', select: 'firstName lastName email photo' }, { path: 'team', select: 'name slug' }];
const today = () => new Date(new Date().setHours(0, 0, 0, 0));

const isOwner = (req, o) => req.user && [o.createdBy?.toString(), (o.supervisor?._id || o.supervisor)?.toString()].includes(req.user._id.toString());
const isPublic = (o) => o.status === 'approved' && new Date(o.deadline) >= today();

/** Tâche planifiée : une offre approuvée dont l'échéance est passée devient « expirée ». */
export async function expireOffers() {
  const due = await Offer.find({ status: 'approved', deadline: { $lt: today() } }).select('title team');
  if (!due.length) return;
  await Offer.updateMany({ _id: { $in: due.map((o) => o._id) } }, { status: 'expired' });
  due.forEach((o) => publish('offer.expired', { target: offerTarget(o), data: { team: String(o.team) } }));
  console.log(`[offres] ${due.length} offre(s) expirée(s)`);
}

function publicView(o) {
  const d = o.toJSON();
  d.contactEmail = d.contactEmail || d.supervisor?.email;
  return d;
}

// ---------- Public ----------
router.get('/', ah(async (req, res) => {
  const f = { status: 'approved', deadline: { $gte: today() } };
  if (req.query.type) f.type = req.query.type;
  if (req.query.team && mongoose.isValidObjectId(req.query.team)) f.team = req.query.team;
  const offers = await Offer.find(f).populate(POP).sort({ deadline: 1 });
  res.json(offers.map(publicView));
}));

// ---------- Membre : mes offres ----------
router.get('/mine', requireAuth, ah(async (req, res) => {
  const offers = await Offer.find({ $or: [{ createdBy: req.user._id }, { supervisor: req.user._id }] }).populate(POP).sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([{ $match: { offer: { $in: offers.map((o) => o._id) } } }, { $group: { _id: '$offer', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [c._id.toString(), c.n]));
  res.json(offers.map((o) => ({ ...o, applications: map[o._id.toString()] || 0 })));
}));

// ---------- Responsable / direction : offres à valider ----------
router.get('/review', requireAuth, requireEditor, ah(async (req, res) => {
  const f = { status: req.query.status || 'pending' };
  if (!isStaff(req.user)) f.team = { $in: req.ledTeams };
  res.json(await Offer.find(f).populate(POP).populate('createdBy', 'firstName lastName').sort({ createdAt: -1 }));
}));

router.get('/:id', ah(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Offre introuvable' });
  const o = await Offer.findById(req.params.id).populate(POP);
  if (!o) return res.status(404).json({ message: 'Offre introuvable' });
  const privileged = isOwner(req, o) || (req.user && canManageTeam(req, o.team?._id));
  if (!isPublic(o) && !privileged) return res.status(404).json({ message: 'Offre introuvable ou expirée' });
  res.json({ ...publicView(o), canEdit: !!privileged, canReview: !!req.user && canManageTeam(req, o.team?._id) });
}));

router.post('/', requireAuth, ah(async (req, res) => {
  const data = pick(req.body, FIELDS);
  data.supervisor = data.supervisor || req.user._id;
  data.createdBy = req.user._id;
  // Si l'auteur peut lui-même valider pour cette équipe, l'offre est publiée directement
  if (canManageTeam(req, data.team)) {
    data.status = 'approved';
    data.reviewedBy = req.user._id;
  }
  const offer = await Offer.create(data);
  publish(offer.status === 'approved' ? 'offer.approved' : 'offer.submitted', { actor: req.user, target: offerTarget(offer), data: { team: String(offer.team), type: offer.type, auto: offer.status === 'approved' } });
  res.status(201).json(offer);
}));

router.put('/:id', requireAuth, ah(async (req, res) => {
  const o = await Offer.findById(req.params.id);
  if (!o) return res.status(404).json({ message: 'Offre introuvable' });
  const reviewer = canManageTeam(req, o.team);
  if (!isOwner(req, o) && !reviewer) return res.status(403).json({ message: 'Modification non autorisée' });
  Object.assign(o, pick(req.body, FIELDS));
  // Une modification par l'encadrant repasse en validation
  const wasStatus = o.status;
  if (!reviewer || !canManageTeam(req, o.team)) o.status = 'pending';
  else if (o.status === 'expired' && new Date(o.deadline) >= today()) o.status = 'approved';
  await o.save();
  if (o.status === 'pending' && wasStatus !== 'pending') publish('offer.submitted', { actor: req.user, target: offerTarget(o), data: { team: String(o.team), resubmitted: true } });
  res.json(o);
}));

router.patch('/:id/review', requireAuth, ah(async (req, res) => {
  const o = await Offer.findById(req.params.id);
  if (!o) return res.status(404).json({ message: 'Offre introuvable' });
  if (!canManageTeam(req, o.team)) return res.status(403).json({ message: 'Seul le responsable de l’équipe ou le directeur peut valider' });
  if (!['approved', 'rejected'].includes(req.body.status)) return res.status(400).json({ message: 'Statut invalide' });
  o.status = req.body.status;
  o.reviewNote = req.body.note;
  o.reviewedBy = req.user._id;
  await o.save();
  publish(o.status === 'approved' ? 'offer.approved' : 'offer.rejected', { actor: req.user, target: offerTarget(o), data: { team: String(o.team), note: o.reviewNote } });
  res.json(o);
}));

router.delete('/:id', requireAuth, ah(async (req, res) => {
  const o = await Offer.findById(req.params.id);
  if (!o) return res.status(404).json({ message: 'Offre introuvable' });
  if (!isOwner(req, o) && !canManageTeam(req, o.team)) return res.status(403).json({ message: 'Suppression non autorisée' });
  const apps = await Application.find({ offer: o._id });
  apps.forEach((a) => a.cvFile && fs.rm(path.join(APPLICATIONS_DIR, a.cvFile), { force: true }, () => {}));
  await Application.deleteMany({ offer: o._id });
  await o.deleteOne();
  res.json({ ok: true });
}));

// ---------- Candidatures ----------
const applyLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10 });

router.post('/:id/apply', applyLimiter, uploadCV.single('cv'), ah(async (req, res) => {
  const o = await Offer.findById(req.params.id);
  if (!o || !isPublic(o) || !o.allowApplications) return res.status(400).json({ message: 'Cette offre n’accepte pas de candidature' });
  const { name, email, message } = req.body;
  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Nom et e-mail valides requis' });
  await Application.create({ offer: o._id, name, email, message: (message || '').slice(0, 3000), cvFile: req.file?.filename });
  publish('application.received', { target: offerTarget(o), data: { offer: String(o._id), offerTitle: o.title, name, withCv: !!req.file } });
  res.status(201).json({ ok: true, message: 'Candidature envoyée. L’encadrant vous contactera par e-mail.' });
}));

async function loadAppAccess(req, offerId) {
  const o = await Offer.findById(offerId);
  if (!o) return null;
  return isOwner(req, o) || canManageTeam(req, o.team) ? o : null;
}

router.get('/:id/applications', requireAuth, ah(async (req, res) => {
  if (!(await loadAppAccess(req, req.params.id))) return res.status(403).json({ message: 'Accès refusé' });
  res.json(await Application.find({ offer: req.params.id }).sort({ createdAt: -1 }));
}));

router.patch('/applications/:appId', requireAuth, ah(async (req, res) => {
  const a = await Application.findById(req.params.appId);
  if (!a || !(await loadAppAccess(req, a.offer))) return res.status(403).json({ message: 'Accès refusé' });
  if (req.body.status) a.status = req.body.status;
  await a.save();
  res.json(a);
}));

/** Les CV des candidats ne sont jamais publics : téléchargement authentifié uniquement. */
router.get('/applications/:appId/cv', requireAuth, ah(async (req, res) => {
  const a = await Application.findById(req.params.appId);
  if (!a || !a.cvFile || !(await loadAppAccess(req, a.offer))) return res.status(404).end();
  if (a.status === 'new') { a.status = 'seen'; await a.save(); }
  res.download(path.join(APPLICATIONS_DIR, path.basename(a.cvFile)), `CV_${a.name.replace(/\W+/g, '_')}.pdf`);
}));

export default router;
