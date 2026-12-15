/**
 * Configuration des formulaires/listes de contenus, partagée entre
 * l'espace « responsable d'équipe » et l'administration.
 */
const opts = (t, prefix, keys) => keys.map((k) => ({ value: k, label: t(`${prefix}.${k}`) }));
const teamCol = (t) => ({ key: 'team', label: t('common.team'), render: (i) => i.team?.name || t('common.lab') });

export function contentConfigs(t, fmtDate) {
  return {
    news: {
      endpoint: '/news',
      title: t('nav.news'),
      defaults: { published: true, date: new Date().toISOString() },
      columns: [
        { key: 'title', label: t('space.itemTitle') },
        { key: 'date', label: t('common.date'), render: (i) => fmtDate(i.date) },
        teamCol(t),
        { key: 'published', label: t('common.status'), render: (i) => (i.published ? '✅' : '📝') }
      ],
      fields: [
        { name: 'title', label: `${t('space.itemTitle')} (FR)`, required: true },
        { name: 'title_en', label: `${t('space.itemTitle')} (EN)` },
        { name: 'summary', label: 'Résumé (FR)', type: 'textarea', rows: 2 },
        { name: 'summary_en', label: 'Summary (EN)', type: 'textarea', rows: 2 },
        { name: 'content', label: 'Contenu (FR)', type: 'textarea', rows: 8, full: true },
        { name: 'content_en', label: 'Content (EN)', type: 'textarea', rows: 8, full: true },
        { name: 'team', label: t('common.team'), type: 'team', restrict: true },
        { name: 'date', label: t('common.date'), type: 'date' },
        { name: 'image', label: 'Image', type: 'image' },
        { name: 'published', label: 'Publiée', type: 'checkbox' }
      ]
    },
    events: {
      endpoint: '/events',
      title: t('nav.events'),
      defaults: { type: 'seminar' },
      columns: [
        { key: 'title', label: t('space.itemTitle') },
        { key: 'type', label: t('common.type'), render: (i) => t(`events.types.${i.type}`) },
        { key: 'start', label: t('common.date'), render: (i) => fmtDate(i.start) },
        teamCol(t)
      ],
      fields: [
        { name: 'title', label: `${t('space.itemTitle')} (FR)`, required: true },
        { name: 'title_en', label: `${t('space.itemTitle')} (EN)` },
        { name: 'type', label: t('common.type'), type: 'select', required: true, options: opts(t, 'events.types', ['seminar', 'workshop', 'defense', 'conference', 'other']) },
        { name: 'team', label: t('common.team'), type: 'team', restrict: true },
        { name: 'start', label: t('space.start'), type: 'datetime', required: true },
        { name: 'end', label: t('space.end'), type: 'datetime' },
        { name: 'location', label: t('common.location') },
        { name: 'speaker', label: t('events.speaker') },
        { name: 'description', label: 'Description (FR)', type: 'textarea', full: true },
        { name: 'description_en', label: 'Description (EN)', type: 'textarea', full: true }
      ]
    },
    projects: {
      endpoint: '/projects',
      title: t('nav.projects'),
      defaults: { status: 'ongoing' },
      columns: [
        { key: 'title', label: t('space.itemTitle'), render: (i) => `${i.acronym ? i.acronym + ' — ' : ''}${i.title}` },
        { key: 'status', label: t('common.status'), render: (i) => t(`projects.status.${i.status}`) },
        teamCol(t)
      ],
      fields: [
        { name: 'title', label: `${t('space.itemTitle')} (FR)`, required: true },
        { name: 'title_en', label: `${t('space.itemTitle')} (EN)` },
        { name: 'acronym', label: 'Acronyme' },
        { name: 'status', label: t('common.status'), type: 'select', required: true, options: opts(t, 'projects.status', ['ongoing', 'done', 'planned']) },
        { name: 'team', label: t('common.team'), type: 'team', restrict: true },
        { name: 'funding', label: t('projects.funding') },
        { name: 'startDate', label: t('space.start'), type: 'date' },
        { name: 'endDate', label: t('space.end'), type: 'date' },
        { name: 'summary', label: 'Résumé (FR)', type: 'textarea', rows: 3 },
        { name: 'summary_en', label: 'Summary (EN)', type: 'textarea', rows: 3 },
        { name: 'description', label: 'Description détaillée (FR)', type: 'textarea', full: true },
        { name: 'description_en', label: 'Detailed description (EN)', type: 'textarea', full: true },
        { name: 'members', label: t('teams.members'), type: 'users' },
        { name: 'partners', label: t('projects.partners'), type: 'tags' },
        { name: 'url', label: 'Site web', type: 'url' },
        { name: 'image', label: 'Image', type: 'image' }
      ]
    },
    equipment: {
      endpoint: '/equipment',
      title: t('nav.equipment'),
      defaults: { category: 'other', reservable: true, quantity: 1, specs: [] },
      columns: [
        { key: 'name', label: t('common.name') },
        { key: 'category', label: t('common.type'), render: (i) => t(`equipment.categories.${i.category}`) },
        teamCol(t),
        { key: 'reservable', label: t('equipment.reserve'), render: (i) => (i.reservable ? '✅' : '—') }
      ],
      fields: [
        { name: 'name', label: `${t('common.name')} (FR)`, required: true },
        { name: 'name_en', label: `${t('common.name')} (EN)` },
        { name: 'category', label: t('common.type'), type: 'select', required: true, options: opts(t, 'equipment.categories', ['robot', 'drone', 'computing', 'iot', 'sensor', 'software', 'other']) },
        { name: 'team', label: t('common.team'), type: 'team', restrict: true },
        { name: 'location', label: t('common.location') },
        { name: 'quantity', label: t('equipment.quantity'), type: 'number' },
        { name: 'description', label: 'Description (FR)', type: 'textarea', full: true },
        { name: 'description_en', label: 'Description (EN)', type: 'textarea', full: true },
        { name: 'specs', label: t('equipment.specs'), type: 'specs', full: true },
        { name: 'photos', label: 'Photos', type: 'images', full: true },
        { name: 'reservable', label: 'Réservable par les membres', type: 'checkbox' },
        { name: 'reservationUrl', label: 'Lien de réservation (optionnel)', type: 'url', help: 'Sinon : RESERVATION_BASE_URL/{id} si configuré côté serveur.' }
      ]
    },
    links: {
      endpoint: '/links',
      title: t('admin.links'),
      defaults: { visibility: 'public', category: 'Général', order: 0 },
      columns: [
        { key: 'title', label: t('space.itemTitle') },
        { key: 'category', label: 'Catégorie' },
        { key: 'visibility', label: t('space.visibility'), render: (i) => (i.visibility === 'public' ? '🌐' : '👥') }
      ],
      fields: [
        { name: 'title', label: `${t('space.itemTitle')} (FR)`, required: true },
        { name: 'title_en', label: `${t('space.itemTitle')} (EN)` },
        { name: 'url', label: 'URL', type: 'url', required: true },
        { name: 'category', label: 'Catégorie' },
        { name: 'visibility', label: t('space.visibility'), type: 'select', required: true, options: [{ value: 'public', label: t('common.public') }, { value: 'internal', label: t('links.membersOnly') }] },
        { name: 'order', label: 'Ordre', type: 'number' },
        { name: 'description', label: 'Description (FR)', type: 'textarea', rows: 2 },
        { name: 'description_en', label: 'Description (EN)', type: 'textarea', rows: 2 }
      ]
    }
  };
}
