// =============================================================
// visite-texte.js — version texte de la visite (visite-texte.html)
//
// Lit data/oeuvres.json (le même fichier que la visite 3D) et affiche,
// pour chaque époque : le nom de la salle, où elle se trouve, puis la
// liste de ses œuvres (titre, année, description).
// N'utilise pas Three.js : seulement les constantes de salles.js.
// =============================================================

import { EPOQUES, ORDRE_EPOQUES } from './salles.js';

const statut = document.getElementById('statut-visite');

// Crée un élément avec son texte (textContent : le texte du JSON n'est jamais interprété comme du HTML)
function creer(balise, texte, classe) {
  const element = document.createElement(balise);
  if (texte !== undefined) element.textContent = texte;
  if (classe) element.className = classe;
  return element;
}

function texteNombre(nombre) {
  return nombre > 1 ? `${nombre} œuvres` : `${nombre} œuvre`;
}

// Une œuvre : <li><article> titre, année, description </article></li>
function creerOeuvre(oeuvre, numero) {
  const li = document.createElement('li');
  const article = document.createElement('article');
  const titre = creer('h3', oeuvre.titre ?? 'Sans titre');
  titre.id = `oeuvre-${numero}`;
  article.setAttribute('aria-labelledby', titre.id);

  article.append(titre);
  if (oeuvre['année']) article.append(creer('p', oeuvre['année'], 'fiche-annee'));
  if (oeuvre.description) article.append(creer('p', oeuvre.description));

  // Œuvre qui porte le Cyber Escape Challenge : même accès que dans la fiche 3D
  if (oeuvre.defi === 'cyber') {
    const alerte = creer('p', '⚠ Signal intrus détecté : les données cérébrales de cette exposition ont été chiffrées par NULL_PTR. ');
    const lien = creer('a', 'Enquêter (Cyber Escape Challenge)');
    lien.href = 'index.html#cyber';
    alerte.append(lien);
    article.append(alerte);
  }

  li.append(article);
  return li;
}

// Une salle : <section> avec son titre, son emplacement, sa présentation et la liste des œuvres
function creerSalle(idEpoque, oeuvres, premierNumero) {
  const epoque = EPOQUES[idEpoque];
  const section = creer('section', undefined, 'salle-texte');
  section.id = `salle-${idEpoque}`;
  section.setAttribute('aria-labelledby', `titre-salle-${idEpoque}`);

  const titre = creer('h2', epoque.nom);
  titre.id = `titre-salle-${idEpoque}`;
  section.append(
    titre,
    creer('p', epoque.emplacement, 'emplacement'),
    creer('p', epoque.presentation),
  );

  if (oeuvres.length === 0) {
    section.append(creer('p', 'Aucune œuvre dans cette salle pour le moment.'));
    return section;
  }

  section.append(creer('p', `${texteNombre(oeuvres.length)}, dans l’ordre de la visite :`));

  const liste = creer('ol', undefined, 'liste-oeuvres');
  // list-style: none fait perdre le rôle de liste à certains lecteurs d'écran (Safari) : on le remet
  liste.setAttribute('role', 'list');
  oeuvres.forEach((oeuvre, i) => liste.append(creerOeuvre(oeuvre, premierNumero + i)));
  section.append(liste);
  return section;
}

async function afficherVisite() {
  const reponse = await fetch('data/oeuvres.json');
  if (!reponse.ok) throw new Error(`data/oeuvres.json : erreur HTTP ${reponse.status}`);
  const oeuvres = await reponse.json();

  const sommaire = document.getElementById('liste-sommaire');
  const salles = document.getElementById('salles');
  let numero = 1;

  for (const idEpoque of ORDRE_EPOQUES) {
    // Les œuvres gardent l'ordre du fichier JSON (ordre de la visite)
    const oeuvresSalle = oeuvres.filter((oeuvre) => oeuvre.salle === idEpoque);
    salles.append(creerSalle(idEpoque, oeuvresSalle, numero));
    numero += oeuvresSalle.length;

    const lien = creer('a', EPOQUES[idEpoque].nom);
    lien.href = `#salle-${idEpoque}`;
    const li = document.createElement('li');
    li.append(lien, ` — ${texteNombre(oeuvresSalle.length)}`);
    sommaire.append(li);
  }

  // Œuvre rangée dans une salle inconnue : elle n'apparaîtrait nulle part, on le signale
  const oubliees = oeuvres.filter((oeuvre) => !ORDRE_EPOQUES.includes(oeuvre.salle));
  if (oubliees.length > 0) {
    console.warn('Œuvres sans époque connue (champ « salle ») :', oubliees.map((o) => o.nomCadre));
  }

  document.querySelector('.sommaire').hidden = false;
  statut.textContent = '';
  statut.hidden = true;
}

// En file://, le script classique de la page affiche déjà l'explication
if (location.protocol !== 'file:') {
  afficherVisite().catch((erreur) => {
    console.error(erreur);
    statut.textContent =
      'Les œuvres n’ont pas pu être chargées. Vérifiez que le site est lancé avec « python -m http.server 8000 », puis rechargez la page.';
  });
}
