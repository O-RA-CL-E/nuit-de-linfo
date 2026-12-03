# Musée 2046 — Intégration web des modèles 3D

Modèles : `export/exterieur.glb` et `export/interieur.glb` (source : `base_model.blend`, textures dans `textures/`).
Tout est original (géométrie et textures générées par script), aucun asset tiers.

- Unité : **1 = 1 mètre**, axe **Y vers le haut** (convention glTF).
- Textures pixel 128 px, déjà en filtrage `NEAREST` dans les GLB.
- Les infos utiles au code sont dans `object.userData` (propriétés « extras » glTF).

## Deux niveaux

| Fichier | Contenu |
|---|---|
| `exterieur.glb` | Île flottante, mer de nuages, escalier, palais, portail d'entrée |
| `interieur.glb` | Grand hall + 5 salles + 2 passages, socles et cadres d'exposition |

Le visiteur commence dehors. Quand il entre dans le portail `PORTE_ENTREE`, on charge `interieur.glb` et on le place sur `SPAWN_INTERIEUR`. Le portail `PORTE_SORTIE` fait le trajet inverse et ramène sur `SPAWN_EXTERIEUR_RETOUR`.

## Objets tagués (`userData`)

| Nom | userData | Usage |
|---|---|---|
| `SPAWN_EXTERIEUR`, `SPAWN_INTERIEUR`, `SPAWN_EXTERIEUR_RETOUR` | `type:"spawn"`, `hauteur_yeux_m:1.7` | Position et orientation de départ (la rotation de l'objet donne la direction du regard) |
| `PORTE_ENTREE`, `PORTE_SORTIE` | `type:"porte"`, `cible`, `spawn_cible` | Zone de passage d'un niveau à l'autre |
| `SALLE_HALL`, `SALLE_S1` … `SALLE_S5` | `type:"salle"`, `id`, `nom` | Centre de chaque salle, pour l'UI, la mini-carte ou le titre affiché |
| `EXPO_<salle>_C<n>` (22 cadres) | `type:"cadre"`, `salle`, `index`, `titre`, `largeur_m`, `hauteur_m` | Toile 5 × 3,5 m : on remplace sa texture par l'image de l'œuvre |
| `EXPO_<salle>_P<n>` (16 socles) | `type:"socle"`, `salle`, `index`, `titre` | Point au-dessus d'un socle, pour poser un objet 3D, un hologramme ou un panneau |
| objets avec `collision:true` | murs, colonnes, socles, bâtiments | Collisions horizontales |
| objets avec `marchable:true` | sols, terrasse, île, escalier | Sol (raycast vers le bas) |
| `COL_Rampe_Escalier` | `invisible:true` | Rampe invisible pour monter l'escalier sans à-coups : la cacher au rendu |
| `LIMITE_ILE` | `rayon_x_m:85`, `rayon_y_m:100` | Ellipse à ne pas dépasser (pour ne pas tomber de l'île) |

### Ajouts de la passe « finitions »

| Nom | userData | Usage |
|---|---|---|
| `CIEL` (extérieur) | `type:"ciel"`, `sans_brouillard`, `sans_eclairage` | Dôme de 1 500 m en dégradé. Le passer en `MeshBasicMaterial` (garder sa `map`) avec `fog = false`, sinon il devient gris |
| objets avec `emissif:true` | vitraux, lanternes, lustres, oculus | Ils brillent déjà grâce à `emissive` / `emissiveMap`. Avec un post-process bloom, ils ressortent façon rétro |
| `ENSEIGNE_<salle>_vers_<cible>` | `type:"enseigne"`, `salle`, `vers`, `texte` | Lettres dorées en 3D au-dessus des portes |
| `DET_Cartels` | `type:"cartels"` | Petites plaques devant chaque socle, pour y poser le titre de l'œuvre (texte HTML ou texture) |
| `DET_*` | – | Décor pur (moulures, haies, bancs…). Ceux qui ont `collision:true` bloquent le joueur |

```js
// à ajouter dans le traverse() de charger()
if (d.type === 'ciel') {
  o.material = new THREE.MeshBasicMaterial({ map: o.material.map, fog: false }); // faces déjà tournées vers l'intérieur
  o.material.map.colorSpace = THREE.SRGBColorSpace;
}
```

## Ordre de visite (sens des aiguilles d'une montre, vu du dessus)

HALL → **S1** (ouest) → passage P12 → **S2** (nord-ouest) → **S3** (nord) → **S4** (nord-est) → passage P45 → **S5** (est) → retour au HALL.

Le hall n'a pas d'accès direct vers S3 : son mur nord porte le grand panneau `EXPO_HALL_C3` (14 × 6 m, « Frise 2006 → 2046 »).
Chaque `SALLE_*` a `userData.ordre_visite` (0 = hall, 1 à 5 = salles), utile pour un bouton « salle suivante » ou une mini-carte.

Thèmes provisoires (`userData.nom`, à changer) : S1 Sciences & découvertes, S2 Espace & exploration, S3 Planète & énergie, S4 Numérique & société, S5 Santé & médecine.

## Exemple Three.js

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

// Rendu basse résolution agrandi sans lissage = look rétro
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.setSize(480, 270, false);                 // résolution interne
renderer.domElement.style.cssText = 'width:100vw;height:100vh;image-rendering:pixelated';
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 3000);
const controls = new PointerLockControls(camera, renderer.domElement);
renderer.domElement.addEventListener('click', () => controls.lock());

const loader = new GLTFLoader();
let niveau = null;
const tags = { sols: [], murs: [], portes: [], cadres: [], socles: [], spawns: {}, salles: [] };

async function charger(nom, spawnNom) {
  if (niveau) scene.remove(niveau);
  Object.keys(tags).forEach(k => tags[k] = Array.isArray(tags[k]) ? [] : {});
  const gltf = await loader.loadAsync(`export/${nom}.glb`);
  niveau = gltf.scene;
  niveau.traverse(o => {
    const d = o.userData;
    if (o.isLight) o.intensity = o.isDirectionalLight ? 2 : 40; // intensités Blender trop fortes : à régler à l'œil
    if (d.invisible) o.visible = false;
    if (d.marchable) tags.sols.push(o);
    if (d.collision) tags.murs.push(o);
    if (d.type === 'porte') tags.portes.push(o);
    if (d.type === 'cadre') tags.cadres.push(o);
    if (d.type === 'socle') tags.socles.push(o);
    if (d.type === 'salle') tags.salles.push(o);
    if (d.type === 'spawn') tags.spawns[o.name] = o;
  });
  scene.add(niveau);
  scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x40304a, 1.2));
  scene.background = new THREE.Color(nom === 'exterieur' ? 0x2aa0e8 : 0x15121e);
  scene.fog = nom === 'exterieur' ? new THREE.Fog(0x2aa0e8, 80, 700) : new THREE.Fog(0x15121e, 30, 90);
  const s = tags.spawns[spawnNom];
  s.getWorldPosition(camera.position); camera.position.y += s.userData.hauteur_yeux_m;
  camera.quaternion.copy(s.getWorldQuaternion(new THREE.Quaternion()));
}

// Remplacer la toile d'un cadre par l'image d'une œuvre
async function poserOeuvre(nomCadre, url) {
  const cadre = niveau.getObjectByName(nomCadre);
  const tex = await new THREE.TextureLoader().loadAsync(url);
  tex.flipY = false;                       // obligatoire sur un mesh glTF
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;     // garder le côté pixel
  cadre.material = cadre.material.clone();
  cadre.material.map = tex;
  cadre.material.needsUpdate = true;
}

// Gravité simple : raycast vers le bas sur les sols
const ray = new THREE.Raycaster();
function coller_au_sol() {
  ray.set(camera.position, new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObjects(tags.sols, false)[0];
  if (hit) camera.position.y = hit.point.y + 1.7;
}

// Porte : on change de niveau quand on s'en approche
function verifier_portes() {
  for (const p of tags.portes) {
    const pos = p.getWorldPosition(new THREE.Vector3());
    if (pos.distanceTo(camera.position) < 3) {
      charger(p.userData.cible, p.userData.spawn_cible);
      break;
    }
  }
}

await charger('exterieur', 'SPAWN_EXTERIEUR');
renderer.setAnimationLoop(() => { coller_au_sol(); verifier_portes(); renderer.render(scene, camera); });
```

Pour le déplacement ZQSD, utiliser `controls.moveForward()` et `controls.moveRight()`. Avant chaque pas, lancer un rayon court (0,5 m) dans la direction du mouvement contre `tags.murs` pour bloquer le joueur.

## Accessibilité

La visite 3D ne doit pas être le seul accès au contenu. Il faut prévoir une version 2D ou texte des mêmes salles et œuvres, utilisable au clavier et au lecteur d'écran. Les `userData` (`salle`, `titre`) permettent de générer les deux versions depuis les mêmes données.
