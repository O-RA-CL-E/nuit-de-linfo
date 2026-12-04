// =============================================================
// scene.js — rendu 3D, chargement des modèles .glb et niveaux
//
// Conventions reprises de README_INTEGRATION.md :
//  - 1 unité = 1 mètre, Y vers le haut ;
//  - les infos utiles sont dans object.userData (marchable, collision, type…) ;
//  - deux niveaux : « exterieur » et « interieur », reliés par les portails
//    PORTE_ENTREE / PORTE_SORTIE (userData.cible et userData.spawn_cible).
// =============================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AMBIANCE_NEUTRE } from './salles.js';

// ---------- Réglages ----------

// Intensités reprises de l'exemple du README (« trop fortes dans Blender : à régler à l'œil »)
// (les lampes des salles à thème sont réglées dans js/salles.js)
const INTENSITE_SOLEIL = 2;       // lumière directionnelle de l'extérieur
const INTENSITE_LAMPES = 40;      // lampes ponctuelles des salles

// Couleur de fond et brouillard [début, fin] de chaque niveau (valeurs du README)
const AMBIANCES = {
  exterieur: { fond: 0x2aa0e8, brouillard: [80, 700] },
  interieur: { fond: AMBIANCE_NEUTRE.brouillard, brouillard: [30, 90] },
};

// Marge (en mètres) autour d'un portail : on change de niveau quand la caméra entre dans cette zone.
// On teste une boîte et pas une distance au centre : le portail extérieur fait 10 m de haut,
// son centre est trop haut pour être approché à moins de 3 m.
const MARGE_PORTE = new THREE.Vector3(1.2, 1.5, 1.2);

// ---------- Rendu ----------

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));   // net, sans surcharger les écrans très denses
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.id = 'canvas-3d';
renderer.domElement.setAttribute('role', 'img');
renderer.domElement.setAttribute('aria-label', 'Vue 3D du musée');

export const scene = new THREE.Scene();
scene.background = new THREE.Color(AMBIANCES.interieur.fond);

export const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 3000);

// Lumière d'ambiance commune aux deux niveaux (ajoutée une seule fois).
// Exportée : js/ambiance.js change sa couleur selon la salle où l'on se trouve.
export const lumiereAmbiance = new THREE.HemisphereLight(
  AMBIANCE_NEUTRE.ciel, AMBIANCE_NEUTRE.sol, AMBIANCE_NEUTRE.intensite,
);
scene.add(lumiereAmbiance);

window.addEventListener('resize', () => {
  // Fenêtre réduite : hauteur nulle, le rapport largeur/hauteur serait infini
  if (window.innerWidth === 0 || window.innerHeight === 0) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- État du monde ----------

// Niveaux déjà chargés : nom → { racine, tags }
const niveaux = {};

// Niveau affiché en ce moment (lu par les autres modules)
export const monde = {
  nom: null,
  tags: creerTags(),
  hauteurYeux: 1.7,   // remplacée par userData.hauteur_yeux_m du point de départ
};

function creerTags() {
  return {
    sols: [],                 // maillages marchables (raycast vers le bas)
    murs: [],                 // maillages avec collision (raycasts horizontaux)
    marchables: new Set(),    // pour savoir vite si un maillage touché est marchable
    portes: [],               // { porte, zone } : objet portail + boîte de déclenchement
    cadres: [],               // toiles EXPO_<salle>_C<n>
    socles: [],               // points EXPO_<salle>_P<n>
    salles: [],               // centres SALLE_*
    spawns: {},               // points de départ, par nom
    limite: null,             // LIMITE_ILE (ellipse à ne pas dépasser)
  };
}

// Un objet tagué peut être un Group si son maillage a plusieurs matériaux
// (c'est le cas de Ile_Flottante) : on récupère alors ses maillages enfants,
// sinon les raycasts non récursifs ne le toucheraient jamais.
function maillagesDe(objet) {
  const liste = [];
  objet.traverse((o) => {
    if (o.isMesh) liste.push(o);
  });
  return liste;
}

// Applique les réglages du README à un modèle chargé et range ses objets tagués
function preparer(gltf) {
  const racine = gltf.scene;
  const tags = creerTags();

  racine.traverse((o) => {
    const d = o.userData;

    if (o.isLight) o.intensity = o.isDirectionalLight ? INTENSITE_SOLEIL : INTENSITE_LAMPES;
    if (d.invisible) o.visible = false;   // ex. COL_Rampe_Escalier : sert aux collisions, pas au rendu

    // Dôme du ciel : sans éclairage ni brouillard, sinon il devient gris (README)
    if (d.type === 'ciel') {
      o.material = new THREE.MeshBasicMaterial({ map: o.material.map, fog: false });
      o.material.map.colorSpace = THREE.SRGBColorSpace;
    }

    if (d.marchable) {
      for (const m of maillagesDe(o)) {
        tags.sols.push(m);
        tags.marchables.add(m);
      }
    }
    if (d.collision) tags.murs.push(...maillagesDe(o));
    if (d.type === 'porte') tags.portes.push({ porte: o, zone: null });
    if (d.type === 'cadre') tags.cadres.push(o);
    if (d.type === 'socle') tags.socles.push(o);
    if (d.type === 'salle') tags.salles.push(o);
    if (d.type === 'spawn') tags.spawns[o.name] = o;
    if (d.type === 'limite') tags.limite = o;
  });

  // Les positions « monde » doivent être à jour avant les premiers raycasts
  racine.updateMatrixWorld(true);

  for (const p of tags.portes) {
    p.zone = new THREE.Box3().setFromObject(p.porte).expandByVector(MARGE_PORTE);
  }

  return { racine, tags };
}

// ---------- Chargement ----------

// Charge tous les niveaux d'un coup (barre de progression unique) ;
// ensuite, passer d'un niveau à l'autre est instantané.
// surProgression(fraction) est appelée avec une valeur entre 0 et 1.
export function prechargerNiveaux(noms, surProgression) {
  return new Promise((resoudre, rejeter) => {
    const manager = new THREE.LoadingManager();
    const loader = new GLTFLoader(manager);

    // Octets reçus / octets totaux de chaque fichier, pour une barre qui avance en continu
    const octets = {};
    // La taille du 2e fichier n'est connue qu'à sa première réponse : sans ce maximum,
    // la barre pourrait reculer à ce moment-là
    let meilleureFraction = 0;

    manager.onError = (url) => rejeter(new Error(`Impossible de charger ${url}`));

    // Appelé quand tout est fini : fichiers .glb ET textures qu'ils contiennent
    manager.onLoad = () => {
      surProgression(1);
      resoudre();
    };

    for (const nom of noms) {
      const url = `export/${nom}.glb`;
      octets[url] = { recus: 0, total: 0 };

      loader.load(
        url,
        (gltf) => {
          niveaux[nom] = preparer(gltf);
        },
        (evenement) => {
          if (!evenement.lengthComputable) return;
          octets[url] = { recus: evenement.loaded, total: evenement.total };
          let recus = 0;
          let total = 0;
          for (const o of Object.values(octets)) {
            recus += o.recus;
            total += o.total;
          }
          // 99 % au maximum : les 100 % sont affichés par manager.onLoad
          meilleureFraction = Math.max(meilleureFraction, Math.min(recus / total, 0.99));
          surProgression(meilleureFraction);
        },
        (erreur) => rejeter(erreur),
      );
    }
  });
}

// Affiche le niveau « nom » et place la caméra sur le point de départ « spawnNom ».
// (Même rôle que charger() dans l'exemple du README, mais les niveaux sont déjà en mémoire.)
export function charger(nom, spawnNom) {
  const niveau = niveaux[nom];

  if (monde.nom !== null) scene.remove(niveaux[monde.nom].racine);
  scene.add(niveau.racine);
  monde.nom = nom;
  monde.tags = niveau.tags;

  const ambiance = AMBIANCES[nom];
  scene.background = new THREE.Color(ambiance.fond);
  scene.fog = new THREE.Fog(ambiance.fond, ambiance.brouillard[0], ambiance.brouillard[1]);

  // La rotation du point de départ donne la direction du regard (README)
  const spawn = niveau.tags.spawns[spawnNom];
  monde.hauteurYeux = spawn.userData.hauteur_yeux_m;
  spawn.getWorldPosition(camera.position);
  camera.position.y += monde.hauteurYeux;
  camera.quaternion.copy(spawn.getWorldQuaternion(new THREE.Quaternion()));
}

// Racine 3D d'un niveau chargé (pour y ajouter du décor), ou null
export function racineNiveau(nom) {
  return niveaux[nom] ? niveaux[nom].racine : null;
}

// Cherche un objet par son nom dans tous les niveaux chargés (ex. un cadre EXPO_S1_C1)
export function trouverObjet(nom) {
  for (const niveau of Object.values(niveaux)) {
    const objet = niveau.racine.getObjectByName(nom);
    if (objet) return objet;
  }
  return null;
}

// Renvoie le portail dans la zone duquel se trouve la position donnée, sinon null
export function porteAtteinte(position) {
  for (const p of monde.tags.portes) {
    if (p.zone.containsPoint(position)) return p.porte;
  }
  return null;
}
