// =============================================================
// controles.js — souris (PointerLockControls) et clavier
//
// On lit event.code (position physique de la touche) et non event.key :
// KeyW/KeyA/KeyS/KeyD correspondent à Z/Q/S/D sur un clavier AZERTY
// et à W/A/S/D sur un clavier QWERTY, sans rien configurer.
// =============================================================

import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { camera, renderer } from './scene.js';

// ---------- Réglages ----------

const VITESSE_MARCHE = 5;      // m/s (les salles font 30 m de côté)
const FACTEUR_COURSE = 1.8;    // vitesse × 1,8 avec Maj

const AVANCER = ['KeyW', 'ArrowUp'];
const RECULER = ['KeyS', 'ArrowDown'];
const GAUCHE = ['KeyA', 'ArrowLeft'];
const DROITE = ['KeyD', 'ArrowRight'];
const COURIR = ['ShiftLeft', 'ShiftRight'];
const TOUCHES_DEPLACEMENT = [...AVANCER, ...RECULER, ...GAUCHE, ...DROITE, ...COURIR];

// ---------- Souris ----------

// Regard à la souris quand le pointeur est capturé (Échap le libère)
export const controls = new PointerLockControls(camera, renderer.domElement);

// ---------- Clavier ----------

const touchesEnfoncees = new Set();

window.addEventListener('keydown', (event) => {
  if (!TOUCHES_DEPLACEMENT.includes(event.code)) return;
  touchesEnfoncees.add(event.code);
  // Pendant la visite, les flèches ne doivent pas faire défiler la page
  if (controls.isLocked) event.preventDefault();
});

window.addEventListener('keyup', (event) => {
  touchesEnfoncees.delete(event.code);
});

// Si la fenêtre perd le focus, on ne reçoit pas les keyup : on oublie tout
window.addEventListener('blur', relacherTouches);

export function relacherTouches() {
  touchesEnfoncees.clear();
}

function estEnfoncee(codes) {
  return codes.some((code) => touchesEnfoncees.has(code));
}

// ---------- Calcul du déplacement ----------

const devant = new THREE.Vector3();
const droite = new THREE.Vector3();
const deplacement = new THREE.Vector3();

// Renvoie le déplacement horizontal voulu pendant dt secondes.
// Multiplier par dt rend la vitesse indépendante du nombre d'images par seconde.
export function calculerDeplacement(dt) {
  const avant = Number(estEnfoncee(AVANCER)) - Number(estEnfoncee(RECULER));
  const lateral = Number(estEnfoncee(DROITE)) - Number(estEnfoncee(GAUCHE));

  deplacement.set(0, 0, 0);
  if (avant === 0 && lateral === 0) return deplacement;

  // Axe « droite » de la caméra (toujours horizontal), puis « devant » à l'horizontale
  droite.set(1, 0, 0).applyQuaternion(camera.quaternion);
  droite.y = 0;
  droite.normalize();
  devant.crossVectors(camera.up, droite);

  deplacement.addScaledVector(devant, avant).addScaledVector(droite, lateral);
  deplacement.normalize();   // en diagonale, on ne va pas plus vite

  const vitesse = VITESSE_MARCHE * (estEnfoncee(COURIR) ? FACTEUR_COURSE : 1);
  return deplacement.multiplyScalar(vitesse * dt);
}
