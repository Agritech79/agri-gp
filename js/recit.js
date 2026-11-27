/* Agri GP : le récit au scroll de l'accueil (GSAP + ScrollTrigger).
   Règle d'or : le HTML et le CSS montrent déjà l'état final de chaque scène. Ce script pose l'état de
   départ puis anime vers cet état. S'il ne tourne pas (pas de script, CDN injoignable, mouvement réduit),
   la page reste complète et lisible.
   - 768 px et plus : les sections #probleme et #explication sont épinglées et suivent la molette (scrub).
   - Sous 768 px : rien n'est épinglé ; chaque scène se joue une fois quand elle entre à l'écran.
   - prefers-reduced-motion : rien ne se déplace ; seuls la sonde et la règle du héros apparaissent en fondu. */
(() => {
  const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  // la courbe de sortie du site (--ease-out : cubic-bezier(0.23, 1, 0.32, 1))
  let OUT = 'power3.out';
  // et la courbe des mouvements sur place (--ease-in-out : cubic-bezier(0.77, 0, 0.175, 1)), pour les scènes jouées seules
  let INOUT = 'power3.inOut';
  if (window.CustomEase) {
    gsap.registerPlugin(window.CustomEase);
    window.CustomEase.create('agri-out', 'M0,0 C0.23,1 0.32,1 1,1'); OUT = 'agri-out';
    window.CustomEase.create('agri-in-out', 'M0,0 C0.77,0 0.175,1 1,1'); INOUT = 'agri-in-out';
  }
  // une scène jouée seule (sous 768 px) : ses tweens restent linéaires comme au scrub, la courbe est posée sur l'ensemble
  const playScene = (tl, duration = 1.6) => gsap.fromTo(tl, { progress: 0 }, { progress: 1, duration, ease: INOUT });

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const html = document.documentElement;
  const GREY = '#59604f', YELLOW = '#f4c21b';

  /* ---- compteurs à rouleaux : chaque chiffre devient une bande 0-9 */
  const odos = $$('[data-odo]').map(el => {
    const final = +el.dataset.odo, len = String(final).length;
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    const strips = Array.from({ length: len }, () => {
      const d = document.createElement('span'); d.className = 'odo__d';
      const s = document.createElement('span'); s.className = 'odo__strip';
      s.innerHTML = '0123456789'.split('').map(n => `<span>${n}</span>`).join('');
      d.append(s); el.append(d); return s;
    });
    const set = n => {
      const txt = String(Math.max(0, Math.round(n))).padStart(len, '0');
      strips.forEach((s, i) => { s.style.transform = `translateY(${-txt[i]}em)`; });
    };
    set(final);
    return { el, final, set };
  });
  const odoOf = root => odos.find(o => root.contains(o.el));
  // un tween de compteur, réversible au scrub
  const count = (tl, odo, from, to, dur, at) => {
    const p = { n: from };
    tl.fromTo(p, { n: from }, { n: to, duration: dur, ease: 'none', onUpdate: () => odo.set(p.n) }, at);
  };

  /* ---- les quatre scènes : chacune renvoie une timeline en pause, de l'état de départ à l'état final */
  const scenes = {
    tags(root) {
      const tl = gsap.timeline({ paused: true });
      const miss = $('.tag--miss', root), shape = $('.tag__shape', miss), ghost = $('.tag__ghost', miss);
      const odo = odoOf(root);
      tl.fromTo(shape, { opacity: 1 }, { opacity: 0, duration: .5, ease: 'none' }, .3)
        .fromTo(ghost, { opacity: 0 }, { opacity: 1, duration: .3, ease: 'none' }, .45)
        .fromTo($('.tag__n', miss), { fill: '#24401c' }, { fill: '#56614f', duration: .3, ease: 'none' }, .45)
        .fromTo($('.miss-label', root), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .3, ease: 'none' }, .7)
        .fromTo($('.lbl-a', root), { opacity: 1 }, { opacity: 0, duration: .2, ease: 'none' }, .3)
        .fromTo($('.lbl-b', root), { opacity: 0 }, { opacity: 1, duration: .2, ease: 'none' }, .5);
      count(tl, odo, 48, 47, .3, .4);
      return tl;
    },
    eau(root) {
      const tl = gsap.timeline({ paused: true });
      const band = $('.eau', root);
      // la bande d'eau part de la surface (-155 px) et finit sous les racines (0)
      tl.fromTo(band, { y: -178 }, { y: 0, duration: 1, ease: 'none' }, 0)
        .fromTo($('.eau__label', root), { opacity: 0 }, { opacity: 1, duration: .2, ease: 'none' }, .85);
      return tl;
    },
    sonde(root) {
      const tl = gsap.timeline({ paused: true });
      const move = $('.probe-move', root), cover = $('.cover', root);
      const rings = ['--r1', '--r2', '--r3'];
      const LIFT = 330, TIP = 484, G = 180, H = 520;
      const p = { v: 0 };
      const lit = [null, null, null];
      const draw = () => {
        const off = -LIFT * (1 - p.v);
        move.setAttribute('transform', `translate(0 ${off.toFixed(1)})`);
        const tip = TIP + off;
        cover.setAttribute('transform', `translate(0 ${Math.max(0, tip - G).toFixed(1)})`);
        // une bague s'allume quand elle passe sous la surface (plus profonde = plus tôt) ;
        // la variable n'est écrite que lorsqu'elle change, pas à chaque image
        [42, 127, 253].forEach((depth, i) => {
          const c = off + depth + G > G + 4 ? YELLOW : GREY;
          if (lit[i] !== c) { lit[i] = c; move.style.setProperty(rings[i], c); }
        });
      };
      tl.fromTo(p, { v: 0 }, { v: 1, duration: 1, ease: 'none', onUpdate: draw, onStart: draw }, 0)
        .fromTo(cover, { opacity: 1 }, { opacity: 0, duration: .08, ease: 'none' }, .94)
        .fromTo($$('.layer-name', root), { opacity: 0 }, { opacity: 1, duration: .12, stagger: .22, ease: 'none' }, .3)
        .fromTo($$('.reading', root), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: .14, stagger: .1, ease: 'none' }, 1)
        .fromTo($('.exemple', root), { opacity: 0 }, { opacity: 1, duration: .1, ease: 'none' }, 1);
      draw();
      return tl;
    },
    drone(root) {
      const tl = gsap.timeline({ paused: true });
      const boxes = $$('.box', root), scan = $('.scan', root), odo = odoOf(root);
      const D = 1;
      tl.set(scan, { opacity: 1 }, 0)
        .fromTo(scan, { x: 0 }, { x: 640, duration: D, ease: 'none' }, 0)
        .set(scan, { opacity: 0 }, D);
      boxes.forEach(b => tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: .04, ease: 'none' }, (+b.dataset.x / 640) * D));
      // le compteur suit les cadres : nombre de bêtes à gauche de la ligne de balayage
      const xs = boxes.map(b => +b.dataset.x).sort((a, b) => a - b);
      const p = { v: 0 };
      tl.fromTo(p, { v: 0 }, { v: 1, duration: D, ease: 'none', onUpdate: () => odo.set(xs.filter(x => x <= p.v * 640).length) }, 0)
        .fromTo($('.scene-chip', root), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .15, ease: 'none' }, D + .05);
      return tl;
    },
  };

  const chapterTl = ch => scenes[$('[data-scene]', ch).dataset.scene]($('[data-scene]', ch));

  /* ---- le héros : une seule entrée au chargement */
  function heroEnter() {
    const svg = $('.hero .coupe__svg');
    if (!svg) return;
    const probe = $('.coupe__probe', svg), line = $('.coupe__ground-line', svg);
    const tl = gsap.timeline({ delay: .15 });
    tl.fromTo(line, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .9, ease: OUT })
      .fromTo(probe, { y: -24, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: OUT }, .1)
      .fromTo($$('.coupe__ruler, .coupe__names', svg), { opacity: 0 }, { opacity: 1, duration: .5, ease: OUT, stagger: .08 }, .45);
    ['--r1', '--r2', '--r3'].forEach((v, i) => {
      probe.style.setProperty(v, GREY);
      tl.call(() => probe.style.setProperty(v, YELLOW), null, .75 + i * .09);
    });
  }
  // mouvement réduit : la sonde et la règle apparaissent en fondu, sans déplacement
  function heroFade() {
    const svg = $('.hero .coupe__svg');
    if (!svg) return;
    gsap.fromTo($$('.coupe__probe, .coupe__ruler, .coupe__names', svg), { opacity: 0 }, { opacity: 1, duration: .2, ease: 'none', delay: .1 });
  }

  /* ---- les étapes : la petite sonde descend le rail */
  function steps(scrub) {
    const box = $('[data-steps]');
    if (!box) return;
    const rail = $('.etapes__rail', box), fill = $('.etapes__fill', box), mark = $('.etapes__sonde', box);
    const nums = $$('.etape', box);
    const tl = gsap.timeline(scrub
      ? { scrollTrigger: { trigger: $('.etapes', box), start: 'top 70%', end: 'bottom 55%', scrub: .6, invalidateOnRefresh: true } }
      : { paused: true });
    tl.fromTo(fill, { scaleY: 0 }, { scaleY: 1, duration: 1, ease: 'none' }, 0)
      .fromTo(mark, { y: 0 }, { y: () => rail.offsetHeight - 36, duration: 1, ease: 'none' }, 0);
    nums.forEach((n, i) => tl.fromTo(n, { '--n-bg': '#c9cec4' }, { '--n-bg': '#24401c', duration: .08, ease: 'none' }, i / (nums.length - 1) * .92));
    if (!scrub) ScrollTrigger.create({ trigger: box, start: 'top 70%', once: true, onEnter: () => playScene(tl) });
  }

  const mm = gsap.matchMedia();
  // l'entrée du héros dans son propre contexte : un redimensionnement autour de 768 px ne la rejoue pas
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    heroEnter();
    return () => $$('.coupe__probe').forEach(p => ['--r1', '--r2', '--r3'].forEach(v => p.style.removeProperty(v)));
  });
  mm.add('(prefers-reduced-motion: reduce)', () => { heroFade(); });
  mm.add({
    pin: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
    stack: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
  }, ctx => {
    const { pin } = ctx.conditions;

    if (pin) {
      html.classList.add('story-pin');
      $$('[data-story]').forEach(section => {
        const [a, b] = $$('.chapter', section);
        const ta = chapterTl(a), tb = chapterTl(b);
        const sceneA = section.dataset.story === 'explication' ? 1.25 : 1;
        // chaque section épinglée occupe 2 écrans en tout (1 écran de défilement épinglé)
        const length = 100;
        const tl = gsap.timeline({
          scrollTrigger: { trigger: section, pin: true, start: 'top top', end: `+=${length}%`, scrub: .6, anticipatePin: 1 },
        });
        tl.set(b, { autoAlpha: 0 }, 0)
          .add(ta.paused(false), .1)
          // le chapitre B entre quand A a fini de sortir : pas de double exposition des deux scènes
          .to(a, { autoAlpha: 0, y: -16, duration: .18, ease: 'none' }, .1 + sceneA + .08)
          .fromTo(b, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .18, ease: 'none' }, .1 + sceneA + .26)
          .add(tb.paused(false), .1 + sceneA + .44)
          .to({}, { duration: .12 });
      });
      steps(true);
    } else {
      $$('.chapter').forEach(ch => {
        const tl = chapterTl(ch);
        tl.progress(0).pause();
        ScrollTrigger.create({ trigger: $('[data-scene]', ch), start: 'top 72%', once: true, onEnter: () => playScene(tl) });
      });
      steps(false);
    }

    return () => {
      html.classList.remove('story-pin');
      odos.forEach(o => o.set(o.final));
      $$('.probe-move').forEach(m => { m.removeAttribute('transform'); ['--r1', '--r2', '--r3'].forEach(v => m.style.removeProperty(v)); });
      $$('.cover').forEach(c => c.removeAttribute('transform'));
      $$('.coupe__probe').forEach(p => ['--r1', '--r2', '--r3'].forEach(v => p.style.removeProperty(v)));
    };
  });

  // les polices changent la hauteur des titres : on recalcule les positions d'épinglage une fois chargées
  // et une dernière fois quand tout est chargé (SVG, images) : les positions ne dépendent plus d un calcul trop précoce
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  if (document.readyState === "complete") ScrollTrigger.refresh(); else window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
})();
