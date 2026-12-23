import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Publication from '../models/Publication.js';
import { News, Event, Project, Equipment, Settings, ContactMessage } from '../models/Content.js';
import { Offer } from '../models/Offer.js';
import { ah, pick, escapeRegex } from '../utils/helpers.js';
import { requireAuth, requireStaff, requireEditor } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { cardProfile } from '../utils/visibility.js';
import { buildAnnualReport } from '../utils/pdf.js';
import { publish } from '../events/bus.js';

const router = Router();

const getSettings = async () => (await Settings.findOne({ key: 'main' })) || Settings.create({ key: 'main' });

// ---------- Réglages / présentation du laboratoire ----------
router.get('/settings', ah(async (_req, res) => res.json(await getSettings())));

router.put('/settings', requireAuth, requireStaff, ah(async (req, res) => {
  const s = await getSettings();
  publish('settings.updated', { actor: req.user, target: { kind: 'settings', id: 'main', label: 'Réglages du site' } });
  Object.assign(s, pick(req.body, ['labName', 'labName_en', 'acronym', 'tagline', 'tagline_en', 'about', 'about_en', 'mission', 'mission_en', 'directorName', 'address', 'email', 'phone', 'mapEmbedUrl', 'social']));
  await s.save();
  res.json(s);
}));

// ---------- Page d'accueil (un seul appel) ----------
router.get('/home', ah(async (_req, res) => {
  const [settings, news, publications, events, stats] = await Promise.all([
    getSettings(),
    News.find({ published: true }).populate('team', 'name slug').sort({ date: -1 }).limit(3),
    Publication.find({ hidden: false }).populate('teams', 'name slug').sort({ year: -1, createdAt: -1 }).limit(5),
    Event.find({ start: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } }).sort({ start: 1 }).limit(3),
    publicStats()
  ]);
  res.json({ settings, news, publications, events, stats });
}));

async function publicStats() {
  const [members, teams, publications, projects, equipment] = await Promise.all([
    User.countDocuments({ status: 'active' }),
    Team.countDocuments({ active: true }),
    Publication.countDocuments({ hidden: false }),
    Project.countDocuments({}),
    Equipment.countDocuments({})
  ]);
  return { members, teams, publications, projects, equipment };
}

// ---------- Contact ----------
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5 });
router.post('/contact', contactLimiter, ah(async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Champs requis manquants' });
  const msg = await ContactMessage.create({ name, email, subject, message: message.slice(0, 5000) });
  publish('contact.received', { target: { kind: 'contact', id: msg._id, label: subject || name }, data: { name, subject } });
  res.status(201).json({ ok: true });
}));
router.get('/contact', requireAuth, requireStaff, ah(async (_req, res) => res.json(await ContactMessage.find().sort({ createdAt: -1 }))));
router.patch('/contact/:id', requireAuth, requireStaff, ah(async (req, res) => res.json(await ContactMessage.findByIdAndUpdate(req.params.id, { read: !!req.body.read }, { new: true }))));
router.delete('/contact/:id', requireAuth, requireStaff, ah(async (req, res) => { await ContactMessage.deleteOne({ _id: req.params.id }); res.json({ ok: true }); }));

// ---------- Recherche sur tout le site ----------
router.get('/search', ah(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json({ q, results: {} });
  const rx = new RegExp(escapeRegex(q), 'i');
  const level = req.user ? 'internal' : 'public';
  const [teams, users, publications, news, events, projects, equipment, offers] = await Promise.all([
    Team.find({ active: true, $or: [{ name: rx }, { acronym: rx }, { summary: rx }, { axes: rx }] }).limit(10),
    User.find({ status: 'active', $or: [{ firstName: rx }, { lastName: rx }, { researchAreas: rx }] }).populate('team', 'name acronym slug').limit(10),
    Publication.find({ hidden: false, $or: [{ title: rx }, { 'authors.name': rx }, { venue: rx }, { keywords: rx }] }).sort({ year: -1 }).limit(15),
    News.find({ published: true, $or: [{ title: rx }, { summary: rx }, { content: rx }] }).sort({ date: -1 }).limit(10),
    Event.find({ $or: [{ title: rx }, { description: rx }, { speaker: rx }] }).sort({ start: -1 }).limit(10),
    Project.find({ $or: [{ title: rx }, { acronym: rx }, { summary: rx }] }).limit(10),
    Equipment.find({ $or: [{ name: rx }, { description: rx }] }).limit(10),
    Offer.find({ status: 'approved', deadline: { $gte: new Date() }, $or: [{ title: rx }, { description: rx }] }).limit(10)
  ]);
  res.json({
    q,
    results: {
      teams, publications, news, events, projects, equipment, offers,
      members: users.map((u) => cardProfile(u, level)).filter(Boolean)
    }
  });
}));

// ---------- Téléversement d'image (actualités, équipements, équipes...) ----------
router.post('/upload/image', requireAuth, requireEditor, uploadImage.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Aucun fichier' });
  res.status(201).json({ url: `/uploads/images/${req.file.filename}` });
});

// ---------- Tableau de bord de la direction ----------
router.get('/stats', requireAuth, requireStaff, ah(async (_req, res) => {
  const [base, byYear, byTeam, byType, byCategory, pendingUsers, pendingOffers, unreadMessages, teams] = await Promise.all([
    publicStats(),
    Publication.aggregate([{ $match: { hidden: false } }, { $group: { _id: '$year', n: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Publication.aggregate([{ $match: { hidden: false } }, { $unwind: '$teams' }, { $group: { _id: '$teams', n: { $sum: 1 } } }]),
    Publication.aggregate([{ $match: { hidden: false } }, { $group: { _id: '$type', n: { $sum: 1 } } }]),
    User.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
    User.countDocuments({ status: 'pending' }),
    Offer.countDocuments({ status: 'pending' }),
    ContactMessage.countDocuments({ read: false }),
    Team.find({ active: true }).select('name acronym')
  ]);
  const teamName = Object.fromEntries(teams.map((t) => [t._id.toString(), t.acronym || t.name]));
  const memberTypes = await User.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$memberType', n: { $sum: 1 } } }]);
  res.json({
    ...base,
    pendingUsers, pendingOffers, unreadMessages,
    publicationsByYear: byYear.map((x) => ({ label: String(x._id), value: x.n })),
    publicationsByTeam: byTeam.filter((x) => teamName[x._id]).map((x) => ({ label: teamName[x._id], value: x.n })),
    publicationsByType: byType.map((x) => ({ label: x._id, value: x.n })),
    membersByCategory: byCategory.map((x) => ({ label: x._id, value: x.n })),
    membersByType: memberTypes.map((x) => ({ label: x._id, value: x.n }))
  });
}));

// ---------- Rapport d'activité annuel (PDF) ----------
router.get('/report/:year', requireAuth, requireStaff, ah(async (req, res) => {
  const year = Number(req.params.year) || new Date().getFullYear();
  const from = new Date(year, 0, 1), to = new Date(year + 1, 0, 1);
  const [settings, publications, events, projects, newMembers, teamsRaw, counts, permanents, associates, projectsOngoing] = await Promise.all([
    getSettings(),
    Publication.find({ year, hidden: false }).sort({ type: 1, title: 1 }),
    Event.find({ start: { $gte: from, $lt: to } }).sort({ start: 1 }),
    Project.find({ $or: [{ startDate: { $lt: to }, endDate: { $gte: from } }, { startDate: { $lt: to }, endDate: null }, { status: 'ongoing' }] }),
    User.find({ status: 'active', role: { $ne: 'admin' }, createdAt: { $gte: from, $lt: to } }),
    Team.find({ active: true }).lean(),
    User.aggregate([{ $match: { status: 'active', team: { $ne: null } } }, { $group: { _id: '$team', n: { $sum: 1 } } }]),
    User.countDocuments({ status: 'active', role: { $ne: 'admin' }, memberType: 'permanent' }),
    User.countDocuments({ status: 'active', role: { $ne: 'admin' }, memberType: 'associate' }),
    Project.countDocuments({ status: 'ongoing' })
  ]);
  const cmap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.n]));
  const teams = teamsRaw.map((t) => ({ ...t, memberCount: cmap[t._id.toString()] || 0 }));
  res.setHeader('Content-Type', 'application/pdf');
  publish('document.generated', { actor: req.user, target: { kind: 'report', id: String(year), label: `Rapport d’activité ${year}` }, data: { document: 'annual-report', year } });
  res.setHeader('Content-Disposition', `inline; filename="rapport-activite-LITAN-${year}.pdf"`);
  buildAnnualReport(res, {
    year, settings, teams, publications, events, projects, newMembers,
    stats: { members: permanents + associates, permanents, associates, teams: teams.length, projectsOngoing }
  });
}));

export default router;
