/* Motion layer: intro, section reveals, card tilt, magnetic buttons, cursor
   follower, the hero "stack" constellation and chapter endings.
   Everything here is decoration on top of content that already works without it:
   - prefers-reduced-motion: only the static parts run (no movement)
   - touch / coarse pointers: no cursor, no magnetic, no tilt
   - html[data-quality="low"]: no scrubbed parallax, no ambient packets */
(function () {
  'use strict';
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const Q = window.RGQuality;
  const low = () => (Q ? Q.tier === 0 : false);
  const lang = () => (html.lang === 'en' ? 'en' : 'es');

  /* ---------------------------------------------------------------
     1. Intro: title rises, the lamp swings in, the rest follows.
        Transforms only (no opacity on the headline) so LCP isn't delayed.
     --------------------------------------------------------------- */
  if (gsap && !reduced) {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.hero-giant-title', { yPercent: 18, rotateX: -18, transformPerspective: 900, transformOrigin: '50% 100%', duration: 1.0, clearProps: 'transform' }, 0)
      .from('.hero-role', { y: 14, opacity: 0, duration: 0.7, clearProps: 'transform,opacity' }, 0.18)
      .from('#pixarLampRig', { y: -140, rotation: -10, transformOrigin: '80% 0%', duration: 1.1, ease: 'elastic.out(1, 0.55)', clearProps: 'transform' }, 0.25)
      .from('.hero-bottom-bar > *', { y: 22, opacity: 0, duration: 0.75, stagger: 0.09, clearProps: 'transform,opacity' }, 0.35);
  }

  /* ---------------------------------------------------------------
     2. Section transitions: headings wipe up from a mask, project
        media opens from a rounded inset, chapter tags draw their rule.
     --------------------------------------------------------------- */
  if (gsap && ST && !reduced) {
    gsap.utils.toArray('.editorial-h2').forEach((el) => {
      gsap.fromTo(el,
        { clipPath: 'inset(0 0 100% 0)', y: 26 },
        { clipPath: 'inset(0 0 -20% 0)', y: 0, duration: 0.95, ease: 'power4.out', clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    gsap.utils.toArray('.river-visual').forEach((el) => {
      gsap.fromTo(el,
        { clipPath: 'inset(9% 7% 9% 7% round 26px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 26px)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath',
          scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
      const media = el.querySelector('img, video');
      if (media && !low()) {
        /* Gentle depth: the media drifts a little slower than the page */
        gsap.fromTo(media, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      }
    });
  }

  /* ---------------------------------------------------------------
     3. Project media tilt toward the pointer (desktop only)
     --------------------------------------------------------------- */
  if (gsap && finePointer && !reduced) {
    document.querySelectorAll('.river-visual').forEach((card) => {
      card.classList.add('tilt-ready');
      const toRX = gsap.quickTo(card, '--rx', { duration: 0.5, ease: 'power3.out' });
      const toRY = gsap.quickTo(card, '--ry', { duration: 0.5, ease: 'power3.out' });
      const toGX = gsap.quickTo(card, '--gx', { duration: 0.4, ease: 'power2.out' });
      const toGY = gsap.quickTo(card, '--gy', { duration: 0.4, ease: 'power2.out' });
      gsap.set(card, { '--rx': 0, '--ry': 0, '--gx': 50, '--gy': 50 });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        toRY(nx * 7); toRX(-ny * 6);
        toGX((nx + 0.5) * 100); toGY((ny + 0.5) * 100);
      }, { passive: true });
      card.addEventListener('pointerleave', () => { toRX(0); toRY(0); });
    });
  }

  /* ---------------------------------------------------------------
     4. Magnetic buttons (desktop only). Uses the CSS `translate`
        property through variables, so :hover/:active transforms still work.
     --------------------------------------------------------------- */
  if (gsap && finePointer && !reduced) {
    document.querySelectorAll('.btn-primary-pill, .btn-secondary-pill, .pill-action, .nav-cta').forEach((btn) => {
      btn.classList.add('magnetic');
      gsap.set(btn, { '--mgx': '0px', '--mgy': '0px' });
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        gsap.to(btn, { '--mgx': `${(dx * 0.22).toFixed(1)}px`, '--mgy': `${(dy * 0.32).toFixed(1)}px`, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
      }, { passive: true });
      btn.addEventListener('pointerleave', () => {
        gsap.to(btn, { '--mgx': '0px', '--mgy': '0px', duration: 0.7, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' });
      });
    });
  }

  /* ---------------------------------------------------------------
     5. Cursor follower (desktop only). The system cursor stays as it is;
        this ring only trails it and grows over things you can click.
     --------------------------------------------------------------- */
  if (gsap && finePointer && !reduced) {
    const ring = document.createElement('div');
    ring.className = 'cursor-ring is-hidden';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span class="cursor-label"></span>';
    document.body.appendChild(ring);
    const label = ring.firstChild;
    const toX = gsap.quickTo(ring, 'x', { duration: 0.32, ease: 'power3.out' });
    const toY = gsap.quickTo(ring, 'y', { duration: 0.32, ease: 'power3.out' });
    let shown = false;
    const LABELS = { view: { es: 'Ver en vivo', en: 'View live' }, drag: { es: 'Arrastra', en: 'Drag' } };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!shown) { gsap.set(ring, { x: e.clientX, y: e.clientY }); shown = true; }
      toX(e.clientX); toY(e.clientY);
      const t = e.target instanceof Element ? e.target : null;
      /* Hide over the live Mac screen, text fields and embedded apps: they have their own cursors */
      const hide = !t || t.closest('#mbScreenHomography, input, textarea, select, iframe, [contenteditable="true"], .cord-hit-handle');
      let state = '';
      let text = '';
      if (!hide) {
        const view = t.closest('.river-visual[data-jump-macbook]');
        if (view && !window.matchMedia('(max-width: 720px)').matches) { state = 'is-view'; text = LABELS.view[lang()]; }
        else if (t.closest('a[href], button, [role="button"], [role="tab"], summary, label')) state = 'is-link';
      }
      ring.classList.toggle('is-hidden', !!hide);
      ring.classList.toggle('is-link', state === 'is-link');
      ring.classList.toggle('is-view', state === 'is-view');
      if (label.textContent !== text) label.textContent = text;
    }, { passive: true });
    document.addEventListener('pointerleave', () => ring.classList.add('is-hidden'));
    window.addEventListener('blur', () => ring.classList.add('is-hidden'));
    window.addEventListener('pointerdown', () => ring.classList.add('is-down'));
    window.addEventListener('pointerup', () => ring.classList.remove('is-down'));
    html.classList.add('has-cursor-ring');
  }

  /* ---------------------------------------------------------------
     6. Hero "stack" constellation: what Roger builds, wired to his head.
        Left: web / full-stack. Right: AI & automation. Hover a node and he
        looks at it while a packet travels along its wire. Idle: packets
        flow on their own now and then. On scroll the nodes converge into
        the page. Desktop + mouse only; decorative (aria-hidden).
     --------------------------------------------------------------- */
  const hero = document.querySelector('.hero-studio');
  const stage = document.getElementById('hero3dStage');
  const wideEnough = () => window.matchMedia('(min-width: 1100px) and (min-height: 640px)').matches;
  if (hero && stage && finePointer && wideEnough()) {
    const NODES = [
      { side: 'l', x: 0.135, y: 0.40, es: 'Laravel · PHP', en: 'Laravel · PHP', d: 1.0 },
      { side: 'l', x: 0.205, y: 0.52, es: 'Vue.js · JS', en: 'Vue.js · JS', d: 0.6 },
      { side: 'l', x: 0.120, y: 0.63, es: 'APIs y datos', en: 'APIs & data', d: 0.8 },
      { side: 'r', x: 0.800, y: 0.535, es: 'LLMs', en: 'LLMs', d: 0.7 },
      { side: 'r', x: 0.865, y: 0.635, es: 'Agentes IA', en: 'AI agents', d: 1.0 },
      { side: 'r', x: 0.775, y: 0.715, es: 'Automatización', en: 'Automation', d: 0.55 }
    ];
    const layer = document.createElement('div');
    layer.className = 'stack-constellation';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.setProperty('--converge', '0');
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'stack-wires');
    layer.appendChild(svg);
    const groupLabel = (side, es, en) => {
      const g = document.createElement('div');
      g.className = `stack-group stack-group-${side}`;
      g.dataset.es = es; g.dataset.en = en;
      g.textContent = lang() === 'en' ? en : es;
      layer.appendChild(g);
    };
    groupLabel('l', 'Full-stack web', 'Full-stack web');
    groupLabel('r', 'IA y automatización', 'AI & automation');

    const items = NODES.map((n, i) => {
      const outer = document.createElement('div');
      outer.className = `stack-node stack-node-${n.side}`;
      outer.style.left = `${n.x * 100}%`;
      outer.style.top = `${n.y * 100}%`;
      /* where this node drifts to when the page scrolls (towards the middle) */
      outer.style.setProperty('--cx', `${((0.5 - n.x) * 60).toFixed(1)}vw`);
      outer.style.setProperty('--cy', `${((0.7 - n.y) * 50).toFixed(1)}vh`);
      const chip = document.createElement('span');
      chip.className = 'stack-chip';
      chip.dataset.es = n.es; chip.dataset.en = n.en;
      chip.textContent = lang() === 'en' ? n.en : n.es;
      outer.appendChild(chip);
      layer.appendChild(outer);
      const wire = document.createElementNS(svgNS, 'path');
      wire.setAttribute('class', 'stack-wire');
      svg.appendChild(wire);
      const packet = document.createElementNS(svgNS, 'circle');
      packet.setAttribute('r', '3');
      packet.setAttribute('class', 'stack-packet');
      svg.appendChild(packet);
      return { n, i, outer, chip, wire, packet, len: 0, px: gsap ? gsap.quickTo(chip, 'x', { duration: 0.9, ease: 'power3.out' }) : null, py: gsap ? gsap.quickTo(chip, 'y', { duration: 0.9, ease: 'power3.out' }) : null };
    });
    hero.appendChild(layer);

    /* Wires: smooth curve from each chip to the head (≈ centre, upper third of the avatar) */
    let headX = 0, headY = 0;
    function layoutWires() {
      const hr = hero.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${hr.width} ${hr.height}`);
      headX = sr.left - hr.left + sr.width * 0.5;
      headY = sr.top - hr.top + sr.height * 0.36;
      items.forEach((it) => {
        const cr = it.chip.getBoundingClientRect();
        const left = it.n.side === 'l';
        const sx = (left ? cr.right : cr.left) - hr.left;
        const sy = cr.top - hr.top + cr.height / 2;
        /* stop short of the face so the wire never crosses it */
        const ex = headX + (left ? -1 : 1) * sr.width * 0.2;
        const ey = headY + (sy - headY) * 0.35;
        const mx = (sx + ex) / 2;
        it.wire.setAttribute('d', `M${sx.toFixed(1)},${sy.toFixed(1)} C${mx.toFixed(1)},${sy.toFixed(1)} ${mx.toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`);
        it.len = it.wire.getTotalLength();
        it.wire.style.strokeDasharray = `${it.len}`;
      });
    }

    function sendPacket(it, strong) {
      if (!gsap || reduced || !it.len) return;
      const state = { t: 0 };
      gsap.killTweensOf(it.packet);
      it.packet.classList.toggle('strong', !!strong);
      gsap.fromTo(it.packet, { opacity: 0 }, { opacity: 1, duration: 0.15 });
      gsap.to(state, {
        t: 1, duration: strong ? 0.75 : 1.3, ease: strong ? 'power2.in' : 'power1.inOut',
        onUpdate: () => {
          const p = it.wire.getPointAtLength(state.t * it.len);
          it.packet.setAttribute('cx', p.x.toFixed(1));
          it.packet.setAttribute('cy', p.y.toFixed(1));
        },
        onComplete: () => gsap.to(it.packet, { opacity: 0, duration: 0.25 })
      });
    }

    const gazeAt = (el) => {
      if (reduced) return;
      const r = el.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const dx = (r.left + r.width / 2 - (sr.left + sr.width * 0.5)) / (window.innerWidth * 0.5);
      const dy = (r.top + r.height / 2 - (sr.top + sr.height * 0.4)) / (window.innerHeight * 0.5);
      window.__heroGaze?.look(Math.tanh(dx * 0.9), Math.tanh(dy * 0.9));
    };

    items.forEach((it) => {
      it.chip.addEventListener('pointerenter', () => {
        layer.classList.add('focus');
        it.outer.classList.add('active');
        it.wire.classList.add('active');
        gazeAt(it.chip);
        sendPacket(it, true);
      });
      it.chip.addEventListener('pointerleave', () => {
        layer.classList.remove('focus');
        it.outer.classList.remove('active');
        it.wire.classList.remove('active');
        window.__heroGaze?.clear();
      });
    });

    /* Draw the wires in once the avatar is on screen */
    const reveal = () => {
      layoutWires();
      layer.classList.add('ready');
      if (!gsap || reduced) return;
      gsap.from(items.map(it => it.chip), { y: 12, opacity: 0, scale: 0.9, duration: 0.7, stagger: 0.07, ease: 'back.out(1.6)', clearProps: 'opacity,scale' });
      gsap.from('.stack-group', { opacity: 0, duration: 0.8, delay: 0.3 });
      items.forEach((it, k) => gsap.fromTo(it.wire, { strokeDashoffset: it.len }, { strokeDashoffset: 0, duration: 1.1, delay: 0.25 + k * 0.06, ease: 'power2.inOut' }));
    };
    if (stage.classList.contains('is-ready')) reveal();
    else new MutationObserver((_, mo) => { if (stage.classList.contains('is-ready')) { mo.disconnect(); reveal(); } }).observe(stage, { attributes: true, attributeFilter: ['class'] });

    /* Depth parallax with the pointer; wires follow while chips move */
    let wiresDirtyUntil = 0;
    if (gsap && !reduced) {
      window.addEventListener('pointermove', (e) => {
        if (window.scrollY > window.innerHeight) return;
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        items.forEach((it) => { it.px(-nx * 22 * it.n.d); it.py(-ny * 16 * it.n.d); });
        wiresDirtyUntil = performance.now() + 1000;
      }, { passive: true });
      gsap.ticker.add(() => { if (performance.now() < wiresDirtyUntil) layoutWires(); });
    }
    window.addEventListener('resize', () => {
      if (!wideEnough()) { layer.style.display = 'none'; return; }
      layer.style.display = '';
      layoutWires();
    }, { passive: true });

    /* Ambient data flow, only while the hero is visible */
    let heroVisible = true;
    new IntersectionObserver((en) => { heroVisible = en[0].isIntersecting; }, { threshold: 0.2 }).observe(hero);
    if (!reduced) {
      setInterval(() => {
        if (!heroVisible || document.hidden || low() || layer.classList.contains('focus') || window.scrollY > 40) return;
        sendPacket(items[Math.floor(Math.random() * items.length)], false);
      }, 2600);
    }

    /* Scroll: nodes converge toward the centre and fade as the work comes in */
    if (gsap && ST && !reduced) {
      gsap.to(layer, {
        '--converge': 1, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 30%', scrub: 0.4, onUpdate: () => { wiresDirtyUntil = performance.now() + 200; } }
      });
    }

    /* Language switches re-render chip text (site.js swaps [data-es][data-en] text) */
    new MutationObserver(() => requestAnimationFrame(layoutWires)).observe(html, { attributes: true, attributeFilter: ['lang'] });
  }

  /* ---------------------------------------------------------------
     7. Chapter endings: the rule under "next chapter" fills as you
        reach the end of the section.
     --------------------------------------------------------------- */
  if (gsap && ST && !reduced) {
    gsap.utils.toArray('.chapter-next').forEach((el) => {
      const bar = el.querySelector('.chapter-next-bar i');
      if (bar) gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom 70%', scrub: 0.4 } });
    });
    const footTitle = document.querySelector('.footer-cta-title');
    if (footTitle) {
      gsap.from(footTitle, { yPercent: 30, rotateX: -14, transformPerspective: 800, transformOrigin: '50% 100%', opacity: 0, duration: 1, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: footTitle, start: 'top 92%', once: true } });
    }
  }
})();
