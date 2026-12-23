import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import Team from '../models/Team.js';
import { ah, pick } from '../utils/helpers.js';
import { signToken, setAuthCookie, COOKIE_NAME, requireAuth } from '../middleware/auth.js';
import { publish } from '../events/bus.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false });
router.use(['/google', '/login', '/activate', '/request-access'], limiter);

let googleClient;
const getGoogleClient = () => (googleClient ||= new OAuth2Client(process.env.GOOGLE_CLIENT_ID));

async function sessionPayload(user) {
  const ledTeams = await Team.find({ leader: user._id, active: true }).select('_id name slug');
  return { user: user.toJSON(), ledTeams };
}

/** Configuration publique utile au frontend. */
router.get('/config', (_req, res) => {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || null,
    allowedDomain: process.env.ALLOWED_DOMAIN || 'estin.dz'
  });
});

/**
 * Connexion Google Workspace.
 * Contrôle d'accès : seul le domaine de l'école est accepté, ET le compte doit
 * avoir été validé par la direction (ou pré-autorisé). Un étudiant @estin.dz
 * qui se connecte obtient seulement une demande d'accès « en attente ».
 */
router.post(
  '/google',
  ah(async (req, res) => {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ message: 'Jeton Google manquant' });

    const ticket = await getGoogleClient().verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    const p = ticket.getPayload();
    const domain = process.env.ALLOWED_DOMAIN || 'estin.dz';
    if (!p.email_verified || p.hd !== domain || !p.email.toLowerCase().endsWith('@' + domain)) {
      return res.status(403).json({ message: `Seuls les comptes @${domain} peuvent se connecter avec Google` });
    }

    let user = await User.findOne({ email: p.email.toLowerCase() });
    if (!user) {
      user = await User.create({
        email: p.email,
        firstName: p.given_name || '',
        lastName: p.family_name || '',
        googleId: p.sub,
        authProvider: 'google',
        status: 'pending'
      });
    }

    if (user.status === 'pending') {
      // jeton court pour compléter la demande d'accès (message, équipe souhaitée...)
      const requestToken = jwt.sign({ id: user._id.toString(), purpose: 'request' }, process.env.JWT_SECRET, { expiresIn: '1h' });
      return res.status(202).json({ status: 'pending', requestToken, user: pick(user, ['email', 'firstName', 'lastName']), alreadyRequested: !!user.requestMessage });
    }
    if (user.status !== 'active') {
      return res.status(403).json({ status: user.status, message: 'Votre accès à l’espace membres a été refusé ou désactivé.' });
    }

    if (!user.googleId) user.googleId = p.sub;
    if (!user.photo && p.picture) user.photo = p.picture;
    user.lastLogin = new Date();
    await user.save();
    publish('auth.login', { actor: user, target: { kind: 'user', id: user._id, label: user.email }, data: { method: 'google' } });
    setAuthCookie(res, signToken(user));
    res.json(await sessionPayload(user));
  })
);

/** Complète une demande d'accès (après connexion Google en attente). */
router.post(
  '/request-access',
  ah(async (req, res) => {
    const { requestToken, message, category, memberType, team, firstName, lastName } = req.body;
    let payload;
    try {
      payload = jwt.verify(requestToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: 'Demande expirée, reconnectez-vous avec Google' });
    }
    if (payload.purpose !== 'request') return res.status(400).json({ message: 'Jeton invalide' });
    const user = await User.findById(payload.id);
    if (!user || user.status !== 'pending') return res.status(400).json({ message: 'Aucune demande en attente' });

    Object.assign(user, pick({ category, memberType, firstName, lastName }, ['category', 'memberType', 'firstName', 'lastName']));
    user.requestMessage = (message || '').slice(0, 1000) || 'Demande d’accès';
    if (team) user.team = team;
    await user.save();
    publish('user.access_requested', { actor: user, target: { kind: 'user', id: user._id, label: `${user.firstName} ${user.lastName}` }, data: { message: user.requestMessage } });
    res.json({ status: 'pending', message: 'Demande envoyée. La direction du laboratoire va l’examiner.' });
  })
);

/** Connexion par e-mail / mot de passe (associés extérieurs et compte admin initial). */
router.post(
  '/login',
  ah(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+passwordHash');
    const ok = user?.passwordHash && (await bcrypt.compare(password || '', user.passwordHash));
    if (!ok) return res.status(401).json({ message: 'Identifiants incorrects' });
    if (user.status !== 'active') return res.status(403).json({ message: 'Compte non actif' });
    user.lastLogin = new Date();
    await user.save();
    publish('auth.login', { actor: user, target: { kind: 'user', id: user._id, label: user.email }, data: { method: 'password' } });
    setAuthCookie(res, signToken(user));
    res.json(await sessionPayload(user));
  })
);

/** Informations d'une invitation (affichage de la page d'activation). */
router.get(
  '/invite/:token',
  ah(async (req, res) => {
    const user = await User.findOne({ inviteToken: req.params.token, inviteExpires: { $gt: new Date() } });
    if (!user) return res.status(404).json({ message: 'Invitation invalide ou expirée' });
    res.json({ email: user.email, firstName: user.firstName, lastName: user.lastName });
  })
);

/** Activation d'un compte invité : choix du mot de passe. */
router.post(
  '/activate',
  ah(async (req, res) => {
    const { token, password } = req.body;
    if (!password || password.length < 10) return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 10 caractères' });
    const user = await User.findOne({ inviteToken: token, inviteExpires: { $gt: new Date() } });
    if (!user) return res.status(404).json({ message: 'Invitation invalide ou expirée' });
    user.passwordHash = await bcrypt.hash(password, 12);
    user.inviteToken = undefined;
    user.inviteExpires = undefined;
    user.authProvider = 'local';
    user.status = 'active';
    user.lastLogin = new Date();
    await user.save();
    publish('user.activated', { actor: user, target: { kind: 'user', id: user._id, label: user.email } });
    setAuthCookie(res, signToken(user));
    res.json(await sessionPayload(user));
  })
);

router.post(
  '/change-password',
  requireAuth,
  ah(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (user.passwordHash && !(await bcrypt.compare(currentPassword || '', user.passwordHash))) {
      return res.status(401).json({ message: 'Mot de passe actuel incorrect' });
    }
    if (!newPassword || newPassword.length < 10) return res.status(400).json({ message: 'Au moins 10 caractères' });
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.json({ ok: true });
  })
);

router.get(
  '/me',
  ah(async (req, res) => {
    if (!req.user) return res.json({ user: null, ledTeams: [] });
    res.json(await sessionPayload(req.user));
  })
);

router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

export default router;
