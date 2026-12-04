# Registre des activités de traitement (RGPD, article 30)

Site décrit : **https://claude-o.viewdns.net/** (branche `site-musee`, déployée automatiquement), d'après l'audit du site en ligne du 4 décembre 2026 (preuves en fin de document).
Dispositif décrit d'après l'état réel du serveur communiqué par l'hébergeur (Caddy 2.6, logrotate, GoAccess 1.9.3).

Dernière mise à jour : 4 décembre 2026.

## Responsable du traitement

| Rubrique | Valeur |
|---|---|
| Organisme | Équipe « Les claude-o », projet étudiant non commercial de la Nuit de l'Info 2026, IUT du Littoral Côte d'Opale (Calais) |
| Représentant | Kassim Hanzouli, pour l'équipe |
| Contact | ethan.lafhaj@etu.univ-littoral.fr |
| Délégué à la protection des données | Aucun (non obligatoire pour ce projet) |
| Hébergement | Auto-hébergement par un membre de l'équipe : Ethan Lafhaj, particulier, Marquise : conteneur Debian sur son serveur personnel en France (connexion Orange), serveur web Caddy 2.6, HTTPS Let's Encrypt |

## Prestataires techniques

| Prestataire | Rôle | Données des visiteurs vues | Pays / transfert |
|---|---|---|---|
| Orange | Accès Internet du serveur | Trafic chiffré (HTTPS) en transit, comme tout fournisseur d'accès | France |
| No-IP (Vitalwerks Internet Solutions, LLC) | DNS dynamique : `claude-o.viewdns.net` → IP du serveur | IP du **résolveur DNS** du visiteur, nom demandé, heure ; parfois un sous-réseau tronqué du visiteur (option ECS du résolveur). Pas les pages consultées | États-Unis : **transfert hors UE sans garantie formelle**. No-IP **n'est pas** certifié au Data Privacy Framework (liste officielle consultée le 04/12/2026) et sa politique ne mentionne pas de clauses contractuelles types. Rôle limité à la résolution DNS |
| Let's Encrypt | Certificat TLS | Aucune | — |

## Traitement n° 1 : journaux du serveur web (Caddy)

| Rubrique | Valeur |
|---|---|
| Finalités | 1) Sécurité et bon fonctionnement du site (détection d'attaques, diagnostic) ; 2) source de la mesure d'audience agrégée (traitement n° 2) |
| Base légale | Intérêt légitime (RGPD, art. 6.1.f) |
| Personnes concernées | Visiteurs du site |
| Données | Journal JSON `/var/log/caddy/access.log`, **créé pour ce traitement** : IP **tronquée dès l'écriture** (`request>remote_ip`, filtre `ip_mask` : 16 bits gardés en IPv4, 32 en IPv6) et port source, date et heure, méthode, hôte et adresse demandée, protocole, en-têtes de la requête (dont user-agent, langue, referer), paramètres TLS, code de réponse, taille, durée, en-têtes de réponse. En-têtes `Cookie`, `Authorization`, `Proxy-Authorization` supprimés |
| Source | Collecte automatique par le serveur ; le code du site n'envoie aucune donnée |
| Destinataires | L'hébergeur, administrateur du serveur, uniquement |
| Transfert hors UE | Aucun : stockage sur le serveur de l'hébergeur, en France |
| Durée de conservation | 30 jours : logrotate (`daily`, `rotate 30`, `maxage 30`, `copytruncate`) |
| Sécurité | Accès au serveur réservé à l'hébergeur ; fichier appartenant au service Caddy ; HTTPS obligatoire (TLS 1.3, HSTS) |

## Traitement n° 2 : mesure d'audience (GoAccess)

| Rubrique | Valeur |
|---|---|
| Finalité | Statistiques de fréquentation anonymes et agrégées, et rien d'autre |
| Base légale | Intérêt légitime (RGPD, art. 6.1.f). Pas de consentement : aucun traceur, rien n'est lu ni écrit sur l'appareil (art. 82 non applicable) ; conditions d'exemption de la CNIL respectées (voir [mesure-audience.md](mesure-audience.md)) |
| Données | Agrégats calculés depuis les journaux du traitement n° 1 : visites et pages vues par jour, pages, navigateurs, systèmes, sites de provenance. Pas de liste d'IP (`--ignore-panel=HOSTS`), IP de nouveau masquées par GoAccess (`--anonymize-ip`) |
| Outil | GoAccess 1.9.3 (logiciel libre) sur le serveur de l'hébergeur, format JSON personnalisé basé sur `request.remote_ip`, base persistante (`--persist` / `--restore`), mise à jour toutes les 10 min par un timer systemd ; aucun script dans les pages, aucun service extérieur |
| Destinataires | Membres de l'équipe, via `/stats/` protégé par `basicauth` (mot de passe haché en bcrypt), CSP propre à la route, `Cache-Control: no-store` |
| Transfert hors UE | Aucun |
| Durée de conservation | Journaux bruts : 30 jours ; agrégats : 750 jours au plus (moins de 25 mois, `--keep-last=750`) |
| Droit d'opposition | Par e-mail au contact ; exclusion des visites indiquées (IP et heure) |

## Traitement n° 3 : demandes d'exercice des droits

| Rubrique | Valeur |
|---|---|
| Finalité | Répondre aux demandes d'accès, de rectification, d'effacement, de limitation et d'opposition |
| Base légale | Obligation légale (RGPD, art. 6.1.c, articles 12 à 21) |
| Personnes concernées | Personnes qui écrivent à l'adresse de contact |
| Données | Nom, adresse électronique, contenu du message, éventuellement IP et heures de visite fournies par la personne |
| Destinataires | Membres de l'équipe chargés de répondre |
| Transfert hors UE | Possible. L'adresse de contact est une adresse étudiante de l'Université du Littoral Côte d'Opale, dont la messagerie est **Google Workspace** (enregistrement MX `smtp.google.com`, SPF `_spf.google.com`, vérifiés le 04/12/2026 avec `nslookup`), et non un serveur de l'université. Les messages peuvent donc être traités par Google hors de l'UE, notamment aux États-Unis ; Google LLC est certifié au Data Privacy Framework (liste officielle consultée le 04/12/2026) |
| Durée de conservation | Le temps de traiter la demande, puis suppression |

## Stockage sur l'appareil exempté de consentement (art. 82)

| Élément | Détail |
|---|---|
| Clé | `musee2046-cyber` (localStorage), écrite par `js/cyber.js` |
| Finalité | Garder la progression du Cyber Escape Challenge pour pouvoir le reprendre |
| Contenu | `{"verrou", "indices", "debut", "fin", "expire"}` : verrou atteint, indices utilisés, heures de début et de fin, date d'expiration. Aucune donnée d'identité, aucune réponse |
| Quand c'est écrit | À l'ouverture du défi, à chaque indice et à chaque verrou ouvert ; jamais lors d'une simple visite |
| Transmission | Aucune : la valeur reste dans le navigateur |
| Exemption | Strictement nécessaire à un service demandé expressément par l'utilisateur (jouer au défi et le reprendre) |
| Durée | 30 jours après la première sauvegarde (date `expire` non prolongée) ; sauvegarde expirée supprimée au chargement |
| Effacement | Bouton « Effacer ma progression » dans le défi, ou « Effacer les données du site » dans le navigateur |

## Ce qui n'est pas un traitement de données personnelles

| Fonction | Pourquoi |
|---|---|
| Boutons de partage (X, Facebook, LinkedIn, Bluesky) | Simples liens `<a href>` (`js/partage.js`) : aucun script, iframe, image ou police de ces réseaux ; aucune requête avant le clic ; `rel="noopener noreferrer"`. Après le clic, le réseau choisi est seul responsable de ce qu'il traite |
| « Copier le lien », « Partager… » | Presse-papiers ou menu de partage de l'appareil ; le site ne reçoit rien |
| Visite 3D, version texte | Tous les fichiers (modèles, images, données, Three.js) viennent du serveur du site |

## Protection dès la conception (en place sur le site en ligne)

| Mesure | Preuve |
|---|---|
| HTTPS TLS 1.3, certificat Let's Encrypt, redirection http → https (308) | `openssl s_client`, `curl -I http://…` |
| HSTS `max-age=31536000` | En-tête `Strict-Transport-Security` |
| CSP stricte : `default-src 'none'`, scripts `'self'` + 3 empreintes, `frame-ancestors 'none'`, `form-action 'none'` | En-tête `Content-Security-Policy` |
| `Referrer-Policy: no-referrer` | En-tête |
| `Permissions-Policy` : caméra, micro, géolocalisation, paiement, USB désactivés | En-tête |
| `X-Content-Type-Options: nosniff`, COOP et CORP `same-origin` | En-têtes |
| Aucun cookie, aucune ressource tierce, partage sans SDK | Audit ci-dessous |
| IP tronquées, agrégats seulement, durées limitées | [mesure-audience.md](mesure-audience.md) |

## Preuves : audit du site en ligne (4 décembre 2026)

Chrome sans interface, profil neuf, piloté par le protocole DevTools.

| Page | Requêtes | Domaines contactés | Cookies | Stockage |
|---|---|---|---|---|
| Accueil | 19 (1 page, 1 CSS, 17 JS) | claude-o.viewdns.net uniquement | aucun | rien |
| Visite 3D | 53 (31 `fetch` : modèles, données ; 22 images) | uniquement | aucun | rien |
| Défi cyber (joué jusqu'au bout) | 19 | uniquement | aucun | `musee2046-cyber` seulement |
| Version texte | 5 | uniquement | aucun | rien |
| Mentions légales, confidentialité | 2 chacune | uniquement | aucun | rien |

- Aucun en-tête `Set-Cookie`, base des cookies de Chrome vide ; sessionStorage, IndexedDB, Cache Storage vides ; aucun service worker.
- Hébergement : `claude-o.viewdns.net` → adresse IP résidentielle Orange (AS3215, registre RIPE), France ; serveurs de noms `nf*.no-ip.com` ; serveur Caddy ; certificat Let's Encrypt valable du 04/12/2026 au 04/03/2027.
- Version déployée : les 55 fichiers servis sont identiques à la branche `site-musee` (commit 28d1475 au moment de l'audit).
- Branche `defi-conforme` (partage + modifications du défi) testée en local avec **les mêmes en-têtes que le site en ligne** (CSP comprise) : aucune violation de CSP, aucune requête externe, aucune erreur console hors messages propres à Chrome sans interface (Pointer Lock, rendu logiciel) ; journal réseau complet de Chrome sans aucune requête vers x.com, facebook, linkedin ou bsky avant un clic.

- Après application du dispositif (4 décembre 2026) : IP tronquée vérifiée sur le serveur (`127.0.0.1` → `127.0.0.0`) ; `/stats/` répond 401 sans identifiants, avec `WWW-Authenticate: Basic`, sa propre CSP et `Cache-Control: no-store` ; le dossier `docs/` n'est plus servi par le site (404) mais reste public sur GitHub.

## Journal des incidents

| Date et heure | Incident | Données concernées | Mesures | Qualification |
|---|---|---|---|---|
| 04/12/2026, vers 5 h 51 | Site indisponible environ 1 minute lors du redémarrage de Caddy après la création du journal d'accès : le fichier `/var/log/caddy/access.log` appartenait à `root`, le service Caddy ne pouvait pas l'ouvrir | **Aucune** : aucune donnée personnelle perdue, modifiée, divulguée ou rendue accessible | Propriétaire du fichier corrigé (`chown` vers l'utilisateur du service Caddy), redémarrage vérifié ; point de vigilance ajouté dans [mesure-audience.md](mesure-audience.md) | Incident de disponibilité du service. **Pas une violation de données personnelles** au sens de l'art. 4.12 du RGPD : ni notification à la CNIL (art. 33), ni information des personnes (art. 34). Consigné ici par bonne pratique |
