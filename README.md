# Musée 2046 — Les claude-o

Projet réalisé pendant la **Nuit de l'Info 2026**, sujet « Le musée des réussites de l'Humanité ».

De retour de 2046, on visite un palais flottant au-dessus des nuages, dans un style rétro inspiré
des jeux de tir des années 90 : un grand hall et cinq salles qui retracent les grandes réussites
humaines de 2006 à 2046, à parcourir en vue subjective dans le navigateur.

## Lancer le projet en local

Les modèles `.glb` ne se chargent pas en ouvrant `index.html` directement : il faut un petit serveur.

    python -m http.server 8000

Puis ouvrir http://localhost:8000

## Contenu du dépôt

| Dossier / fichier | Rôle |
|---|---|
| `export/` | Modèles 3D utilisés par le site (`exterieur.glb`, `interieur.glb`) |
| `base_model.blend`, `textures/` | Sources Blender des modèles |
| `README_INTEGRATION.md` | Doc technique : conventions, objets tagués, exemple Three.js |

## Défi CESI — Mascotte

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

## Défi KPS — Le pingouin prend la page !

Sur la page d'accueil, bouton **« 🐧 Défi KPS : Libérer Pingu »** (en bas à droite). Le pingouin se déplace sur les
vrais éléments HTML de la page : titres et paragraphes servent de plateformes, la liste des commandes d'échelle, le
bouton « Entrer dans le musée » de trampoline. Flèches ou ZQSD pour bouger, `Espace` pour sauter (double saut).
Il faut récupérer les touches du clavier affichées dans la liste, puis sauter sur « Entrer dans le musée » pour
ouvrir les portes. Le code est dans `js/pingu.js`.

## Équipe

- ORACLE — modélisation 3D

## Licences

- **Code du site** : [MIT](LICENSE) © 2026 Les claude-o
- **Modèles 3D et textures** (`base_model.blend`, `textures/`, `export/`) :
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) © 2026 Les claude-o.
  Réutilisation libre, à condition de citer l'équipe.
  Toute la géométrie et les textures sont originales, générées par script, sans aucun asset tiers.
- **Images des œuvres** : chaque image garde la licence de sa source.
  Voir la page [Crédits](CREDITS.md) pour l'auteur, la source et la licence de chaque image.
