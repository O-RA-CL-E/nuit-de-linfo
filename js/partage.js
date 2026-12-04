// =============================================================
// partage.js — boutons de partage SANS traceur (défi « Conforme by design »)
//
// Remplit chaque conteneur <div class="partage" data-partage="…"> de index.html
// (écran d'accueil et menu pause) avec :
//   - quatre LIENS simples vers X, Facebook, LinkedIn et Bluesky ;
//   - un bouton « Copier le lien » (presse-papiers du navigateur) ;
//   - un bouton « Partager… » (menu de partage du système), seulement si le
//     navigateur sait le faire (navigator.share).
//
// Pourquoi c'est sans traceur :
//   - aucun SDK, aucun script, aucune iframe, aucune image ni police venant d'un
//     réseau social : les icônes sont des SVG dessinés ici, dans la page ;
//   - un lien <a href> ne contacte le réseau social QUE quand on clique dessus :
//     avant le clic, rien n'est envoyé, rien n'est lu ni écrit sur l'appareil
//     (pas de cookie, pas de localStorage) ;
//   - rel="noopener noreferrer" : le réseau social ne reçoit pas l'adresse de
//     la page d'origine (en-tête Referer) et ne peut pas piloter notre onglet.
//
// Module chargé par index.html. En file:// les modules ne se chargent pas :
// les conteneurs restent vides et sont masqués par css/partage.css.
// =============================================================

// ---------- Ce que l'on partage ----------

// Adresse de la page SANS paramètres ni ancre (?… et #… ne sont pas repris)
const ADRESSE = location.origin + location.pathname;
const TEXTE = 'Musée des réussites de l’Humanité (2006-2046) : une visite 3D des grandes réussites humaines de 2006 à 2046.';

const url = encodeURIComponent(ADRESSE);
const texte = encodeURIComponent(TEXTE);

// ---------- Icônes (SVG dessinés à la main, décoratifs : aria-hidden) ----------
// Ce sont des chaînes constantes écrites ici : aucune donnée extérieure n'y est insérée.
const debutSvg = '<svg class="partage-icone" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">';

const ICONES = {
  // Grand trait épais + petit trait fin, en croix
  x: debutSvg + '<path fill="currentColor" d="M3 3h5.2L21 21h-5.2z"/>'
    + '<path fill="none" stroke="currentColor" stroke-width="1.8" d="M20.5 3 3.5 21"/></svg>',
  // Lettre « f » dans un carré arrondi
  facebook: debutSvg + '<rect x="2" y="2" width="20" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="2"/>'
    + '<path fill="currentColor" d="M13.2 21v-7h2.4l.4-2.8h-2.8V9.6c0-.8.3-1.4 1.4-1.4H16V5.7a17 17 0 0 0-2.1-.1c-2.1 0-3.5 1.3-3.5 3.6v2h-2.3V14h2.3v7z"/></svg>',
  // Lettres « in » dans un carré arrondi
  linkedin: debutSvg + '<rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>'
    + '<circle cx="7.6" cy="7.4" r="1.5" fill="currentColor"/>'
    + '<path fill="currentColor" d="M6.3 10h2.6v7.6H6.3zM10.6 10h2.5v1.1c.4-.7 1.3-1.3 2.6-1.3 2.3 0 2.9 1.4 2.9 3.4v4.4H16v-3.9c0-1-.2-1.8-1.2-1.8s-1.6.7-1.6 1.8v3.9h-2.6z"/></svg>',
  // Papillon stylisé (deux paires d'ailes)
  bluesky: debutSvg + '<path fill="currentColor" d="M12 11.2C10.6 8.2 7 4 4.3 4 2.8 4 2.4 5.2 2.4 6.4c0 1 .4 4.8 2.7 5.6-2.4.6-3 2.2-1.7 3.6 2.4 2.6 4.8.9 6.2-1.4.9-1.4 1.6-2.4 2.4-3zm0 0c1.4-3 5-7.2 7.7-7.2 1.5 0 1.9 1.2 1.9 2.4 0 1-.4 4.8-2.7 5.6 2.4.6 3 2.2 1.7 3.6-2.4 2.6-4.8.9-6.2-1.4-.9-1.4-1.6-2.4-2.4-3z"/></svg>',
  // Deux feuilles superposées
  copier: debutSvg + '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'
    + '<rect x="8" y="8" width="12" height="13" rx="1.5"/><path d="M16 8V4.5A1.5 1.5 0 0 0 14.5 3h-9A1.5 1.5 0 0 0 4 4.5v11A1.5 1.5 0 0 0 5.5 17H8"/></g></svg>',
  // Trois points reliés
  partager: debutSvg + '<g fill="none" stroke="currentColor" stroke-width="2">'
    + '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/>'
    + '<path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></g></svg>',
};

// ---------- Liens de partage (simples adresses « intent » / « sharer ») ----------
const RESEAUX = [
  { id: 'x', nom: 'X', adresse: `https://x.com/intent/post?url=${url}&text=${texte}` },
  { id: 'facebook', nom: 'Facebook', adresse: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
  { id: 'linkedin', nom: 'LinkedIn', adresse: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
  // Bluesky n'a pas de paramètre « url » : l'adresse est ajoutée à la fin du texte
  { id: 'bluesky', nom: 'Bluesky', adresse: `https://bsky.app/intent/compose?text=${encodeURIComponent(TEXTE + ' ' + ADRESSE)}` },
];

// Le menu de partage du système existe-t-il ? (souvent sur téléphone, parfois sur ordinateur)
const partageSystemePossible = typeof navigator.share === 'function';

// ---------- Construction d'un bloc de partage ----------

// Bouton ou lien avec son icône et son texte visible
function remplir(element, icone, libelle) {
  element.insertAdjacentHTML('afterbegin', icone);   // icône constante (voir ICONES)
  const span = document.createElement('span');
  span.textContent = libelle;
  element.append(span);
}

function creerBloc(conteneur) {
  // Identifiants uniques par bloc (il y en a un sur l'accueil et un dans la pause)
  const suffixe = conteneur.dataset.partage || 'bloc';

  // Titre du groupe : un paragraphe (pas un titre h2/h3, pour ne pas changer le plan de la page)
  const titre = document.createElement('p');
  titre.className = 'partage-titre';
  titre.id = `titre-partage-${suffixe}`;
  titre.textContent = 'Partager le musée';

  const liste = document.createElement('ul');
  liste.className = 'partage-liste';
  liste.setAttribute('role', 'list');   // list-style: none : on garde le rôle de liste (Safari)

  for (const reseau of RESEAUX) {
    const lien = document.createElement('a');
    lien.className = 'partage-bouton';
    lien.href = reseau.adresse;
    lien.target = '_blank';
    lien.rel = 'noopener noreferrer';
    lien.referrerPolicy = 'no-referrer';
    // Le nom accessible reprend le texte visible (critère WCAG 2.5.3) et prévient du nouvel onglet
    lien.setAttribute('aria-label', `Partager sur ${reseau.nom} (nouvel onglet)`);
    remplir(lien, ICONES[reseau.id], reseau.nom);
    const li = document.createElement('li');
    li.append(lien);
    liste.append(li);
  }

  // Message lu par les lecteurs d'écran (« Lien copié »…)
  const statut = document.createElement('p');
  statut.className = 'partage-statut';
  statut.setAttribute('role', 'status');
  statut.setAttribute('aria-live', 'polite');

  let minuteur = null;
  function annoncer(message) {
    clearTimeout(minuteur);
    statut.textContent = message;
    minuteur = setTimeout(() => { statut.textContent = ''; }, 5000);
  }

  // « Copier le lien »
  const boutonCopier = document.createElement('button');
  boutonCopier.type = 'button';
  boutonCopier.className = 'partage-bouton';
  boutonCopier.setAttribute('aria-label', 'Copier le lien du musée');
  remplir(boutonCopier, ICONES.copier, 'Copier le lien');
  boutonCopier.addEventListener('click', async () => {
    try {
      // navigator.clipboard n'existe que sur une page sécurisée (https ou localhost)
      await navigator.clipboard.writeText(ADRESSE);
      annoncer('Lien copié.');
    } catch (erreur) {
      // Copie refusée ou impossible : on affiche l'adresse pour la copier à la main
      annoncer(`Copie impossible. Adresse à copier : ${ADRESSE}`);
    }
  });
  const liCopier = document.createElement('li');
  liCopier.append(boutonCopier);
  liste.append(liCopier);

  // « Partager… » : seulement si le navigateur propose un menu de partage
  if (partageSystemePossible) {
    const boutonPartager = document.createElement('button');
    boutonPartager.type = 'button';
    boutonPartager.className = 'partage-bouton';
    boutonPartager.setAttribute('aria-label', 'Partager… avec le menu de partage de l’appareil');
    remplir(boutonPartager, ICONES.partager, 'Partager…');
    boutonPartager.addEventListener('click', async () => {
      try {
        await navigator.share({ title: document.title, text: TEXTE, url: ADRESSE });
      } catch (erreur) {
        // AbortError : la personne a fermé le menu, ce n'est pas une erreur
        if (erreur.name !== 'AbortError') annoncer('Le partage n’a pas pu s’ouvrir. Utilisez « Copier le lien ».');
      }
    });
    const liPartager = document.createElement('li');
    liPartager.append(boutonPartager);
    liste.append(liPartager);
  }

  // Groupe nommé par son titre
  conteneur.setAttribute('role', 'group');
  conteneur.setAttribute('aria-labelledby', titre.id);
  conteneur.append(titre, liste, statut);
}

document.querySelectorAll('[data-partage]').forEach(creerBloc);
