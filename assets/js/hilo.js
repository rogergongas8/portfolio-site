/* El despiece, 3: la dirección. Un único número, u (alturas de ventana recorridas), mueve la cámara,
   los textos, el ojo, el MacBook y la salida. El scroll sigue siendo el nativo: no se secuestra. */
(function () {
  'use strict';
  const html = document.documentElement;
  if (!html.classList.contains('hilo')) return;
  const S = window.HiloScenes;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  if (!S || !window.THREE) { window.HiloFail?.('sin WebGL'); return; }
  const { clamp, sstep } = S;
  const lerp = (a, b, t) => a + (b - a) * t;
  const THREE = window.THREE;
  const Q = window.RGQuality;
  const tier = () => (Q ? Q.tier : 2);
  const phone = window.matchMedia('(max-width: 720px)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = $('#hiloCanvas'), hero = $('.hero-studio'), heroStage = $('#hero3dStage');
  const stage = $('#stage'), sticky = $('#stageSticky'), live = $('#live'), liveTrack = $('.hilo-live-track');
  const footer = $('#contactScene'), endTrack = $('#contact').parentElement;
  const flash = $('#hiloFlash'), black = $('#hiloBlack'), rail = $('#hiloRail');
  const heroParts = { title: $('.hero-giant-wrap'), lamp: $('#pixarLampRig'), bar: $('.hero-bottom-bar', hero), glow: $('#heroAura') };

  let renderer, world;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: tier() > 0, alpha: false, powerPreference: 'high-performance' });
    Q?.checkRenderer(renderer.getContext());
  } catch (e) { window.HiloFail(e && e.message); return; }


  const projects = $$('.hilo-beat[data-proj]').map((b) => ({ key: b.dataset.proj, wall: b.classList.contains('wall'), img: `./assets/hilo/${b.dataset.proj}.webp?v=2`,
    video: tier() > 0 ? `./assets/hilo/${b.dataset.proj}${!b.classList.contains('wall') && (tier() < 2 || phone.matches) ? '-sm' : ''}.mp4?v=2` : null }));
  const projAt = S.schedule(projects), extra = projAt.extra;
  /* Distancia de cámara con la que el buje del disco calca la pupila ya ampliada */
  const irisAt = (r) => world.hubDist(r / (vh / 2));
  const build = () => {
    if (world) return;
    world = S.createWorld(renderer, tier(), projects);
    world.layout(vw / vh, irisAt(R0.w * SMAX * PUPIL.r));
    world.compile(); dirty = true;
  };

  /* ---------------------------------------------------------------
     Medidas
     --------------------------------------------------------------- */
  let vw = 1, vh = 1, H = 1, uMac = 21.6, uEnd = 24.2, R0 = { x: 0, y: 0, w: 900 }, R1 = R0, resScale = 1;
  const PUPIL = { x: 0.4216, y: 0.4156, r: 0.0147 };
  function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.5, 2][tier()]) * resScale); renderer.setSize(vw, vh, false); }
  function measure() {
    vw = html.clientWidth; vh = canvas.clientHeight || innerHeight; H = vh;
    const top = (el) => el.getBoundingClientRect().top + scrollY;
    uMac = top(phone.matches ? liveTrack : stage) / H;
    uEnd = top(endTrack) / H;
    const off = hero.classList.contains('is-off');
    hero.classList.remove('is-off');
    const r = heroStage.getBoundingClientRect();
    if (off) hero.classList.add('is-off');
    R0 = { x: r.left, y: r.top, w: r.width };
    if (phone.matches) { const w = Math.min(vw * 1.02, vh * 0.56); R1 = { w, x: (vw - w) / 2, y: vh * 0.075 }; }
    else if (vw / vh < 0.9) { const w = vw * 0.86; R1 = { w, x: vw * 0.72 - w / 2, y: vh * 1.02 - w }; }
    else { const w = Math.min(vw * 0.6, vh * 1.02); R1 = { w, x: vw * 0.735 - w / 2, y: vh * 1.03 - w }; }
    resize();
    if (world) { world.layout(vw / vh, irisAt(R0.w * SMAX * PUPIL.r)); world.refresh(); }
    beats.forEach((b) => { b.shown = null; });
  }

  const pU = projAt;

  /* ---------------------------------------------------------------
     Textos
     --------------------------------------------------------------- */
  const beats = $$('.hilo-beat').map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b, proj: el.classList.contains('proj'), shown: null }));
  /* Los textos de proyecto se colocan donde para la cámara; lo que viene detrás se corre con ellos */
  beats.forEach((b) => { const i = projects.findIndex((p) => p.key === b.el.dataset.proj); if (i >= 0) { const w = projects[i].wall ? 0.42 : 0.5; b.a = pU(i) - w; b.b = pU(i) + w; } else if (b.a > S.U.proj0) { b.a += extra; b.b += extra; } });
  function drawBeats(u) {
    for (const b of beats) {
      const on = u > b.a && u < b.b;
      if (!on) { if (b.shown !== false) { b.shown = false; b.el.style.visibility = 'hidden'; b.el.style.opacity = 0; b.el.classList.remove('on'); } continue; }
      const span = b.b - b.a, t = (u - b.a) / span, e = b.proj ? 0.24 : 0.26;
      const i = sstep(0, e, t), o = sstep(1 - e, 1, t);
      /* El texto se mueve con la cámara: de lado entre monitores, en vertical en el resto */
      const m = ((1 - i) - o) * (b.proj && !phone.matches ? 110 : 34);
      b.el.style.opacity = (i * (1 - o)).toFixed(3);
      b.el.style.transform = b.proj && !phone.matches ? `translate3d(${m.toFixed(1)}px,0,0)` : `translate3d(0,${m.toFixed(1)}px,0)`;
      if (b.shown !== true) { b.shown = true; b.el.style.visibility = 'visible'; }
      b.el.classList.toggle('on', i > 0.6 && o < 0.4);
    }
  }

  /* ---------------------------------------------------------------
     El ojo: avatar escalado alrededor de la pupila
     --------------------------------------------------------------- */
  function eye(R, scale, center, calm) {
    const w = R.w * scale;
    const cx = lerp(R.x + R.w * PUPIL.x, vw / 2, center), cy = lerp(R.y + R.w * PUPIL.y, vh / 2, center);
    window.__heroDive?.set({ x: cx - w * PUPIL.x, y: cy - w * PUPIL.y, w }, vw, vh, calm);
    return { cx, cy, r: w * PUPIL.r };
  }

  const show = (el, on) => { if (el.__on !== on) { el.__on = on; el.classList.toggle('is-off', !on); } };
  const fade = (el, o) => { const v = o < 0.004 ? 0 : o; if (el.__o !== v) { el.__o = v; el.style.opacity = v.toFixed(3); el.style.visibility = v ? 'visible' : 'hidden'; } };
  const cls = (name, on) => { if (html.classList.contains(name) !== on) html.classList.toggle(name, on); };
  const SMAX = 24; /* aumento con el que el iris del avatar pasa el relevo al disco de freno */
  let notch = null;

  function frame(u, t) {
    const macLen = phone.matches ? uEnd - uMac : 2.6;
    const inDive = u < 2, inWorld = u > 0.7 && u < uMac + 0.02;
    const atMac = u > uMac - 0.04 && u < uEnd, atEnd = u > uEnd - 0.12;

    /* Portada → ojo */
    const h = clamp(u / 1.6, 0, 1);
    let scale = 1, pup = null;
    if (inDive) {
      scale = Math.exp(Math.log(SMAX) * Math.pow(h, 1.35));
      pup = eye(R0, scale, sstep(0, 0.5, h), sstep(0, 0.22, h));
      const gone = sstep(0.0, 0.3, h);
      heroParts.title.style.cssText = `scale:${(1 + h * 2.6).toFixed(3)};translate:0 ${(-h * 60).toFixed(1)}vh;opacity:${(1 - sstep(0.06, 0.34, h)).toFixed(3)}`;
      heroParts.bar.style.cssText = `translate:0 ${(gone * 26).toFixed(1)}vh;opacity:${(1 - sstep(0.02, 0.2, h)).toFixed(3)};visibility:${h > 0.21 ? 'hidden' : 'visible'}`;
      heroParts.lamp.style.translate = `${(gone * 40).toFixed(1)}vw ${(-gone * 46).toFixed(1)}vh`;
      heroParts.glow.style.opacity = (1 - gone).toFixed(3);
      hero.style.setProperty('--hero-o', (1 - sstep(0.02, 0.16, h)).toFixed(3));
      hero.style.setProperty('--eye-o', (1 - sstep(0.76, 0.93, h)).toFixed(3));
    }
    show(hero, u < 1.55 || atEnd);
    /* Fondo opaco solo en la portada: el título se mezcla con él; después tiene que verse el box */
    hero.style.background = u < 0.62 ? '' : 'none';
    hero.classList.toggle('solo', atEnd);
    hero.classList.toggle('past-intro', u > 0.01);

    /* El box */
    if (inWorld) {
      build();
      if (pup) world.setIris(irisAt(pup.r));
      world.update(u, t, still);
      canvas.style.opacity = sstep(0.7, 1.02, u).toFixed(3);
      world.render();
    }
    if (canvas.__v !== inWorld) { canvas.__v = inWorld; canvas.style.visibility = inWorld ? 'visible' : 'hidden'; if (!inWorld) world?.stop(); }

    /* Fundidos: entrada en la pantalla del portátil y salida por el notch */
    const exit = atMac ? (u - (uMac + macLen - 1)) : -1;
    const out = sstep(0.42, 0.86, exit) * (1 - sstep(uEnd - 0.02, uEnd + 0.3, u));
    fade(black, u > uMac ? (atEnd ? 1 - sstep(uEnd + 0.02, uEnd + 0.26, u) : out) : 0);
    fade(flash, sstep(uMac - 0.3, uMac - 0.06, u) * (1 - sstep(uMac + 0.02, uMac + 0.42, u)));

    /* MacBook (o móvil): se sale por el notch, que es tan negro como una pupila */
    const scene = phone.matches ? live : sticky;
    show(scene, atMac);
    if (atMac) {
      const e = sstep(0.06, 0.9, exit);
      if (e <= 0) { notch = null; scene.style.transform = ''; scene.style.transformOrigin = ''; }
      else {
        if (!notch) {
          scene.style.transform = '';
          const nr = (phone.matches ? $('.ph-island') : $('#caseteNotch')).getBoundingClientRect();
          notch = nr.width > 4 ? { x: nr.left + nr.width / 2, y: nr.top + nr.height * 0.45 } : { x: vw / 2, y: vh * 0.12 };
          scene.style.transformOrigin = `${notch.x}px ${notch.y}px`;
        }
        const s = Math.exp(e * 3.0);
        scene.style.transform = `translate3d(${((vw / 2 - notch.x) * e).toFixed(1)}px,${((vh / 2 - notch.y) * e).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
      }
      scene.style.pointerEvents = exit > 0.1 ? 'none' : '';
    }
    cls('hilo-mac', atMac && u > uMac - 0.03 && !phone.matches);
    const lit = S.shutter(u);
    cls('hilo-luz', lit > 0.06 && u < uMac - 0.02);
    cls('hilo-luz-top', lit > 0.955 && u < uMac - 0.02);
    cls('hilo-in', (u > 1.0 && u < uMac - 0.02) || (u > uEnd - 0.7 && u < uEnd + 0.35));

    /* Salida por la misma pupila */
    show(footer, atEnd);
    if (atEnd) {
      const c = clamp((u - uEnd) / 1.0, 0, 1), k = sstep(0, 1, c);
      hero.style.setProperty('--eye-o', '1');
      eye(R1, Math.exp(Math.log(46) * (1 - k)), 1 - sstep(0.35, 1, c), 1 - sstep(0.7, 1, c));
      const f = sstep(0.62, 0.95, c);
      footer.style.opacity = f.toFixed(3);
      footer.style.visibility = f > 0.02 ? 'visible' : 'hidden';
      footer.style.transform = `translate3d(0,${((1 - f) * 36).toFixed(1)}px,0)`;
    }
    drawBeats(u);
    drawRail(u);
  }

  /* ---------------------------------------------------------------
     Mapa de nudos, saltos y teclado
     --------------------------------------------------------------- */
  const knots = $$('.hilo-knot', rail);
  const macRest = () => uMac + (phone.matches ? 0.55 : 1.28);
  const goal = (g) => g === 'top' ? 0 : g === 'mac' ? macRest() : g === 'cv' ? 10.5 : g === 'work' ? pU(0) : g === 'contact' ? uEnd + 1.15 : +String(g).replace('u:', '');
  let lastKnot = -1;
  function drawRail(u) {
    const g = knots.map((k) => goal(k.dataset.go));
    let i = 0;
    while (i < g.length - 1 && u >= g[i + 1] - 0.02) i++;
    const p = i >= g.length - 1 ? 1 : (i + clamp((u - g[i]) / (g[i + 1] - g[i]), 0, 1)) / (g.length - 1);
    rail.style.setProperty('--p', p.toFixed(4));
    const starts = [0, 1.7, 5.3, 8.7, 11.2, uMac - 0.2, uEnd];
    let cur = 0; starts.forEach((s, k) => { if (u >= s) cur = k; });
    if (cur === lastKnot) return;
    lastKnot = cur;
    knots.forEach((k, n) => { k.classList.toggle('done', n < cur); if (n === cur) k.setAttribute('aria-current', 'step'); else k.removeAttribute('aria-current'); });
  }

  let tween = 0;
  const stopTween = () => { if (tween) { cancelAnimationFrame(tween); tween = 0; } };
  function go(u, secs) {
    stopTween();
    const from = scrollY, to = clamp(u * H, 0, html.scrollHeight - innerHeight), dist = Math.abs(to - from) / H;
    if (still || dist < 0.02) { scrollTo(0, to); return; }
    const T = (secs || clamp(0.7 + dist * 0.32, 0.9, 3.6)) * 1000, t0 = performance.now();
    const step = (now) => {
      const x = clamp((now - t0) / T, 0, 1), e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      scrollTo(0, from + (to - from) * e);
      tween = x < 1 ? requestAnimationFrame(step) : 0;
    };
    tween = requestAnimationFrame(step);
  }
  ['wheel', 'touchstart', 'pointerdown'].forEach((ev) => addEventListener(ev, stopTween, { passive: true }));

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) { go(goal(b.dataset.go)); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.id === 'enterMacCta') return;
    const id = a.getAttribute('href').slice(1);
    const g = { top: 'top', cv: 'cv', work: 'work', contact: 'contact', stage: 'mac', live: 'mac' }[id];
    if (g) { e.preventDefault(); go(goal(g)); if (a.classList.contains('skip-link')) $('.hilo-beat[data-proj] button')?.focus({ preventScroll: true }); }
  });
  $('#hiloPull')?.addEventListener('click', () => go(2.9, 4.6));

  const stops = () => [0, 2.9, 4.65, 6.1, 7.15, 8.3, 9.3, 10.5, 11.7, ...projects.map((p, i) => pU(i)), macRest(), uEnd + 1.15];
  document.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key) || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
    if (document.querySelector('dialog[open]') || e.target.closest('input, textarea, select, [contenteditable], [role="tab"], .mb-screen')) return;
    const cur = scrollY / H, list = stops();
    const n = e.key === 'ArrowRight' ? list.find((s) => s > cur + 0.06) : list.reverse().find((s) => s < cur - 0.06);
    if (n !== undefined) { e.preventDefault(); go(n); }
  });

  /* ---------------------------------------------------------------
     Fichas: el caso completo se muda al diálogo y vuelve a su sitio al cerrar
     --------------------------------------------------------------- */
  const dlg = $('#hiloDossier'), body = $('#hiloDossierBody');
  let guest = null, back = null;
  function openDossier(node) {
    if (!node || dlg.open) return false;
    stopTween();
    guest = node; back = document.createComment('hilo'); node.before(back);
    body.append(node); dlg.showModal(); dlg.scrollTop = 0;
    $('#hiloClose').focus({ preventScroll: true });
    return true;
  }
  dlg.addEventListener('close', () => { if (guest) { back.replaceWith(guest); guest = back = null; } });
  $('#hiloClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-jump-macbook]')) dlg.close(); });
  dlg.addEventListener('wheel', (e) => { if (e.target === dlg) e.preventDefault(); }, { passive: false });
  window.Hilo = { go, openCv: () => openDossier($('#cvRead .container') || null), openCase: (k) => openDossier($(`.river-stop[data-proj-key="${k}"]`)) };
  $$('[data-hilo-cv]').forEach((b) => b.addEventListener('click', () => window.Hilo.openCv()));
  $$('[data-hilo-case]').forEach((b) => b.addEventListener('click', () => window.Hilo.openCase(b.dataset.hiloCase)));

  /* ---------------------------------------------------------------
     Bucle
     --------------------------------------------------------------- */
  let u = scrollY / Math.max(1, innerHeight), last = 0, slow = 0, idleSkip = false;
  const inWorldNow = () => u > 0.7 && u < uMac;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = 0; return; }
    const raw = last ? now - last : 16.7, dt = Math.min(0.05, raw / 1000);
    last = now;
    const target = scrollY / H, prev = u;
    u = Math.abs(target - u) < 0.0004 ? target : u + (target - u) * (still ? 1 : 1 - Math.exp(-dt * 8.5));
    const moving = u !== prev;
    const ambient = u > 0.7 && u < uMac + 0.05 && !still;
    if (!moving && !ambient && !dirty) return;
    /* Gama media: en reposo, 30 imágenes por segundo bastan */
    if (!moving && tier() < 2) { idleSkip = !idleSkip; if (idleSkip) return; }
    dirty = false;
    frame(u, now / 1000);
    /* Si la GPU no llega, baja la resolución antes que la fluidez */
    if (inWorldNow() && moving) { slow = raw > 24 && raw < 400 ? slow + 1 : Math.max(0, slow - 0.4); if (slow > 16 && resScale > 0.6) { resScale *= 0.84; slow = 0; resize(); } }
  }
  let dirty = true, lastW = 0;
  measure();
  addEventListener('resize', () => {
    /* En móvil la barra del navegador cambia el alto al hacer scroll: solo cuenta el ancho */
    if (phone.matches && html.clientWidth === lastW) return;
    lastW = html.clientWidth; const keep = scrollY / H; measure(); dirty = true;
    if (!phone.matches) scrollTo(0, keep * H);
  });
  lastW = html.clientWidth;
  Q?.onChange(() => { measure(); dirty = true; });
  addEventListener('pointermove', (e) => { if (world) { world.mouse.tx = e.clientX / vw - 0.5; world.mouse.ty = e.clientY / vh - 0.5; } }, { passive: true });
  setInterval(() => { const m = world?.mouse; if (m && m.tx !== undefined) { m.x += (m.tx - m.x) * 0.1; m.y += (m.ty - m.y) * 0.1; } }, 16);
  new MutationObserver(() => { dirty = true; }).observe(heroStage, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => { dirty = true; }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); window.HiloFail('contexto WebGL perdido'); });

  /* Enlaces directos: /#work, /#contact… */
  const hash = location.hash.slice(1);
  if (['cv', 'work', 'contact', 'stage'].includes(hash)) { scrollTo(0, goal(hash === 'stage' ? 'mac' : hash) * H); }
  u = scrollY / H;
  frame(u, performance.now() / 1000);
  requestAnimationFrame(loop);

  /* Precalentar: compilar y subir texturas mientras se mira la portada */
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  idle(() => { (document.fonts?.load('640 100px Archivo') || Promise.resolve()).catch(() => {}).then(build); }, { timeout: 1800 });
})();
