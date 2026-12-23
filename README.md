# Site web du laboratoire LITAN — ESTIN

Site officiel du laboratoire **LITAN** : vitrine publique (équipes, membres, publications, actualités, agenda, projets, équipements, offres) et espace de travail où chaque membre gère son profil.

**Stack** : React 18 (Vite) · Express 4 · MongoDB (Mongoose) · Google Sign-In · PDFKit

---

## Fonctionnalités

| Domaine | Ce qui est fait |
|---|---|
| Vitrine | Accueil (actualités, publications, événements, chiffres clés), présentation, contact, recherche sur tout le site, **FR / EN** |
| Équipes | Page par équipe (résumé, axes, membres, publications, projets, actualités). Création / renommage / **fusion** / archivage par l’administration sans toucher au code. Le responsable met à jour sa page |
| Membres | Annuaire filtrable, fiche personnelle, **visibilité par champ** (public / membres / privé), travaux (projets, stages, encadrements…), **CV PDF automatique** (2 modèles, FR/EN) |
| Accès | Connexion **Google @estin.dz** + **validation par la direction** (un étudiant @estin.dz n’a pas accès par défaut). Associés extérieurs : **lien d’invitation + mot de passe** |
| Publications | Filtres équipe / auteur / année / type, ajout manuel, **import DOI (Crossref)**, **import ORCID**, rattachement automatique aux membres et équipes, **export BibTeX** |
| Équipements | Fiches (description, photos, caractéristiques), bouton **« Réserver »** visible uniquement par les membres, prêt pour le futur système de réservation |
| Offres | Stage / PFE / thèse / post-doc, **validation** par le responsable ou le directeur, **expiration automatique**, contact par e-mail, **candidature en ligne** (CV PDF privé) |
| Liens utiles | Liens publics ou réservés aux membres, gérés depuis l’interface |
| Événements et notifications | **Bus d’événements** (chaque action importante publie un événement, enregistré dans un **journal** consultable par la direction) et **notifications** internes (cloche avec compteur, page « Mes notifications ») + e-mail si un serveur SMTP est configuré |
| Direction | Tableau de bord (statistiques), validation des comptes et des offres, messages de contact, réglages du site, **rapport d’activité annuel PDF** |

---

## Installation (développement)

Prérequis : **Node.js ≥ 18** et **MongoDB ≥ 6** (local ou Docker).

```bash
git clone <votre-depot> litan-website
cd litan-website

# 1. Dépendances
npm run install:all

# 2. Configuration du serveur
cp server/.env.example server/.env
#   -> renseigner JWT_SECRET, MONGO_URI, GOOGLE_CLIENT_ID…

# 3. Données de démonstration + compte administrateur
npm run seed

# 4. Lancer l'API (port 5000) et le frontend (port 5173) dans deux terminaux
npm run dev:server
npm run dev:client
```

Ouvrir http://localhost:5173.

### Comptes de démonstration (créés par `npm run seed`)

| Compte | Rôle | Mot de passe |
|---|---|---|
| `admin@estin.dz` | Administrateur | valeur de `ADMIN_PASSWORD` dans `.env` |
| `directeur@estin.dz` | Directeur | `Demo-LITAN-2026` |
| `a.meziane@estin.dz` | Responsable équipe IASD | `Demo-LITAN-2026` |
| `y.haddad@estin.dz` | Responsable équipe SIE | `Demo-LITAN-2026` |
| `r.amrani@estin.dz` | Doctorant | `Demo-LITAN-2026` |
| `f.ouali@gmail.com` | Membre associé extérieur | `Demo-LITAN-2026` |

> Ces comptes utilisent la connexion par e-mail pour faciliter la démo. En production, supprimez-les (`npm run seed -- --reset --admin-only` repart d’une base vide avec seulement l’administrateur).

### Options du script de données

```bash
npm run seed                      # admin + démo (si la base est vide)
npm run seed -- --admin-only      # uniquement le compte administrateur
npm run seed -- --reset           # VIDE la base puis recrée tout
```

---

## Tests de recette automatisés

Avec les données de démonstration (`npm run seed`) et le serveur lancé :

```bash
cd server
npm run test:recette                                   # http://localhost:5000
BASE_URL=https://litan.onrender.com npm run test:recette   # environnement de recette
```

Le script vérifie 41 points (pages publiques, contrôle d’accès, formulaires, événements, notifications, PDF) et crée quelques données de test : à lancer sur une base de recette, pas en production.

## Configurer la connexion Google (compte de l’école)

1. Dans [Google Cloud Console](https://console.cloud.google.com/) (projet rattaché à l’organisation estin.dz, à demander à l’école) : **API et services → Identifiants → Créer un ID client OAuth → Application Web**.
2. **Origines JavaScript autorisées** : `http://localhost:5173` (dev) et `https://litan.estin.dz` (prod).
3. Copier l’ID client dans `server/.env` → `GOOGLE_CLIENT_ID=…`.
4. `ALLOWED_DOMAIN=estin.dz` : le serveur vérifie la signature du jeton Google **et** le domaine (`hd`).

---

## Déploiement sur le serveur de l’école

### Option A — Docker (recommandée)

```bash
cp server/.env.example server/.env     # NODE_ENV=production, CLIENT_URL=https://litan.estin.dz
docker compose up -d --build
docker compose exec app npm run seed -- --admin-only
```

L’application écoute sur le port 5000 ; placer un reverse proxy (Nginx) avec HTTPS devant :

```nginx
server {
  server_name litan.estin.dz;
  client_max_body_size 10m;
  location / { proxy_pass http://127.0.0.1:5000; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto $scheme; }
}
```

### Option B — Node directement

```bash
npm run install:all
npm run build                 # construit client/dist
cd server && NODE_ENV=production node src/index.js   # (ou avec pm2)
```

En production, Express sert à la fois l’API (`/api`) et le site compilé.

**Sauvegardes** : base MongoDB (`mongodump`) + dossier `server/uploads/` (photos, CV des candidats).

---

## Structure du projet

```
litan-website/
├── client/                  # Frontend React (Vite)
│   └── src/
│       ├── api.js           # client HTTP
│       ├── context/         # session (Auth) et langue (FR/EN)
│       ├── i18n/            # textes de l'interface fr.js / en.js
│       ├── components/      # Layout, UI, formulaires, CrudManager générique
│       ├── pages/public/    # vitrine
│       ├── pages/member/    # espace membre / responsable d'équipe
│       ├── pages/admin/     # administration
│       └── styles/main.css
├── server/                  # API Express
│   └── src/
│       ├── models/          # schémas Mongoose
│       ├── routes/          # routes REST
│       ├── middleware/      # authentification, droits, upload
│       ├── utils/           # visibilité, BibTeX, DOI/ORCID, PDF
│       ├── seed.js          # données initiales
│       └── index.js
├── docs/                    # guides et note de choix
├── Dockerfile
└── docker-compose.yml
```

## Aperçu de l’API

| Méthode | Route | Accès |
|---|---|---|
| POST | `/api/auth/google` · `/api/auth/login` · `/api/auth/activate` | public |
| GET | `/api/home` · `/api/settings` · `/api/search?q=` | public |
| GET | `/api/teams` · `/api/teams/:slug` | public |
| POST/PUT | `/api/teams` (création : direction) · `/api/teams/:id` (responsable) · `/api/teams/:id/merge` | restreint |
| GET | `/api/users` · `/api/users/:id` · `/api/users/:id/cv?template=&lang=` | public (filtré selon la visibilité) |
| GET/PUT | `/api/users/me/profile` | membre |
| GET | `/api/publications` · `/api/publications/export.bib` | public |
| POST | `/api/publications` · `/import/doi` · `/import/orcid` · `/import/orcid/save` | membre |
| CRUD | `/api/news` · `/api/events` · `/api/projects` · `/api/equipment` | lecture publique, écriture responsable/direction |
| CRUD | `/api/links` | lecture (publics/internes), écriture direction |
| CRUD | `/api/offers` · `/api/offers/:id/review` · `/api/offers/:id/apply` | voir guide |
| GET | `/api/stats` · `/api/report/:year` · `/api/admin/users` | direction |

## Ajouter une langue ou un texte

- Textes de l’interface : `client/src/i18n/fr.js` et `en.js` (mêmes clés).
- Contenus : chaque contenu a des champs `xxx_en` facultatifs ; s’ils sont vides, le français s’affiche.

## Documentation

- [Guide des membres, responsables et directeur](docs/GUIDE_UTILISATEUR.md)
- [Guide de l’administrateur](docs/GUIDE_ADMIN.md)
- [Note de présentation des choix](docs/NOTE_CHOIX.md)
