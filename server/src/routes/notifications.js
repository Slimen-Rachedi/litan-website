import { Router } from 'express';
import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import EventLog from '../models/EventLog.js';
import { EVENT_CATALOG } from '../events/bus.js';
import { mailEnabled } from '../notifications/mailer.js';
import { ah } from '../utils/helpers.js';
import { requireAuth, requireStaff } from '../middleware/auth.js';

// ---------- Notifications de l'utilisateur connecté ----------
const router = Router();
router.use(requireAuth);

router.get('/', ah(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.unread) filter.read = false;
  const limit = Math.min(Number(req.query.limit) || 30, 100);
  const [items, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(limit),
    Notification.countDocuments({ user: req.user._id, read: false })
  ]);
  res.json({ items, unread, emailEnabled: mailEnabled() });
}));

router.get('/count', ah(async (req, res) => {
  res.json({ unread: await Notification.countDocuments({ user: req.user._id, read: false }) });
}));

router.patch('/:id/read', ah(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: req.body.read !== false }, { new: true });
  if (!n) return res.status(404).json({ message: 'Notification introuvable' });
  res.json(n);
}));

router.post('/read-all', ah(async (req, res) => {
  const r = await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ updated: r.modifiedCount });
}));

router.delete('/:id', ah(async (req, res) => {
  await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ ok: true });
}));

export default router;

// ---------- Journal des événements (direction) ----------
export const eventsLog = Router();
eventsLog.use(requireAuth, requireStaff);

eventsLog.get('/catalog', (_req, res) => res.json(EVENT_CATALOG));

eventsLog.get('/', ah(async (req, res) => {
  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  if (req.query.category) {
    filter.type = { $in: Object.entries(EVENT_CATALOG).filter(([, v]) => v.category === req.query.category).map(([k]) => k) };
  }
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const [items, total] = await Promise.all([
    EventLog.find(filter).sort({ createdAt: -1 }).limit(limit),
    EventLog.countDocuments(filter)
  ]);
  res.json({
    total,
    items: items.map((e) => ({ ...e.toJSON(), label: EVENT_CATALOG[e.type]?.label || e.type, category: EVENT_CATALOG[e.type]?.category || 'autre' }))
  });
}));
