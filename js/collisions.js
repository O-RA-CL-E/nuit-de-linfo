// =============================================================
// collisions.js — murs, objets, sol, escaliers, limite de l'île
//
// Méthode (proposée par README_INTEGRATION.md) : des rayons.
//  - Rayons HORIZONTAUX dans la direction du pas, contre les objets
//    « collision: true ». On n'utilise pas de boîtes englobantes : un mur
//    percé d'une porte (ex. MUR_Hall_Est) est un seul objet, sa boîte
//    bloquerait la porte.
//  - Rayon VERS LE BAS contre les objets « marchable: true » pour coller
//    au sol, monter l'escalier (rampe invisible COL_Rampe_Escalier) et
//    ne pas marcher dans le vide.
// =============================================================

import * as THREE from 'three';
import { camera, monde } from './scene.js';

// ---------- Réglages ----------

const RAYON_JOUEUR = 0.35;   // « épaisseur » du visiteur, en mètres

// Hauteur maximale qu'on peut monter d'un pas sur un objet marchable.
// 1,3 m et pas 0,5 m : en haut de l'escalier, le bord du Parvis_Arrondi
// dépasse la dernière marche d'environ 1,25 m (voir le rapport).
const HAUTEUR_MARCHE_MAX = 1.3;

// Hauteurs (au-dessus des pieds) des rayons horizontaux.
// Tous bloquent sur un objet non marchable (mur, banc, socle d'œuvre…) ;
// seuls ceux plus hauts que HAUTEUR_MARCHE_MAX bloquent sur un objet marchable.
const HAUTEURS_RAYONS = [0.3, 0.6, 1.0, 1.45, 1.65];

// Décalages latéraux des rayons : gauche, centre, droite du corps
const DECALAGES = [-RAYON_JOUEUR * 0.8, 0, RAYON_JOUEUR * 0.8];

const GRAVITE = 20;          // m/s², un peu forte pour que les chutes ne traînent pas
const LISSAGE_MARCHE = 12;   // plus c'est grand, plus la caméra rejoint vite la hauteur d'une marche

// ---------- Outils ----------

const raycaster = new THREE.Raycaster();
const BAS = new THREE.Vector3(0, -1, 0);
const origine = new THREE.Vector3();
const direction = new THREE.Vector3();
const cote = new THREE.Vector3();
const centreLimite = new THREE.Vector3();

let vitesseVerticale = 0;    // m/s, négative quand on tombe

// À appeler après chaque téléportation (départ, changement de niveau)
export function reinitialiserPhysique() {
  vitesseVerticale = 0;
}

function hauteurPieds() {
  return camera.position.y - monde.hauteurYeux;
}

// Hauteur du sol marchable sous le point (x, z), en cherchant vers le bas
// depuis la hauteur « depuisY ». Renvoie null s'il n'y a que du vide.
function hauteurSol(x, z, depuisY) {
  origine.set(x, depuisY, z);
  raycaster.set(origine, BAS);
  raycaster.far = Infinity;
  const impact = raycaster.intersectObjects(monde.tags.sols, false)[0];
  if (impact) return impact.point.y;
  return null;
}

// Vrai si le point (x, z) sort de l'ellipse LIMITE_ILE.
// rayon_y_m est l'axe Y de Blender, qui devient l'axe Z dans le glTF.
function horsLimite(x, z) {
  const limite = monde.tags.limite;
  if (limite === null) return false;
  limite.getWorldPosition(centreLimite);
  const ex = (x - centreLimite.x) / limite.userData.rayon_x_m;
  const ez = (z - centreLimite.z) / limite.userData.rayon_y_m;
  return ex * ex + ez * ez > 1;
}

// Vrai si un mur ou un objet empêche d'avancer de (dx, dz) depuis la position actuelle
function cheminBloque(dx, dz) {
  const distance = Math.hypot(dx, dz);
  direction.set(dx / distance, 0, dz / distance);
  cote.set(-direction.z, 0, direction.x);   // perpendiculaire horizontale
  const pieds = hauteurPieds();

  raycaster.far = distance + RAYON_JOUEUR;

  for (const hauteur of HAUTEURS_RAYONS) {
    for (const decalage of DECALAGES) {
      origine.set(
        camera.position.x + cote.x * decalage,
        pieds + hauteur,
        camera.position.z + cote.z * decalage,
      );
      raycaster.set(origine, direction);
      const impacts = raycaster.intersectObjects(monde.tags.murs, false);
      for (const impact of impacts) {
        // Un objet marchable assez bas (marche, socle du portail…) s'enjambe :
        // c'est le rayon vers le bas qui fera monter le visiteur dessus.
        const enjambable = hauteur <= HAUTEUR_MARCHE_MAX && monde.tags.marchables.has(impact.object);
        if (!enjambable) return true;
      }
    }
  }
  return false;
}

// Essaie d'avancer de (dx, dz). Renvoie vrai si le pas a été fait.
function essayerPas(dx, dz) {
  if (dx === 0 && dz === 0) return false;

  const x = camera.position.x + dx;
  const z = camera.position.z + dz;
  if (horsLimite(x, z)) return false;
  if (cheminBloque(dx, dz)) return false;

  const pieds = hauteurPieds();
  const sol = hauteurSol(x, z, pieds + HAUTEUR_MARCHE_MAX + 0.05);
  if (sol === null) return false;                        // vide : on ne tombe pas de l'île
  if (sol - pieds > HAUTEUR_MARCHE_MAX) return false;    // marche trop haute

  camera.position.x = x;
  camera.position.z = z;
  return true;
}

// Déplace la caméra horizontalement en respectant les collisions.
// Si le pas complet est bloqué, on garde une seule des deux composantes :
// le visiteur glisse le long du mur au lieu de rester collé.
export function deplacer(deplacement) {
  if (essayerPas(deplacement.x, deplacement.z)) return;
  if (essayerPas(deplacement.x, 0)) return;
  essayerPas(0, deplacement.z);
}

// Garde les pieds sur le sol : monte les marches, descend l'escalier, tombe s'il y a du vide.
export function appliquerGravite(dt) {
  const pieds = hauteurPieds();
  const sol = hauteurSol(camera.position.x, camera.position.z, pieds + HAUTEUR_MARCHE_MAX + 0.05);
  if (sol === null) return;

  const ecart = sol - pieds;   // > 0 : marche à monter ; < 0 : sol plus bas que les pieds
  let nouveauxPieds = pieds;

  if (vitesseVerticale === 0 && ecart >= -HAUTEUR_MARCHE_MAX) {
    // Au sol : on rejoint la hauteur du sol en douceur (marches, rampe, petits rebords)
    if (Math.abs(ecart) < 0.01) {
      nouveauxPieds = sol;
    } else {
      nouveauxPieds = pieds + ecart * Math.min(1, dt * LISSAGE_MARCHE);
    }
  } else {
    // Chute libre jusqu'au sol
    vitesseVerticale -= GRAVITE * dt;
    nouveauxPieds = pieds + vitesseVerticale * dt;
    if (nouveauxPieds <= sol) {
      nouveauxPieds = sol;
      vitesseVerticale = 0;
    }
  }

  camera.position.y = nouveauxPieds + monde.hauteurYeux;
}
