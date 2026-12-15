/**
 * Filtrage du profil selon le niveau de l'observateur.
 *  level = 'public'   -> visiteur anonyme
 *  level = 'internal' -> membre connecté
 *  level = 'private'  -> la personne elle-même ou la direction (tout est visible)
 */
const ORDER = { public: 0, internal: 1, private: 2 };

export function viewerLevel(viewer, profileOwner) {
  if (!viewer) return 'public';
  if (viewer._id.toString() === profileOwner._id.toString()) return 'private';
  if (['director', 'admin'].includes(viewer.role)) return 'private';
  return 'internal';
}

const allowed = (fieldVisibility, level) => ORDER[fieldVisibility || 'public'] <= ORDER[level];

const FIELD_MAP = {
  email: ['email'],
  phone: ['phone'],
  office: ['office'],
  bio: ['bio', 'bio_en'],
  photo: ['photo'],
  researchAreas: ['researchAreas'],
  links: ['links'],
  education: ['education'],
  experience: ['experience']
};

/** Retourne un objet profil épuré, ou null si la fiche n'est pas visible. */
export function filterProfile(userDoc, level) {
  const u = userDoc.toJSON ? userDoc.toJSON() : { ...userDoc };
  const vis = u.visibility || {};
  if (!allowed(vis.profile, level)) return null;

  for (const [key, fields] of Object.entries(FIELD_MAP)) {
    if (!allowed(vis[key], level)) fields.forEach((f) => delete u[f]);
  }
  u.works = (u.works || []).filter((w) => allowed(w.visibility, level));

  if (level !== 'private') {
    // Données de gestion jamais exposées aux autres
    delete u.requestMessage;
    delete u.lastLogin;
    delete u.googleId;
    delete u.authProvider;
    delete u.status;
    delete u.visibility;
  }
  return u;
}

/** Champs minimaux pour l'affichage en liste (auteurs, membres d'équipe...). */
export function cardProfile(userDoc, level) {
  const p = filterProfile(userDoc, level);
  if (!p) return null;
  return {
    _id: p._id,
    firstName: p.firstName,
    lastName: p.lastName,
    fullName: p.fullName,
    photo: p.photo,
    grade: p.grade,
    grade_en: p.grade_en,
    category: p.category,
    memberType: p.memberType,
    team: p.team,
    researchAreas: p.researchAreas,
    role: p.role
  };
}
