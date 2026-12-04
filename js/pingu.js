// =============================================================
// pingu.js — Défi KPS : "Le pingouin prend la page !"
// Détourne les vrais éléments HTML de #accueil en terrain de jeu
// =============================================================

export function initPingu(onWinCallback) {
  const accueil = document.getElementById('accueil');
  const panneau = accueil?.querySelector('.panneau');
  if (!accueil || !panneau) return;

  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'btn-pingu-defi';
  toggleBtn.type = 'button';
  toggleBtn.className = 'bouton bouton-secondaire';
  toggleBtn.textContent = '🐧 Défi KPS : Libérer Pingu';
  accueil.appendChild(toggleBtn);

  const hudPingu = document.createElement('div');
  hudPingu.id = 'pingu-hud';
  hudPingu.hidden = true;
  accueil.appendChild(hudPingu);

  const pinguEl = document.createElement('div');
  pinguEl.id = 'pingu-avatar';
  pinguEl.setAttribute('aria-hidden', 'true');
  pinguEl.innerHTML = `
    <svg viewBox="0 0 64 80" width="34" height="42">
      <ellipse cx="32" cy="46" rx="22" ry="28" fill="#111827"/>
      <ellipse cx="32" cy="49" rx="14" ry="21" fill="#f8fafc"/>
      <circle cx="25" cy="25" r="4.5" fill="#fff"/>
      <circle cx="39" cy="25" r="4.5" fill="#fff"/>
      <circle cx="26" cy="25" r="2.2" fill="#000"/>
      <circle cx="40" cy="25" r="2.2" fill="#000"/>
      <polygon points="26,31 38,31 32,39" fill="#f59e0b"/>
      <ellipse cx="22" cy="74" rx="7" ry="4" fill="#f59e0b"/>
      <ellipse cx="42" cy="74" rx="7" ry="4" fill="#f59e0b"/>
    </svg>
  `;

  let actif = false;
  let rafId = null;
  let artefactsTotal = 0;
  let artefactsRecoltes = 0;
  let sautRelache = true;

  const pingu = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    w: 34,
    h: 42,
    vitesse: 4.8,
    saut: -13.5,
    gravite: 0.52,
    auSol: false,
    sautsRestants: 2,
    surEchelle: false,
    direction: 1
  };

  const touches = { gauche: false, droite: false, haut: false, bas: false };

  function scannerElementsHTML() {
    const plateformes = [];
    const echelles = [];

    const selecteursPlateformes = '#titre-accueil, .panneau > p, .panneau > h2, #btn-entrer, .pied a';
    document.querySelectorAll(selecteursPlateformes).forEach(el => {
      if (el.hidden || el.offsetParent === null) return;
      const r = el.getBoundingClientRect();
      plateformes.push({
        el,
        top: r.top,
        bottom: r.bottom,
        left: r.left,
        right: r.right,
        estTrampoline: el.id === 'btn-entrer'
      });
    });

    // La liste <ul> des commandes sert d'échelle et déborde légèrement au-dessus pour faciliter la sortie
    const listeCommandes = document.getElementById('commandes-accueil');
    if (listeCommandes && listeCommandes.offsetParent !== null) {
      const r = listeCommandes.getBoundingClientRect();
      echelles.push({
        el: listeCommandes,
        top: r.top - 45,
        bottom: r.bottom,
        left: r.left,
        right: r.right
      });
    }

    return { plateformes, echelles };
  }

  function preparerArtefacts() {
    const kbds = document.querySelectorAll('#commandes-accueil kbd');
    artefactsTotal = 0;
    artefactsRecoltes = 0;

    kbds.forEach((kbd, index) => {
      if (index % 2 === 0) {
        kbd.classList.add('pingu-artefact');
        kbd.dataset.collecte = 'false';
        artefactsTotal++;
      }
    });
    majHud();
  }

  function nettoyerArtefacts() {
    document.querySelectorAll('.pingu-artefact').forEach(kbd => {
      kbd.classList.remove('pingu-artefact', 'pingu-artefact-pris');
      delete kbd.dataset.collecte;
    });
    document.querySelectorAll('.pingu-dom-highlight, .pingu-echelle-active, .pingu-portail-pret').forEach(el => {
      el.classList.remove('pingu-dom-highlight', 'pingu-echelle-active', 'pingu-portail-pret');
    });
  }

  function majHud() {
    if (artefactsRecoltes < artefactsTotal) {
      hudPingu.innerHTML = `🐧 <strong>Aide Pingu à explorer le DOM !</strong> Touches récupérées : <b>${artefactsRecoltes}/${artefactsTotal}</b> — Grimpe sur <code>&lt;ul&gt;</code>, double-saute ou rebondis sur <code>&lt;button&gt;</code>`;
    } else {
      hudPingu.innerHTML = `✨ <strong>Tous les artefacts sont réunis !</strong> Saute sur le bouton <b>"Entrer dans le musée"</b> pour ouvrir les portes !`;
      document.getElementById('btn-entrer')?.classList.add('pingu-portail-pret');
    }
  }

  function boucleJeu() {
    if (!actif || accueil.hidden) return;

    const { plateformes, echelles } = scannerElementsHTML();

    plateformes.forEach(p => p.el.classList.add('pingu-dom-highlight'));
    echelles.forEach(e => e.el.classList.add('pingu-echelle-active'));

    pingu.surEchelle = false;
    for (const ech of echelles) {
      if (
        pingu.x + pingu.w > ech.left &&
        pingu.x < ech.right &&
        pingu.y + pingu.h > ech.top &&
        pingu.y < ech.bottom
      ) {
        pingu.surEchelle = true;
        pingu.sautsRestants = 2;
        break;
      }
    }

    if (touches.gauche) {
      pingu.vx = -pingu.vitesse;
      pingu.direction = -1;
    } else if (touches.droite) {
      pingu.vx = pingu.vitesse;
      pingu.direction = 1;
    } else {
      pingu.vx *= 0.78;
    }

    if (pingu.surEchelle) {
      pingu.vy = 0;
      if (touches.haut) pingu.vy = -4.5;
      if (touches.bas) pingu.vy = 4.5;
    } else {
      if (touches.haut && sautRelache && pingu.sautsRestants > 0) {
        pingu.vy = pingu.saut;
        pingu.auSol = false;
        pingu.sautsRestants--;
        sautRelache = false;
      }
      pingu.vy += pingu.gravite;
    }

    if (!touches.haut) {
      sautRelache = true;
    }

    pingu.x += pingu.vx;
    pingu.y += pingu.vy;
    pingu.auSol = false;

    for (const p of plateformes) {
      const basPingu = pingu.y + pingu.h;
      const ancienBas = basPingu - pingu.vy;

      if (
        pingu.vy >= 0 &&
        ancienBas <= p.top + 12 &&
        basPingu >= p.top &&
        pingu.x + pingu.w > p.left + 6 &&
        pingu.x < p.right - 6
      ) {
        pingu.y = p.top - pingu.h;
        pingu.sautsRestants = 2;

        if (p.estTrampoline) {
          if (artefactsRecoltes >= artefactsTotal && typeof onWinCallback === 'function') {
            arreterJeu();
            onWinCallback();
            return;
          }
          pingu.vy = pingu.saut * 1.45;
          p.el.style.transform = 'scale(0.94)';
          setTimeout(() => (p.el.style.transform = ''), 150);
        } else {
          pingu.vy = 0;
          pingu.auSol = true;
        }
      }
    }

    const maxW = window.innerWidth - pingu.w;
    const maxH = window.innerHeight - pingu.h;
    if (pingu.x < 0) pingu.x = 0;
    if (pingu.x > maxW) pingu.x = maxW;
    if (pingu.y < 0) {
      pingu.y = 0;
      if (pingu.vy < 0) pingu.vy = 0;
    }
    if (pingu.y > maxH) {
      pingu.y = maxH;
      pingu.vy = 0;
      pingu.auSol = true;
      pingu.sautsRestants = 2;
    }

    document.querySelectorAll('.pingu-artefact[data-collecte="false"]').forEach(kbd => {
      const r = kbd.getBoundingClientRect();
      if (
        pingu.x < r.right &&
        pingu.x + pingu.w > r.left &&
        pingu.y < r.bottom &&
        pingu.y + pingu.h > r.top
      ) {
        kbd.dataset.collecte = 'true';
        kbd.classList.add('pingu-artefact-pris');
        artefactsRecoltes++;
        majHud();
      }
    });

    pinguEl.style.transform = `translate(${pingu.x}px, ${pingu.y}px) scaleX(${pingu.direction})`;

    rafId = requestAnimationFrame(boucleJeu);
  }

  function demarrerJeu() {
    actif = true;
    document.body.classList.add('pingu-actif');
    toggleBtn.textContent = '❌ Quitter le mode Pingu';
    hudPingu.hidden = false;

    const titreRect = document.getElementById('titre-accueil').getBoundingClientRect();
    pingu.x = titreRect.left + 20;
    pingu.y = Math.max(10, titreRect.top - pingu.h - 10);
    pingu.vx = 0;
    pingu.vy = 0;
    pingu.sautsRestants = 2;

    document.body.appendChild(pinguEl);
    preparerArtefacts();
    boucleJeu();
  }

  function arreterJeu() {
    actif = false;
    document.body.classList.remove('pingu-actif');
    cancelAnimationFrame(rafId);
    pinguEl.remove();
    hudPingu.hidden = true;
    toggleBtn.textContent = '🐧 Défi KPS : Libérer Pingu';
    nettoyerArtefacts();
  }

  toggleBtn.addEventListener('click', () => {
    if (actif) arreterJeu();
    else demarrerJeu();
  });

  window.addEventListener('keydown', (e) => {
    if (!actif || accueil.hidden) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || k === 'q' || k === 'a') touches.gauche = true;
    if (e.key === 'ArrowRight' || k === 'd') touches.droite = true;
    if (e.key === 'ArrowUp' || k === 'z' || k === 'w' || e.code === 'Space') touches.haut = true;
    if (e.key === 'ArrowDown' || k === 's') touches.bas = true;
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || k === 'q' || k === 'a') touches.gauche = false;
    if (e.key === 'ArrowRight' || k === 'd') touches.droite = false;
    if (e.key === 'ArrowUp' || k === 'z' || k === 'w' || e.code === 'Space') touches.haut = false;
    if (e.key === 'ArrowDown' || k === 's') touches.bas = false;
  });
}