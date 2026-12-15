# Note de présentation des choix

## 1. Choix techniques

| Choix | Raison |
|---|---|
| **React + Vite** | Interface réactive, adaptée mobile et ordinateur, écosystème connu des étudiants (reprise facile). |
| **Express + MongoDB** | API simple à lire ; les profils, publications et contenus ont des structures variables (listes, champs bilingues) qui se modélisent naturellement en documents. |
| **Un seul serveur en production** | Express sert l’API et le site compilé : un seul service à installer sur le serveur de l’école, une image Docker. |
| **Session en cookie httpOnly** | Le jeton n’est pas accessible au JavaScript (protection XSS) ; `sameSite=lax` limite le CSRF. |
| **Sans CSS framework ni bibliothèque UI** | Moins de dépendances à maintenir ; une seule feuille de style commentée. |
| **PDFKit** | CV et rapport générés côté serveur, sans navigateur headless (léger pour le serveur de l’école). |

## 2. Contrôle des accès (point « attention » du cahier des charges)

**Problème** : tous les étudiants et personnels ont une adresse @estin.dz, mais seuls les membres doivent accéder à l’espace.

**Solution retenue : connexion Google + liste blanche validée par la direction.**
1. Google prouve l’identité (signature vérifiée côté serveur + domaine `hd=estin.dz`).
2. Le premier passage crée seulement une **demande en attente**, avec un court message de présentation.
3. Le directeur **valide** ou **refuse** dans « Comptes ».
4. La direction peut aussi **pré-autoriser** une adresse (nouvel enseignant), pour un accès immédiat.

Alternatives écartées : se fier à une unité organisationnelle Google (dépend de la configuration de l’école, pas toujours tenue à jour) ; une liste d’e-mails dans un fichier (oblige à intervenir sur le serveur).

**Associés extérieurs** : l’administration crée le compte et obtient un **lien d’activation à usage unique** (14 jours) ; l’associé choisit son mot de passe (haché avec bcrypt). Pas de mot de passe envoyé en clair, pas de serveur mail requis.

## 3. Adaptations par rapport au cahier des charges

- **Rôles** : responsable d’équipe = *attribut de l’équipe* (champ « responsable ») plutôt qu’un rôle global → changer de responsable se fait en un clic, et les droits suivent automatiquement. Directeur et administrateur ont les mêmes pouvoirs ; seul l’administrateur peut nommer un autre administrateur.
- **Visibilité** : réglable **champ par champ** (e-mail, téléphone, bureau, bio, photo, liens, formation, expérience), **travail par travail**, et pour la fiche entière (retrait de l’annuaire public).
- **Fusion d’équipes** : tout le contenu est rattaché à l’équipe cible et l’ancienne URL **redirige** (liens externes non cassés). Une équipe n’est jamais supprimée si elle a des membres : elle est **archivée**.
- **Publications** : une offre publiée par un responsable dans sa propre équipe est validée d’office (inutile de se valider soi-même). La direction peut masquer ou supprimer une publication.
- **Offres** : une modification par l’encadrant d’une offre publiée la renvoie en validation.

## 4. Gestion dynamique des publications — propositions

Implémenté :
- import par **DOI** via Crossref (métadonnées complètes) ;
- import par **ORCID** (liste des travaux, détection des doublons par DOI, enrichissement Crossref) ;
- **rattachement automatique** des auteurs aux membres et des publications aux équipes ;
- **export BibTeX** de n’importe quelle sélection (équipe, auteur, année, type).

Pistes pour la suite :
- synchronisation **périodique** ORCID (tâche nocturne qui propose les nouvelles publications au membre) ;
- import **HAL** et **DBLP** (API ouvertes) et import d’un fichier **BibTeX** existant ;
- dépôt du **PDF** en accès ouvert quand l’éditeur l’autorise ;
- métriques (citations via OpenAlex) sur le tableau de bord.

## 5. Bonus et « souhaitables » réalisés

Calendrier d’événements, pages projets, recherche globale, version anglaise (interface + champs `_en`), 2 modèles de CV FR/EN, candidature en ligne, tableau de bord, **rapport d’activité annuel PDF**, préparation de la réservation (cf. guide admin §6).

## 6. Sécurité et données personnelles (loi 18-07)

- Filtrage de la visibilité **côté serveur** : une donnée privée n’est jamais envoyée au navigateur d’un visiteur.
- Les CV des candidats sont stockés hors du dossier public et servis par une route authentifiée.
- Limitation du nombre de requêtes sur la connexion, le contact et les candidatures.
- En-têtes de sécurité (Helmet, CSP), validation des types et tailles de fichiers, protection contre l’affectation de masse (liste blanche des champs modifiables).

## 7. Limites connues

- Pas d’envoi automatique d’e-mails (lien d’invitation à transmettre manuellement) : prévoir Nodemailer + serveur SMTP de l’école.
- L’association auteurs ↔ membres repose sur le nom : homonymes possibles, corrigeables dans le formulaire.
- Le contenu des actualités est en texte simple (paragraphes) ; un éditeur riche (Markdown) pourrait être ajouté.
