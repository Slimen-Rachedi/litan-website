import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Team from '../models/Team.js';

export const COOKIE_NAME = 'litan_token';

export function signToken(user) {
  return jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 3600 * 1000
  });
}

/** Attache req.user si un jeton valide est présent et que le compte est actif. N'échoue jamais. */
export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization;
    const token = req.cookies?.[COOKIE_NAME] || (header?.startsWith('Bearer ') ? header.slice(7) : null);
    if (token) {
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (user && user.status === 'active') {
        req.user = user;
        req.ledTeams = (await Team.find({ leader: user._id }).select('_id')).map((t) => t._id.toString());
      }
    }
  } catch {
    /* jeton invalide : visiteur anonyme */
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Authentification requise' });
  next();
}

export const isStaff = (user) => !!user && ['director', 'admin'].includes(user.role);

/** Directeur ou administrateur. */
export function requireStaff(req, res, next) {
  if (!isStaff(req.user)) return res.status(403).json({ message: 'Accès réservé à la direction' });
  next();
}

/** Peut gérer le contenu d'une équipe : direction/admin ou responsable de cette équipe. */
export function canManageTeam(req, teamId) {
  if (isStaff(req.user)) return true;
  if (!teamId) return false;
  return (req.ledTeams || []).includes(teamId.toString());
}

/** Responsable d'au moins une équipe, ou direction. */
export function requireEditor(req, res, next) {
  if (isStaff(req.user) || (req.ledTeams || []).length > 0) return next();
  return res.status(403).json({ message: 'Accès réservé aux responsables d’équipe et à la direction' });
}
