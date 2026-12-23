/**
 * Tests de recette automatisés du site LITAN (Sprint 3).
 *
 * Exécute des parcours complets sur une instance qui contient les données
 * de démonstration (npm run seed) : pages publiques, contrôle d'accès,
 * bus d'événements, notifications, formulaires et génération de PDF.
 *
 *   npm run test:recette                          -> http://localhost:5000
 *   BASE_URL=https://mon-site npm run test:recette
 *
 * ATTENTION : le script crée des données de test (offre, candidature,
 * message, événement). À lancer sur un environnement de recette, pas en production.
 */
const BASE = (process.env.BASE_URL || 'http://localhost:5000').replace(/\/$/, '') + '/api';
const PWD = process.env.DEMO_PASSWORD || 'Demo-LITAN-2026';
const results = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

class Client {
  constructor(name) { this.name = name; this.cookie = ''; }
  async req(method, path, body, { form } = {}) {
    const headers = {};
    if (this.cookie) headers.cookie = this.cookie;
    let payload;
    if (form) payload = form;
    else if (body !== undefined) { headers['content-type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(BASE + path, { method, headers, body: payload, redirect: 'manual' });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, type, data };
  }
  get(p) { return this.req('GET', p); }
  post(p, b, o) { return this.req('POST', p, b, o); }
  patch(p, b) { return this.req('PATCH', p, b); }
  async login(email) {
    const r = await this.post('/auth/login', { email, password: PWD });
    if (r.status !== 200) throw new Error(`connexion ${email} : ${r.status}`);
    this.user = r.data.user;
    return this;
  }
}

async function test(group, name, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    results.push({ group, name, ok: true, detail: detail || '', ms: Date.now() - t0 });
  } catch (e) {
    results.push({ group, name, ok: false, detail: e.message, ms: Date.now() - t0 });
  }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const notifTitles = async (c) => (await c.get('/notifications?limit=50')).data.items.map((n) => n.title);

const visitor = new Client('visiteur');
const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

// ---------------- 1. Navigation et pages publiques ----------------
for (const [name, path, check] of [
  ['Santé de l’API', '/health', (d) => d.ok === true],
  ['Accueil (actualités, publications, événements)', '/home', (d) => d.news && d.publications && d.stats],
  ['Liste des équipes', '/teams', (d) => d.length >= 1],
  ['Page d’une équipe', '/teams/iasd', (d) => d.members && d.axes],
  ['Annuaire des membres', '/users', (d) => d.length >= 1],
  ['Publications (filtres)', '/publications?year=2025', (d) => d.items.every((p) => p.year === 2025)],
  ['Offres ouvertes', '/offers', (d) => Array.isArray(d)],
  ['Équipements', '/equipment', (d) => d.length >= 1],
  ['Agenda des événements', '/events', (d) => Array.isArray(d)],
  ['Projets', '/projects', (d) => Array.isArray(d)],
  ['Liens utiles', '/links', (d) => d.length >= 1],
  ['Recherche globale', '/search?q=robot', (d) => d.results && Object.values(d.results).some((a) => a.length)]
]) {
  await test('Navigation', name, async () => {
    const r = await visitor.get(path);
    expect(r.status === 200, `HTTP ${r.status}`);
    expect(check(r.data), 'contenu inattendu');
    return `HTTP 200`;
  });
}

// ---------------- 2. Contrôle d'accès ----------------
const director = new Client('directeur');
const member = new Client('doctorant');
const leaderCSR = new Client('resp. CSR');
const supervisor = new Client('encadrant');
const leaderIASD = new Client('resp. IASD');

await test('Accès', 'Connexion par e-mail (directeur)', async () => { await director.login('directeur@estin.dz'); return director.user.role; });
await test('Accès', 'Mot de passe incorrect refusé', async () => {
  const r = await new Client('x').post('/auth/login', { email: 'directeur@estin.dz', password: 'mauvais' });
  expect(r.status === 401, `HTTP ${r.status}`); return 'HTTP 401';
});
await Promise.all([member.login('r.amrani@estin.dz'), leaderCSR.login('s.boudiaf@estin.dz'), supervisor.login('n.saidi@estin.dz'), leaderIASD.login('a.meziane@estin.dz')]);
await test('Accès', 'Tableau de bord refusé au visiteur', async () => { const r = await visitor.get('/stats'); expect(r.status === 401, `HTTP ${r.status}`); return 'HTTP 401'; });
await test('Accès', 'Tableau de bord refusé à un membre simple', async () => { const r = await member.get('/stats'); expect(r.status === 403, `HTTP ${r.status}`); return 'HTTP 403'; });
await test('Accès', 'Tableau de bord accessible au directeur', async () => { const r = await director.get('/stats'); expect(r.status === 200, `HTTP ${r.status}`); return `${r.data.members} membres`; });
await test('Accès', 'Liens « membres » masqués aux visiteurs', async () => {
  const [a, b] = await Promise.all([visitor.get('/links'), member.get('/links')]);
  expect(b.data.length > a.data.length && a.data.every((l) => l.visibility === 'public'), 'filtrage absent');
  return `${a.data.length} publics / ${b.data.length} pour un membre`;
});
await test('Accès', 'Bouton « Réserver » réservé aux membres', async () => {
  const [a, b] = await Promise.all([visitor.get('/equipment'), member.get('/equipment')]);
  expect(a.data.every((e) => !e.reserveUrl && !e.reservationUrl), 'lien exposé au visiteur');
  return 'aucun lien de réservation envoyé au visiteur';
});
await test('Accès', 'Champ privé (téléphone) masqué sur la fiche publique', async () => {
  const id = member.user._id;
  await member.req('PUT', '/users/me/profile', { phone: '0550 00 00 00', visibility: { ...member.user.visibility, phone: 'private' } });
  const r = await visitor.get(`/users/${id}`);
  expect(r.status === 200 && r.data.phone === undefined, 'téléphone visible');
  return 'téléphone absent de la réponse publique';
});

// ---------------- 3. Formulaires ----------------
await test('Formulaires', 'Contact : e-mail invalide refusé', async () => {
  const r = await visitor.post('/contact', { name: 'Test', email: 'pas-un-email', message: 'x' });
  expect(r.status === 400, `HTTP ${r.status}`); return 'HTTP 400';
});
await test('Formulaires', 'Contact : message valide enregistré', async () => {
  const r = await visitor.post('/contact', { name: 'Recette Sprint 3', email: 'recette@example.com', subject: `Test ${stamp}`, message: 'Message de test automatique.' });
  expect(r.status === 201, `HTTP ${r.status}`); return 'HTTP 201';
});
let offerId;
await test('Formulaires', 'Création d’une offre par un encadrant', async () => {
  const teams = (await visitor.get('/teams')).data;
  const csr = teams.find((t) => t.slug === 'csr');
  const r = await supervisor.post('/offers', {
    type: 'internship', title: `Stage de recette – détection d’anomalies (${stamp})`, description: 'Offre créée par le test de recette du Sprint 3.',
    team: csr._id, duration: '4 mois', deadline: new Date(Date.now() + 20 * 86400000).toISOString(), allowApplications: true
  });
  expect(r.status === 201 && r.data.status === 'pending', `HTTP ${r.status} / ${r.data.status}`);
  offerId = r.data._id;
  return 'statut « en attente de validation »';
});

// ---------------- 4. Bus d'événements et notifications ----------------
await wait(600);
await test('Événements', 'offer.submitted enregistré dans le journal', async () => {
  const r = await director.get('/admin/events?type=offer.submitted&limit=5');
  expect(r.status === 200 && r.data.items.some((e) => e.target.id === offerId), 'événement absent');
  return 'présent dans le journal';
});
await test('Notifications', 'Le responsable CSR est notifié de l’offre à valider', async () => {
  const t = await notifTitles(leaderCSR);
  expect(t.includes('Offre à valider'), 'notification absente'); return '« Offre à valider »';
});
await test('Notifications', 'Le directeur est notifié du message de contact', async () => {
  const t = await notifTitles(director);
  expect(t.includes('Nouveau message de contact'), 'notification absente'); return '« Nouveau message de contact »';
});
await test('Événements', 'Validation de l’offre par le responsable', async () => {
  const r = await leaderCSR.patch(`/offers/${offerId}/review`, { status: 'approved' });
  expect(r.status === 200 && r.data.status === 'approved', `HTTP ${r.status}`);
  const pub = await visitor.get(`/offers/${offerId}`);
  expect(pub.status === 200, 'offre non visible publiquement');
  return 'offre publiée et visible';
});
await test('Formulaires', 'Candidature en ligne à l’offre', async () => {
  const fd = new FormData();
  fd.append('name', 'Étudiant Recette'); fd.append('email', 'etudiant.recette@example.com'); fd.append('message', 'Candidature de test.');
  const r = await visitor.post(`/offers/${offerId}/apply`, undefined, { form: fd });
  expect(r.status === 201, `HTTP ${r.status}`); return 'HTTP 201';
});
await test('Événements', 'Création d’un événement par le responsable IASD', async () => {
  const teams = (await visitor.get('/teams')).data;
  const iasd = teams.find((t) => t.slug === 'iasd');
  const r = await leaderIASD.post('/events', { title: `Séminaire de recette (${stamp})`, type: 'seminar', team: iasd._id, start: new Date(Date.now() + 10 * 86400000).toISOString(), location: 'Salle 12' });
  expect(r.status === 201, `HTTP ${r.status}`); return 'HTTP 201';
});
await wait(800);
await test('Notifications', 'L’encadrant est notifié de la publication de son offre', async () => {
  const t = await notifTitles(supervisor);
  expect(t.includes('Offre publiée'), 'notification absente'); return '« Offre publiée »';
});
await test('Notifications', 'L’encadrant est notifié de la candidature', async () => {
  const t = await notifTitles(supervisor);
  expect(t.includes('Nouvelle candidature'), 'notification absente'); return '« Nouvelle candidature »';
});
await test('Notifications', 'Les membres de l’équipe sont notifiés du nouvel événement', async () => {
  const t = await notifTitles(member);
  expect(t.includes('Nouvel événement'), 'notification absente'); return '« Nouvel événement » (doctorant IASD)';
});
await test('Notifications', 'L’auteur n’est pas notifié de sa propre action', async () => {
  const t = await notifTitles(leaderIASD);
  expect(!t.includes('Nouvel événement'), 'auto-notification'); return 'aucune auto-notification';
});
await test('Notifications', 'Tout marquer comme lu', async () => {
  await member.post('/notifications/read-all');
  const r = await member.get('/notifications/count');
  expect(r.data.unread === 0, `${r.data.unread} non lues`); return '0 non lue';
});

// ---------------- 5. Génération de PDF ----------------
const isPdf = (r) => r.status === 200 && r.type.includes('pdf') && r.data.subarray(0, 4).toString() === '%PDF';
await test('PDF', 'CV – modèle classique (FR), par son propriétaire', async () => { const r = await member.get(`/users/${member.user._id}/cv?template=classic&lang=fr`); expect(isPdf(r), `HTTP ${r.status}`); return `${(r.data.length / 1024).toFixed(1)} Ko`; });
await test('PDF', 'CV – modèle moderne (EN), par son propriétaire', async () => { const r = await member.get(`/users/${member.user._id}/cv?template=modern&lang=en`); expect(isPdf(r), `HTTP ${r.status}`); return `${(r.data.length / 1024).toFixed(1)} Ko`; });
await test('PDF', 'CV refusé à un visiteur (règle du Sprint 2)', async () => { const r = await visitor.get(`/users/${member.user._id}/cv`); expect(r.status === 401, `HTTP ${r.status}`); return 'HTTP 401'; });
await test('PDF', 'CV d’un autre membre refusé à un membre', async () => { const r = await supervisor.get(`/users/${member.user._id}/cv`); expect(r.status === 403, `HTTP ${r.status}`); return 'HTTP 403'; });
await test('PDF', 'Rapport d’activité annuel (directeur)', async () => { const r = await director.get(`/report/${new Date().getFullYear()}`); expect(isPdf(r), `HTTP ${r.status}`); return `${(r.data.length / 1024).toFixed(1)} Ko`; });
await test('PDF', 'Rapport annuel refusé à un membre simple', async () => { const r = await member.get(`/report/2025`); expect(r.status === 403, `HTTP ${r.status}`); return 'HTTP 403'; });
await test('PDF', 'Export BibTeX des publications', async () => { const r = await visitor.get('/publications/export.bib'); expect(r.status === 200 && r.data.toString().includes('@'), `HTTP ${r.status}`); return 'fichier .bib'; });
await wait(400);
await test('Événements', 'document.generated journalisé', async () => {
  const r = await director.get('/admin/events?type=document.generated&limit=5');
  expect(r.data.items.length > 0, 'absent'); return `${r.data.total} génération(s) tracée(s)`;
});
await test('Accès', 'Journal des événements refusé à un membre', async () => { const r = await member.get('/admin/events'); expect(r.status === 403, `HTTP ${r.status}`); return 'HTTP 403'; });

// ---------------- Rapport ----------------
const ok = results.filter((r) => r.ok).length;
const pad = (s, n) => String(s).padEnd(n).slice(0, n);
console.log(`\nRecette LITAN — ${BASE}\n${'='.repeat(100)}`);
let g = '';
for (const r of results) {
  if (r.group !== g) { g = r.group; console.log(`\n${g}`); }
  console.log(`  ${r.ok ? '✔' : '✘'} ${pad(r.name, 58)} ${pad(r.detail, 34)} ${r.ms} ms`);
}
console.log(`\n${ok}/${results.length} tests réussis`);
if (process.env.RESULTS_JSON) (await import('fs')).writeFileSync(process.env.RESULTS_JSON, JSON.stringify({ base: BASE, date: new Date().toISOString(), results }, null, 2));
process.exit(ok === results.length ? 0 : 1);
