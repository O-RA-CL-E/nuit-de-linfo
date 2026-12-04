// =============================================================
// affiches.js — « affiches » générées pour les œuvres sans image
//
// Chaque œuvre reçoit une affiche dessinée dans un <canvas> (titre, année,
// motif abstrait) dans le style de sa salle. Aucune image externe, aucun
// emoji, uniquement des polices système. Quand une vraie image est ajoutée
// (champ « image » de data/oeuvres.json), elle remplace l'affiche.
// =============================================================

import { EPOQUES } from './salles.js';

// Même rapport largeur / hauteur que les toiles (5 m × 3,5 m)
const LARGEUR = 640;
const HAUTEUR = 448;

const POLICE_ORIGINES = '"Trebuchet MS", Verdana, Tahoma, sans-serif';
const POLICE_PRESENT = '"Segoe UI", system-ui, Roboto, Arial, sans-serif';
const POLICE_FUTUR = 'Consolas, "Courier New", monospace';

// Renvoie un <canvas> contenant l'affiche de l'œuvre
export function creerAffiche(oeuvre, epoque) {
  const canvas = document.createElement('canvas');
  canvas.width = LARGEUR;
  canvas.height = HAUTEUR;
  const ctx = canvas.getContext('2d');

  // Hasard « reproductible » : la même œuvre donne toujours la même affiche
  const hasard = creerHasard(hacher(oeuvre.titre ?? ''));
  const titre = oeuvre.titre ?? 'Sans titre';
  const annee = String(oeuvre['année'] ?? '');

  if (epoque === 'origines') {
    dessinerOrigines(ctx, titre, annee, hasard, EPOQUES.origines.affiche);
  } else if (epoque === 'futur') {
    dessinerFutur(ctx, canvas, titre, annee, hasard, EPOQUES.futur.affiche);
  } else {
    dessinerPresent(ctx, titre, annee, hasard, EPOQUES.present.affiche);
  }
  return canvas;
}

// ---------- Outils ----------

// Transforme un texte en nombre (toujours le même pour le même texte)
function hacher(texte) {
  let h = 2166136261;
  for (const caractere of texte) {
    h ^= caractere.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Petit générateur pseudo-aléatoire (mulberry32) : renvoie une fonction → nombre entre 0 et 1
function creerHasard(graine) {
  let a = graine;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rectangle aux coins arrondis (tracé seulement, à remplir ensuite)
function rectangleArrondi(ctx, x, y, l, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r);
  ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}

// Coupe le texte en lignes de largeur maximale donnée
function couperLignes(ctx, texte, largeurMax) {
  const mots = texte.split(' ');
  const lignes = [];
  let ligne = '';
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ctx.measureText(essai).width > largeurMax && ligne) {
      lignes.push(ligne);
      ligne = mot;
    } else {
      ligne = essai;
    }
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

// Plus grande taille de police (entre tailleMax et tailleMin) pour que le texte tienne sur une ligne.
// Règle aussi ctx.font. Utile pour les années longues (« horizon 2030-2050 (très incertain) »).
function ajusterTaille(ctx, texte, police, tailleMax, tailleMin, largeurMax) {
  let taille = tailleMax;
  ctx.font = police(taille);
  while (taille > tailleMin && ctx.measureText(texte).width > largeurMax) {
    taille -= 2;
    ctx.font = police(taille);
  }
  return taille;
}

// Choisit la plus grande taille de police pour que le titre tienne en maxLignes
function ajusterTitre(ctx, texte, police, tailleMax, tailleMin, largeurMax, maxLignes) {
  for (let taille = tailleMax; taille >= tailleMin; taille -= 2) {
    ctx.font = police(taille);
    const lignes = couperLignes(ctx, texte, largeurMax);
    if (lignes.length <= maxLignes) return { lignes, taille };
  }
  ctx.font = police(tailleMin);
  return { lignes: couperLignes(ctx, texte, largeurMax).slice(0, maxLignes), taille: tailleMin };
}

// ---------- Aux origines : chaud, saturé, brillant (web 2.0) ----------

function dessinerOrigines(ctx, titre, annee, hasard, c) {
  // Fond : dégradé radial chaud
  const cx = LARGEUR * (0.3 + hasard() * 0.4);
  const cy = HAUTEUR * (0.2 + hasard() * 0.2);
  const fond = ctx.createRadialGradient(cx, cy, 10, cx, cy, LARGEUR * 0.9);
  fond.addColorStop(0, c.clair);
  fond.addColorStop(0.45, c.moyen);
  fond.addColorStop(1, c.fonce);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, LARGEUR, HAUTEUR);

  // Rayons de soleil
  const nbRayons = 12 + Math.floor(hasard() * 10);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
  for (let i = 0; i < nbRayons; i++) {
    const debut = (i / nbRayons) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, LARGEUR * 1.3, debut, debut + Math.PI / nbRayons);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Bulles brillantes, typiques des sites des années 2000
  for (let i = 0; i < 6; i++) {
    const r = 18 + hasard() * 46;
    const x = hasard() * LARGEUR;
    const y = 60 + hasard() * HAUTEUR * 0.45;
    const bulle = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    bulle.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    bulle.addColorStop(0.35, 'rgba(255, 240, 200, 0.35)');
    bulle.addColorStop(1, 'rgba(255, 200, 120, 0.05)');
    ctx.fillStyle = bulle;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pastille brillante de l'année (en haut à gauche)
  ajusterTaille(ctx, annee, (t) => `bold ${t}px ${POLICE_ORIGINES}`, 34, 18, LARGEUR - 120);
  const largeurAnnee = ctx.measureText(annee).width + 44;
  const pastille = ctx.createLinearGradient(0, 24, 0, 84);
  pastille.addColorStop(0, '#ffffff');
  pastille.addColorStop(0.5, '#ffe6bf');
  pastille.addColorStop(0.51, '#ffc880');
  pastille.addColorStop(1, '#ffdca8');
  rectangleArrondi(ctx, 24, 24, largeurAnnee, 60, 30);
  ctx.fillStyle = pastille;
  ctx.fill();
  ctx.strokeStyle = c.fonce;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.fonce;
  ctx.textBaseline = 'middle';
  ctx.fillText(annee, 46, 55);

  // Bandeau brillant en bas, pour le titre
  const yBandeau = HAUTEUR - 168;
  const bandeau = ctx.createLinearGradient(0, yBandeau, 0, HAUTEUR - 20);
  bandeau.addColorStop(0, '#7a2e06');
  bandeau.addColorStop(1, c.bandeau);
  rectangleArrondi(ctx, 20, yBandeau, LARGEUR - 40, 148, 18);
  ctx.fillStyle = bandeau;
  ctx.fill();
  // Reflet sur la moitié haute du bandeau
  rectangleArrondi(ctx, 24, yBandeau + 4, LARGEUR - 48, 66, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();

  const { lignes, taille } = ajusterTitre(ctx, titre, (t) => `bold ${t}px ${POLICE_ORIGINES}`, 38, 22, LARGEUR - 90, 3);
  ctx.fillStyle = c.texte;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 3;
  const hauteurLigne = taille * 1.18;
  const yTitre = yBandeau + 74 - ((lignes.length - 1) * hauteurLigne) / 2;
  lignes.forEach((ligne, i) => ctx.fillText(ligne, 44, yTitre + i * hauteurLigne));
  ctx.shadowColor = 'transparent';
}

// ---------- Le présent : blanc, sobre, accents cyan ----------

function dessinerPresent(ctx, titre, annee, hasard, c) {
  ctx.fillStyle = c.fond;
  ctx.fillRect(0, 0, LARGEUR, HAUTEUR);

  // Cercles fins concentriques
  const cx = LARGEUR * (0.6 + hasard() * 0.25);
  const cy = HAUTEUR * (0.25 + hasard() * 0.2);
  ctx.strokeStyle = c.trait;
  ctx.lineWidth = 2;
  for (let r = 30; r < 300; r += 20 + hasard() * 12) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Grille de points discrète
  ctx.fillStyle = c.trait;
  for (let x = 40; x < LARGEUR * 0.45; x += 28) {
    for (let y = 130; y < HAUTEUR * 0.55; y += 28) {
      ctx.fillRect(x, y, 3, 3);
    }
  }

  // Un seul arc cyan, comme un accent
  const debut = hasard() * Math.PI * 2;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 90 + hasard() * 90, debut, debut + 1 + hasard() * 1.5);
  ctx.stroke();

  // Année, grande et fine
  ctx.fillStyle = c.texte;
  ctx.textBaseline = 'alphabetic';
  ajusterTaille(ctx, annee, (t) => `300 ${t}px "Segoe UI Light", ${POLICE_PRESENT}`, 64, 28, LARGEUR - 80);
  ctx.fillText(annee, 40, 100);

  // Filet cyan puis titre
  ctx.fillStyle = c.accent;
  ctx.fillRect(40, HAUTEUR - 178, 64, 6);
  const { lignes, taille } = ajusterTitre(ctx, titre, (t) => `600 ${t}px ${POLICE_PRESENT}`, 36, 22, LARGEUR - 80, 3);
  ctx.fillStyle = c.texte;
  ctx.textBaseline = 'top';
  lignes.forEach((ligne, i) => ctx.fillText(ligne, 40, HAUTEUR - 156 + i * taille * 1.2));
}

// ---------- Le futur : nuit, néons, glitch ----------

function dessinerFutur(ctx, canvas, titre, annee, hasard, c) {
  // Ciel de nuit
  const fond = ctx.createLinearGradient(0, 0, 0, HAUTEUR);
  fond.addColorStop(0, c.fond2);
  fond.addColorStop(1, c.fond);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, LARGEUR, HAUTEUR);

  const horizon = HAUTEUR * 0.56;

  // Silhouette de ville en contours cyan
  ctx.strokeStyle = c.cyan;
  ctx.lineWidth = 2;
  ctx.shadowColor = c.cyan;
  ctx.shadowBlur = 8;
  let x = 0;
  while (x < LARGEUR) {
    const largeur = 26 + hasard() * 50;
    const hauteur = 20 + hasard() * 70;
    ctx.strokeRect(x, horizon - hauteur, largeur - 6, hauteur);
    x += largeur;
  }

  // Sol en grille et en perspective (lignes magenta)
  ctx.strokeStyle = c.magenta;
  ctx.shadowColor = c.magenta;
  ctx.beginPath();
  for (let i = -12; i <= 12; i++) {
    ctx.moveTo(LARGEUR / 2 + i * 14, horizon);
    ctx.lineTo(LARGEUR / 2 + i * 90, HAUTEUR);
  }
  for (let k = 0; k <= 10; k++) {
    const y = horizon + (HAUTEUR - horizon) * (k / 10) ** 2;
    ctx.moveTo(0, y);
    ctx.lineTo(LARGEUR, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Titre avec décalage de couleurs (cyan / magenta) et lueur
  const { lignes, taille } = ajusterTitre(ctx, titre.toUpperCase(), (t) => `bold ${t}px ${POLICE_FUTUR}`, 32, 18, LARGEUR - 70, 3);
  const basTitre = 34 + lignes.length * taille * 1.2;   // le glitch ne doit pas toucher le titre
  ctx.textBaseline = 'top';
  lignes.forEach((ligne, i) => {
    const y = 34 + i * taille * 1.2;
    ctx.fillStyle = c.cyan;
    ctx.fillText(ligne, 33, y);
    ctx.fillStyle = c.magenta;
    ctx.fillText(ligne, 37, y);
    ctx.fillStyle = c.texte;
    ctx.shadowColor = c.magenta;
    ctx.shadowBlur = 10;
    ctx.fillText(ligne, 35, y);
    ctx.shadowBlur = 0;
  });

  // Année en bas à droite, sur un fond sombre pour rester lisible
  ajusterTaille(ctx, annee, (t) => `bold ${t}px ${POLICE_FUTUR}`, 30, 16, LARGEUR - 100);
  const largeurAnnee = ctx.measureText(annee).width;
  ctx.fillStyle = 'rgba(7, 4, 15, 0.85)';
  ctx.fillRect(LARGEUR - largeurAnnee - 52, HAUTEUR - 72, largeurAnnee + 32, 48);
  ctx.fillStyle = c.cyan;
  ctx.shadowColor = c.cyan;
  ctx.shadowBlur = 10;
  ctx.textBaseline = 'middle';
  ctx.fillText(annee, LARGEUR - largeurAnnee - 36, HAUTEUR - 47);
  ctx.shadowBlur = 0;

  // Léger glitch : quelques bandes horizontales décalées, entre le titre et l'année
  // (pour que le texte reste lisible)
  const hautGlitch = basTitre + 8;
  const basGlitch = HAUTEUR - 90;
  for (let i = 0; i < 4; i++) {
    const y = Math.floor(hautGlitch + hasard() * (basGlitch - hautGlitch));
    const h = 3 + Math.floor(hasard() * 10);
    const decalage = Math.round((hasard() - 0.5) * 26);
    ctx.drawImage(canvas, 0, y, LARGEUR, h, decalage, y, LARGEUR, h);
  }

  // Lignes de balayage (scanlines)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (let y = 0; y < HAUTEUR; y += 4) {
    ctx.fillRect(0, y, LARGEUR, 1);
  }
}
