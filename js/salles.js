// =============================================================
// salles.js — réglages des salles thématiques (les 3 époques)
//
// Ce fichier ne contient QUE des constantes, sans import : il sert à la
// visite 3D (ambiance.js, affiches.js, oeuvres.js) et à la version texte
// (visite-texte.js), qui n'a pas besoin de charger Three.js.
//
// Couleurs « 0x… » : couleurs 3D (Three.js). Couleurs « '#…' » ou
// « 'rgba(…)' » : couleurs CSS / dessin des affiches.
// =============================================================

// ---------- Quelle salle du modèle appartient à quelle époque ----------
// Les clés sont les userData.id des objets SALLE_* du fichier interieur.glb.
// En entrant dans le grand hall (dos à la sortie) :
//   - à DROITE : S5, puis S4 par le passage P45   → « Les années de rupture »
//   - au MILIEU, au fond : S3 (derrière la grande toile du hall,
//     accessible par S2 ou S4)                     → « Le présent »
//   - à GAUCHE : S1, puis S2 par le passage P12    → « Le futur »
// Une salle absente de cette liste (HALL) garde l'ambiance neutre.
export const EPOQUE_PAR_SALLE = {
  S5: 'origines',
  S4: 'origines',
  S3: 'present',
  S2: 'futur',
  S1: 'futur',
};

// Ordre d'affichage (version texte) : du passé vers le futur
export const ORDRE_EPOQUES = ['origines', 'present', 'futur'];

// Le grand hall n'a pas d'époque : nom affiché quand on y entre
export const NOM_HALL = 'Grand hall';

// Ambiance neutre (grand hall et extérieur) : valeurs de README_INTEGRATION.md
export const AMBIANCE_NEUTRE = {
  ciel: 0xbfe3ff,         // couleur « ciel » de la lumière d'ambiance (HemisphereLight)
  sol: 0x40304a,          // couleur « sol » de la lumière d'ambiance
  intensite: 1.2,
  brouillard: 0x15121e,
};

// Vitesse du fondu entre deux ambiances (plus c'est grand, plus c'est rapide)
export const VITESSE_FONDU = 2;

// Durée d'affichage du nom de la salle à l'entrée (millisecondes)
export const DUREE_NOM_SALLE = 2600;

// ---------- Les 3 époques ----------
export const EPOQUES = {

  // ----- Salle de droite : chaude, saturée, web 2.0 -----
  origines: {
    nom: 'Les années de rupture (2006-2023)',
    enseigne: 'ANNÉES DE RUPTURE · 2006-2023',     // texte au-dessus des portes
    emplacement: 'À droite en entrant dans le grand hall (salles 5 et 4 du plan).',
    presentation: 'De 2006 à 2023, le smartphone, la blockchain et les fusées réutilisables transforment notre quotidien et l’accès à l’espace. La science franchit aussi des caps historiques : boson de Higgs, ciseaux génétiques CRISPR, première image d’un trou noir, vaccins à ARN messager et télescope James Webb.',
    lampe: { couleur: 0xffa040, intensite: 90, portee: 45 },   // lampe du plafond de chaque salle
    ambiance: { ciel: 0xffc27a, sol: 0x5a2208, intensite: 1.05, brouillard: 0x2a1608 },
    tapis: { couleur: 0xffb070, garderTexture: true },
    // Vignette chaude sur les bords de l'écran (CSS)
    voile: { milieu: 'rgba(255, 140, 30, 0.16)', bord: 'rgba(220, 70, 0, 0.55)' },
    // Couleurs des affiches générées
    affiche: { clair: '#ffd36b', moyen: '#ff7a00', fonce: '#a8300a', bandeau: '#3f1604', texte: '#ffffff' },
  },

  // ----- Salle du milieu : blanche, sobre, accents cyan -----
  present: {
    nom: 'Le présent (2024-2026)',
    enseigne: 'LE PRÉSENT · 2024-2026',
    emplacement: 'Au milieu, au fond du musée, derrière la grande toile du hall (salle 3 du plan, accessible par les salles 2 et 4).',
    presentation: 'L’ère de l’intelligence artificielle : les percées des années 2024 à 2026.',
    lampe: { couleur: 0xffffff, intensite: 70, portee: 45 },
    ambiance: { ciel: 0xf4f8ff, sol: 0x8a9096, intensite: 1.6, brouillard: 0x20262c },
    tapis: { couleur: 0xe6ecee, garderTexture: false },
    accent: 0x00c8e0,                                         // fins traits cyan sous les toiles
    voile: { milieu: 'rgba(255, 255, 255, 0)', bord: 'rgba(0, 200, 224, 0.16)' },
    affiche: { fond: '#f4f6f7', texte: '#111111', accent: '#00b8cc', trait: '#c9d3d6' },
  },

  // ----- Salle de gauche : nuit, néons magenta et cyan -----
  futur: {
    nom: 'Le futur (horizon 2046)',
    enseigne: 'LE FUTUR · HORIZON 2046',
    emplacement: 'À gauche en entrant dans le grand hall (salles 1 et 2 du plan).',
    presentation: 'Anticipations : ce que la science et la technique pourraient rendre possible d’ici 2046. Les dates sont des estimations, pas des certitudes.',
    lampe: { couleur: 0xff3cc8, intensite: 30, portee: 40 },
    ambiance: { ciel: 0x4a3a9a, sol: 0x050310, intensite: 0.3, brouillard: 0x07040f },
    tapis: { couleur: 0x2a1c44, garderTexture: false },
    solBrillant: { couleur: 0x3a3456, rugosite: 0.2 },        // sol sombre et lisse (reflets de la lampe)
    neon: { magenta: 0xff2bd6, cyan: 0x00e5ff, opaciteReflet: 0.22 },
    ecranLumineux: 0.9,                                       // les toiles brillent comme des écrans (0 = non)
    voile: { milieu: 'rgba(0, 0, 0, 0)', bord: 'rgba(255, 43, 214, 0.22)', bord2: 'rgba(0, 229, 255, 0.2)', scanlines: 'rgba(0, 0, 0, 0.22)' },
    affiche: { fond: '#07040f', fond2: '#1a0830', magenta: '#ff2bd6', cyan: '#00e5ff', texte: '#f2fbff' },
  },
};
