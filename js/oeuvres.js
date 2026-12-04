// =============================================================
// oeuvres.js — œuvres exposées dans les cadres
//
// Les œuvres sont décrites dans data/oeuvres.json :
//   { "nomCadre": "EXPO_S5_C3", "salle": "origines", "titre": "…",
//     "année": "1796", "description": "…", "image": "" }
//  - nomCadre : nom d'un cadre du modèle (EXPO_<salle>_C<n>, 22 cadres,
//    voir README_INTEGRATION.md) ;
//  - salle : époque (origines, present, futur), voir js/salles.js ;
//  - image : chemin d'une image DU DÉPÔT (ex. images/oeuvres/vaccin.png).
//    Vide, ou fichier introuvable → une affiche est générée (js/affiches.js).
// =============================================================

import * as THREE from 'three';
import { camera, monde, renderer, trouverObjet } from './scene.js';
import { EPOQUES, EPOQUE_PAR_SALLE } from './salles.js';
import { creerAffiche } from './affiches.js';

// Distance maximale (m) à laquelle on peut ouvrir la fiche d'une œuvre.
// Les toiles sont accrochées haut (centre à 5,5 m) : il faut un peu de marge.
const DISTANCE_REGARD_MAX = 8;

const oeuvresParCadre = new Map();   // nomCadre → œuvre
const posees = new Map();            // nomCadre → { materiau, texture } posés par ce fichier
const raycaster = new THREE.Raycaster();
const CENTRE_ECRAN = new THREE.Vector2(0, 0);

// Lit data/oeuvres.json et habille chaque cadre (image ou affiche générée)
export async function chargerOeuvres() {
  const reponse = await fetch('data/oeuvres.json');
  if (!reponse.ok) throw new Error(`data/oeuvres.json : erreur ${reponse.status}`);
  const liste = await reponse.json();

  const poses = [];
  for (const oeuvre of liste) {
    oeuvresParCadre.set(oeuvre.nomCadre, oeuvre);
    poses.push(habillerCadre(oeuvre));
  }
  await Promise.all(poses);
}

// Nom du cadre de l'œuvre qui porte un défi (champ « defi » du JSON), ou null
export function cadreDuDefi(defi) {
  for (const oeuvre of oeuvresParCadre.values()) {
    if (oeuvre.defi === defi) return oeuvre.nomCadre;
  }
  return null;
}

// Image locale si elle existe, sinon affiche générée dans le style de la salle
async function habillerCadre(oeuvre) {
  if (oeuvre.image) {
    try {
      await poserOeuvre(oeuvre.nomCadre, oeuvre.image);
      return;
    } catch (erreur) {
      console.warn(`Image introuvable pour ${oeuvre.nomCadre} (${oeuvre.image}) : affiche générée à la place.`);
    }
  }
  poserAffiche(oeuvre);
}

// Époque d'une œuvre : champ « salle », sinon déduite de la salle du cadre
function epoqueDe(oeuvre, cadre) {
  if (oeuvre && EPOQUES[oeuvre.salle]) return oeuvre.salle;
  return EPOQUE_PAR_SALLE[cadre.userData.salle] ?? null;
}

// Remplace la toile d'un cadre par l'image d'une œuvre (fonction du README)
export async function poserOeuvre(nomCadre, url) {
  const cadre = trouverObjet(nomCadre);
  if (!cadre) {
    console.warn(`Cadre introuvable dans le modèle : ${nomCadre}`);
    return;
  }
  const tex = await new THREE.TextureLoader().loadAsync(url);
  appliquerTexture(cadre, tex, epoqueDe(oeuvresParCadre.get(nomCadre), cadre));
}

// Pose une affiche générée (CanvasTexture) sur le cadre de l'œuvre
function poserAffiche(oeuvre) {
  const cadre = trouverObjet(oeuvre.nomCadre);
  if (!cadre) {
    console.warn(`Cadre introuvable dans le modèle : ${oeuvre.nomCadre}`);
    return;
  }
  const epoque = epoqueDe(oeuvre, cadre);
  const tex = new THREE.CanvasTexture(creerAffiche(oeuvre, epoque));
  appliquerTexture(cadre, tex, epoque);
}

function appliquerTexture(cadre, tex, epoque) {
  tex.flipY = false;                       // obligatoire sur un mesh glTF
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;     // garder le côté pixel
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());   // lisible de biais

  // Matériau d'origine de la toile (partagé par tous les cadres du modèle) : on part
  // toujours d'une copie de celui-ci. Si le cadre avait déjà reçu une texture,
  // on libère l'ancienne copie et l'ancienne texture (mémoire GPU).
  const ancien = posees.get(cadre.name);
  const materiauOrigine = ancien ? ancien.materiauOrigine : cadre.material;
  if (ancien) {
    ancien.texture.dispose();
    ancien.materiau.dispose();
  }

  cadre.material = materiauOrigine.clone();
  cadre.material.map = tex;

  // Salle du futur : les toiles brillent comme des écrans (sinon trop sombres dans la nuit)
  const lumineux = epoque ? EPOQUES[epoque].ecranLumineux ?? 0 : 0;
  if (lumineux > 0) {
    cadre.material.emissive = new THREE.Color(0xffffff);
    cadre.material.emissiveMap = tex;
    cadre.material.emissiveIntensity = lumineux;
  }
  cadre.material.needsUpdate = true;

  posees.set(cadre.name, { texture: tex, materiau: cadre.material, materiauOrigine });
}

// Objets que le rayon du regard peut toucher : les toiles, mais aussi les murs,
// pour ne pas « voir » une œuvre à travers une cloison
let cibles = [];
let ciblesDuNiveau = null;

// Renvoie l'œuvre regardée de près (au centre de l'écran), ou null
export function oeuvreRegardee() {
  if (ciblesDuNiveau !== monde.nom) {
    cibles = [...monde.tags.cadres, ...monde.tags.murs];
    ciblesDuNiveau = monde.nom;
  }
  if (monde.tags.cadres.length === 0) return null;

  raycaster.setFromCamera(CENTRE_ECRAN, camera);
  raycaster.far = DISTANCE_REGARD_MAX;
  const impact = raycaster.intersectObjects(cibles, false)[0];
  if (!impact) return null;
  return oeuvresParCadre.get(impact.object.name) ?? null;
}
