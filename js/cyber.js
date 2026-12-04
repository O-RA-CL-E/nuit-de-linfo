// =============================================================
// cyber.js — Cyber Escape Challenge (défi Aman Technologies)
//
// « Opération Synapse » : le défi part de l'œuvre « Interfaces
// cerveau-machine grand public » (champ "defi": "cyber" dans
// data/oeuvres.json). Dans sa fiche, Entrée lance l'enquête.
//
// 3 verrous : forensic (journal SSH), sécurité web (code source d'une
// page), cryptographie (Vigenère, clé à trouver dans le musée).
//
// Les réponses ne sont PAS écrites en clair : on compare l'empreinte
// SHA-256 de « sel + réponse normalisée » à l'empreinte attendue.
// SHA-256 est codé ici en JS pur : crypto.subtle n'existe qu'en HTTPS
// ou sur localhost, et le site doit aussi marcher sur http://<ip-du-lxc>.
//
// N'utilise pas Three.js : utilisable depuis la visite 3D et depuis
// l'accueil (index.html#cyber, lien de la version texte).
//
// Sauvegarde (RGPD / art. 82, voir confidentialite.html) : la progression
// est gardée dans le localStorage (clé musee2046-cyber), seulement après
// l'ouverture du défi, jamais envoyée au serveur. Elle expire 30 jours après
// sa création (date « expire » stockée, non prolongée) et le bouton
// « Effacer ma progression » la supprime.
// =============================================================

const $ = (id) => document.getElementById(id);

const SEL = 'synapse2046:';
const CLE_SAUVEGARDE = 'musee2046-cyber';
const DUREE_SAUVEGARDE = 30 * 24 * 60 * 60 * 1000;   // 30 jours, en millisecondes
const FLAG = 'NDI{SYN4PS3_R3ST4UR33}';

// ---------- Les 3 verrous ----------

const JOURNAL = `Dec  3 22:14:08 neuro-archive sshd[1022]: Accepted publickey for conservateur from 192.168.46.10 port 51544 ssh2
Dec  3 22:14:08 neuro-archive sshd[1022]: pam_unix(sshd:session): session opened for user conservateur
Dec  3 22:31:40 neuro-archive sshd[1022]: pam_unix(sshd:session): session closed for user conservateur
Dec  4 03:12:05 neuro-archive sshd[2210]: Failed password for invalid user admin from 198.51.100.23 port 40112 ssh2
Dec  4 03:12:07 neuro-archive sshd[2210]: Failed password for invalid user test from 198.51.100.23 port 40118 ssh2
Dec  4 03:12:09 neuro-archive sshd[2210]: Failed password for root from 198.51.100.23 port 40124 ssh2
Dec  4 03:12:10 neuro-archive sshd[2210]: Connection closed by 198.51.100.23 port 40124 [preauth]
Dec  4 03:41:02 neuro-archive sshd[2377]: Failed password for conservateur from 203.0.113.42 port 55102 ssh2
Dec  4 03:41:05 neuro-archive sshd[2377]: Failed password for conservateur from 203.0.113.42 port 55102 ssh2
Dec  4 03:41:09 neuro-archive sshd[2377]: Failed password for conservateur from 203.0.113.42 port 55102 ssh2
Dec  4 03:43:30 neuro-archive sshd[2384]: Failed password for conservateur from 203.0.113.42 port 55340 ssh2
Dec  4 03:43:33 neuro-archive sshd[2384]: Failed password for conservateur from 203.0.113.42 port 55340 ssh2
Dec  4 03:46:51 neuro-archive sshd[2391]: Failed password for conservateur from 203.0.113.42 port 55721 ssh2
Dec  4 03:47:13 neuro-archive sshd[2398]: Accepted password for conservateur from 203.0.113.42 port 55890 ssh2
Dec  4 03:47:13 neuro-archive sshd[2398]: pam_unix(sshd:session): session opened for user conservateur
Dec  4 03:48:02 neuro-archive sudo: conservateur : TTY=pts/0 ; PWD=/srv/neuro ; USER=root ; COMMAND=/usr/bin/tar czf /tmp/.x.tgz /srv/neuro/donnees
Dec  4 03:49:30 neuro-archive sudo: conservateur : TTY=pts/0 ; PWD=/srv/neuro ; USER=root ; COMMAND=/usr/bin/openssl enc -aes-256-cbc -in /tmp/.x.tgz -out /srv/neuro/donnees.null
Dec  4 03:49:41 neuro-archive sshd[2398]: pam_unix(sshd:session): session closed for user conservateur`;

const MESSAGE_CHIFFRE =
  'TIXB BVCW. LXG VVVFEXG ULZWBKODLA KOGH KHCNEXG. EVB VE IOKZM VE KSKAIMRTHAVV : DOOSDHKW';

const VERROUS = [
  {
    categorie: 'Forensic',
    titre: 'Verrou 1 — Le journal du serveur',
    enonce: [
      'Le serveur NEURO-ARCHIVE garde les données cérébrales des patients équipés d’implants. Cette nuit, elles ont été chiffrées par un groupe qui signe NULL_PTR.',
      'Voici un extrait de son journal de connexions (/var/log/auth.log). Le compte du conservateur a été compromis : depuis quelle adresse IP l’attaquant s’est-il connecté ?',
    ],
    question: 'Adresse IP de l’attaquant',
    attendu: 'cecba259516f31db8de1e87b007db0c014e48122dbdb39eac8988e227d93dde9',
    indices: [
      'Dans ce journal, une connexion réussie s’écrit « Accepted ».',
      'Le conservateur se connecte d’habitude avec une clé (publickey) depuis le réseau interne 192.168.x.x. Cherche une connexion par mot de passe juste après une rafale d’échecs : c’est une attaque par force brute.',
    ],
    succes: 'Bien vu : force brute sur le compte du conservateur, puis connexion réussie à 03:47. La piste mène au serveur 203.0.113.42.',
    artefact: creerJournal,
  },
  {
    categorie: 'Sécurité web',
    titre: 'Verrou 2 — La page de revendication',
    enonce: [
      'Sur le serveur 203.0.113.42, NULL_PTR héberge sa page de revendication. Pour entrer dans son panneau d’administration, il te faut son jeton d’accès.',
      'Les pirates pressés oublient souvent des choses dans le code de leurs pages…',
    ],
    question: 'Jeton d’accès (décodé)',
    attendu: 'c208feb746a71aacd924021c1dfe76ee8d8d0f24e6d442bf27653e2dc55c4ab3',
    indices: [
      'Clic droit sur la page de revendication, puis « Inspecter » (ou F12) : lis son code HTML, pas seulement ce qui s’affiche.',
      'La chaîne trouvée est encodée en Base64. Dans la console du navigateur : atob("…la chaîne…").',
    ],
    succes: 'Jeton accepté. Un commentaire HTML est envoyé à chaque visiteur : jamais de secret dedans, même « pour plus tard ».',
    artefact: creerPageRancon,
  },
  {
    categorie: 'Cryptographie',
    titre: 'Verrou 3 — La clé de restauration',
    enonce: [
      'Te voilà dans le panneau d’administration de NULL_PTR. Le mot de passe de restauration y est, chiffré avec le chiffre de Vigenère.',
      'Note de l’attaquant : « Ma clé ? Le prénom du créateur mystère de la première monnaie sans banque. Comme vous, il est exposé dans ce musée. »',
    ],
    question: 'Mot de passe de restauration',
    attendu: '1a62bfce4625ab9e8fd03029dfb495c006fa1aec79054d39298b5d2a832500e6',
    indices: [
      'Cette monnaie est née en 2008. Sa fiche est dans la salle « Les années de rupture », à droite en entrant dans le grand hall (ou dans la version texte de la visite).',
      'Son créateur signe « Satoshi Nakamoto ». Essaie son prénom comme clé dans le déchiffreur.',
    ],
    succes: 'Mot de passe accepté.',
    artefact: creerDechiffreur,
  },
];

// ---------- État (sauvegardé dans le navigateur) ----------

let etat = nouvelEtat();
let surFermeture = () => {};
let minuterieChrono = null;
let minuterieMessage = null;
const ecouteursResolution = [];

// expire : date (ms) après laquelle la sauvegarde est supprimée (fixée à la 1re sauvegarde)
function nouvelEtat() {
  return { verrou: 0, indices: [0, 0, 0], debut: null, fin: null, expire: null };
}

function supprimerSauvegarde() {
  try {
    localStorage.removeItem(CLE_SAUVEGARDE);
  } catch (erreur) {
    // localStorage indisponible : il n'y a rien à supprimer
  }
}

function charger() {
  try {
    const sauvegarde = JSON.parse(localStorage.getItem(CLE_SAUVEGARDE));
    if (!sauvegarde || !Number.isInteger(sauvegarde.verrou)) return;
    // Sauvegarde d'avant l'expiration (sans champ « expire ») : 30 jours après le début du défi
    let expire = sauvegarde.expire;
    if (!Number.isFinite(expire)) {
      expire = Number.isFinite(sauvegarde.debut) ? sauvegarde.debut + DUREE_SAUVEGARDE : Date.now() + DUREE_SAUVEGARDE;
    }
    if (Date.now() >= expire) {
      supprimerSauvegarde();   // expirée : on l'efface et on repart de zéro
      return;
    }
    etat = { ...nouvelEtat(), ...sauvegarde, expire };
  } catch (erreur) {
    // localStorage indisponible (navigation privée stricte…) : on garde l'état en mémoire
  }
}

function sauvegarder() {
  // La date d'expiration est fixée à la première sauvegarde, puis n'est plus prolongée
  if (etat.expire === null) etat.expire = Date.now() + DUREE_SAUVEGARDE;
  try {
    localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(etat));
  } catch (erreur) {
    // idem : pas grave, la progression reste en mémoire
  }
}

// Bouton « Effacer ma progression » : supprime la sauvegarde du navigateur.
// Le défi reste ouvert au verrou 1 ; rien n'est réécrit tant qu'on ne demande
// pas d'indice ou qu'on ne valide pas une réponse.
function effacerProgression() {
  supprimerSauvegarde();
  etat = nouvelEtat();
  etat.debut = Date.now();   // le chronomètre repart (en mémoire seulement)
  afficher();
  const message = $('cyber-message-effacement');
  message.textContent = 'Progression effacée de ce navigateur. Le défi repart du verrou 1.';
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(() => { message.textContent = ''; }, 8000);
}

export function defiResolu() {
  return etat.verrou >= VERROUS.length;
}

// Appelée quand le défi vient d'être résolu (ex. : le tableau arrête de clignoter)
export function quandResolu(fonction) {
  ecouteursResolution.push(fonction);
}

// ---------- Ouverture / fermeture ----------

export function initCyber(options) {
  surFermeture = options.surFermeture;
  charger();
  $('btn-cyber-fermer').addEventListener('click', () => surFermeture('bouton'));
  $('btn-cyber-recommencer').addEventListener('click', recommencer);
  $('form-cyber').addEventListener('submit', valider);
  $('btn-cyber-indice').addEventListener('click', donnerIndice);
  $('btn-cyber-effacer').addEventListener('click', effacerProgression);
}

// texteFermer : libellé du bouton de sortie (« Retour au musée », « Retour à l'accueil »)
export function ouvrirCyber(texteFermer = 'Retour au musée') {
  $('btn-cyber-fermer').textContent = texteFermer;
  if (etat.debut === null) {
    etat.debut = Date.now();
    sauvegarder();
  }
  afficher();
  $('cyber').hidden = false;
  $('cyber').querySelector('[role="dialog"]').focus();
  minuterieChrono = setInterval(majChrono, 1000);
}

export function fermerCyber() {
  $('cyber').hidden = true;
  clearInterval(minuterieChrono);
}

export function cyberOuvert() {
  return !$('cyber').hidden;
}

function recommencer() {
  etat = nouvelEtat();
  etat.debut = Date.now();
  sauvegarder();
  afficher();
  $('reponse-cyber').focus();
}

// ---------- Affichage ----------

function afficher() {
  majChrono();
  const fini = defiResolu();
  $('cyber-verrou').hidden = fini;
  $('cyber-fin').hidden = !fini;

  // Voyants de progression : un par verrou
  const voyants = $('cyber-voyants');
  voyants.replaceChildren();
  VERROUS.forEach((verrou, i) => {
    const li = document.createElement('li');
    li.className = i < etat.verrou ? 'ouvert' : i === etat.verrou ? 'actuel' : '';
    li.textContent = `${i + 1}. ${verrou.categorie}`;
    if (i < etat.verrou) li.append(' ✓');
    voyants.append(li);
  });
  $('cyber-progression').textContent = fini
    ? 'Tous les verrous sont ouverts'
    : `Verrou ${etat.verrou + 1} sur ${VERROUS.length}`;

  if (fini) {
    afficherFin();
    return;
  }

  const verrou = VERROUS[etat.verrou];
  $('cyber-categorie').textContent = verrou.categorie;
  $('cyber-titre-verrou').textContent = verrou.titre;
  $('cyber-enonce').replaceChildren(...verrou.enonce.map((texte) => creer('p', texte)));
  $('cyber-artefact').replaceChildren(verrou.artefact());
  $('label-reponse-cyber').textContent = verrou.question;
  $('reponse-cyber').value = '';
  $('cyber-retour').textContent = '';
  $('cyber-retour').className = '';
  afficherIndices();
}

function afficherIndices() {
  const verrou = VERROUS[etat.verrou];
  const nombre = etat.indices[etat.verrou];
  $('cyber-indices').replaceChildren(
    ...verrou.indices.slice(0, nombre).map((texte, i) => creer('li', `Indice ${i + 1} : ${texte}`)),
  );
  const reste = verrou.indices.length - nombre;
  $('btn-cyber-indice').hidden = reste === 0;
  $('btn-cyber-indice').textContent = `Indice (${reste} restant${reste > 1 ? 's' : ''})`;
}

function afficherFin() {
  const duree = Math.round(((etat.fin ?? Date.now()) - etat.debut) / 1000);
  const indices = etat.indices.reduce((a, b) => a + b, 0);
  $('cyber-flag').textContent = FLAG;
  $('cyber-stats').textContent =
    `Temps : ${formaterDuree(duree)} · Indices utilisés : ${indices} sur ${VERROUS.length * 2}`;
}

function majChrono() {
  if (etat.debut === null) {
    $('cyber-chrono').textContent = '00:00';
    return;
  }
  const fin = etat.fin ?? Date.now();
  $('cyber-chrono').textContent = formaterDuree(Math.round((fin - etat.debut) / 1000));
}

function formaterDuree(secondes) {
  const m = String(Math.floor(secondes / 60)).padStart(2, '0');
  const s = String(secondes % 60).padStart(2, '0');
  return `${m}:${s}`;
}

// ---------- Réponses ----------

function normaliser(texte) {
  return texte
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // sans accents
    .trim().toLowerCase().replace(/\s+/g, ' ');
}

function valider(event) {
  event.preventDefault();
  const verrou = VERROUS[etat.verrou];
  const reponse = normaliser($('reponse-cyber').value);
  const retour = $('cyber-retour');
  if (reponse === '') return;

  if (sha256(SEL + reponse) === verrou.attendu) {
    etat.verrou += 1;
    if (defiResolu()) {
      etat.fin = Date.now();
      for (const fonction of ecouteursResolution) fonction();
    }
    sauvegarder();
    afficher();
    // Message de réussite du verrou qu'on vient d'ouvrir, lu par les lecteurs d'écran
    const message = defiResolu() ? $('cyber-retour-fin') : $('cyber-retour');
    message.textContent = `✓ ${verrou.succes}`;
    message.className = 'retour-ok';
    (defiResolu() ? $('btn-cyber-fermer') : $('reponse-cyber')).focus();
  } else {
    retour.textContent = '✗ Accès refusé. Ce n’est pas la bonne réponse.';
    retour.className = 'retour-erreur';
    $('reponse-cyber').select();
  }
}

function donnerIndice() {
  const i = etat.verrou;
  if (etat.indices[i] < VERROUS[i].indices.length) etat.indices[i] += 1;
  sauvegarder();
  afficherIndices();
}

// ---------- Artefacts de chaque verrou ----------

function creer(balise, texte, classe) {
  const element = document.createElement(balise);
  if (texte !== undefined) element.textContent = texte;
  if (classe) element.className = classe;
  return element;
}

function creerJournal() {
  const figure = creer('figure', undefined, 'artefact');
  figure.append(creer('figcaption', 'neuro-archive : /var/log/auth.log (extrait)'));
  const pre = creer('pre', JOURNAL, 'journal');
  pre.tabIndex = 0;   // défilable au clavier
  figure.append(pre);
  return figure;
}

function creerPageRancon() {
  const figure = creer('figure', undefined, 'artefact');
  figure.append(creer('figcaption', 'http://203.0.113.42/'));
  const page = creer('div', undefined, 'page-rancon');
  page.id = 'page-null-ptr';
  page.append(
    creer('p', 'NULL_PTR', 'rancon-titre'),
    creer('p', 'Les données cérébrales de NEURO-ARCHIVE sont chiffrées.'),
    creer('p', 'Pour les récupérer : 50 000 NeuroCoins avant l’aube. Après, elles seront publiées.'),
    // L'oubli de l'attaquant : un commentaire HTML, invisible à l'écran mais présent dans le code
    document.createComment(' TODO NULL_PTR : retirer avant la mise en ligne !! jeton admin = U1lOQVBTRS0yMDQ2 '),
    creer('p', '// on ne laisse jamais de trace', 'rancon-signature'),
  );
  figure.append(page);
  return figure;
}

function creerDechiffreur() {
  const bloc = creer('div', undefined, 'artefact');
  const figure = creer('figure');
  figure.append(creer('figcaption', 'Panneau NULL_PTR : restore.key (chiffré)'));
  figure.append(creer('pre', MESSAGE_CHIFFRE, 'journal'));

  const outil = creer('div', undefined, 'dechiffreur');
  const label = creer('label', 'Déchiffreur Vigenère — clé :');
  label.htmlFor = 'cle-vigenere';
  const champ = document.createElement('input');
  champ.id = 'cle-vigenere';
  champ.type = 'text';
  champ.autocomplete = 'off';
  champ.spellcheck = false;
  const sortie = creer('output', '', 'journal');
  sortie.htmlFor = 'cle-vigenere';
  sortie.setAttribute('aria-live', 'polite');
  champ.addEventListener('input', () => {
    sortie.textContent = champ.value.trim() ? vigenere(MESSAGE_CHIFFRE, champ.value) : '';
  });
  outil.append(label, champ, sortie);

  bloc.append(figure, outil);
  return bloc;
}

// Déchiffre (lettres A-Z seulement, la clé n'avance que sur les lettres)
function vigenere(texte, cle) {
  const decalages = [...cle.toUpperCase().normalize('NFD')]
    .filter((c) => c >= 'A' && c <= 'Z')
    .map((c) => c.charCodeAt(0) - 65);
  if (decalages.length === 0) return texte;
  let i = 0;
  return [...texte].map((c) => {
    if (c < 'A' || c > 'Z') return c;
    const d = decalages[i++ % decalages.length];
    return String.fromCharCode(((c.charCodeAt(0) - 65 - d + 26) % 26) + 65);
  }).join('');
}

// ---------- SHA-256 (JS pur, texte UTF-8 → hexadécimal) ----------

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256(texte) {
  const octets = new TextEncoder().encode(texte);
  const longueur = ((octets.length + 9 + 63) >> 6) << 6;
  const bloc = new Uint8Array(longueur);
  bloc.set(octets);
  bloc[octets.length] = 0x80;
  new DataView(bloc.buffer).setUint32(longueur - 4, octets.length * 8);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const vue = new DataView(bloc.buffer);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  for (let debut = 0; debut < longueur; debut += 64) {
    for (let t = 0; t < 16; t++) w[t] = vue.getUint32(debut + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = w[t - 16] + s0 + w[t - 7] + s1;
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let t = 0; t < 64; t++) {
      const t1 = k + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t];
      const t2 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c));
      k = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
  }
  return [...h].map((x) => x.toString(16).padStart(8, '0')).join('');
}
