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
