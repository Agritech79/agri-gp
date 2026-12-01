/* Agri GP, refonte : menu, en-tête, apparitions et compteur. Aucune dépendance.
   Sans script, la page est complète : ce fichier n'ajoute que du confort et du mouvement (jamais sous mouvement réduit). */
(() => {
  const doc = document.documentElement;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- menu mobile : bouton, Échap, clic sur un lien, focus rendu au bouton */
  const entete = document.querySelector('[data-entete]');
  const bouton = document.querySelector('[data-menu]');
  const menu = document.getElementById('menu');
  if (entete && bouton && menu) {
    const libelle = bouton.querySelector('.visually-hidden');
    const ouvrir = oui => {
      entete.classList.toggle('is-ouvert', oui);
      bouton.setAttribute('aria-expanded', String(oui));
      if (libelle) libelle.textContent = oui ? 'Fermer le menu' : 'Ouvrir le menu';
      if (oui) menu.querySelector('a')?.focus();
    };
    bouton.addEventListener('click', () => ouvrir(bouton.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) ouvrir(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && entete.classList.contains('is-ouvert')) { ouvrir(false); bouton.focus(); }
    });
    matchMedia('(min-width: 961px)').addEventListener('change', e => { if (e.matches) ouvrir(false); });
  }

  /* ---- en-tête : transparent sur la photo du héros, plein dès qu'on la quitte */
  const heros = document.querySelector('.heros');
  if (entete && heros && entete.classList.contains('entete--photo')) {
    const repere = new IntersectionObserver(([e]) => entete.classList.toggle('entete--plein', !e.isIntersecting),
      { rootMargin: `-${entete.offsetHeight}px 0px 0px 0px`, threshold: 0.02 });
    const sentinelle = document.createElement('div');
    sentinelle.style.cssText = 'position:absolute;left:0;right:0;bottom:80px;height:1px;pointer-events:none';
    heros.append(sentinelle);
    repere.observe(sentinelle);
  }

  // une seule entrée au chargement, pour le héros comme pour les pages qui n'en ont pas (Contact, pages légales)
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('is-pret')));

  /* ---- apparitions à l'entrée dans l'écran, une fois ; les éléments voisins se suivent de 70 ms */
  const reveles = [...document.querySelectorAll('[data-revele]')];
  if (!calme.matches && 'IntersectionObserver' in window) {
    const vu = new IntersectionObserver(entrees => {
      entrees.filter(e => e.isIntersecting).forEach(e => {
        const freres = [...e.target.parentElement.children].filter(n => n.hasAttribute('data-revele'));
        e.target.style.setProperty('--retard', `${Math.max(0, freres.indexOf(e.target)) * 70}ms`);
        e.target.classList.add('is-vu');
        vu.unobserve(e.target);
        if (e.target.hasAttribute('data-ecrans')) compter(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    reveles.forEach(el => vu.observe(el));
  } else {
    reveles.forEach(el => el.classList.add('is-vu'));
  }

  /* ---- compteur de la maquette GP Troupeau : de 0 à sa valeur, une fois */
  function compter(racine) {
    racine.querySelectorAll('[data-compte]').forEach(el => {
      const fin = Number(el.dataset.compte), duree = 1100, debut = performance.now();
      const pas = t => {
        const p = Math.min(1, (t - debut) / duree);
        el.textContent = String(Math.round(fin * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    });
  }
})();
