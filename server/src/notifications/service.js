/**
 * Service de notifications (A3-05) : abonnés du bus d'événements.
 * Pour chaque événement, on détermine les destinataires, on crée une
 * notification interne et, si l'utilisateur l'accepte et que SMTP est
 * configuré, on envoie aussi un e-mail.
 */
import mongoose from 'mongoose';
import { subscribe } from '../events/bus.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Team from '../models/Team.js';
import { Offer } from '../models/Offer.js';
import { sendMail } from './mailer.js';

const uniq = (ids) => [...new Set(ids.filter(Boolean).map(String))];

/** Crée les notifications (et e-mails) pour une liste d'utilisateurs. */
export async function notify(userIds, { type, title, message, link, exclude }) {
  const ids = uniq(userIds).filter((id) => id !== String(exclude || ''));
  if (!ids.length) return [];
  const users = await User.find({ _id: { $in: ids }, status: 'active' }).select('email notifyByEmail');
  const docs = await Notification.insertMany(users.map((u) => ({ user: u._id, type, title, message, link })));
  // Canal e-mail (n'échoue jamais la notification interne)
  await Promise.all(
    users.map(async (u, i) => {
      if (u.notifyByEmail === false) return;
      try {
        if (await sendMail({ to: u.email, subject: title, text: message, link })) {
          await Notification.updateOne({ _id: docs[i]._id }, { emailSent: true });
        }
      } catch (e) {
        console.error('[mail]', e.message);
      }
    })
  );
  return docs;
}

const staffIds = async () => (await User.find({ status: 'active', role: { $in: ['director', 'admin'] } }).select('_id')).map((u) => u._id);
const leaderOf = async (teamId) => (teamId && mongoose.isValidObjectId(teamId) ? (await Team.findById(teamId).select('leader'))?.leader : null);

export function registerNotificationSubscribers() {
  // ---- Comptes ----
  subscribe('user.access_requested', async (e) =>
    notify(await staffIds(), {
      type: e.type,
      title: 'Nouvelle demande d’accès',
      message: `${e.target.label} demande l’accès à l’espace membres.`,
      link: '/admin/comptes'
    })
  );
  subscribe('user.approved', async (e) =>
    notify([e.target.id], {
      type: e.type,
      title: 'Votre accès est validé',
      message: 'Bienvenue dans l’espace membres du LITAN. Complétez votre profil et choisissez la visibilité de vos informations.',
      link: '/espace'
    })
  );
  subscribe('user.role_changed', async (e) =>
    notify([e.target.id], {
      type: e.type,
      title: 'Votre rôle a changé',
      message: `Nouveau rôle : ${e.data.roleLabel || e.data.role}.`,
      link: '/espace',
      exclude: e.actor
    })
  );

  // ---- Équipes ----
  subscribe('team.leader_assigned', async (e) =>
    notify([e.data.leader], {
      type: e.type,
      title: 'Vous êtes responsable d’équipe',
      message: `Vous gérez désormais la page de l’équipe ${e.target.label}, ses contenus et la validation de ses offres.`,
      link: `/espace/equipe/${e.target.id}`,
      exclude: e.actor
    })
  );
  subscribe('team.merged', async (e) => {
    const members = await User.find({ team: e.data.targetId, status: 'active' }).select('_id');
    return notify(members.map((m) => m._id), {
      type: e.type,
      title: 'Fusion d’équipes',
      message: `L’équipe ${e.target.label} a été fusionnée dans ${e.data.targetName}.`,
      link: `/equipes/${e.data.targetSlug}`,
      exclude: e.actor
    });
  });

  // ---- Offres ----
  subscribe('offer.submitted', async (e) =>
    notify([await leaderOf(e.data.team), ...(await staffIds())], {
      type: e.type,
      title: 'Offre à valider',
      message: `« ${e.target.label} » attend votre validation avant publication.`,
      link: '/espace/validation',
      exclude: e.actor
    })
  );
  const offerOwners = async (offerId) => {
    const o = await Offer.findById(offerId).select('createdBy supervisor');
    return o ? [o.createdBy, o.supervisor] : [];
  };
  subscribe('offer.approved', async (e) =>
    notify(await offerOwners(e.target.id), {
      type: e.type,
      title: 'Offre publiée',
      message: `« ${e.target.label} » est maintenant visible sur la page Offres.`,
      link: `/offres/${e.target.id}`,
      exclude: e.actor
    })
  );
  subscribe('offer.rejected', async (e) =>
    notify(await offerOwners(e.target.id), {
      type: e.type,
      title: 'Offre refusée',
      message: `« ${e.target.label} » n’a pas été validée.${e.data.note ? ` Motif : ${e.data.note}` : ''}`,
      link: '/espace/offres',
      exclude: e.actor
    })
  );
  subscribe('offer.expired', async (e) =>
    notify(await offerOwners(e.target.id), {
      type: e.type,
      title: 'Offre expirée',
      message: `La date limite de « ${e.target.label} » est passée : l’offre a été retirée du site.`,
      link: '/espace/offres'
    })
  );
  subscribe('application.received', async (e) =>
    notify(await offerOwners(e.data.offer), {
      type: e.type,
      title: 'Nouvelle candidature',
      message: `${e.data.name} a candidaté à « ${e.data.offerTitle} ».`,
      link: '/espace/offres'
    })
  );

  // ---- Recherche ----
  subscribe('publication.created', async (e) =>
    notify(e.data.authorIds || [], {
      type: e.type,
      title: 'Nouvelle publication à votre nom',
      message: `Vous êtes co-auteur de « ${e.target.label} ». Elle apparaît sur votre fiche.`,
      link: `/publications/${e.target.id}`,
      exclude: e.actor
    })
  );

  // ---- Agenda ----
  subscribe('event.created', async (e) => {
    const filter = { status: 'active' };
    if (e.data.team) filter.team = e.data.team;
    const members = await User.find(filter).select('_id');
    return notify(members.map((m) => m._id), {
      type: e.type,
      title: 'Nouvel événement',
      message: `${e.target.label} — ${new Date(e.data.start).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`,
      link: '/agenda',
      exclude: e.actor
    });
  });

  // ---- Contact ----
  subscribe('contact.received', async (e) =>
    notify(await staffIds(), {
      type: e.type,
      title: 'Nouveau message de contact',
      message: `${e.data.name} : ${e.data.subject || '(sans objet)'}`,
      link: '/admin/messages'
    })
  );
}
