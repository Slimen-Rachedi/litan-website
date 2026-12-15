# Guide de l’administrateur

## 1. Rôles et droits

| Rôle | Attribution | Droits |
|---|---|---|
| Visiteur | — | Contenus publics |
| Membre (permanent ou associé) | Compte validé | Son profil, ses publications, ses offres ; contenus « membres » ; bouton Réserver |
| Responsable d’équipe | Champ « Responsable » de l’équipe | + page, contenus et validation des offres **de son équipe** |
| Directeur | Rôle `director` | + tous les contenus, comptes, équipes, tableau de bord, rapport |
| Administrateur | Rôle `admin` | Comme le directeur + peut nommer d’autres administrateurs |

Règles de sécurité appliquées **côté serveur** (pas seulement dans l’interface) :
- seule la direction crée, renomme, fusionne ou archive les équipes ;
- personne ne peut modifier son propre rôle ou statut (évite de se bloquer) ;
- un responsable ne peut publier que pour l’équipe qu’il dirige ;
- les CV des candidats ne sont téléchargeables que par l’encadrant, le responsable et la direction.

## 2. Premier démarrage

```bash
cp server/.env.example server/.env
# éditer : JWT_SECRET (long, aléatoire), MONGO_URI, GOOGLE_CLIENT_ID, ADMIN_EMAIL, ADMIN_PASSWORD, CLIENT_URL
npm run seed -- --admin-only
```

Se connecter avec `ADMIN_EMAIL` / `ADMIN_PASSWORD` (formulaire « Membres associés extérieurs »), puis :
1. **Réglages du site** : nom, présentation, coordonnées.
2. **Équipes** : créer les équipes.
3. **Comptes** : nommer le directeur (rôle Directeur) — ou cumuler le rôle.
4. Désigner les responsables dans chaque équipe.
5. Changer le mot de passe admin (**Mon espace → Mot de passe**).

## 3. Variables d’environnement (`server/.env`)

| Variable | Rôle |
|---|---|
| `PORT` | Port de l’API (5000) |
| `NODE_ENV` | `production` en prod (cookies sécurisés HTTPS) |
| `CLIENT_URL` | URL publique du site (CORS + liens d’invitation) |
| `MONGO_URI` | Connexion MongoDB |
| `JWT_SECRET` | Clé de signature des sessions — **à garder secrète** |
| `JWT_EXPIRES_IN` | Durée de session (7d) |
| `GOOGLE_CLIENT_ID` | ID client OAuth Google |
| `ALLOWED_DOMAIN` | Domaine autorisé pour Google (`estin.dz`) |
| `RESERVATION_BASE_URL` | URL du futur système de réservation (voir §6) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Compte créé par le script `seed` |

## 4. Exploitation

- **Logs** : `docker compose logs -f app` (ou pm2 logs).
- **Expiration des offres** : vérifiée au démarrage puis toutes les heures.
- **Sauvegarde** :
  ```bash
  docker compose exec mongo mongodump --archive=/data/db/backup.gz --gzip --db litan
  # + copier le volume uploads (photos, CV)
  ```
- **Mise à jour** : `git pull && docker compose up -d --build`.

## 5. Ajouter une fonctionnalité (pour les successeurs)

- Nouveau type de contenu simple : modèle dans `server/src/models/Content.js`, routeur avec la fabrique `crud()` dans `server/src/routes/content.js`, configuration de formulaire dans `client/src/components/contentConfigs.jsx` → la gestion (liste + formulaire) est automatique via `CrudManager`.
- Nouveau texte d’interface : ajouter la clé dans `client/src/i18n/fr.js` **et** `en.js`.

## 6. Préparation de la réservation du matériel

La réservation est un projet séparé. Le site est déjà prêt :
- chaque équipement a un champ **Réservable** et un champ **Lien de réservation** ;
- si ce lien est vide et que `RESERVATION_BASE_URL` est défini, le bouton pointe vers `RESERVATION_BASE_URL/<id de l’équipement>` ;
- l’API ne transmet ce lien **qu’aux membres connectés** (permanents et associés) ; les visiteurs voient seulement « Réservation réservée aux membres » ;
- le futur système peut réutiliser la même base d’utilisateurs : `GET /api/auth/me` (cookie de session) indique si la personne est membre, et `GET /api/equipment` fournit le catalogue.

## 7. Dépannage

| Problème | Solution |
|---|---|
| « Connexion Google non configurée » | `GOOGLE_CLIENT_ID` manquant dans `.env` |
| Google : erreur d’origine | Ajouter l’URL du site dans les « Origines JavaScript autorisées » |
| « Seuls les comptes @estin.dz… » | La personne utilise un compte Gmail personnel |
| Session perdue en prod | Le site doit être servi en HTTPS (cookie `secure`) |
| Import DOI/ORCID échoue | Le serveur doit pouvoir accéder à `api.crossref.org` et `pub.orcid.org` |
