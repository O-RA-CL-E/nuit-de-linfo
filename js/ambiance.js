// =============================================================
// ambiance.js — ambiance de chaque salle (époque)
//
//  - Détecte la salle où se trouve le visiteur (boîte du sol SOL_<id>).
//  - Change en fondu : lumière d'ambiance, brouillard, voile CSS,
//    thème de la fiche ; affiche le nom de la salle à l'entrée.
//  - Décore une fois pour toutes les salles à thème : couleur des lampes,
//    tapis, traits cyan (présent), néons et reflets (futur).
//  - Remplace les enseignes 3D au-dessus des portes qui portaient les
//    anciens noms de salles (« SALLE 5 · SANTÉ & MÉDECINE »…).
// Tous les réglages sont dans js/salles.js.
// =============================================================

import * as THREE from 'three';
import { scene, monde, lumiereAmbiance, racineNiveau } from './scene.js';
import {
  EPOQUES, EPOQUE_PAR_SALLE, NOM_HALL, AMBIANCE_NEUTRE, VITESSE_FONDU, DUREE_NOM_SALLE,
} from './salles.js';
import * as ui from './ui.js';

const zones = [];               // { id, epoque, boite } : une par salle du modèle
let zoneActuelle = null;        // zone où se trouve le visiteur (null : dehors / pas encore calculé)
let niveauConnu = null;         // pour repérer un changement de niveau (portail)
const couleur = new THREE.Color();

// ---------- Voiles CSS : couleurs injectées depuis salles.js ----------

// Les voiles (css/style.css) lisent ces variables : --voile-<époque>-milieu, -bord…
for (const [id, epoque] of Object.entries(EPOQUES)) {
  for (const [cle, valeur] of Object.entries(epoque.voile)) {
    document.documentElement.style.setProperty(`--voile-${id}-${cle}`, valeur);
  }
}

// ---------- Préparation (une seule fois, après le chargement des modèles) ----------

export function preparerSalles() {
  const racine = racineNiveau('interieur');
  if (!racine) return;

  const salles = [];
  racine.traverse((o) => {
    if (o.userData.type === 'salle') salles.push(o);
  });

  for (const salle of salles) {
    const id = salle.userData.id;
    const sol = racine.getObjectByName(`SOL_${id}`);
    if (!sol) continue;

    // Zone de détection : la surface du sol de la salle, sur toute la hauteur
    const boite = new THREE.Box3().setFromObject(sol);
    const plafond = racine.getObjectByName(`PLAFOND_${id}`);
    const hauteurPlafond = plafond ? new THREE.Box3().setFromObject(plafond).min.y : 12;
    boite.min.y = -5;
    boite.max.y = hauteurPlafond + 5;

    const epoque = EPOQUE_PAR_SALLE[id] ?? null;
    zones.push({ id, epoque, boite });
    if (epoque) decorerSalle(racine, salle, epoque, sol, hauteurPlafond);
  }

  remplacerEnseignes(racine, salles);
  racine.updateMatrixWorld(true);
}

// Couleurs, matériaux et décor d'une salle à thème
function decorerSalle(racine, salle, epoque, sol, hauteurPlafond) {
  const id = salle.userData.id;
  const reglages = EPOQUES[epoque];

  // Lampe du plafond (LUMIERE_<id>) : couleur, intensité, portée limitée à la salle
  const lampe = racine.getObjectByName(`LUMIERE_${id}`);
  if (lampe && lampe.isLight) {
    lampe.color.setHex(reglages.lampe.couleur);
    lampe.intensity = reglages.lampe.intensite;
    lampe.distance = reglages.lampe.portee;
  }

  // Tapis (chaque salle a son propre matériau M_Tapis_<id>)
  const tapis = racine.getObjectByName(`TAPIS_${id}`);
  if (tapis && tapis.isMesh) {
    tapis.material.color.setHex(reglages.tapis.couleur);
    if (!reglages.tapis.garderTexture) tapis.material.map = null;
    tapis.material.needsUpdate = true;
  }

  // Cadres de la salle, pour les accents lumineux autour des toiles
  const cadres = [];
  racine.traverse((o) => {
    if (o.userData.type === 'cadre' && o.userData.salle === id) cadres.push(o);
  });
  const centreSalle = salle.getWorldPosition(new THREE.Vector3());

  if (epoque === 'present') {
    for (const cadre of cadres) {
      ajouterBarreCadre(racine, cadre, centreSalle, 'dessous', reglages.accent, 0.05, 0.4);
    }
  }

  if (epoque === 'futur') {
    // Sol plus sombre et lisse : la lampe s'y reflète. Le matériau des sols
    // est partagé par toutes les salles : on travaille sur une copie.
    sol.material = sol.material.clone();
    sol.material.color.setHex(reglages.solBrillant.couleur);
    sol.material.roughness = reglages.solBrillant.rugosite;

    ajouterNeons(racine, sol, hauteurPlafond, reglages.neon);
    for (const cadre of cadres) {
      ajouterBarreCadre(racine, cadre, centreSalle, 'dessous', reglages.neon.magenta, 0.07, 0.8);
      ajouterBarreCadre(racine, cadre, centreSalle, 'dessus', reglages.neon.cyan, 0.07, 0.8);
    }
  }
}

// ---------- Décor lumineux (matériaux « basic » : brillent sans lampe, peu coûteux) ----------

function materiauNeon(couleurHex) {
  return new THREE.MeshBasicMaterial({ color: couleurHex });
}

function materiauReflet(couleurHex, opacite) {
  return new THREE.MeshBasicMaterial({
    color: couleurHex,
    transparent: true,
    opacity: opacite,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

// Bande lumineuse au-dessous ou au-dessus d'une toile, parallèle au mur
function ajouterBarreCadre(racine, cadre, centreSalle, position, couleurHex, epaisseur, debord) {
  const boite = new THREE.Box3().setFromObject(cadre);
  const taille = boite.getSize(new THREE.Vector3());
  const centre = boite.getCenter(new THREE.Vector3());
  const surMurX = taille.x < taille.z;   // toile accrochée sur un mur perpendiculaire à X

  // On décolle la barre du mur, du côté de la salle
  const versSalle = surMurX ? Math.sign(centreSalle.x - centre.x) : Math.sign(centreSalle.z - centre.z);
  const longueur = (surMurX ? taille.z : taille.x) + debord;
  const geometrie = surMurX
    ? new THREE.BoxGeometry(epaisseur, epaisseur, longueur)
    : new THREE.BoxGeometry(longueur, epaisseur, epaisseur);
  const barre = new THREE.Mesh(geometrie, materiauNeon(couleurHex));

  const y = position === 'dessous' ? boite.min.y - 0.55 : boite.max.y + 0.55;
  barre.position.set(
    surMurX ? centre.x + versSalle * 0.25 : centre.x,
    y,
    surMurX ? centre.z : centre.z + versSalle * 0.25,
  );
  racine.add(barre);
}

// Néons du futur : bandes sous le plafond, colonnes de lumière dans les coins,
// et leurs « reflets » sur le sol
function ajouterNeons(racine, sol, hauteurPlafond, neon) {
  // Intérieur de la salle : le sol moins l'épaisseur des murs (0,5 m de chaque côté)
  const boite = new THREE.Box3().setFromObject(sol);
  const x0 = boite.min.x + 0.5;
  const x1 = boite.max.x - 0.5;
  const z0 = boite.min.z + 0.5;
  const z1 = boite.max.z - 0.5;
  const yBande = hauteurPlafond - 1.4;   // sous les corniches, au-dessus des portes
  const e = 0.08;                        // épaisseur des néons
  const magenta = materiauNeon(neon.magenta);
  const cyan = materiauNeon(neon.cyan);
  const refletMagenta = materiauReflet(neon.magenta, neon.opaciteReflet);
  const refletCyan = materiauReflet(neon.cyan, neon.opaciteReflet);

  // [x, z, longueur, le long de X ?] pour chacun des 4 murs
  const murs = [
    [(x0 + x1) / 2, z0 + 0.06, x1 - x0, true],
    [(x0 + x1) / 2, z1 - 0.06, x1 - x0, true],
    [x0 + 0.06, (z0 + z1) / 2, z1 - z0, false],
    [x1 - 0.06, (z0 + z1) / 2, z1 - z0, false],
  ];
  for (const [x, z, longueur, leLongDeX] of murs) {
    const bande = new THREE.Mesh(
      leLongDeX ? new THREE.BoxGeometry(longueur, e, e) : new THREE.BoxGeometry(e, e, longueur),
      magenta,
    );
    bande.position.set(x, yBande, z);
    racine.add(bande);

    // Reflet : trait lumineux au sol, à 0,6 m du mur
    const reflet = new THREE.Mesh(
      new THREE.PlaneGeometry(leLongDeX ? longueur : 0.25, leLongDeX ? 0.25 : longueur),
      refletMagenta,
    );
    reflet.rotation.x = -Math.PI / 2;
    reflet.position.set(
      leLongDeX ? x : x + Math.sign((x0 + x1) / 2 - x) * 0.6,
      0.02,
      leLongDeX ? z + Math.sign((z0 + z1) / 2 - z) * 0.6 : z,
    );
    racine.add(reflet);
  }

  // Colonnes de lumière cyan dans les 4 coins, avec une tache de reflet au sol
  const hauteurColonne = yBande - 0.85;
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) {
    const cx = x + Math.sign((x0 + x1) / 2 - x) * 0.1;
    const cz = z + Math.sign((z0 + z1) / 2 - z) * 0.1;
    const colonne = new THREE.Mesh(new THREE.BoxGeometry(e, hauteurColonne, e), cyan);
    colonne.position.set(cx, 0.85 + hauteurColonne / 2, cz);
    racine.add(colonne);

    const tache = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), refletCyan);
    tache.rotation.x = -Math.PI / 2;
    tache.position.set(cx, 0.02, cz);
    racine.add(tache);
  }
}

// ---------- Enseignes au-dessus des portes ----------

// Les enseignes du modèle portent les anciens noms provisoires des salles.
// Vers une salle à thème : on cache l'enseigne d'origine et on affiche le nom
// de l'époque. Entre deux salles de la même époque : plus d'enseigne.
// Vers le hall ou la sortie : on garde l'enseigne d'origine.
function remplacerEnseignes(racine, salles) {
  const centres = {};
  for (const salle of salles) centres[salle.userData.id] = salle.getWorldPosition(new THREE.Vector3());

  const enseignes = [];
  racine.traverse((o) => {
    if (o.userData.type === 'enseigne') enseignes.push(o);
  });

  for (const enseigne of enseignes) {
    const ici = EPOQUE_PAR_SALLE[enseigne.userData.salle] ?? null;
    const la = EPOQUE_PAR_SALLE[enseigne.userData.vers] ?? null;
    if (la === null) continue;

    enseigne.visible = false;
    if (la === ici) continue;

    const boite = new THREE.Box3().setFromObject(enseigne);
    const taille = boite.getSize(new THREE.Vector3());
    const centre = boite.getCenter(new THREE.Vector3());
    const surMurX = taille.x < taille.z;
    const centreSalle = centres[enseigne.userData.salle] ?? new THREE.Vector3();
    const versSalle = surMurX ? Math.sign(centreSalle.x - centre.x) : Math.sign(centreSalle.z - centre.z);

    const panneau = creerPanneauTexte(EPOQUES[la].enseigne, surMurX ? taille.z : taille.x);
    // Un plan regarde vers +Z : on le tourne vers l'intérieur de la salle
    if (surMurX) {
      panneau.rotation.y = versSalle > 0 ? Math.PI / 2 : -Math.PI / 2;
      panneau.position.set(centre.x + versSalle * (taille.x / 2 + 0.01), centre.y, centre.z);
    } else {
      panneau.rotation.y = versSalle > 0 ? 0 : Math.PI;
      panneau.position.set(centre.x, centre.y, centre.z + versSalle * (taille.z / 2 + 0.01));
    }
    racine.add(panneau);
  }
}

// Texte doré sur fond transparent, à la place des lettres 3D
function creerPanneauTexte(texte, largeurMax) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const police = 'bold 72px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.font = police;
  canvas.width = Math.ceil(ctx.measureText(texte).width) + 24;
  canvas.height = 100;
  ctx.font = police;   // changer la taille du canvas remet le contexte à zéro
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#4a3208';
  ctx.strokeText(texte, canvas.width / 2, 52);
  ctx.fillStyle = '#e8c25a';
  ctx.fillText(texte, canvas.width / 2, 52);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  // 0,8 m de haut, réduit si le texte dépasse la largeur de l'ancienne enseigne
  let hauteur = 0.8;
  const largeur = Math.min(hauteur * (canvas.width / canvas.height), largeurMax);
  hauteur = largeur / (canvas.width / canvas.height);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(largeur, hauteur),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
  );
}

// ---------- À chaque image : salle actuelle et fondu ----------

export function mettreAJourAmbiance(dt, position) {
  // Changement de niveau (portail) : on repart de zéro, sans fondu
  let instantane = false;
  if (monde.nom !== niveauConnu) {
    niveauConnu = monde.nom;
    zoneActuelle = null;
    instantane = true;
    if (monde.nom !== 'interieur') changerZone(null);
  }

  if (monde.nom === 'interieur') {
    // Dans un passage (aucune zone), on garde la salle précédente
    const zone = zones.find((z) => z.boite.containsPoint(position));
    if (zone && zone !== zoneActuelle) changerZone(zone);
  }

  // Fondu vers l'ambiance de la salle (exponentiel : indépendant des images par seconde)
  const reglage = zoneActuelle && zoneActuelle.epoque ? EPOQUES[zoneActuelle.epoque].ambiance : AMBIANCE_NEUTRE;
  const k = instantane ? 1 : 1 - Math.exp(-VITESSE_FONDU * dt);
  lumiereAmbiance.color.lerp(couleur.setHex(reglage.ciel), k);
  lumiereAmbiance.groundColor.lerp(couleur.setHex(reglage.sol), k);
  lumiereAmbiance.intensity += (reglage.intensite - lumiereAmbiance.intensity) * k;
  // Le brouillard de l'extérieur est réglé par scene.js : on n'y touche pas
  if (monde.nom === 'interieur' && scene.fog) {
    scene.fog.color.lerp(couleur.setHex(reglage.brouillard), k);
  }
  return zoneActuelle?.id ?? null;
}

function changerZone(zone) {
  const ancienneEpoque = zoneActuelle ? zoneActuelle.epoque : undefined;
  zoneActuelle = zone;

  if (zone === null) {
    ui.appliquerTheme('');
    return;
  }
  ui.appliquerTheme(zone.epoque ?? 'hall');

  // Nom affiché seulement quand on change d'époque (pas entre S4 et S5, par exemple)
  if (zone.epoque !== ancienneEpoque) {
    ui.afficherNomSalle(zone.epoque ? EPOQUES[zone.epoque].nom : NOM_HALL, DUREE_NOM_SALLE);
  }
}

// Retour à l'état neutre (départ d'une visite, retour à l'accueil)
export function reinitialiserAmbiance() {
  zoneActuelle = null;
  niveauConnu = null;
  ui.appliquerTheme('');
  lumiereAmbiance.color.setHex(AMBIANCE_NEUTRE.ciel);
  lumiereAmbiance.groundColor.setHex(AMBIANCE_NEUTRE.sol);
  lumiereAmbiance.intensity = AMBIANCE_NEUTRE.intensite;
}
