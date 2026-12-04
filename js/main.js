// =============================================================
// main.js — point d'entrée : états de l'application et boucle de rendu
//
//   accueil → chargement → pret → visite ⇄ pause
//                                   visite ⇄ fiche → cyber (Cyber Escape Challenge)
//   accueil ⇄ cyber (lien index.html#cyber, depuis la version texte)
// =============================================================

import { renderer, scene, camera, prechargerNiveaux, charger, porteAtteinte } from './scene.js';
import { controls, calculerDeplacement, relacherTouches } from './controles.js';
import { deplacer, appliquerGravite, reinitialiserPhysique } from './collisions.js';
import { chargerOeuvres, oeuvreRegardee, cadreDuDefi } from './oeuvres.js';
import { initCyber, ouvrirCyber, fermerCyber, defiResolu, quandResolu } from './cyber.js';
import { preparerSignal, mettreAJourSignal, arreterSignal } from './signal.js';
import { preparerSalles, mettreAJourAmbiance, reinitialiserAmbiance } from './ambiance.js';
import { creerFluxy } from './fluxy.js';
import * as ui from './ui.js';
import { initPingu } from './pingu.js';

// Niveaux à charger et point de départ.
// README_INTEGRATION.md : « Le visiteur commence dehors » (SPAWN_EXTERIEUR, sur la place d'arrivée).
// Pour démarrer directement dans le grand hall : { niveau: 'interieur', spawn: 'SPAWN_INTERIEUR' }.
const NIVEAUX = ['exterieur', 'interieur'];
const DEPART = { niveau: 'exterieur', spawn: 'SPAWN_EXTERIEUR' };

let etat = 'accueil';        // 'accueil' | 'chargement' | 'pret' | 'visite' | 'pause' | 'fiche' | 'cyber'
let modelesCharges = false;
let portesArmees = true;     // évite de repasser un portail en boucle juste après une téléportation
let oeuvreVisee = null;      // œuvre au centre de l'écran (ou null)
let oeuvreOuverte = null;    // œuvre dont la fiche est ouverte
let origineCyber = null;     // 'visite' ou 'accueil' : où revenir en quittant le défi
let ouvrirReglagesFluxy = false;
const fluxy = creerFluxy();

document.body.prepend(renderer.domElement);

ui.initUI({
  entrer,
  commencer: capturerSouris,
  reprendre: capturerSouris,
  retourAccueil,
});

initCyber({ surFermeture: quitterCyber });
quandResolu(arreterSignal);

// Lien direct vers le défi (version texte, ou pour le jury) : index.html#cyber
if (location.hash === '#cyber') {
  history.replaceState(null, '', location.pathname);
  lancerCyber('accueil');
}

// Initialisation du mini-jeu KPS sur l'écran d'accueil :
// quand Pingu a collecté les touches et saute sur #btn-entrer, il lance entrer()
initPingu(entrer);

// Sans souris (téléphone, tablette tactile) : la visite n'est pas proposée
if (!window.matchMedia('(any-pointer: fine)').matches) {
  ui.afficherMessageMobile();
}

// ---------- Transitions entre écrans ----------

async function entrer() {
  ui.cacherAccueil();
  ui.montrerChargement();

  // Deuxième visite : les modèles sont déjà en mémoire, on repart du début
  if (modelesCharges) {
    placerAuDepart();
    etat = 'pret';
    ui.chargementTermine();
    capturerSouris();   // autorisé ici car on est encore dans le clic sur « Entrer »
    return;
  }

  etat = 'chargement';
  try {
    await prechargerNiveaux(NIVEAUX, ui.majProgression);
  } catch (erreur) {
    console.error(erreur);
    ui.chargementErreur();
    return;
  }
  modelesCharges = true;

  // Ambiance des salles (époques), puis œuvres : un problème ici ne doit pas empêcher la visite
  try {
    preparerSalles();
  } catch (erreur) {
    console.error('Ambiance des salles non appliquée :', erreur);
  }
  try {
    await chargerOeuvres();
    preparerSignal(cadreDuDefi('cyber'), defiResolu());   // le tableau du défi « bugue »
  } catch (erreur) {
    console.error('Œuvres non chargées :', erreur);
  }

  placerAuDepart();
  etat = 'pret';
  // Le navigateur n'accepte de capturer la souris qu'après un clic :
  // on affiche donc le bouton « Commencer la visite »
  ui.chargementTermine();
}

function placerAuDepart() {
  charger(DEPART.niveau, DEPART.spawn);
  reinitialiserPhysique();
  reinitialiserAmbiance();
  portesArmees = true;
  oeuvreVisee = null;
  fluxy.reinitialiserVisite();
}

function retourAccueil() {
  etat = 'accueil';
  ui.cacherPause();
  ui.montrerHUD(false);
  reinitialiserAmbiance();   // plus de voile coloré sur l'accueil
  ui.montrerAccueil();
}

// Capture de la souris (Pointer Lock). Le navigateur peut refuser,
// par exemple si on clique moins d'une seconde après avoir appuyé sur Échap.
function capturerSouris() {
  ui.messageVerrouillage('');
  try {
    const promesse = renderer.domElement.requestPointerLock();
    if (promesse) promesse.catch(echecCapture);   // Chrome et Firefox récents renvoient une promesse
  } catch (erreur) {
    echecCapture();
  }
}

function echecCapture() {
  ui.messageVerrouillage('La souris n’a pas pu être capturée. Réessayez dans une seconde.');
}

document.addEventListener('pointerlockerror', echecCapture);

// Souris capturée : la visite (re)commence
controls.addEventListener('lock', () => {
  etat = 'visite';
  controls.enabled = true;
  ui.messageVerrouillage('');
  ui.cacherChargement();
  ui.cacherPause();
  fermerCyber();
  ui.montrerHUD(true);
});

// Souris libérée (Échap, changement de fenêtre…) : menu pause.
// Le navigateur libère toujours la souris sur Échap : si une fiche était
// ouverte, Échap la ferme donc et ouvre la pause.
controls.addEventListener('unlock', () => {
  relacherTouches();
  if (etat === 'cyber') return;   // libération voulue : il faut la souris pour le défi
  if (etat === 'fiche') fermerFiche();
  if (etat === 'visite') {
    etat = 'pause';
    oeuvreVisee = null;
    ui.montrerHUD(false);
    ui.montrerPause();
    if (ouvrirReglagesFluxy) {
      const reglages = document.getElementById('fluxy-reglages');
      reglages.open = true;
      reglages.querySelector('summary').focus();
    }
  }
  ouvrirReglagesFluxy = false;
});

// ---------- Fiche d'une œuvre ----------

function ouvrirFiche(oeuvre) {
  etat = 'fiche';
  oeuvreOuverte = oeuvre;
  controls.enabled = false;   // la souris ne fait plus tourner la vue
  relacherTouches();
  ui.montrerInvite(false);
  ui.ouvrirFiche(oeuvre);
}

function fermerFiche() {
  oeuvreOuverte = null;
  ui.fermerFiche();
  controls.enabled = true;
  etat = 'visite';
  oeuvreVisee = null;   // l'invite « E pour voir » sera réaffichée à l'image suivante
}

// ---------- Cyber Escape Challenge ----------

// Depuis la fiche de l'œuvre du défi (Entrée), ou depuis l'accueil (#cyber)
function lancerCyber(origine) {
  origineCyber = origine;
  if (origine === 'visite') {
    oeuvreOuverte = null;
    ui.fermerFiche();
    ui.montrerHUD(false);
  }
  etat = 'cyber';
  ouvrirCyber(origine === 'accueil' ? 'Retour à l’accueil' : 'Retour au musée');
  // Il faut la souris pour cliquer et taper : on la libère (l'événement unlock ne met pas en pause)
  if (document.pointerLockElement) document.exitPointerLock();
}

// raison : 'bouton' (clic sur « Retour au musée ») ou 'echap'
function quitterCyber(raison) {
  if (origineCyber === 'accueil') {
    fermerCyber();
    etat = 'accueil';
    ui.montrerAccueil();
    return;
  }
  if (raison === 'bouton') {
    // Le clic autorise la capture de la souris : on reprend la visite (événement lock)
    capturerSouris();
    // Si le navigateur refuse (trop tôt après la libération), on passe par la pause
    setTimeout(() => {
      if (etat === 'cyber') allerEnPause();
    }, 400);
  } else {
    allerEnPause();
  }
}

function allerEnPause() {
  fermerCyber();
  etat = 'pause';
  ui.montrerHUD(false);
  ui.montrerPause();
}

// ---------- Touches d'action (le déplacement est dans controles.js) ----------

// Défi mascotte : toute action du visiteur remet à zéro le compteur d'inactivité de Fluxy
for (const type of ['keydown', 'mousemove', 'mousedown', 'wheel']) {
  window.addEventListener(type, () => fluxy.noterActivite(), { passive: true });
}

window.addEventListener('keydown', (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;

  if (etat === 'visite' && event.code === 'KeyF') fluxy.decrire();
  if (etat === 'visite' && event.code === 'KeyG') {
    ouvrirReglagesFluxy = true;
    controls.unlock();
  }

  if (event.code === 'KeyH' && (etat === 'visite' || etat === 'fiche')) {
    ui.basculerAide();
  }

  if (etat === 'cyber') {
    if (event.code === 'Escape') quitterCyber('echap');
    return;   // on tape une réponse : aucune autre touche d'action
  }

  if ((event.code === 'Enter' || event.code === 'NumpadEnter')
      && etat === 'fiche' && oeuvreOuverte && oeuvreOuverte.defi === 'cyber' && !defiResolu()) {
    lancerCyber('visite');
    return;
  }

  if (event.code === 'KeyE') {
    if (etat === 'fiche') {
      fermerFiche();
    } else if (etat === 'visite' && oeuvreVisee !== null) {
      ouvrirFiche(oeuvreVisee);
    } else if (etat === 'visite') {
      fluxy.signalerErreur('rienAOuvrir');
    }
  }
});

// ---------- Boucle principale ----------

// Change de niveau quand on entre dans un portail (PORTE_ENTREE / PORTE_SORTIE)
function verifierPortes() {
  const porte = porteAtteinte(camera.position);
  if (porte === null) {
    portesArmees = true;
    return;
  }
  if (!portesArmees) return;

  portesArmees = false;
  charger(porte.userData.cible, porte.userData.spawn_cible);
  reinitialiserPhysique();
  oeuvreVisee = null;
  ui.montrerInvite(false);
  fluxy.effacerRegard();
}

let tempsPrecedent = performance.now();

renderer.setAnimationLoop((temps) => {
  // Durée de l'image en secondes, plafonnée (onglet en arrière-plan, gros ralentissement)
  const dt = Math.min((temps - tempsPrecedent) / 1000, 0.1);
  tempsPrecedent = temps;

  // Rien à dessiner avant le chargement, ni derrière l'accueil (opaque) : on économise la carte graphique
  if (!modelesCharges || etat === 'accueil') return;

  mettreAJourSignal(temps / 1000);

  if (etat === 'visite') {
    const deplacement = calculerDeplacement(dt);
    const avantX = camera.position.x, avantZ = camera.position.z;
    deplacer(deplacement);
    fluxy.suivreBlocage(deplacement.lengthSq() > 0,
      Math.hypot(camera.position.x - avantX, camera.position.z - avantZ) > deplacement.length() * 0.15, temps);
    fluxy.verifierInactivite(temps);
    appliquerGravite(dt);
    verifierPortes();
    fluxy.changerSalle(mettreAJourAmbiance(dt, camera.position));

    const oeuvre = oeuvreRegardee();
    fluxy.suivreRegard(oeuvre, temps);
    if (oeuvre !== oeuvreVisee) {
      oeuvreVisee = oeuvre;
      ui.montrerInvite(oeuvre !== null);
    }
  }

  renderer.render(scene, camera);
});
