/**
 * Initialise la base avec un compte administrateur et des données de démonstration.
 *   npm run seed            -> crée l'admin + données de démo (si la base est vide)
 *   npm run seed -- --reset -> VIDE la base puis recrée tout
 *   npm run seed -- --admin-only -> crée seulement le compte administrateur
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Team from './models/Team.js';
import Publication from './models/Publication.js';
import { News, Event, Project, Equipment, Link, Settings, ContactMessage } from './models/Content.js';
import { Offer, Application } from './models/Offer.js';
import EventLog from './models/EventLog.js';
import Notification from './models/Notification.js';

const reset = process.argv.includes('--reset');
const adminOnly = process.argv.includes('--admin-only');
const DEMO_PASSWORD = 'Demo-LITAN-2026';

const days = (n) => new Date(Date.now() + n * 86400000);

async function main() {
  await connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/litan');

  if (reset) {
    await Promise.all([User, Team, Publication, News, Event, Project, Equipment, Link, Settings, ContactMessage, Offer, Application, EventLog, Notification].map((M) => M.deleteMany({})));
    console.log('Base vidée.');
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@estin.dz').toLowerCase();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      email: adminEmail, firstName: 'Admin', lastName: 'LITAN', role: 'admin', status: 'active',
      authProvider: 'local', passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeMoi!2026', 12),
      visibility: { profile: 'private' }
    });
    console.log(`Administrateur créé : ${adminEmail}`);
  }
  if (adminOnly) return;

  if ((await Team.countDocuments()) > 0) {
    console.log('Des données existent déjà : démo ignorée (utilisez --reset pour tout recréer).');
    return;
  }

  await Settings.create({
    key: 'main',
    labName: "Laboratoire d'Informatique et des Technologies Avancées du Numérique",
    labName_en: 'Laboratory of Computer Science and Advanced Digital Technologies',
    acronym: 'LITAN',
    tagline: 'Recherche, innovation et formation par la recherche au cœur de l’ESTIN',
    tagline_en: 'Research, innovation and research-based training at the heart of ESTIN',
    about: "Le LITAN est le laboratoire de recherche de l'École Supérieure en Sciences et Technologies de l'Informatique et du Numérique (ESTIN) de Béjaïa. Il regroupe des enseignants-chercheurs, des doctorants et des membres associés autour de l'intelligence artificielle, des systèmes intelligents et embarqués, de la cybersécurité et des réseaux.",
    about_en: 'LITAN is the research laboratory of ESTIN (Béjaïa). It brings together faculty, PhD students and associate members working on artificial intelligence, intelligent and embedded systems, cybersecurity and networks.',
    mission: 'Produire une recherche de qualité, former par la recherche et accompagner le transfert technologique vers les acteurs socio-économiques.',
    mission_en: 'Deliver high-quality research, train through research and support technology transfer.',
    directorName: 'Pr. Karim Benali',
    address: 'ESTIN, Route nationale n°75, Amizour, 06300 Béjaïa, Algérie',
    email: 'litan@estin.dz',
    phone: '+213 (0)34 00 00 00'
  });

  const pw = await bcrypt.hash(DEMO_PASSWORD, 12);
  const mk = (o) => ({ status: 'active', authProvider: 'local', passwordHash: pw, ...o });

  const director = await User.create(mk({
    email: 'directeur@estin.dz', firstName: 'Karim', lastName: 'Benali', role: 'director', grade: 'Professeur', grade_en: 'Professor',
    bio: 'Directeur du laboratoire LITAN. Travaux en apprentissage automatique et systèmes distribués.',
    researchAreas: ['Apprentissage automatique', 'Systèmes distribués'], links: { orcid: '0000-0002-1825-0097' }
  }));

  const [tIA, tSys, tSec] = await Team.create([
    { name: 'Intelligence Artificielle et Science des Données', name_en: 'Artificial Intelligence and Data Science', acronym: 'IASD', slug: 'iasd', order: 1,
      summary: "L'équipe IASD développe des méthodes d'apprentissage automatique et de traitement des données pour la santé, l'agriculture et l'éducation.",
      summary_en: 'The IASD team develops machine learning and data processing methods for health, agriculture and education.',
      axes: ['Apprentissage profond', 'Traitement automatique des langues', 'Vision par ordinateur', 'IA explicable'] },
    { name: 'Systèmes Intelligents et Embarqués', name_en: 'Intelligent and Embedded Systems', acronym: 'SIE', slug: 'sie', order: 2,
      summary: "L'équipe SIE conçoit des systèmes robotiques, des drones autonomes et des objets connectés.",
      summary_en: 'The SIE team designs robotic systems, autonomous drones and connected objects.',
      axes: ['Robotique mobile', 'Drones autonomes', 'Internet des objets', 'Systèmes temps réel'] },
    { name: 'Cybersécurité et Réseaux', name_en: 'Cybersecurity and Networks', acronym: 'CSR', slug: 'csr', order: 3,
      summary: "L'équipe CSR étudie la sécurité des systèmes et des réseaux, la cryptographie appliquée et les réseaux de nouvelle génération.",
      summary_en: 'The CSR team studies system and network security, applied cryptography and next-generation networks.',
      axes: ['Détection d’intrusions', 'Cryptographie appliquée', 'Réseaux 5G/6G', 'Blockchain'] }
  ]);

  const people = await User.create([
    mk({ email: 'a.meziane@estin.dz', firstName: 'Amina', lastName: 'Meziane', team: tIA._id, grade: 'Maître de conférences A', grade_en: 'Associate Professor', category: 'enseignant-chercheur',
      bio: "Responsable de l'équipe IASD. Spécialiste du traitement automatique des langues (arabe et tamazight).", researchAreas: ['TAL', 'Apprentissage profond'],
      links: { scholar: 'https://scholar.google.com' }, works: [{ kind: 'supervision', title: 'Encadrement de 3 thèses de doctorat en TAL', status: 'ongoing', startYear: 2023 }],
      education: [{ title: 'Doctorat en informatique', institution: 'USTHB', startYear: 2012, endYear: 2016 }] }),
    mk({ email: 'y.haddad@estin.dz', firstName: 'Yacine', lastName: 'Haddad', team: tSys._id, grade: 'Maître de conférences A', grade_en: 'Associate Professor', category: 'enseignant-chercheur',
      bio: "Responsable de l'équipe SIE. Travaux sur la navigation autonome de drones.", researchAreas: ['Robotique', 'Drones', 'Vision'] }),
    mk({ email: 's.boudiaf@estin.dz', firstName: 'Samira', lastName: 'Boudiaf', team: tSec._id, grade: 'Professeure', grade_en: 'Professor', category: 'enseignant-chercheur',
      bio: "Responsable de l'équipe CSR. Recherche en détection d'intrusions par apprentissage.", researchAreas: ['Sécurité', 'IDS', 'Apprentissage'] }),
    mk({ email: 'r.amrani@estin.dz', firstName: 'Riad', lastName: 'Amrani', team: tIA._id, grade: 'Doctorant (2e année)', grade_en: 'PhD student (2nd year)', category: 'doctorant',
      bio: 'Doctorant en vision par ordinateur appliquée à l’agriculture de précision.', researchAreas: ['Vision par ordinateur', 'Agriculture'],
      works: [{ kind: 'project', title: 'Détection de maladies de l’olivier par drone', status: 'ongoing', startYear: 2024 }] }),
    mk({ email: 'l.kaci@estin.dz', firstName: 'Lina', lastName: 'Kaci', team: tSys._id, grade: 'Doctorante (1re année)', grade_en: 'PhD student (1st year)', category: 'doctorant', researchAreas: ['IoT', 'Edge computing'] }),
    mk({ email: 'n.saidi@estin.dz', firstName: 'Nassim', lastName: 'Saidi', team: tSec._id, grade: 'Maître assistant A', category: 'enseignant-chercheur', researchAreas: ['Blockchain', 'Réseaux'] }),
    mk({ email: 'f.ouali@gmail.com', firstName: 'Farid', lastName: 'Ouali', team: tIA._id, memberType: 'associate', category: 'professionnel', grade: 'Ingénieur R&D (associé)', grade_en: 'R&D Engineer (associate)',
      bio: 'Membre associé, ingénieur en science des données dans l’industrie.', researchAreas: ['Data engineering'], visibility: { profile: 'internal' } })
  ]);
  const [amina, yacine, samira, riad, lina, nassim] = people;
  director.team = tIA._id;
  await director.save();
  tIA.leader = amina._id; tSys.leader = yacine._id; tSec.leader = samira._id;
  await Promise.all([tIA.save(), tSys.save(), tSec.save()]);

  // Comptes en attente (exemple de demande d'accès à valider par la direction)
  await User.create({ email: 'etudiant.test@estin.dz', firstName: 'Mehdi', lastName: 'Larbi', status: 'pending', category: 'doctorant', requestMessage: 'Doctorant inscrit en 1re année sous la direction du Dr Meziane.' });

  const A = (u) => ({ name: `${u.firstName} ${u.lastName}`, user: u._id });
  await Publication.create([
    { title: 'Deep learning for Arabic dialect identification: a comparative study', authors: [A(amina), A(riad), { name: 'John Smith' }], teams: [tIA._id], year: 2025, type: 'article', venue: 'Journal of King Saud University – Computer and Information Sciences', volume: '37', pages: '101–118' },
    { title: 'Olive tree disease detection from UAV imagery using lightweight CNNs', authors: [A(riad), A(yacine), A(amina)], teams: [tIA._id, tSys._id], year: 2025, type: 'conference', venue: 'IEEE International Conference on Image Processing (ICIP)' },
    { title: 'Vision-based autonomous landing of quadrotors on moving platforms', authors: [A(yacine), A(lina)], teams: [tSys._id], year: 2024, type: 'article', venue: 'Robotics and Autonomous Systems', volume: '172' },
    { title: 'A federated intrusion detection system for IoT networks', authors: [A(samira), A(nassim), A(lina)], teams: [tSec._id, tSys._id], year: 2024, type: 'article', venue: 'Computers & Security', volume: '139' },
    { title: 'Blockchain-based traceability for agricultural supply chains', authors: [A(nassim), A(samira)], teams: [tSec._id], year: 2023, type: 'conference', venue: 'International Conference on Networking and Advanced Systems (ICNAS)' },
    { title: 'Explainable machine learning for medical decision support', authors: [A(director), A(amina)], teams: [tIA._id], year: 2023, type: 'chapter', venue: 'Advances in Intelligent Systems, Springer' }
  ]);

  await News.create([
    { title: 'Inauguration de la plateforme de robotique', summary: 'La nouvelle plateforme de robotique mobile est ouverte aux membres du laboratoire.', content: 'Le laboratoire LITAN a inauguré sa plateforme de robotique mobile, équipée de robots terrestres et de drones. Elle est accessible aux membres permanents et associés.', team: tSys._id, author: yacine._id, date: days(-5) },
    { title: 'Deux articles acceptés à ICIP 2025', title_en: 'Two papers accepted at ICIP 2025', summary: 'Félicitations aux équipes IASD et SIE.', content: 'Les travaux sur la détection de maladies de l’olivier par drone ont été acceptés.', team: tIA._id, author: amina._id, date: days(-12) },
    { title: 'Appel à communications : journée scientifique du LITAN', summary: 'Soumettez vos travaux avant la fin du mois.', content: 'La journée scientifique annuelle du laboratoire se tiendra à l’ESTIN. Doctorants et chercheurs sont invités à présenter leurs travaux.', author: director._id, date: days(-20) }
  ]);

  await Event.create([
    { title: 'Séminaire : IA générative et éducation', type: 'seminar', start: days(7), location: 'Amphi A, ESTIN', speaker: 'Dr. A. Meziane', team: tIA._id, description: 'Panorama des usages de l’IA générative dans l’enseignement supérieur.' },
    { title: 'Soutenance de thèse — M. Riad Amrani', type: 'defense', start: days(30), location: 'Salle des conférences', team: tIA._id, description: 'Vision par ordinateur pour l’agriculture de précision.' },
    { title: 'Workshop ROS 2 et drones', type: 'workshop', start: days(15), end: days(16), location: 'Plateforme robotique', team: tSys._id },
    { title: 'Journée scientifique du LITAN', type: 'conference', start: days(45), location: 'ESTIN', description: 'Présentations des équipes, posters des doctorants.' }
  ]);

  await Project.create([
    { title: 'Agriculture de précision par drones', acronym: 'AGRIDRONE', team: tSys._id, members: [yacine._id, riad._id, lina._id], status: 'ongoing', funding: 'PRFU', startDate: new Date('2024-01-01'), endDate: new Date('2027-12-31'), summary: 'Surveillance des cultures par imagerie aérienne et IA embarquée.' },
    { title: 'Ressources linguistiques pour le tamazight', acronym: 'TALAM', team: tIA._id, members: [amina._id, director._id], status: 'ongoing', funding: 'DGRSDT', startDate: new Date('2023-09-01'), summary: 'Construction de corpus et d’outils de TAL pour le tamazight.' },
    { title: 'Sécurité de l’IoT industriel', acronym: 'SECIOT', team: tSec._id, members: [samira._id, nassim._id], status: 'planned', startDate: new Date('2026-03-01'), summary: 'Détection d’intrusions fédérée pour les réseaux industriels.' }
  ]);

  await Equipment.create([
    { name: 'Robot mobile TurtleBot 4', category: 'robot', team: tSys._id, quantity: 4, location: 'Plateforme robotique', description: 'Robots mobiles pour l’enseignement et la recherche en navigation autonome (ROS 2).', specs: [{ key: 'Capteurs', value: 'LiDAR 2D, caméra OAK-D' }, { key: 'Autonomie', value: '2,5 h' }] },
    { name: 'Drone DJI Matrice 300 RTK', category: 'drone', team: tSys._id, quantity: 1, location: 'Plateforme robotique', description: 'Drone professionnel avec caméra multispectrale pour l’agriculture.', specs: [{ key: 'Autonomie', value: '55 min' }, { key: 'Charge utile', value: '2,7 kg' }] },
    { name: 'Station de calcul GPU', category: 'computing', team: tIA._id, quantity: 2, location: 'Salle serveurs', description: 'Serveurs pour l’entraînement de modèles d’apprentissage profond.', specs: [{ key: 'GPU', value: '4 × NVIDIA RTX A6000' }, { key: 'RAM', value: '512 Go' }] },
    { name: 'Banc de test IoT', category: 'iot', team: tSec._id, quantity: 1, description: 'Ensemble de capteurs et passerelles LoRaWAN / Zigbee pour expérimentations sécurité.', reservable: false }
  ]);

  await Link.create([
    { title: 'SNDL — Système National de Documentation en Ligne', url: 'https://www.sndl.cerist.dz', category: 'Bibliothèques', visibility: 'internal', description: 'Accès aux bases documentaires (accès membres).' },
    { title: 'Google Scholar', url: 'https://scholar.google.com', category: 'Recherche bibliographique' },
    { title: 'DBLP', url: 'https://dblp.org', category: 'Recherche bibliographique' },
    { title: 'ORCID', url: 'https://orcid.org', category: 'Identifiants chercheurs' },
    { title: 'ASJP — Plateforme algérienne des revues scientifiques', url: 'https://www.asjp.cerist.dz', category: 'Plateformes de publication' },
    { title: 'DGRSDT', url: 'https://www.dgrsdt.dz', category: 'Organismes' },
    { title: 'Overleaf', url: 'https://www.overleaf.com', category: 'Outils' }
  ]);

  await Offer.create([
    { type: 'pfe', title: 'Détection d’objets embarquée sur drone', description: 'Concevoir et embarquer un modèle de détection temps réel sur une carte Jetson pour la surveillance agricole.', requirements: 'Python, PyTorch, notions de systèmes embarqués', supervisor: yacine._id, team: tSys._id, duration: '6 mois', deadline: days(40), status: 'approved', createdBy: yacine._id },
    { type: 'thesis', title: 'Modèles de langue pour le tamazight', description: 'Thèse de doctorat sur l’adaptation de grands modèles de langue aux langues peu dotées.', supervisor: amina._id, team: tIA._id, duration: '3 ans', deadline: days(60), status: 'approved', createdBy: amina._id },
    { type: 'internship', title: 'Analyse de trafic IoT malveillant', description: 'Stage de master sur la constitution d’un jeu de données d’attaques IoT.', supervisor: nassim._id, team: tSec._id, duration: '4 mois', deadline: days(25), status: 'pending', createdBy: nassim._id }
  ]);

  console.log('\nDonnées de démonstration créées.');
  console.log(`Comptes de démo (mot de passe : ${DEMO_PASSWORD}) :`);
  console.log('  directeur@estin.dz (directeur) · a.meziane@estin.dz (resp. IASD) · y.haddad@estin.dz (resp. SIE)');
  console.log('  s.boudiaf@estin.dz (resp. CSR) · r.amrani@estin.dz (doctorant) · f.ouali@gmail.com (associé)');
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
