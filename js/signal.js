// =============================================================
// signal.js — le tableau du Cyber Escape Challenge « bugue »
//
// Tant que le défi n'est pas résolu, la toile de l'œuvre qui porte le défi
// ("defi": "cyber" dans data/oeuvres.json) a des parasites rouges toutes
// les quelques secondes : c'est l'indice visuel qui attire le visiteur.
// =============================================================

import * as THREE from 'three';
import { trouverObjet } from './scene.js';

const PERIODE = 3.2;        // secondes entre deux parasites
const DUREE_PARASITE = 0.35;
const ROUGE = new THREE.Color(0xff2040);

let cadre = null;
let origine = null;         // { couleur, intensite, decalage } d'origine
let actif = false;

export function preparerSignal(nomCadre, resolu) {
  cadre = nomCadre ? trouverObjet(nomCadre) : null;
  if (!cadre || !cadre.material) return;
  const m = cadre.material;
  origine = {
    couleur: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
    intensite: m.emissiveIntensity ?? 1,
  };
  // Toile sans émission (salle non « écran ») : on lui en donne une pour les parasites
  if (!m.emissiveMap && m.map) {
    m.emissiveMap = m.map;
    m.needsUpdate = true;
  }
  actif = !resolu;
}

export function arreterSignal() {
  actif = false;
  restaurer();
}

function restaurer() {
  if (!cadre || !origine) return;
  const m = cadre.material;
  m.emissive.copy(origine.couleur);
  m.emissiveIntensity = origine.intensite;
  if (m.map) m.map.offset.set(0, 0);
}

// À appeler à chaque image (temps en secondes)
export function mettreAJourSignal(temps) {
  if (!actif || !cadre) return;
  const m = cadre.material;
  const phase = temps % PERIODE;

  if (phase < DUREE_PARASITE) {
    // Parasite : rouge qui clignote et image qui « saute » de quelques pixels
    const flash = Math.random() > 0.4;
    m.emissive.copy(flash ? ROUGE : origine.couleur);
    m.emissiveIntensity = flash ? 0.9 + Math.random() * 0.8 : origine.intensite;
    if (m.map) m.map.offset.set((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.02);
  } else {
    restaurer();
  }
}
