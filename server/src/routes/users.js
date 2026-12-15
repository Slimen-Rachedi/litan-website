import { Router } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Publication from '../models/Publication.js';
import { ah, pick, escapeRegex } from '../utils/helpers.js';
import { requireAuth, requireStaff } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { filterProfile, cardProfile, viewerLevel } from '../utils/visibility.js';
import { buildCV } from '../utils/pdf.js';

const router = Router();

const PROFILE_FIELDS = [
  'firstName', 'lastName', 'grade', 'grade_en', 'bio', 'bio_en', 'phone', 'office',
  'researchAreas', 'links', 'education', 'experience', 'works', 'visibility', 'photo'
];

// ================= Espace personnel =================

router.get('/me/profile', requireAuth, ah(async (req, res) => {
  const user = await User.findById(req.user._id).populate('team', 'name slug');
  res.json(user);
}));

router.put('/me/profile', requireAuth, ah(async (req, res) => {
  const data = pick(req.body, PROFILE_FIELDS);
  if (typeof data.researchAreas === 'string') data.researchAreas = data.researchAreas.split(',').map((s) => s.trim()).filter(Boolean);
  const user = await User.findById(req.user._id);
  Object.assign(user, data);
  await user.save();
  res.json(await user.populate('team', 'name slug'));
}));

router.post('/me/photo', requireAuth, uploadImage.single('photo'), ah(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Aucun fichier' });
  const url = `/uploads/images/${req.file.filename}`;
  await User.updateOne({ _id: req.user._id }, { photo: url });
  res.json({ photo: url });
}));

// ================= Annuaire public =================

router.get('/', ah(async (req, res) => {
  const { team, category, memberType, q } = req.query;
  const filter = { status: 'active' };
  if (team && mongoose.isValidObjectId(team)) filter.team = team;
  if (category) filter.category = category;
  if (memberType) filter.memberType = memberType;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ firstName: rx }, { lastName: rx }, { researchAreas: rx }];
  }
  const users = await User.find(filter).populate('team', 'name slug acronym').sort({ lastName: 1 });
  const level = req.user ? 'internal' : 'public';
  res.json(users.map((u) => cardProfile(u, level)).filter(Boolean));
}));

router.get('/:id', ah(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Membre introuvable' });
  const user = await User.findOne({ _id: req.params.id, status: 'active' }).populate('team', 'name slug acronym');
  if (!user) return res.status(404).json({ message: 'Membre introuvable' });
  const profile = filterProfile(user, viewerLevel(req.user, user));
  if (!profile) return res.status(403).json({ message: 'Cette fiche est réservée aux membres du laboratoire' });
  const publications = await Publication.find({ 'authors.user': user._id, hidden: false }).sort({ year: -1 });
  const led = await Team.find({ leader: user._id, active: true }).select('name slug');
  res.json({ ...profile, publications, ledTeams: led });
}));

/** CV PDF généré à partir du profil. ?lang=fr|en&template=classic|modern */
router.get('/:id/cv', ah(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
  const user = await User.findOne({ _id: req.params.id, status: 'active' }).populate('team', 'name name_en');
  if (!user) return res.status(404).json({ message: 'Membre introuvable' });
  const profile = filterProfile(user, viewerLevel(req.user, user));
  if (!profile) return res.status(403).json({ message: 'Fiche non publique' });
  const publications = await Publication.find({ 'authors.user': user._id, hidden: false }).sort({ year: -1 });
  const lang = req.query.lang === 'en' ? 'en' : 'fr';
  const template = req.query.template === 'modern' ? 'modern' : 'classic';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="CV_${user.lastName}_${lang}.pdf"`);
  buildCV(res, profile, publications, {
    lang,
    template,
    teamName: user.team ? (lang === 'en' && user.team.name_en) || user.team.name : null
  });
}));

// ================= Administration des comptes =================
export const adminUsers = Router();
adminUsers.use(requireAuth, requireStaff);

adminUsers.get('/', ah(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const users = await User.find(filter).populate('team', 'name').sort({ createdAt: -1 });
  res.json(users);
}));

adminUsers.patch('/:id', ah(async (req, res) => {
  if (req.params.id === req.user._id.toString() && (req.body.status || req.body.role)) {
    return res.status(400).json({ message: 'Vous ne pouvez pas modifier votre propre statut ou rôle' });
  }
  const data = pick(req.body, ['status', 'role', 'memberType', 'category', 'team', 'firstName', 'lastName']);
  if (data.team === '') data.team = null;
  // Seul un administrateur peut nommer un autre administrateur
  if (data.role === 'admin' && req.user.role !== 'admin') return res.status(403).json({ message: 'Réservé à l’administrateur' });
  const user = await User.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }).populate('team', 'name');
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' });
  res.json(user);
}));

/**
 * Pré-autorise un compte @estin.dz (connexion Google immédiate sans validation)
 * ou invite un associé extérieur (lien d'activation avec mot de passe).
 */
adminUsers.post('/', ah(async (req, res) => {
  const data = pick(req.body, ['email', 'firstName', 'lastName', 'memberType', 'category', 'team', 'role']);
  if (!data.email) return res.status(400).json({ message: 'E-mail requis' });
  if (data.role === 'admin' && req.user.role !== 'admin') delete data.role;
  if (!data.team) delete data.team;
  const domain = process.env.ALLOWED_DOMAIN || 'estin.dz';
  const isSchool = data.email.toLowerCase().endsWith('@' + domain);
  if (await User.findOne({ email: data.email.toLowerCase() })) return res.status(409).json({ message: 'Un compte existe déjà avec cet e-mail' });

  const user = new User({ ...data, status: 'active', authProvider: isSchool ? 'google' : 'local' });
  let inviteLink = null;
  if (!isSchool || req.body.withPassword) {
    user.authProvider = 'local';
    user.inviteToken = crypto.randomBytes(24).toString('hex');
    user.inviteExpires = new Date(Date.now() + 14 * 24 * 3600 * 1000);
    inviteLink = `${process.env.CLIENT_URL || ''}/activation/${user.inviteToken}`;
  }
  await user.save();
  res.status(201).json({ user, inviteLink });
}));

/** Régénère un lien d'invitation (associé extérieur ayant perdu son lien / mot de passe). */
adminUsers.post('/:id/invite', ah(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' });
  user.inviteToken = crypto.randomBytes(24).toString('hex');
  user.inviteExpires = new Date(Date.now() + 14 * 24 * 3600 * 1000);
  await user.save();
  res.json({ inviteLink: `${process.env.CLIENT_URL || ''}/activation/${user.inviteToken}` });
}));

adminUsers.delete('/:id', ah(async (req, res) => {
  if (req.params.id === req.user._id.toString()) return res.status(400).json({ message: 'Impossible de supprimer votre propre compte' });
  await User.deleteOne({ _id: req.params.id });
  await Team.updateMany({ leader: req.params.id }, { leader: null });
  await Publication.updateMany({ 'authors.user': req.params.id }, { $set: { 'authors.$[a].user': null } }, { arrayFilters: [{ 'a.user': new mongoose.Types.ObjectId(req.params.id) }] });
  res.json({ ok: true });
}));

export default router;
