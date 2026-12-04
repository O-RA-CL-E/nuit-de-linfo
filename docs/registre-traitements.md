# Registre des activités de traitement (RGPD, article 30)

> **Brouillon** (défi « Conforme by design », Nuit de l'Info 2026).
> Les passages **[À COMPLÉTER]** et **[MESURE D'AUDIENCE]** doivent être remplis par l'équipe avant la mise en ligne.
> Rédigé d'après ce que le site fait réellement (audit du 4 décembre 2026, voir la dernière partie).

Dernière mise à jour : 4 décembre 2026.

## Responsable du traitement

| Rubrique | Valeur |
|---|---|
| Organisme | Équipe « Les claude-o », projet étudiant non commercial de la Nuit de l'Info 2026, IUT du Littoral Côte d'Opale |
| Représentant | [À COMPLÉTER : nom du ou de la responsable] |
| Contact | [À COMPLÉTER : adresse électronique de contact] |
| Délégué à la protection des données | Aucun (non obligatoire pour ce projet) |
| Site concerné | Musée des réussites de l'Humanité : [À COMPLÉTER : adresse du site en ligne] |

## Traitement n° 1 : journaux techniques du serveur web

| Rubrique | Valeur |
|---|---|
| Finalité | Faire fonctionner le site, assurer sa sécurité (détection d'attaques et d'abus), diagnostiquer les pannes |
| Base légale | Intérêt légitime (RGPD, art. 6.1.f) |
| Personnes concernées | Visiteurs du site |
| Données | Adresse IP, date et heure, adresse demandée, code de réponse, taille transférée, user-agent, referer |
| Source | Collecte automatique par le serveur de l'hébergeur (le code du site n'en collecte aucune) |
| Destinataires | L'hébergeur : [À COMPLÉTER : raison sociale] |
| Sous-traitant | L'hébergeur : [À COMPLÉTER : raison sociale, adresse] (à vérifier : il peut aussi être responsable de ses propres journaux de sécurité) |
| Transfert hors UE | [À COMPLÉTER : « aucun » si l'hébergeur et ses serveurs sont dans l'UE, sinon le pays et la garantie utilisée (décision d'adéquation, clauses contractuelles types)] |
| Durée de conservation | [À COMPLÉTER : durée fixée par l'hébergeur] |
| Mesures de sécurité | HTTPS [À COMPLÉTER : à vérifier chez l'hébergeur] ; accès aux journaux réservé à l'hébergeur ; aucune ressource tierce chargée par le site |

## Traitement n° 2 : mesure d'audience

| Rubrique | Valeur |
|---|---|
| État | **Non mis en place** à la date de ce registre |
| Description | [MESURE D'AUDIENCE] |

Si une solution est installée, remplir : outil et hébergeur, finalité (statistiques anonymes de fréquentation uniquement), données traitées, base légale, durée de vie du traceur (13 mois maximum), durée de conservation (25 mois maximum), transfert hors UE, moyen de s'opposer.

## Traitement n° 3 : demandes d'exercice des droits

À tenir seulement quand une adresse de contact est publiée.

| Rubrique | Valeur |
|---|---|
| Finalité | Répondre aux demandes d'accès, de rectification, d'effacement, de limitation et d'opposition |
| Base légale | Obligation légale (RGPD, art. 6.1.c, articles 12 à 21) |
| Personnes concernées | Personnes qui écrivent à l'adresse de contact |
| Données | Nom, adresse électronique, contenu du message |
| Destinataires | Membres de l'équipe chargés de répondre |
| Transfert hors UE | [À COMPLÉTER : selon le service de messagerie utilisé] |
| Durée de conservation | [À COMPLÉTER : par exemple le temps de traiter la demande] |

## Ce qui n'est pas un traitement de données personnelles

| Fonction | Pourquoi |
|---|---|
| Boutons de partage (X, Facebook, LinkedIn, Bluesky) | Simples liens `<a href>` (`js/partage.js`) : aucun script, iframe, image ou police de ces réseaux ; aucune requête avant le clic ; `rel="noopener noreferrer"`. Après le clic, le réseau choisi est seul responsable de ce qu'il traite. |
| « Copier le lien » | Écrit l'adresse du site dans le presse-papiers de l'appareil, sans rien envoyer. |
| « Partager… » | Ouvre le menu de partage du système (`navigator.share`) ; le site ne reçoit rien. |
| Visite 3D, version texte | Tous les fichiers (modèles, images, données, Three.js) viennent du serveur du site ; aucun stockage sur l'appareil. |

## Preuves (audit du 4 décembre 2026)

Site servi en local (`python -m http.server`), pages ouvertes dans Chrome sans interface avec un profil neuf :

| Page | Ressources chargées | Hors du serveur du site | Cookies | localStorage / sessionStorage | IndexedDB / Cache Storage / service workers |
|---|---|---|---|---|---|
| `index.html` (visite 3D complète) | 43 (2 CSS, 16 JS, 2 GLB, 1 JSON, 22 WebP), partage compris | aucune | aucun | 0 / 0 | vides / 0 |
| `visite-texte.html` | 4 | aucune | aucun | 0 / 0 | aucune trace sur le disque du profil |
| `mentions-legales.html` | 1 | aucune | aucun | 0 / 0 | aucune trace sur le disque du profil |
| `confidentialite.html` | 1 | aucune | aucun | 0 / 0 | aucune trace sur le disque du profil |

- Base des cookies du profil Chrome après la visite : vide.
- Code source : aucune utilisation de `document.cookie`, `localStorage`, `sessionStorage`, `indexedDB`, `caches`, `serviceWorker`, `sendBeacon` ni `XMLHttpRequest` ; le seul `fetch` lit `data/oeuvres.json` sur le même serveur.
- Boutons de partage : journal réseau complet de Chrome (`--log-net-log`) pendant le chargement, le survol et le focus clavier de chaque lien : **aucune** occurrence de x.com, twitter, facebook, linkedin ni bsky. Les seuls autres hôtes du journal (google.com, gstatic.com) apparaissent aussi sur une page vide : ce sont les services de Chrome lui-même, pas le site.

Ces mesures portent sur l'état local du code. À refaire une fois le site en ligne, chez l'hébergeur retenu (ce qu'il ajoute lui-même : en-têtes, cookies, statistiques).
