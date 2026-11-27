/* Agri GP : animations des pages GP Troupeau et GP Sol (GSAP + ScrollTrigger).
   Comme sur l'accueil, le HTML montre l'état final ; ce script pose l'état de départ et y revient.
   Chaque animation se joue une seule fois. Rien ne bouge sous prefers-reduced-motion. */
(() => {
  const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  let OUT = 'power3.out';
  if (window.CustomEase) { gsap.registerPlugin(window.CustomEase); window.CustomEase.create('agri-out', 'M0,0 C0.23,1 0.32,1 1,1'); OUT = 'agri-out'; }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // compteur à rouleaux (même principe que sur l'accueil)
  const odo = el => {
    const final = +el.dataset.odo, len = String(final).length;
    el.textContent = ''; el.setAttribute('aria-hidden', 'true');
    const strips = Array.from({ length: len }, () => {
      const d = document.createElement('span'); d.className = 'odo__d';
      const s = document.createElement('span'); s.className = 'odo__strip';
      s.innerHTML = '0123456789'.split('').map(n => `<span>${n}</span>`).join('');
      d.append(s); el.append(d); return s;
    });
    const set = n => { const t = String(Math.max(0, Math.round(n))).padStart(len, '0'); strips.forEach((s, i) => { s.style.transform = `translateY(${-t[i]}em)`; }); };
    set(final);
    return { set, final };
  };
  const odos = $$('[data-odo]').map(odo);
  const once = (trigger, tl, start = 'top 75%') => ScrollTrigger.create({ trigger, start, once: true, onEnter: () => tl.play() });

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    /* GP Troupeau, héros : un balayage du drone, une fois au chargement */
    const wide = $('[data-scene="drone-wide"]');
    if (wide) {
      const boxes = $$('.box', wide), scan = $('.scan', wide), o = odos[0];
      const xs = boxes.map(b => +b.dataset.x);
      const p = { v: 0 }, D = 1.6;
      const tl = gsap.timeline({ delay: .35 });
      tl.set(scan, { opacity: 1 })
        // un balayage de capteur avance à vitesse constante : linéaire, et le compteur le suit
        .fromTo(scan, { x: 0 }, { x: 1280, duration: D, ease: 'none' }, 0)
        .fromTo(p, { v: 0 }, { v: 1, duration: D, ease: 'none', onUpdate: () => o && o.set(xs.filter(x => x <= p.v * 1280).length) }, 0)
        .set(scan, { opacity: 0 }, D);
      boxes.forEach(b => tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: .12, ease: 'none' }, (+b.dataset.x / 1280) * D * .98));
    }

    /* GP Troupeau, circuit : le rail se remplit, l'impulsion passe d'une étape à l'autre */
    const circuit = $('[data-circuit]');
    if (circuit) {
      const fill = $('.circuit__fill', circuit), pulse = $('.circuit__pulse', circuit), icons = $$('.circuit__icon', circuit);
      const tl = gsap.timeline({ paused: true });
      const rail = $('.circuit__rail', circuit);
      if (getComputedStyle(rail).display !== 'none') {
        tl.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'none' }, 0)
          // l'impulsion glisse par transform, pas par left (aucun recalcul de mise en page)
          .fromTo(pulse, { x: 0, opacity: 1 }, { x: () => rail.offsetWidth, duration: 1.4, ease: 'none' }, 0)
          .to(pulse, { opacity: 0, duration: .2 }, 1.4);
      }
      icons.forEach((ic, i) => tl.fromTo(ic, { backgroundColor: '#f4f2ec', color: '#24401c' }, { backgroundColor: '#24401c', color: '#ffffff', duration: .25, ease: OUT }, i * (1.4 / (icons.length - 1)))
        .to(ic, { backgroundColor: '#f4f2ec', color: '#24401c', duration: .4, ease: OUT }, i * (1.4 / (icons.length - 1)) + .45));
      once(circuit, tl);
    }

    /* GP Troupeau, la notification arrive une fois */
    const notif = $('[data-notif]');
    if (notif) {
      const tl = gsap.timeline({ paused: true }).fromTo(notif, { opacity: 0, y: -14, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .4, ease: OUT });
      once(notif, tl, 'top 80%');
    }

    /* GP Sol, héros : les sondes se posent, puis les conseils apparaissent */
    const solHero = $('[data-scene="sol-hero"]');
    if (solHero) {
      const tl = gsap.timeline({ delay: .25 });
      tl.fromTo($$('.sol-probe', solHero), { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: OUT, stagger: .06 })
        .fromTo($$('.conseil__in', solHero), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .4, ease: OUT, stagger: .07 }, .45);
    }

    /* GP Sol, la sonde s'éclate une fois en entrant à l'écran */
    const eclate = $('[data-eclate]');
    if (eclate) {
      const pieces = $$('.piece', eclate), labels = $$('.etiquette', eclate);
      const tl = gsap.timeline({ paused: true });
      pieces.forEach(p => tl.fromTo(p, { y: 0 }, { y: +p.dataset.shift, duration: .9, ease: OUT }, .1));
      tl.fromTo(labels, { opacity: 0 }, { opacity: 1, duration: .35, ease: OUT, stagger: .05 }, .6);
      once(eclate, tl, 'top 70%');
    }

    return () => odos.forEach(o => o.set(o.final));
  });

  /* mouvement réduit : pas de déplacement, mais les éléments qui aident à lire arrivent en fondu */
  mm.add('(prefers-reduced-motion: reduce)', () => {
    const fade = (els, delay = 0) => els.length && gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: .2, ease: 'none', delay });
    fade($$('[data-scene="sol-hero"] .conseil__in'), .1);
    const notif = $('[data-notif]');
    if (notif) once(notif, gsap.timeline({ paused: true }).fromTo(notif, { opacity: 0 }, { opacity: 1, duration: .2, ease: 'none' }), 'top 80%');
  });

  // les déclencheurs sont recalculés une fois les polices et la page chargées
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  if (document.readyState === 'complete') ScrollTrigger.refresh(); else window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
})();
