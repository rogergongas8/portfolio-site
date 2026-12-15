/* Móvil (≤720px): el MacBook 3D no cabe, así que cada proyecto se abre en vivo a pantalla completa.
   Lo usan la pantalla de inicio de #live y los botones «Abrir en vivo» de cada proyecto.
   Las URLs salen del mismo mapa que usa el MacBook (window.MacProjects.LIVE, assets/mac/apps.js). */
(function () {
  'use strict';
  const phone = window.matchMedia('(max-width: 720px)');
  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
  const T = {
    es: { close: 'Cerrar', ext: 'Abrir en una pestaña nueva', loading: 'Cargando en vivo…', replica: 'Réplica interactiva de la app nativa', shop: 'Réplica interactiva · la tienda real está en kpgraceparts.es', login: '¿Quieres iniciar sesión? Ábrela en una pestaña nueva ↗', site: 'Web del producto' },
    en: { close: 'Close', ext: 'Open in a new tab', loading: 'Loading live…', replica: 'Interactive replica of the native app', shop: 'Interactive replica · the real shop is kpgraceparts.es', login: 'Want to sign in? Open it in a new tab ↗', site: 'Product site' }
  };
  const NAMES = { aisearch: 'Buscador IA', agentworld: 'AgentWorld', bcnmap: 'BcnMap', signcraft: 'SignCraft', miaustico: 'Miaustico', kpg: 'KPG Race Parts', casete: 'Casete' };

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (v != null && v !== false) e.setAttribute(k, v);
    }
    kids.forEach(c => c && e.append(c));
    return e;
  }

  let dlg, titleEl, hostEl, extEl, bodyEl, noteEl, closeBtn, lastTrigger = null, pushed = false;
  function build() {
    titleEl = h('strong', { id: 'lvTitle' });
    hostEl = h('span', { class: 'lv-host' });
    closeBtn = h('button', { type: 'button', class: 'lv-close' });
    extEl = h('a', { class: 'lv-ext', target: '_blank', rel: 'noopener noreferrer', text: '↗' });
    bodyEl = h('div', { class: 'lv-body' });
    noteEl = h('p', { class: 'lv-note' });
    dlg = h('dialog', { class: 'lv', 'aria-labelledby': 'lvTitle' },
      h('header', { class: 'lv-bar' }, closeBtn, h('div', { class: 'lv-id' }, titleEl, hostEl), extEl),
      bodyEl, noteEl);
    document.body.append(dlg);
    closeBtn.addEventListener('click', () => close());
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); }); /* Escape */
    dlg.addEventListener('close', cleanup);
    window.addEventListener('popstate', () => { if (dlg.open && pushed) { pushed = false; dlg.close(); } }); /* botón atrás de Android */
  }

  function open(key, trigger) {
    const live = window.MacProjects?.LIVE?.[key];
    if (!live) return false;
    if (!dlg) build();
    const t = T[lang()];
    lastTrigger = trigger || document.activeElement;
    titleEl.textContent = NAMES[key] || key;
    hostEl.textContent = live.host;
    const href = live.real || live.url;
    extEl.href = href;
    extEl.setAttribute('aria-label', t.ext);
    closeBtn.textContent = t.close;

    bodyEl.textContent = '';
    const loading = h('div', { class: 'lv-loading', role: 'status', text: t.loading });
    const frame = h('iframe', { src: live.url, title: NAMES[key] || key, allow: 'clipboard-write; fullscreen; geolocation', referrerpolicy: 'strict-origin-when-cross-origin' });
    frame.addEventListener('load', () => loading.remove(), { once: true });
    bodyEl.append(loading, frame);

    noteEl.textContent = '';
    if (key === 'miaustico') noteEl.append(h('a', { href, target: '_blank', rel: 'noopener noreferrer', text: t.login }));
    else if (key === 'kpg') noteEl.append(h('a', { href, target: '_blank', rel: 'noopener noreferrer', text: t.shop + ' ↗' }));
    else if (live.demo) noteEl.textContent = t.replica;
    noteEl.hidden = !noteEl.childNodes.length;

    document.documentElement.classList.add('lv-lock');
    dlg.showModal();
    closeBtn.focus();
    try { history.pushState({ liveViewer: key }, ''); pushed = true; } catch (_) { pushed = false; }
    return true;
  }

  function close() {
    if (!dlg?.open) return;
    /* Sin history.back(): si la app navegó dentro del iframe, «atrás» movería el iframe y no cerraría */
    pushed = false;
    dlg.close();
  }
  function cleanup() {
    bodyEl.textContent = ''; /* corta la app (audio, timers) al cerrar */
    document.documentElement.classList.remove('lv-lock');
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-live-open], [data-jump-macbook]');
    if (!btn) return;
    if (btn.hasAttribute('data-jump-macbook') && !phone.matches) return; /* en escritorio va al MacBook (site.js) */
    if (open(btn.dataset.liveOpen || btn.dataset.jumpMacbook, btn)) e.preventDefault();
  });

  const clock = document.getElementById('phTime');
  if (clock) {
    const tick = () => { const d = new Date(); clock.textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
    tick(); setInterval(tick, 30000);
  }

  window.LiveViewer = { open, close };
})();
