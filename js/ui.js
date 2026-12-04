// =============================================================
// ui.js — écrans et interface HTML (aucune logique 3D ici)
// accueil, chargement, HUD (viseur, invite, aide), pause, fiche
// =============================================================

import { defiResolu } from './cyber.js';

const $ = (id) => document.getElementById(id);

// Liste unique des commandes, affichée à 3 endroits :
// accueil, aide pendant la visite (H) et menu pause
const COMMANDES = [
  { touches: ['Souris'], action: 'Regarder autour de soi' },
  { touches: ['Z', 'Q', 'S', 'D'], action: 'Se déplacer (clavier AZERTY)' },
  { touches: ['W', 'A', 'S', 'D'], action: 'Se déplacer (clavier QWERTY)' },
  { touches: ['↑', '←', '↓', '→'], action: 'Se déplacer avec les flèches' },
  { touches: ['Maj'], action: 'Courir (en maintenant la touche)' },
  { touches: ['E'], action: 'Voir la fiche d’une œuvre regardée de près' },
  { touches: ['H'], action: 'Afficher ou masquer l’aide' },
  { touches: ['F'], action: 'Demander une description courte à Fluxy' },
  { touches: ['G'], action: 'Ouvrir les réglages et l’itinéraire de Fluxy' },
  { touches: ['Échap'], action: 'Pause (libère la souris)' },
];

function remplirCommandes(liste) {
  for (const commande of COMMANDES) {
    const li = document.createElement('li');
    const touches = document.createElement('span');
    touches.className = 'touches';
    for (const touche of commande.touches) {
      const kbd = document.createElement('kbd');
      kbd.textContent = touche;
      touches.append(kbd, ' ');
    }
    const action = document.createElement('span');
    action.textContent = commande.action;
    li.append(touches, action);
    liste.append(li);
  }
}

// Branche les boutons sur les fonctions de main.js
export function initUI(actions) {
  remplirCommandes($('commandes-accueil'));
  remplirCommandes($('commandes-aide'));
  remplirCommandes($('commandes-pause'));

  $('btn-entrer').addEventListener('click', actions.entrer);
  $('btn-commencer').addEventListener('click', actions.commencer);
  $('btn-reprendre').addEventListener('click', actions.reprendre);
  $('btn-accueil').addEventListener('click', actions.retourAccueil);
  $('btn-commandes').addEventListener('click', basculerCommandesPause);
}

// Téléphone / tablette sans souris : on explique au lieu de proposer la visite
// (la version texte reste proposée)
export function afficherMessageMobile() {
  $('message-mobile').hidden = false;
  $('btn-entrer').hidden = true;
}

// ---------- Accueil ----------

export function montrerAccueil() {
  $('accueil').hidden = false;
  $('btn-entrer').focus();
}

export function cacherAccueil() {
  $('accueil').hidden = true;
}

// ---------- Chargement ----------

export function montrerChargement() {
  $('chargement').hidden = false;
}

export function cacherChargement() {
  $('chargement').hidden = true;
}

export function majProgression(fraction) {
  const pourcentage = Math.round(fraction * 100);
  $('barre-chargement').value = pourcentage;
  $('pourcentage-chargement').textContent = `${pourcentage} %`;
}

export function chargementTermine() {
  majProgression(1);
  $('statut-chargement').textContent = 'Le musée est prêt.';
  $('btn-commencer').hidden = false;
  $('btn-commencer').focus();
}

export function chargementErreur() {
  $('statut-chargement').textContent =
    'Le chargement a échoué. Vérifiez que le site est lancé avec « python -m http.server », puis rechargez la page.';
}

// Message si le navigateur refuse de capturer la souris (affiché sur l'écran visible)
export function messageVerrouillage(texte) {
  for (const p of document.querySelectorAll('.message-verrouillage')) {
    p.textContent = texte;
  }
}

// ---------- Pendant la visite ----------

export function montrerHUD(visible) {
  $('hud').hidden = !visible;
  if (!visible) montrerInvite(false);
}

export function montrerInvite(visible) {
  $('invite').hidden = !visible;
}

export function basculerAide() {
  $('aide').hidden = !$('aide').hidden;
}

// ---------- Pause ----------

export function montrerPause() {
  $('pause').hidden = false;
  $('btn-reprendre').focus();
}

export function cacherPause() {
  $('pause').hidden = true;
  $('commandes-pause').hidden = true;
  $('btn-commandes').setAttribute('aria-expanded', 'false');
}

function basculerCommandesPause() {
  const liste = $('commandes-pause');
  liste.hidden = !liste.hidden;
  $('btn-commandes').setAttribute('aria-expanded', String(!liste.hidden));
}

// ---------- Thème de la salle (voile, fiche, nom de la salle) ----------

// theme : 'origines', 'present', 'futur', 'hall' ou '' (aucun).
// Le CSS lit body[data-theme] : les voiles changent en fondu.
export function appliquerTheme(theme) {
  if (theme) {
    document.body.dataset.theme = theme;
  } else {
    delete document.body.dataset.theme;
  }
}

let minuterieNomSalle = null;

// Affiche brièvement le nom de la salle en haut de l'écran (durée en ms)
export function afficherNomSalle(texte, duree) {
  const element = $('nom-salle');
  element.textContent = texte;
  element.dataset.texte = texte;   // copié par le CSS pour l'effet « glitch » du futur
  element.classList.add('visible');
  clearTimeout(minuterieNomSalle);
  minuterieNomSalle = setTimeout(() => element.classList.remove('visible'), duree);
}

// ---------- Fiche d'une œuvre ----------

export function ouvrirFiche(oeuvre) {
  // Thème de la fiche : l'époque de l'œuvre, sinon celui de la salle où l'on est
  $('fiche').dataset.theme = oeuvre.salle || document.body.dataset.theme || '';
  $('fiche-titre').textContent = oeuvre.titre ?? 'Sans titre';
  $('fiche-titre').dataset.texte = oeuvre.titre ?? 'Sans titre';
  $('fiche-annee').textContent = oeuvre['année'] ?? '';
  $('fiche-description').textContent = oeuvre.description ?? '';
  // Œuvre qui porte le Cyber Escape Challenge : alerte (ou message de réussite)
  const defi = oeuvre.defi === 'cyber';
  $('fiche-defi').hidden = !defi || defiResolu();
  $('fiche-defi-resolu').hidden = !defi || !defiResolu();
  $('fiche').hidden = false;
  // Le focus sur la fiche la fait lire par les lecteurs d'écran
  $('fiche').querySelector('[role="dialog"]').focus();
}

export function fermerFiche() {
  $('fiche').hidden = true;
  if (document.activeElement) document.activeElement.blur();
}
