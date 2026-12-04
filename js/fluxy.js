import { EPOQUE_PAR_SALLE } from './salles.js';

const CLE_REGLAGES = 'musee2046.fluxy.v1';
const MODES = ['normal', 'bavard', 'silence'];
const DELAI_REGARD = 650;
const ITINERAIRE = 'Depuis le hall, face à la grande frise, prends la porte de gauche. Traverse les deux salles du futur, puis suis l’enseigne « Le présent ». Tu peux aussi y accéder par les deux salles des origines, à droite.';

const messagesSalle = {
  HALL: ['Bienvenue au musée', 'Les années de rupture (2006–2023) sont à droite, le futur à gauche. Pour rejoindre le présent, passe par l’une de ces galeries. Le plan est dans le menu Pause.'],
  origines: ['Les années de rupture', 'Ces œuvres racontent les grandes avancées de 2006 à 2023. Regarde un tableau quelques instants et je te le présente.'],
  present: ['Le présent', 'Tu es dans la galerie de l’IA, au fond du musée. Les deux passages latéraux te ramènent vers le hall.'],
  futur: ['Le futur', 'Ici, on explore des scénarios possibles. Les dates indiquent des horizons, avec une part d’incertitude.'],
};

function lireReglages() {
  try {
    const data = JSON.parse(localStorage.getItem(CLE_REGLAGES));
    if (MODES.includes(data?.mode)) return { mode: data.mode, reduced: data.reduced === true };
  } catch {
    // Les réglages restent disponibles en mémoire si le navigateur bloque le stockage.
  }
  return { mode: 'normal', reduced: false };
}

export function creerFluxy() {
  const badge = document.getElementById('fluxy-badge');
  const bulle = document.getElementById('fluxy-bulle');
  const titre = document.getElementById('fluxy-titre');
  const texte = document.getElementById('fluxy-texte');
  const mode = document.getElementById('fluxy-mode');
  const reduction = document.getElementById('fluxy-reduire');
  const demander = document.getElementById('fluxy-demander');
  const oeuvreCourante = document.getElementById('fluxy-objets');
  const reponse = document.getElementById('fluxy-reponse');
  const reglages = lireReglages();
  const sallesVisitees = new Set();
  const messagesVus = new Set();
  let salle = null;
  let oeuvre = null;
  let depuis = 0;
  let affichee = false;
  let automatique = null;
  let minuterie;

  mode.value = reglages.mode;
  reduction.checked = reglages.reduced;

  function montrer(message) {
    bulle.hidden = true;
    titre.textContent = message?.[0] ?? '';
    texte.textContent = message?.[1] ?? '';
    bulle.hidden = !message;
  }

  function interrompreMessage() {
    clearTimeout(minuterie);
    automatique = null;
    montrer(null);
  }

  function messageTemporaire(message, duree, auto = false) {
    interrompreMessage();
    automatique = auto ? message : null;
    montrer(message);
    minuterie = setTimeout(interrompreMessage, duree);
  }

  function actualiserCommandes() {
    badge.hidden = reglages.reduced;
    demander.disabled = !oeuvre || reglages.reduced;
    oeuvreCourante.textContent = oeuvre ? `Œuvre regardée · ${oeuvre.titre}` : 'Place-toi devant une œuvre pour demander sa description.';
  }

  function presenterOeuvre() {
    if (!oeuvre || !affichee || reglages.reduced || reglages.mode === 'silence') return;
    const bavard = reglages.mode === 'bavard';
    const description = bavard
      ? [oeuvre['année'], oeuvre.description, oeuvre.fluxy?.detail].filter(Boolean).join(' · ')
      : oeuvre.fluxy?.normal ?? oeuvre.description;
    messageTemporaire([oeuvre.titre, description], bavard ? 24000 : 11500);
  }

  function sauver() {
    reglages.mode = mode.value;
    reglages.reduced = reduction.checked;
    try {
      localStorage.setItem(CLE_REGLAGES, JSON.stringify(reglages));
    } catch {
      // L’absence de stockage ne bloque pas la visite.
    }
    interrompreMessage();
    reponse.textContent = '';
    actualiserCommandes();
    presenterOeuvre();
  }

  function descriptionCourte() {
    return oeuvre?.fluxy?.court ?? oeuvre?.fluxy?.normal ?? oeuvre?.description;
  }

  mode.addEventListener('change', sauver);
  reduction.addEventListener('change', sauver);
  demander.addEventListener('click', () => {
    if (oeuvre && !reglages.reduced) reponse.textContent = descriptionCourte();
  });
  document.getElementById('fluxy-plan').addEventListener('click', () => {
    reponse.textContent = ITINERAIRE;
  });
  actualiserCommandes();

  return {
    changerSalle(id) {
      if (salle === id) return;
      salle = id;
      interrompreMessage();
      if (!id) return;
      if (id !== 'HALL') sallesVisitees.add(id);
      const parcouru = sallesVisitees.size === 5 && !messagesVus.has('fin');
      const cle = parcouru ? 'fin' : EPOQUE_PAR_SALLE[id] ?? id;
      if (messagesVus.has(cle)) return;
      messagesVus.add(cle);
      if (reglages.reduced || reglages.mode === 'silence') return;
      const message = parcouru
        ? ['Les cinq salles sont visitées', 'La boucle est complète. Suis les enseignes vers le hall, puis prends le portail face à la grande frise pour ressortir.']
        : messagesSalle[cle];
      if (message) messageTemporaire(message, 10000, true);
    },
    suivreRegard(cible, maintenant) {
      if (cible !== oeuvre) {
        oeuvre = cible;
        depuis = maintenant;
        affichee = false;
        reponse.textContent = '';
        if (!automatique) interrompreMessage();
        actualiserCommandes();
      }
      if (oeuvre && !affichee && maintenant - depuis >= DELAI_REGARD) {
        affichee = true;
        presenterOeuvre();
      }
    },
    decrire() {
      if (oeuvre && !reglages.reduced) {
        affichee = true;
        messageTemporaire([oeuvre.titre, descriptionCourte()], 9500);
      }
    },
    effacerRegard() {
      oeuvre = null;
      affichee = false;
      reponse.textContent = '';
      interrompreMessage();
      actualiserCommandes();
    },
    reinitialiserVisite() {
      salle = null;
      sallesVisitees.clear();
      messagesVus.clear();
      this.effacerRegard();
    },
  };
}
