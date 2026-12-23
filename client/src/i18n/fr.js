const fr = {
  nav: {
    home: 'Accueil', about: 'Le laboratoire', teams: 'Équipes', members: 'Membres', publications: 'Publications',
    news: 'Actualités', events: 'Agenda', projects: 'Projets', equipment: 'Équipements', offers: 'Offres',
    links: 'Liens utiles', contact: 'Contact', login: 'Connexion', logout: 'Déconnexion', mySpace: 'Mon espace',
    admin: 'Administration', search: 'Rechercher…', menu: 'Menu'
  },
  common: {
    loading: 'Chargement…', seeAll: 'Tout voir', readMore: 'Lire la suite', save: 'Enregistrer', cancel: 'Annuler',
    delete: 'Supprimer', edit: 'Modifier', add: 'Ajouter', create: 'Créer', close: 'Fermer', back: 'Retour', yes: 'Oui', no: 'Non',
    all: 'Tous', allF: 'Toutes', none: 'Aucun résultat', search: 'Rechercher', filter: 'Filtrer', saved: 'Enregistré ✓',
    confirmDelete: 'Confirmer la suppression ?', team: 'Équipe', year: 'Année', type: 'Type', author: 'Auteur', date: 'Date',
    location: 'Lieu', status: 'Statut', actions: 'Actions', email: 'E-mail', name: 'Nom', message: 'Message', send: 'Envoyer',
    noTeam: 'Sans équipe', lab: 'Laboratoire', download: 'Télécharger', public: 'Public', internal: 'Membres', private: 'Privé',
    error: 'Une erreur est survenue', required: 'obligatoire', fr: 'Français', en: 'Anglais'
  },
  home: {
    latestNews: 'Dernières actualités', latestPubs: 'Dernières publications', upcoming: 'Prochains événements',
    ourTeams: 'Nos équipes', discover: 'Découvrir le laboratoire', joinUs: 'Voir les offres',
    stats: { members: 'membres', teams: 'équipes', publications: 'publications', projects: 'projets' }
  },
  about: { title: 'Le laboratoire', mission: 'Notre mission', director: 'Direction', organisation: 'Organisation' },
  contact: { title: 'Contact', subtitle: 'Une question, une collaboration ? Écrivez-nous.', subject: 'Objet', sent: 'Merci ! Votre message a bien été envoyé.', address: 'Adresse', phone: 'Téléphone' },
  teams: { title: 'Équipes de recherche', leader: 'Responsable', axes: 'Axes de recherche', members: 'Membres', publications: 'Publications', projects: 'Projets', news: 'Actualités', memberCount: '{n} membres', editTeam: 'Gérer l’équipe' },
  members: {
    title: 'Annuaire des membres', permanent: 'Permanents', associate: 'Associés', searchPh: 'Nom, domaine de recherche…',
    areas: 'Domaines de recherche', links: 'Liens', contact: 'Coordonnées', works: 'Travaux', education: 'Formation', experience: 'Expérience',
    cv: 'CV (PDF)', cvClassic: 'Modèle classique', cvModern: 'Modèle moderne', restricted: 'Fiche réservée aux membres connectés.',
    categories: { 'enseignant-chercheur': 'Enseignant-chercheur', doctorant: 'Doctorant', enseignant: 'Enseignant', chercheur: 'Chercheur', professionnel: 'Professionnel', autre: 'Autre' },
    kinds: { project: 'Projet', internship: 'Stage', supervision: 'Encadrement', teaching: 'Enseignement', other: 'Autre' },
    ongoing: 'en cours', done: 'terminé'
  },
  pubs: {
    title: 'Publications', exportBib: 'Exporter en BibTeX', searchPh: 'Titre, auteur, revue…', count: '{n} publication(s)',
    types: { article: 'Article de revue', conference: 'Conférence', chapter: 'Chapitre', book: 'Ouvrage', thesis: 'Thèse', report: 'Rapport', preprint: 'Prépublication', other: 'Autre' },
    abstract: 'Résumé', bibtex: 'BibTeX'
  },
  news: { title: 'Actualités', empty: 'Aucune actualité pour le moment.' },
  events: {
    title: 'Agenda des événements', upcoming: 'À venir', past: 'Passés', speaker: 'Intervenant',
    types: { seminar: 'Séminaire', workshop: 'Workshop', defense: 'Soutenance', conference: 'Conférence', other: 'Autre' }
  },
  projects: {
    title: 'Projets de recherche', funding: 'Financement', partners: 'Partenaires', period: 'Période',
    status: { ongoing: 'En cours', done: 'Terminé', planned: 'Prévu' }
  },
  equipment: {
    title: 'Équipements et plateformes', specs: 'Caractéristiques', quantity: 'Quantité', reserve: 'Réserver',
    reserveSoon: 'Réservation bientôt disponible', reserveMembers: 'Réservation réservée aux membres du laboratoire',
    categories: { robot: 'Robots', drone: 'Drones', computing: 'Calcul', iot: 'IoT', sensor: 'Capteurs', software: 'Logiciels', other: 'Autres' }
  },
  offers: {
    title: 'Offres de stages, PFE et thèses', supervisor: 'Encadrant', duration: 'Durée', deadline: 'Date limite',
    requirements: 'Profil recherché', contactSupervisor: 'Contacter l’encadrant', apply: 'Postuler en ligne', applyTitle: 'Candidater',
    cvPdf: 'CV (PDF, 5 Mo max.)', applied: 'Candidature envoyée !', empty: 'Aucune offre ouverte actuellement.',
    types: { internship: 'Stage', pfe: 'PFE', thesis: 'Thèse', postdoc: 'Post-doc' },
    status: { pending: 'En attente de validation', approved: 'Publiée', rejected: 'Refusée', expired: 'Expirée' }
  },
  links: { title: 'Liens utiles', membersOnly: 'Réservé aux membres' },
  search: { title: 'Recherche', results: 'Résultats pour « {q} »', min: 'Saisissez au moins 2 caractères.' },
  auth: {
    title: 'Espace membres', google: 'Les membres de l’ESTIN se connectent avec leur compte Google @{domain}.',
    or: 'ou', external: 'Membres associés extérieurs', password: 'Mot de passe', login: 'Se connecter',
    pendingTitle: 'Demande d’accès', pendingText: 'Votre compte @{domain} n’est pas encore autorisé. Présentez-vous en quelques mots : la direction du laboratoire validera votre accès.',
    pendingSent: 'Votre demande est enregistrée. Vous pourrez vous connecter dès sa validation.',
    alreadyRequested: 'Une demande a déjà été envoyée et est en cours d’examen.',
    justification: 'Votre fonction et lien avec le laboratoire', wantedTeam: 'Équipe souhaitée',
    activateTitle: 'Activer mon compte', activateText: 'Choisissez un mot de passe (10 caractères minimum).', confirm: 'Confirmer le mot de passe',
    mismatch: 'Les mots de passe ne correspondent pas', noGoogle: 'Connexion Google non configurée (GOOGLE_CLIENT_ID).'
  },
  space: {
    title: 'Mon espace', profile: 'Mon profil', myPubs: 'Mes publications', myOffers: 'Mes offres', myTeam: 'Mon équipe',
    review: 'Offres à valider', content: 'Contenus de l’équipe', password: 'Mot de passe', viewProfile: 'Voir ma fiche publique',
    visibility: 'Visibilité', visibilityHelp: 'Pour chaque information, choisissez qui peut la voir : tout le monde, les membres connectés ou vous seul (loi 18-07).',
    identity: 'Identité', photo: 'Photo', changePhoto: 'Changer la photo', grade: 'Grade / fonction', bio: 'Présentation', bioEn: 'Présentation (anglais)',
    phone: 'Téléphone', office: 'Bureau', areasHelp: 'séparés par des virgules', wholeProfile: 'Fiche complète dans l’annuaire',
    addWork: 'Ajouter un travail', addEntry: 'Ajouter une ligne', itemTitle: 'Intitulé', institution: 'Établissement', start: 'Début', end: 'Fin',
    description: 'Description', importDoi: 'Importer par DOI', importOrcid: 'Importer depuis ORCID', manual: 'Saisie manuelle',
    preview: 'Prévisualiser', importSelected: 'Importer la sélection', alreadyIn: 'déjà présente', authorsHelp: 'Auteurs séparés par des virgules. Les membres du labo sont reconnus automatiquement.',
    venue: 'Revue / conférence', newOffer: 'Nouvelle offre', applications: 'Candidatures', approve: 'Valider', reject: 'Refuser',
    teamPage: 'Page de l’équipe', manageMembers: 'Membres de l’équipe', addMember: 'Ajouter un membre'
  },
  admin: {
    title: 'Administration', dashboard: 'Tableau de bord', users: 'Comptes', teams: 'Équipes', content: 'Contenus', links: 'Liens utiles',
    messages: 'Messages', settings: 'Réglages du site', report: 'Rapport annuel', generateReport: 'Générer le rapport PDF',
    pending: 'Demandes en attente', approve: 'Valider', reject: 'Refuser', disable: 'Désactiver', enable: 'Réactiver',
    invite: 'Ajouter / inviter un membre', inviteHelp: 'Adresse @estin.dz : le compte est pré-autorisé (connexion Google). Autre adresse : un lien d’activation est généré pour l’associé.',
    inviteLink: 'Lien d’activation à transmettre', merge: 'Fusionner dans…', archive: 'Archiver', archived: 'archivée',
    role: 'Rôle', roles: { member: 'Membre', director: 'Directeur', admin: 'Administrateur' }, memberType: 'Type',
    statuses: { pending: 'En attente', active: 'Actif', rejected: 'Refusé', disabled: 'Désactivé' },
    pubsByYear: 'Publications par année', pubsByTeam: 'Publications par équipe', membersByCategory: 'Membres par catégorie',
    journal: 'Journal des événements', refresh: 'Actualiser', event: 'Événement', actor: 'Auteur', target: 'Objet', eventsCount: 'événements enregistrés',
    journalHelp: 'Chaque action importante publie un événement sur le bus du site : il est enregistré ici, puis transmis aux abonnés (notifications internes et e-mails).',
    unread: 'non lus', pendingOffers: 'offres à valider', pendingUsers: 'comptes à valider'
  },
  notif: {
    title: 'Notifications', readAll: 'Tout marquer comme lu', seeAll: 'Voir toutes les notifications', empty: 'Aucune notification.',
    unread: 'Non lues', markRead: 'Marquer comme lue', markUnread: 'Marquer non lue',
    emailPref: 'Recevoir aussi mes notifications par e-mail',
    emailOn: 'L’envoi d’e-mails est actif sur ce site.', emailOff: 'L’envoi d’e-mails n’est pas encore configuré sur ce site (serveur SMTP) : seules les notifications internes sont envoyées.'
  },
  footer: { rights: 'Tous droits réservés', privacy: 'Données personnelles : chaque membre contrôle la visibilité de ses informations (loi n° 18-07).' }
};

export default fr;
