<h1 align="center">Musée 2046</h1>

<p align="center">
  <strong>Le musée des réussites de l'Humanité, de 2006 à 2046, à visiter en 3D dans le navigateur.</strong><br>
  Équipe <strong>Les claude-o</strong> · Nuit de l'Info 2026 · IUT du Littoral Côte d'Opale (Calais)
</p>

<p align="center">
  <a href="https://claude-o.viewdns.net"><strong>▶ Visiter le musée</strong></a> ·
  <a href="https://claude-o.viewdns.net/visite-texte.html">Version texte</a> ·
  <a href="#les-défis">Les défis</a> ·
  <a href="#lancer-le-projet-en-local">Lancer en local</a>
</p>

<p align="center"><img src="docs/captures/exterieur.webp" alt="Le palais du musée, au sommet d'un grand escalier bordé d'arbres roses, au-dessus des nuages" width="820"></p>

De retour de 2046, on visite un palais flottant au-dessus des nuages, dans un style rétro inspiré des jeux de tir
des années 90 : un grand hall et cinq salles qui retracent les grandes réussites humaines de 2006 à 2046, à
parcourir librement en vue subjective.

## Le projet en bref

- **Un musée en 3D temps réel** : extérieur et intérieur modélisés dans Blender, textures pixel générées par script,
  rendus avec Three.js. Aucun asset tiers.
- **Cinq salles, une frise du temps** : des années de rupture (2006-2023) au futur, en passant par le présent.
  Chaque œuvre a sa fiche (touche `E`) ; auteurs, sources et licences des images dans [CREDITS.md](CREDITS.md).
- **Accessible** : une [version texte](https://claude-o.viewdns.net/visite-texte.html) présente les mêmes salles et
  les mêmes œuvres, utilisable au clavier et au lecteur d'écran.
- **Respect de la vie privée** : aucun cookie, aucun traceur, aucune ressource tierce, IP tronquées dans les
  journaux ([politique de confidentialité](https://claude-o.viewdns.net/confidentialite.html)).
- **Auto-hébergé** : conteneur Debian sur un serveur Proxmox personnel, Caddy en HTTPS, déploiement automatique à
  chaque `git push`.

<p align="center"><img src="docs/captures/hall-fluxy.webp" alt="Le grand hall du musée, tapis rouge et colonnes, avec la bulle de Fluxy qui souhaite la bienvenue" width="820"></p>

## Visiter

Ouvrir **https://claude-o.viewdns.net** sur un ordinateur avec une souris, puis « Entrer dans le musée » et
« Commencer ».

| Touche | Action |
|---|---|
| Souris | Regarder autour de soi |
| `Z` `Q` `S` `D` (ou flèches) | Se déplacer · `Maj` pour courir |
| `E` | Ouvrir la fiche de l'œuvre regardée |
| `F` / `G` | Demander une description à Fluxy / ouvrir ses réglages |
| `H` | Afficher ou masquer l'aide |
| `Échap` | Pause (libère la souris) |

## Les défis

| Défi | Où le voir |
|---|---|
| **Cyber Escape Challenge** (Aman Technologies) | Dans la salle du futur, l'œuvre qui grésille · ou directement [`#cyber`](https://claude-o.viewdns.net/index.html#cyber) |
| **Conforme by design** | [Mentions légales](https://claude-o.viewdns.net/mentions-legales.html) · [Confidentialité](https://claude-o.viewdns.net/confidentialite.html) · [rendu détaillé](docs/RENDU-DEFI.md) |
| **Faire revenir une mascotte d'antan** (CESI) | Fluxy, en bas à droite pendant la visite |
| **Le pingouin prend la page !** (KPS) | Page d'accueil, bouton « 🐧 Défi KPS » |

### Cyber Escape Challenge — Opération Synapse

En 2046, le groupe NULL_PTR a chiffré les données cérébrales du serveur NEURO-ARCHIVE. Le défi part d'une œuvre du
musée, « Interfaces cerveau-machine grand public » : sa toile grésille et sa fiche affiche « ⚠ SIGNAL INTRUS
DÉTECTÉ ». `Entrée` lance l'enquête : trois verrous (forensic, sécurité web, cryptographie), dont le dernier oblige à
retourner chercher un indice dans le musée. Chronomètre, deux indices par verrou, progression gardée 30 jours dans
le navigateur et effaçable. Les réponses ne sont jamais écrites en clair dans le code (empreintes SHA-256 salées).
Code : `js/cyber.js`, `js/signal.js`.

### Conforme by design

Partage sans traceur (simples liens, aucun module de réseau social), mesure d'audience sans cookie à partir des
journaux du serveur, avec IP tronquées dès l'écriture, mentions légales et politique de confidentialité complètes,
registre des traitements. Tout est détaillé dans [`docs/RENDU-DEFI.md`](docs/RENDU-DEFI.md).

### Défi CESI — Mascotte

**Site en ligne :** https://claude-o.viewdns.net — « Entrer dans le musée », puis « Commencer » (ordinateur avec souris).

**Concept.** Fluxy est le guide du musée, une petite mascotte pixel inspirée des assistants de bureau des années 2000 (en
bas à droite pendant la visite). Il présente les salles et les œuvres, et intervient quand le visiteur semble perdu,
sans jamais bloquer la visite. Ses bulles sont lues par les lecteurs d'écran (`role="status"`).

**Situations déclenchantes et comment les reproduire**

| Situation | Pour la reproduire |
|---|---|
| Entrée dans une salle | Entrer dans le palais : Fluxy présente le hall, puis chaque salle à la première visite |
| Tâche principale : regarder une œuvre | S'arrêter devant un tableau ~1 s : Fluxy le présente. `F` en demande un résumé |
| Erreur | Appuyer sur `E` (ouvrir une fiche) ou `F` sans tableau devant soi : Fluxy explique quoi faire |
| Blocage | Avancer contre un mur pendant ~3 s : Fluxy propose de tourner, reculer ou sauter |
| Inactivité | Ne plus toucher ni clavier ni souris pendant 30 s (20 s en mode « bavard ») |
| Fin du parcours | Visiter les cinq salles : Fluxy indique le chemin de sortie |

**Régler ou couper l'intrusion.** `G` pendant la visite (ou `Échap`, puis le menu Pause) ouvre « Fluxy, guide du
musée » :
- **Fréquence** : *Normale*, *Bavarde* (descriptions plus longues, relance plus rapide) ou *Silencieuse* (plus aucune
  intervention spontanée ; Fluxy ne répond qu'aux demandes et aux erreurs) ;
- **Réduire Fluxy** : il disparaît complètement ;
- **Bonus** : « Décrire cette œuvre » et « Itinéraire vers le présent ».

Les réglages sont gardés dans le navigateur (clé `musee2046.fluxy.v1`) : recharger la page pour vérifier, puis décocher
« Réduire Fluxy » pour le rappeler.

### Défi KPS — Le pingouin prend la page !

Sur la page d'accueil, bouton **« 🐧 Défi KPS : Libérer Pingu »** (en bas à droite). Le pingouin se déplace sur les
vrais éléments HTML de la page : titres et paragraphes servent de plateformes, la liste des commandes d'échelle, le
bouton « Entrer dans le musée » de trampoline. Flèches ou ZQSD pour bouger, `Espace` pour sauter (double saut).
Il faut récupérer les touches du clavier affichées dans la liste, puis sauter sur « Entrer dans le musée » pour
ouvrir les portes. Le code est dans `js/pingu.js`.

<p align="center"><img src="docs/captures/pingu.webp" alt="Pingu sur la page d'accueil, au-dessus du titre du musée" width="640"></p>

## Sous le capot

```
Blender ──export glTF──▶ export/*.glb ──▶ Three.js (js/scene.js)
                                              │
Navigateur ──HTTPS──▶ Caddy (LXC Debian, Proxmox) ──▶ version en ligne
                          ▲
       timer systemd (1 min) : git fetch site-musee → vérifie → bascule
```

- **Front** : HTML, CSS et JavaScript natifs (modules ES), Three.js servi localement (`vendor/`). Pas de framework,
  pas d'étape de build.
- **3D** : modèles low-poly et textures pixel générés par script Python dans Blender, exportés en `.glb` (compressés
  en gzip au déploiement : 4,2 Mo → 0,95 Mo).
- **Serveur** : Caddy avec CSP stricte (scripts autorisés par empreinte), HSTS, `Referrer-Policy: no-referrer`,
  `Permissions-Policy`. Chaque déploiement est vérifié avant mise en ligne, et on peut revenir à la version
  précédente en une commande.

## Lancer le projet en local

Les modèles `.glb` ne se chargent pas en ouvrant `index.html` directement : il faut un petit serveur.

    python -m http.server 8000

Puis ouvrir http://localhost:8000

## Contenu du dépôt

| Dossier / fichier | Rôle |
|---|---|
| `index.html`, `visite-texte.html` | Visite 3D et version texte |
| `mentions-legales.html`, `confidentialite.html` | Pages légales |
| `js/` | Scène 3D, déplacements et collisions, salles, fiches, défis (`cyber.js`, `fluxy.js`, `pingu.js`, `partage.js`) |
| `data/oeuvres.json` | Les œuvres : titre, année, salle, texte, image, crédits |
| `export/` | Modèles 3D utilisés par le site (`exterieur.glb`, `interieur.glb`) |
| `base_model.blend`, `textures/` | Sources Blender des modèles |
| `README_INTEGRATION.md` | Doc technique : conventions, objets tagués, exemple Three.js |
| `docs/` | Rendu du défi Conforme, registre des traitements, captures (non servi par le site) |

## Équipe

| Membre | Contributions |
|---|---|
| ORACLE ([@O-RA-CL-E](https://github.com/O-RA-CL-E)) | Modélisation 3D, hébergement et déploiement, Cyber Escape Challenge |
| [@kassimhanzouli1-pixel](https://github.com/kassimhanzouli1-pixel) | Site du musée, œuvres, version texte, Conforme by design |
| [@marin-bs](https://github.com/marin-bs) | Mascotte Fluxy |
| [@SkillIssue01](https://github.com/SkillIssue01) | Défi KPS — Le pingouin prend la page ! |
| [@laniezgabriel](https://github.com/laniezgabriel) | Défi KPS — Le pingouin prend la page ! |

## Licences

- **Code du site** : [MIT](LICENSE) © 2026 Les claude-o
- **Modèles 3D et textures** (`base_model.blend`, `textures/`, `export/`) :
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) © 2026 Les claude-o.
  Réutilisation libre, à condition de citer l'équipe.
  Toute la géométrie et les textures sont originales, générées par script, sans aucun asset tiers.
- **Images des œuvres** : chaque image garde la licence de sa source.
  Voir la page [Crédits](CREDITS.md) pour l'auteur, la source et la licence de chaque image.
