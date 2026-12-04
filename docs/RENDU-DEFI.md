# Défi « Conforme by design » — rendu de l'équipe Les claude-o

Musée des réussites de l'Humanité (2006-2046), Nuit de l'Info 2026, IUT du Littoral Côte d'Opale (Calais).

## Liens

| | |
|---|---|
| Site | https://claude-o.viewdns.net/ |
| Mentions légales | https://claude-o.viewdns.net/mentions-legales.html |
| Politique de confidentialité | https://claude-o.viewdns.net/confidentialite.html |
| Code (branche du défi) | https://github.com/O-RA-CL-E/nuit-de-linfo/tree/defi-conforme |
| Registre des traitements (art. 30), avec journal des incidents | [`docs/registre-traitements.md`](registre-traitements.md) |
| Dispositif de mesure d'audience | [`docs/mesure-audience.md`](mesure-audience.md) |
| Statistiques | https://claude-o.viewdns.net/stats/ : **accès réservé à l'équipe** ; un identifiant sera fourni au jury sur demande |

Le site en ligne correspond à la branche `site-musee`, dans laquelle `defi-conforme` a été fusionnée.

## 1. Boutons de partage sans traceur

- **Mise en œuvre** (`js/partage.js`, `css/partage.css`) : X, Facebook, LinkedIn et Bluesky sont de **simples liens** `<a href>` vers leurs adresses de partage, ouverts dans un nouvel onglet avec `rel="noopener noreferrer"`. Aucun SDK, script, iframe, image ou police de ces réseaux : les icônes sont des SVG dessinés par nous. S'y ajoutent « Copier le lien » (presse-papiers) et « Partager… » (`navigator.share`, seulement si le navigateur le propose). Accessibles : `aria-label`, clavier, focus visible, annonce « Lien copié » en `aria-live`.
- **Preuve qu'aucune requête ne part avant le clic** : journal réseau complet de Chrome (`--log-net-log`) pendant le chargement, le survol et le focus clavier de chaque lien : **aucune** occurrence de x.com, twitter, facebook, linkedin ou bsky (les seuls autres hôtes, google.com et gstatic.com, apparaissent aussi sur une page vide : c'est Chrome lui-même). Résolution DNS anticipée coupée (`x-dns-prefetch-control: off`). Testé avec la CSP du site en ligne : aucune violation.
- **Pourquoi aucun consentement** : l'article 82 de la loi Informatique et Libertés vise la lecture ou l'écriture d'informations sur l'appareil. Rien n'est lu ni écrit avant le clic, et le clic est une demande expresse de l'utilisateur.

## 2. Mesure d'audience sans traceur

- **Dispositif** : un journal d'accès Caddy **créé pour l'occasion**, au format JSON, avec l'IP **tronquée dès l'écriture** (filtre `ip_mask` : 16 bits gardés en IPv4, 32 en IPv6 ; vérifié : `127.0.0.1` → `127.0.0.0`) et les en-têtes `Cookie`, `Authorization` et `Proxy-Authorization` supprimés. GoAccess, sur le même serveur, en tire toutes les 10 minutes des **statistiques agrégées** (visites et pages vues par jour, pages, navigateurs, provenance), sans liste d'IP, dans une base persistante.
- **Durées** : journaux bruts **30 jours** (logrotate quotidien) ; agrégats **750 jours au plus** (moins de 25 mois), recyclés automatiquement par GoAccess (`--keep-last=750`). Tout reste sur le serveur de l'hébergeur, en France.
- **Pourquoi aucun consentement** : aucun script de mesure, aucun cookie, **aucun accès au terminal** du visiteur : l'article 82 ne s'applique pas. Les conditions de la CNIL pour la mesure d'audience exemptée sont de toute façon respectées : finalité limitée aux statistiques, résultats anonymes et agrégés, aucun croisement, aucun suivi entre sites, conservation de 25 mois au plus. Base légale des journaux : intérêt légitime (RGPD, art. 6.1.f).
- **Droit d'opposition** : par e-mail à l'adresse de contact ; les IP étant tronquées, la personne indique son IP et l'heure de ses visites, que nous excluons des statistiques.
- **Accès aux statistiques** : `/stats/` protégé par identifiant et mot de passe (haché en bcrypt), avec sa propre CSP et `Cache-Control: no-store` ; réponse 401 sans identifiants.

## 3. Le seul stockage sur l'appareil : la progression du défi cyber

- Clé `musee2046-cyber` (localStorage) : verrou atteint, indices utilisés, heures de début et de fin, date d'expiration. Rien n'est envoyé au serveur.
- Écrite **seulement quand le visiteur lance le défi** : stockage strictement nécessaire à un service expressément demandé, donc **exempté de consentement** (art. 82).
- **30 jours au plus** (date d'expiration fixée à la création, jamais prolongée ; une sauvegarde expirée est supprimée au chargement) et bouton **« Effacer ma progression »** dans le défi, avec message annoncé aux lecteurs d'écran.

## 4. Privacy by design, vérifié sur le site en ligne

- **Aucune ressource tierce** : Three.js, modèles 3D, images et polices sont servis par notre serveur (audit : 0 requête vers un autre domaine sur l'accueil, la visite 3D, le défi, la version texte et les pages légales).
- **Aucun cookie** (aucun en-tête `Set-Cookie`), pas de sessionStorage, d'IndexedDB ni de service worker.
- **CSP stricte** : `default-src 'none'`, scripts limités au site et à 3 empreintes, `frame-ancestors 'none'`, `form-action 'none'`.
- `Referrer-Policy: no-referrer`, `Permissions-Policy` (caméra, micro, géolocalisation, paiement, USB coupés), `nosniff`, COOP/CORP.
- **HTTPS** TLS 1.3 (Let's Encrypt), redirection http → https, **HSTS** 1 an.
- Documentation technique (`docs/`) non servie par le site ; publique sur GitHub mais sans aucun secret.

## 5. Limites assumées

- **Adresse de l'hébergeur « communiquée sur demande »** : le site est auto-hébergé par un étudiant chez lui. La LCEN (art. 1-1, I, 4°) demande le nom, l'adresse et le téléphone de l'hébergeur, et l'anonymat des éditeurs non professionnels (art. 1-1, II) suppose que le nom et l'adresse de l'hébergeur soient publiés. Pour un projet étudiant d'une nuit, nous avons choisi de ne pas publier une adresse personnelle ; **en production, l'adresse complète serait obligatoire** (ou un hébergeur professionnel).
- **DNS dynamique No-IP** (Vitalwerks Internet Solutions, LLC, États-Unis) : son rôle se limite à la résolution du nom `claude-o.viewdns.net`. Il voit en général l'IP du **résolveur DNS** du visiteur (pas celle du visiteur), le nom demandé et l'heure, parfois un sous-réseau tronqué (ECS) ; jamais les pages consultées. C'est un **transfert hors UE sans garantie formelle** : No-IP **n'est pas** certifié au Data Privacy Framework (liste officielle consultée le 4 décembre 2026) et sa politique ne mentionne pas de clauses contractuelles types.
- **Messagerie de contact** : l'adresse étudiante de l'université utilise Google Workspace (MX `smtp.google.com`) ; un message peut être traité hors UE, par Google LLC, certifié au Data Privacy Framework.
- **Disponibilité** : coupure d'environ 1 minute à 5 h 51 lors de la mise en place du journal (droits du fichier), sans aucune donnée concernée ; consignée dans le journal des incidents du registre.

## 6. Textes de référence

- RGPD (règlement UE 2016/679) : art. 4.12 (violation de données), 5 (minimisation, limitation de conservation), 6.1.f (intérêt légitime), 13 (information), 15 à 21 (droits), 25 (protection dès la conception), 30 (registre), 33 et 34 (violations).
- Loi Informatique et Libertés, art. 82 (transposition de l'art. 5.3 de la directive ePrivacy 2002/58/CE) : consentement aux traceurs et exemptions.
- CNIL, lignes directrices et recommandation « cookies et autres traceurs » (délibérations n° 2020-091 et 2020-092 du 17 septembre 2020) ; fiche « Cookies : solutions pour les outils de mesure d'audience ».
- LCEN (loi n° 2004-575 du 21 juin 2004), art. 1-1 (mentions légales, ancien art. 6 renuméroté par la loi SREN n° 2024-449 du 21 mai 2024).
