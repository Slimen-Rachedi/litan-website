/**
 * Bus d'événements du site (A3-04).
 *
 * Les routes publient un événement métier avec publish() ; elles ne savent pas
 * qui l'écoute. Les abonnés (notifications, e-mails, statistiques...) s'inscrivent
 * avec subscribe(). Ainsi les modules restent découplés : ajouter une réaction
 * à une action ne demande pas de modifier la route qui la déclenche.
 *
 * Chaque événement est aussi enregistré dans la collection EventLog (journal).
 * Les abonnés sont appelés de façon asynchrone : une erreur dans un abonné
 * n'interrompt jamais la requête de l'utilisateur.
 */
import { EventEmitter } from 'events';
import EventLog from '../models/EventLog.js';

/** Catalogue des événements : type -> libellé et catégorie (affichés dans le journal). */
export const EVENT_CATALOG = {
  'auth.login': { label: 'Connexion à l’espace membres', category: 'comptes' },
  'user.access_requested': { label: 'Demande d’accès envoyée', category: 'comptes' },
  'user.approved': { label: 'Accès validé', category: 'comptes' },
  'user.rejected': { label: 'Accès refusé', category: 'comptes' },
  'user.disabled': { label: 'Compte désactivé', category: 'comptes' },
  'user.role_changed': { label: 'Rôle modifié', category: 'comptes' },
  'user.invited': { label: 'Membre ajouté / invité', category: 'comptes' },
  'user.activated': { label: 'Compte invité activé', category: 'comptes' },
  'team.created': { label: 'Équipe créée', category: 'équipes' },
  'team.updated': { label: 'Équipe modifiée', category: 'équipes' },
  'team.leader_assigned': { label: 'Responsable d’équipe désigné', category: 'équipes' },
  'team.merged': { label: 'Équipes fusionnées', category: 'équipes' },
  'offer.submitted': { label: 'Offre soumise à validation', category: 'offres' },
  'offer.approved': { label: 'Offre publiée', category: 'offres' },
  'offer.rejected': { label: 'Offre refusée', category: 'offres' },
  'offer.expired': { label: 'Offre expirée', category: 'offres' },
  'application.received': { label: 'Candidature reçue', category: 'offres' },
  'publication.created': { label: 'Publication ajoutée', category: 'recherche' },
  'news.created': { label: 'Actualité créée', category: 'contenus' },
  'news.updated': { label: 'Actualité modifiée', category: 'contenus' },
  'news.deleted': { label: 'Actualité supprimée', category: 'contenus' },
  'event.created': { label: 'Événement ajouté à l’agenda', category: 'contenus' },
  'event.updated': { label: 'Événement modifié', category: 'contenus' },
  'event.deleted': { label: 'Événement supprimé', category: 'contenus' },
  'project.created': { label: 'Projet ajouté', category: 'contenus' },
  'project.updated': { label: 'Projet modifié', category: 'contenus' },
  'project.deleted': { label: 'Projet supprimé', category: 'contenus' },
  'equipment.created': { label: 'Équipement ajouté', category: 'contenus' },
  'equipment.updated': { label: 'Équipement modifié', category: 'contenus' },
  'equipment.deleted': { label: 'Équipement supprimé', category: 'contenus' },
  'link.created': { label: 'Lien utile ajouté', category: 'contenus' },
  'link.updated': { label: 'Lien utile modifié', category: 'contenus' },
  'link.deleted': { label: 'Lien utile supprimé', category: 'contenus' },
  'contact.received': { label: 'Message de contact reçu', category: 'contact' },
  'settings.updated': { label: 'Réglages du site modifiés', category: 'administration' },
  'document.generated': { label: 'Document PDF généré', category: 'documents' }
};

const emitter = new EventEmitter();
emitter.setMaxListeners(50);

const actorOf = (user) =>
  user ? { actor: user._id, actorName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email } : { actor: null, actorName: 'Système' };

/**
 * Publie un événement.
 * @param {string} type    type du catalogue, ex. "offer.submitted"
 * @param {object} opts    { actor: User|null, target: {kind,id,label}, data: {...} }
 */
export function publish(type, { actor = null, target = {}, data = {} } = {}) {
  if (!EVENT_CATALOG[type]) console.warn(`[events] type non catalogué : ${type}`);
  const event = {
    type,
    ...actorOf(actor),
    target: { ...target, id: target.id ? String(target.id) : undefined },
    data,
    at: new Date()
  };
  // Journalisation (n'attend pas : la requête de l'utilisateur n'est pas ralentie)
  EventLog.create({ type, actor: event.actor, actorName: event.actorName, target: event.target, data })
    .catch((e) => console.error('[events] journal :', e.message));
  // Distribution aux abonnés au prochain tour de boucle
  setImmediate(() => {
    emitter.emit(type, event);
    emitter.emit('*', event);
  });
  return event;
}

/** Inscrit un abonné à un type (ou '*' pour tous). Les erreurs de l'abonné sont isolées. */
export function subscribe(type, handler) {
  emitter.on(type, async (event) => {
    try {
      await handler(event);
    } catch (e) {
      console.error(`[events] abonné de ${type} :`, e.message);
    }
  });
}
