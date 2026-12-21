/* Capa de sistema del MacBook: menú de la manzana, menús de la barra, Spotlight, Centro de notificaciones,
   Acerca de este Mac, Ajustes del Sistema, Papelera, Forzar salida, reposo / reinicio / apagado / bloqueo
   y algún easter egg. Usa window.MacWM (gestor de ventanas en site.js) y registra apps en window.MacNative.
   Todo el texto se inserta con textContent. */
(function () {
  'use strict';
  const EMAIL = 'roger.gonzalbo8@gmail.com';
  const CV_URL = './assets/cv/Roger_Gonzalbo_CV_es_Design.pdf';
  const AVATAR = './assets/avatar/roger-full.webp';

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  }
  const WM = () => window.MacWM;
  const native = window.MacNative = window.MacNative || {};

  /* ---------------- Apps del sistema ---------------- */

  native.about = {
    menu: 'Acerca de este Mac', bar: '', size: { w: 360, h: 492 }, fixed: true,
    build(el) {
      const row = (k, v) => h('div', { class: 'ab-row' }, h('span', { text: k }), h('strong', { text: v }));
      el.append(h('div', { class: 'ab' },
        h('img', { class: 'ab-avatar', src: AVATAR, alt: 'Roger Gonzalbo', width: 132, height: 132 }),
        h('h2', { text: 'Roger Gonzalbo' }),
        h('p', { class: 'ab-sub', text: 'Ingeniero de software · Barcelona' }),
        h('div', { class: 'ab-rows' },
          row('Chip', 'Laravel · PHP · Vue'),
          row('Ahora', 'Software Engineer en Quadis'),
          row('Memoria', '6 temporadas en el Mundial JuniorGP'),
          row('Extras', 'Agentes de IA y apps para macOS'),
          row('macOS', 'Sequoia · edición portfolio')),
        h('div', { class: 'ab-actions' },
          h('button', { type: 'button', class: 'ab-btn', text: 'Más información…', onclick: () => WM().open('notes') }),
          h('a', { class: 'ab-btn', href: CV_URL, download: true, text: 'Descargar CV' })),
        h('p', { class: 'ab-legal', text: '™ y © 2026 Roger Gonzalbo. Hecho a mano, sin plantillas.' })));
    }
  };

  /* Papelera con contenido "comprometedor" */
  const TRASH_DEFAULT = ['bug_del_viernes_a_las_18h.js', 'estilos_inline_v3_FINAL_final.css', 'TODO_refactorizar_algun_dia.md', 'contraseña123.txt', 'cv_con_comic_sans.pdf', 'node_modules (2,3 GB)'];
  let trashItems = TRASH_DEFAULT.slice();
  const trashIcon = () => document.querySelector('.dock-app-btn[data-dock-launch="trash"] img');
  function setTrashIcon() { const i = trashIcon(); if (i) i.src = trashItems.length ? './assets/macos/apps/trash-full.svg' : './assets/macos/apps/trash.svg'; }
  function crumple() {
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const ctx = new C(), len = ctx.sampleRate * 0.45, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2) * (Math.random() < 0.3 ? 1 : 0.25);
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 2400; g.gain.value = 0.25;
      src.buffer = buf; src.connect(f); f.connect(g); g.connect(ctx.destination); src.start();
      src.onended = () => ctx.close();
    } catch (_) {}
  }
  native.trash = {
    menu: 'Papelera', bar: 'Papelera', size: { w: 620, h: 380 },
    build(el) {
      const grid = h('div', { class: 'fd-grid tr-grid' });
      const empty = h('button', { type: 'button', class: 'tr-empty', text: 'Vaciar' });
      const render = () => {
        grid.textContent = '';
        if (!trashItems.length) { grid.append(h('p', { class: 'tr-none', text: 'La Papelera está vacía. Igual que mi lista de bugs conocidos (más o menos).' })); empty.disabled = true; return; }
        trashItems.forEach(n => grid.append(h('div', { class: 'fd-item fd-file' }, h('span', { class: 'fd-doc', text: (n.split('.').pop() || '').slice(0, 4).toUpperCase() }), h('span', { text: n }))));
        empty.disabled = false;
      };
      empty.addEventListener('click', () => { trashItems = []; crumple(); setTrashIcon(); render(); });
      render();
      el.append(h('div', { class: 'tr' }, h('div', { class: 'tr-bar' }, h('span', { text: 'Papelera' }), empty), grid));
    }
  };

  /* Ajustes del Sistema */
  native.settings = {
    menu: 'Ajustes del Sistema', bar: 'Ajustes del Sistema', size: { w: 720, h: 470 },
    build(el) {
      const screen = document.getElementById('mbScreen');
      const pane = h('section', { class: 'st-pane' });
      const toggle = (label, on, set) => { const b = h('button', { type: 'button', class: 'st-toggle' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(!!on), 'aria-label': label }); b.addEventListener('click', () => { const v = !b.classList.contains('on'); b.classList.toggle('on', v); b.setAttribute('aria-checked', String(v)); set(v); }); return b; };
      const card = (...rows) => h('div', { class: 'st-card' }, rows);
      const line = (label, ctrl, sub) => h('div', { class: 'st-line' }, h('div', {}, h('strong', { text: label }), sub ? h('small', { text: sub }) : null), ctrl);
      const panes = {
        'General': () => [h('h3', { text: 'General' }), card(
          line('Nombre', h('span', { class: 'st-val', text: 'MacBook de Roger' })),
          line('Ubicación', h('span', { class: 'st-val', text: 'Barcelona' })),
          line('Acerca de', h('button', { type: 'button', class: 'st-btn', text: 'Abrir…', onclick: () => WM().open('about') })))],
        'Fondo de pantalla': () => [h('h3', { text: 'Fondo de pantalla' }), card(
          line('Fondo actual', h('button', { type: 'button', class: 'st-btn', text: 'Cambiar', onclick: (e) => { document.getElementById('wpCycleBtn')?.click(); e.target.closest('.st-line').querySelector('small').textContent = document.getElementById('wpCycleBtn')?.textContent || ''; } }), document.getElementById('wpCycleBtn')?.textContent || ''))],
        'Pantalla': () => [h('h3', { text: 'Pantalla' }), card(
          line('Night Shift', toggle('Night Shift', screen?.classList.contains('night-shift'), v => screen?.classList.toggle('night-shift', v)), 'Colores más cálidos para programar de noche'),
          line('Modo concentración', toggle('Modo concentración', document.body.classList.contains('mac-focus'), v => document.body.classList.toggle('mac-focus', v)), 'Oculta los widgets del escritorio'))],
        'Idioma y región': () => {
          const cur = document.documentElement.lang === 'en' ? 'en' : 'es';
          const pick = (l, txt) => h('button', { type: 'button', class: 'st-btn' + (cur === l ? ' on' : ''), text: txt, onclick: () => { document.querySelector(`[data-set-lang="${l}"]`)?.click(); show('Idioma y región'); } });
          return [h('h3', { text: 'Idioma y región' }), card(line('Idioma de la web', h('div', { class: 'st-seg' }, pick('es', 'Español'), pick('en', 'English')), 'Cambia el idioma de todo el portfolio'))];
        },
        'Batería': () => [h('h3', { text: 'Batería' }), card(
          line('Nivel', h('span', { class: 'st-val', text: '☕ 87 %' }), 'Fuente de energía: café de especialidad'),
          line('Estado', h('span', { class: 'st-val', text: 'Normal' }), 'Recargado tras cada deploy en verde'))]
      };
      const nav = h('nav', { class: 'st-nav' },
        h('button', { type: 'button', class: 'st-me', onclick: () => WM().open('about') }, h('img', { src: AVATAR, alt: '', width: 34, height: 34 }), h('span', {}, h('strong', { text: 'Roger Gonzalbo' }), h('small', { text: 'Perfil' }))));
      const items = Object.keys(panes).map(name => { const b = h('button', { type: 'button', class: 'st-item', 'data-pane': name, text: name, onclick: () => show(name) }); nav.append(b); return b; });
      function show(name) { items.forEach(b => b.classList.toggle('on', b.dataset.pane === name)); pane.textContent = ''; pane.append(...panes[name]()); }
      show('General');
      el.append(h('div', { class: 'st' }, nav, pane));
    }
  };

  /* ---------------- Capa de pantalla (menús, overlays) ---------------- */
  function init() {
    const desktop = document.getElementById('macosDesktopArea');
    const menubar = document.querySelector('.macos-menubar');
    if (!desktop || !menubar || !WM()) return;
    const screenRoot = desktop.parentElement;
    const appNameEl = document.getElementById('menubarAppName');
    setTrashIcon();

    /* ---- Menús desplegables ---- */
    let openMenu = null;
    const closeMenus = () => { if (!openMenu) return; openMenu.panel.remove(); openMenu.btn.classList.remove('open'); openMenu.btn.setAttribute('aria-expanded', 'false'); openMenu = null; };
    function showMenu(btn, items) {
      if (openMenu && openMenu.btn === btn) { closeMenus(); return; }
      closeMenus();
      const panel = h('div', { class: 'mx-menu', role: 'menu' });
      items().forEach(it => {
        if (it === '-') { panel.append(h('div', { class: 'mx-sep', role: 'separator' })); return; }
        const b = h('button', { type: 'button', role: 'menuitem', class: 'mx-item', disabled: !!it.disabled }, h('span', { text: it.label }), it.hint ? h('kbd', { text: it.hint }) : null);
        b.addEventListener('click', () => { closeMenus(); it.run && it.run(); });
        panel.append(b);
      });
      const r = btn.getBoundingClientRect(), base = screenRoot.getBoundingClientRect(), s = (base.width / screenRoot.offsetWidth) || 1;
      panel.style.left = `${(r.left - base.left) / s - 6}px`;
      panel.style.top = `${(r.bottom - base.top) / s + 3}px`;
      screenRoot.append(panel);
      btn.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
      openMenu = { btn, panel };
      panel.querySelector('.mx-item:not([disabled])')?.focus({ preventScroll: true });
    }
    document.addEventListener('pointerdown', (e) => { if (openMenu && !e.target.closest('.mx-menu') && e.target !== openMenu.btn && !openMenu.btn.contains(e.target)) closeMenus(); }, true);
    document.addEventListener('keydown', (e) => {
      if (!openMenu) return;
      if (e.key === 'Escape') { closeMenus(); e.stopPropagation(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const list = [...openMenu.panel.querySelectorAll('.mx-item:not([disabled])')];
        const i = list.indexOf(document.activeElement);
        list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus({ preventScroll: true });
      }
    }, true);
    let hoverMenus = false;
    const menuButton = (el, items) => {
      el.setAttribute('aria-haspopup', 'menu'); el.setAttribute('aria-expanded', 'false');
      el.addEventListener('click', (e) => { e.stopPropagation(); showMenu(el, items); hoverMenus = !!openMenu; });
      el.addEventListener('pointerenter', () => { if (hoverMenus && openMenu && openMenu.btn !== el) showMenu(el, items); });
    };

    const cur = () => WM().focused();
    const curName = () => (cur() ? WM().name(cur()) : 'Finder');
    const isWeb = k => WM().projects[k] && !(window.MacProjects?.LIVE[k]?.native);
    const appLabel = () => (cur() && isWeb(cur()) ? 'Safari' : curName());

    // Manzana
    const left = menubar.querySelector('.menubar-left');
    const appleSvg = left.querySelector('svg');
    const appleBtn = h('button', { type: 'button', class: 'mx-bar-btn mx-apple', 'aria-label': 'Menú Apple' });
    appleSvg.replaceWith(appleBtn); appleBtn.append(appleSvg);
    const recent = [];
    window.addEventListener('mac:open', (e) => { const k = e.detail; if (['about', 'trash'].includes(k)) return; const i = recent.indexOf(k); if (i > -1) recent.splice(i, 1); recent.unshift(k); recent.length = Math.min(recent.length, 4); });
    menuButton(appleBtn, () => [
      { label: 'Acerca de este Mac', run: () => WM().open('about') },
      '-',
      { label: 'Ajustes del Sistema…', run: () => WM().open('settings') },
      { label: 'App Store…', run: () => WM().open('finder') },
      '-',
      ...(recent.length ? recent.map(k => ({ label: 'Reciente: ' + WM().name(k), run: () => WM().open(k) })) : [{ label: 'Elementos recientes', disabled: true }]),
      '-',
      { label: 'Forzar salida…', hint: '⌥⌘⎋', run: forceQuit },
      '-',
      { label: 'Reposo', run: () => power('sleep') },
      { label: 'Reiniciar…', run: () => power('restart') },
      { label: 'Apagar…', run: () => power('off') },
      '-',
      { label: 'Bloquear pantalla', hint: '⌃⌘Q', run: () => power('lock') },
      { label: 'Cerrar la sesión de Roger…', run: () => power('lock') }
    ]);

    // Nombre de la app activa
    appNameEl.classList.add('mx-bar-btn');
    appNameEl.setAttribute('role', 'button'); appNameEl.tabIndex = 0;
    menuButton(appNameEl, () => {
      const k = cur(), n = appLabel();
      if (!k) return [{ label: 'Acerca del Finder', run: () => WM().open('about') }, '-', { label: 'Vaciar la Papelera…', run: () => WM().open('trash') }];
      return [
        { label: `Acerca de ${n}`, run: () => aboutApp(k) },
        '-',
        { label: 'Ajustes…', run: () => WM().open('settings') },
        '-',
        { label: `Ocultar ${n}`, run: () => WM().minimize(k) },
        { label: 'Ocultar otras', run: () => WM().list().filter(w => w.key !== k).forEach(w => WM().minimize(w.key)) },
        '-',
        { label: `Salir de ${n}`, run: () => WM().close(k) }
      ];
    });

    // Archivo, Edición, Visualización (+ Ventana y Ayuda)
    const muted = [...left.querySelectorAll('.menubar-muted')];
    const extra = ['Ventana', 'Ayuda'].map(t => { const s = h('span', { class: 'menubar-muted', text: t }); left.append(s); return s; });
    const [fileM, editM, viewM] = muted, [winM, helpM] = extra;
    [...muted, ...extra].forEach(m => { m.classList.add('mx-bar-btn'); m.setAttribute('role', 'button'); m.tabIndex = 0; });
    menuButton(fileM, () => [
      { label: 'Nueva ventana de Safari', run: () => WM().open('safari') },
      { label: 'Nueva nota', run: () => WM().open('notes') },
      { label: 'Abrir proyecto…', run: () => WM().open('finder') },
      '-',
      { label: 'Cerrar ventana', disabled: !cur(), run: () => WM().close(cur()) },
      { label: 'Descargar CV', run: () => { const a = h('a', { href: CV_URL, download: '' }); document.body.append(a); a.click(); a.remove(); } }
    ]);
    menuButton(editM, () => [
      { label: 'Deshacer', disabled: true }, { label: 'Rehacer', disabled: true },
      '-',
      { label: 'Copiar el correo de Roger', run: () => { navigator.clipboard?.writeText(EMAIL).then(() => toast('Correo copiado', EMAIL)).catch(() => toast('Correo de Roger', EMAIL)); } },
      { label: 'Pegar', disabled: true },
      '-',
      { label: 'Emoji y símbolos', run: () => toast('🏍️  🧑‍💻  ☕', 'Los tres pilares de este portfolio') }
    ]);
    menuButton(viewM, () => [
      { label: 'Entrar en pantalla completa', disabled: !cur(), run: () => WM().toggleMax(cur()) },
      { label: 'Mostrar escritorio', run: () => WM().minimizeAll() },
      '-',
      { label: 'Spotlight', hint: '⌘K', run: openSpotlight },
      { label: 'Centro de notificaciones', run: toggleNotifications }
    ]);
    menuButton(winM, () => {
      const list = WM().list();
      return [
        { label: 'Minimizar', disabled: !cur(), run: () => WM().minimize(cur()) },
        { label: 'Zoom', disabled: !cur(), run: () => WM().toggleMax(cur()) },
        { label: 'Cerrar todas', disabled: !list.length, run: () => WM().closeAll() },
        '-',
        ...(list.length ? list.map(w => ({ label: (w.key === cur() ? '✓ ' : '   ') + w.name + (w.min ? ' (minimizada)' : ''), run: () => WM().focus(w.key) })) : [{ label: 'No hay ventanas abiertas', disabled: true }])
      ];
    });
    menuButton(helpM, () => [
      { label: 'Buscar…', hint: '⌘K', run: openSpotlight },
      '-',
      { label: '¿Quién es Roger?', run: () => WM().open('about') },
      { label: 'Atajos de este Mac', run: () => toast('Atajos', '⌘K abre Spotlight · doble clic en la barra de título hace zoom · Esc minimiza') },
      { label: 'Contactar con Roger', run: () => WM().open('mail') }
    ]);

    function aboutApp(k) {
      const p = WM().projects[k];
      if (!p) { WM().open('about'); return; }
      toast(`${p.menu}`, p.tag);
    }

    /* ---- Toasts tipo notificación ---- */
    const toastBox = h('div', { class: 'mx-toasts', 'aria-live': 'polite' });
    screenRoot.append(toastBox);
    function toast(title, body, icon) {
      const t = h('div', { class: 'mx-toast' }, h('img', { src: icon || './assets/macos/apps/casete.svg', alt: '', width: 30, height: 30 }), h('div', {}, h('strong', { text: title }), h('span', { text: body })));
      toastBox.append(t);
      setTimeout(() => t.classList.add('out'), 3800);
      setTimeout(() => t.remove(), 4300);
    }

    /* ---- Barra derecha: Spotlight y Centro de notificaciones ---- */
    const right = menubar.querySelector('.menubar-right');
    const spotBtn = h('button', { type: 'button', class: 'mx-bar-btn mx-icon', 'aria-label': 'Spotlight' });
    spotBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg>';
    spotBtn.addEventListener('click', (e) => { e.stopPropagation(); openSpotlight(); });
    right.insertBefore(spotBtn, right.firstChild);
    const clock = document.getElementById('macClock');
    if (clock) { clock.classList.add('mx-bar-btn'); clock.setAttribute('role', 'button'); clock.tabIndex = 0; clock.addEventListener('click', (e) => { e.stopPropagation(); toggleNotifications(); }); }

    // Spotlight
    let spot = null;
    function spotlightItems(q) {
      const n = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
      const P = WM().projects;
      const all = [
        ...WM().order.map(k => ({ kind: 'Proyecto', label: P[k].menu, sub: P[k].tag, icon: `./assets/macos/apps/${k}.svg`, run: () => WM().open(k), keys: k + ' ' + P[k].menu + ' ' + P[k].tag })),
        { kind: 'App', label: 'Notas', sub: 'Sobre mí, stack y contacto', icon: './assets/macos/notes.webp', run: () => WM().open('notes'), keys: 'notas notes sobre mi' },
        { kind: 'App', label: 'Terminal', sub: 'Prueba: help', icon: './assets/macos/terminal.webp', run: () => WM().open('terminal'), keys: 'terminal zsh consola' },
        { kind: 'App', label: 'Safari', sub: 'Favoritos con todos los proyectos', icon: './assets/macos/safari.webp', run: () => WM().open('safari'), keys: 'safari navegador web' },
        { kind: 'App', label: 'Finder', sub: 'Proyectos y documentos', icon: './assets/macos/finder.webp', run: () => WM().open('finder'), keys: 'finder archivos proyectos' },
        { kind: 'App', label: 'Ajustes del Sistema', sub: 'Fondo, idioma, Night Shift', icon: './assets/macos/settings.webp', run: () => WM().open('settings'), keys: 'ajustes settings preferencias idioma fondo' },
        { kind: 'Sistema', label: 'Acerca de este Mac', sub: 'Quién es Roger', icon: AVATAR, run: () => WM().open('about'), keys: 'acerca about roger quien' },
        { kind: 'Documento', label: 'CV de Roger (PDF)', sub: 'Descargar', icon: './assets/macos/finder.webp', run: () => { const a = h('a', { href: CV_URL, download: '' }); document.body.append(a); a.click(); a.remove(); }, keys: 'cv curriculum resume pdf' },
        { kind: 'Acción', label: 'Escribir a Roger', sub: EMAIL, icon: './assets/macos/mail.webp', run: () => WM().open('mail'), keys: 'mail correo email contacto escribir' },
        { kind: 'Acción', label: 'Contratar a Roger', sub: 'La mejor búsqueda que harás hoy', icon: AVATAR, run: () => { WM().open('mail'); toast('Buena elección', 'Te abro el correo ya escrito a medias'); }, keys: 'contratar hire job trabajo oferta fichar' }
      ];
      if (!n) return all.slice(0, 7);
      return all.filter(x => x.keys.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(n) || x.label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(n)).slice(0, 8);
    }
    function openSpotlight() {
      closeMenus();
      if (spot) { spot.input.focus(); return; }
      const input = h('input', { class: 'sp-input', placeholder: 'Búsqueda en Spotlight', 'aria-label': 'Búsqueda en Spotlight', spellcheck: 'false', autocomplete: 'off' });
      const list = h('div', { class: 'sp-list', role: 'listbox' });
      const box = h('div', { class: 'sp', role: 'dialog', 'aria-label': 'Spotlight' }, h('div', { class: 'sp-field' }, h('span', { class: 'sp-glass', 'aria-hidden': 'true' }), input), list);
      const veil = h('div', { class: 'sp-veil' }, box);
      let items = [], sel = 0;
      const render = () => {
        items = spotlightItems(input.value); sel = Math.min(sel, Math.max(0, items.length - 1));
        list.textContent = '';
        if (!items.length) { list.append(h('p', { class: 'sp-none', text: 'Sin resultados. Prueba con «contratar».' })); return; }
        items.forEach((it, i) => {
          const b = h('button', { type: 'button', role: 'option', class: 'sp-item' + (i === sel ? ' on' : ''), 'aria-selected': String(i === sel) },
            h('img', { src: it.icon, alt: '', width: 28, height: 28 }), h('span', { class: 'sp-txt' }, h('strong', { text: it.label }), h('small', { text: it.sub })), h('em', { text: it.kind }));
          b.addEventListener('click', () => { close(); it.run(); });
          b.addEventListener('pointermove', () => { if (sel !== i) { sel = i; render(); } });
          list.append(b);
        });
      };
      const close = () => { veil.remove(); spot = null; };
      input.addEventListener('input', () => { sel = 0; render(); });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); render(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); render(); }
        else if (e.key === 'Enter') { const it = items[sel]; if (it) { close(); it.run(); } }
        else if (e.key === 'Escape') { e.stopPropagation(); close(); }
      });
      veil.addEventListener('pointerdown', (e) => { if (e.target === veil) close(); });
      screenRoot.append(veil);
      spot = { input, close };
      render();
      setTimeout(() => input.focus({ preventScroll: true }), 30);
    }

    // Centro de notificaciones
    let nc = null;
    function toggleNotifications() {
      closeMenus();
      if (nc) { nc.remove(); nc = null; return; }
      const now = new Date();
      const day = new Intl.DateTimeFormat((document.documentElement.lang === 'en' ? 'en-GB' : 'es-ES'), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(now);
      const note = (icon, app, title, body, run) => { const b = h('button', { type: 'button', class: 'nc-note' }, h('img', { src: icon, alt: '', width: 30, height: 30 }), h('div', {}, h('small', { text: app }), h('strong', { text: title }), h('span', { text: body }))); b.addEventListener('click', () => { toggleNotifications(); run(); }); return b; };
      nc = h('aside', { class: 'nc', 'aria-label': 'Centro de notificaciones' },
        h('div', { class: 'nc-widget' }, h('small', { text: 'Barcelona' }), h('strong', { text: day.charAt(0).toUpperCase() + day.slice(1) }), h('span', { text: 'Soleado, como casi siempre' })),
        note('./assets/macos/apps/qstack.svg', 'qstack · Seguridad IA', '¿Cae tu agente en Prompt Injection?', 'Abre el laboratorio Red-Team o ejecuta redteam en Terminal', () => WM().open('qstack')),
        note('./assets/macos/terminal.webp', 'Terminal', 'Comandos de auditoría y easter eggs', 'Prueba redteam, qstack, xray o sudo hire roger', () => WM().open('terminal')),
        note('./assets/macos/apps/trash-full.svg', 'Papelera', 'La Papelera no está vacía', 'Mejor no mires lo que hay dentro', () => WM().open('trash')),
        note('./assets/macos/apps/aisearch.svg', 'Buscador IA', 'Prueba a escribir como hablas', '«Algo 4x4 para esquiar, que no sea diésel»', () => WM().open('aisearch')),
        note('./assets/macos/mail.webp', 'Mail', 'Roger está a un correo de distancia', EMAIL, () => WM().open('mail')));
      screenRoot.append(nc);
    }
    document.addEventListener('pointerdown', (e) => { if (nc && !e.target.closest('.nc') && !e.target.closest('#macClock')) { nc.remove(); nc = null; } }, true);

    // Forzar salida
    function forceQuit() {
      const list = WM().list();
      let sel = list[0]?.key;
      const ul = h('div', { class: 'fq-list', role: 'listbox' });
      const render = () => { ul.textContent = ''; WM().list().forEach(w => { const b = h('button', { type: 'button', role: 'option', class: 'fq-item' + (w.key === sel ? ' on' : ''), text: w.name, onclick: () => { sel = w.key; render(); } }); ul.append(b); }); if (!WM().list().length) ul.append(h('p', { class: 'fq-none', text: 'No hay ninguna app abierta. Todo responde a la primera.' })); };
      const dlg = h('div', { class: 'fq', role: 'dialog', 'aria-label': 'Forzar salida de aplicaciones' },
        h('strong', { text: 'Forzar salida de aplicaciones' }),
        h('p', { text: 'Si una app no responde, selecciónala y pulsa Forzar salida. (Spoiler: todas responden.)' }), ul,
        h('div', { class: 'fq-actions' },
          h('button', { type: 'button', class: 'st-btn', text: 'Cancelar', onclick: () => veil.remove() }),
          h('button', { type: 'button', class: 'st-btn on', text: 'Forzar salida', onclick: () => { if (sel) WM().close(sel); sel = WM().list()[0]?.key; render(); } })));
      const veil = h('div', { class: 'sp-veil fq-veil' }, dlg);
      veil.addEventListener('pointerdown', (e) => { if (e.target === veil) veil.remove(); });
      render();
      screenRoot.append(veil);
    }

    /* ---- Reposo, reinicio, apagado y bloqueo ---- */
    let powerLayer = null;
    function chime() {
      try {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        const ctx = new C(), t = ctx.currentTime, g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
        g.connect(ctx.destination);
        [261.63, 329.63, 392, 523.25].forEach((f, i) => { const o = ctx.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + 2.7); });
        setTimeout(() => ctx.close(), 3000);
      } catch (_) {}
    }
    function power(mode) {
      closeMenus();
      powerLayer?.remove();
      const layer = h('div', { class: `pw pw-${mode}`, tabindex: '0' });
      powerLayer = layer;
      const done = () => { layer.classList.add('out'); setTimeout(() => { layer.remove(); if (powerLayer === layer) powerLayer = null; }, 450); };
      const logo = () => { const s = h('span', { class: 'pw-logo', 'aria-hidden': 'true' }); s.innerHTML = appleBtn.querySelector('svg').outerHTML; return s; };
      if (mode === 'sleep') {
        layer.append(h('span', { class: 'pw-hint', text: 'Zzz… haz clic para despertar' }));
        layer.addEventListener('click', done);
      } else if (mode === 'restart' || mode === 'boot') {
        WM().closeAll();
        const bar = h('span', { class: 'pw-bar' }, h('i'));
        layer.append(logo(), bar);
        setTimeout(chime, mode === 'restart' ? 700 : 100);
        setTimeout(() => layer.classList.add('loading'), 50);
        setTimeout(() => power('lock'), mode === 'restart' ? 2900 : 2300);
      } else if (mode === 'off') {
        WM().closeAll();
        const btn = h('button', { type: 'button', class: 'pw-on', 'aria-label': 'Encender', text: '⏻' });
        btn.addEventListener('click', () => power('boot'));
        layer.append(btn, h('span', { class: 'pw-hint', text: 'Apagado. Pulsa para encender.' }));
      } else if (mode === 'lock') {
        const t = new Date();
        const time = new Intl.DateTimeFormat((document.documentElement.lang === 'en' ? 'en-GB' : 'es-ES'), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(t);
        const date = new Intl.DateTimeFormat((document.documentElement.lang === 'en' ? 'en-GB' : 'es-ES'), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(t);
        const pwd = h('input', { class: 'pw-pass', type: 'password', placeholder: 'Escribe cualquier cosa', 'aria-label': 'Contraseña', autocomplete: 'off' });
        const unlock = () => { const v = pwd.value.trim().toLowerCase(); done(); if (v === 'contraseña123' || v === '1234' || v === 'password') toast('Contraseña demasiado típica', 'Pero te dejo pasar igual 😉'); };
        pwd.addEventListener('keydown', (e) => { if (e.key === 'Enter') unlock(); });
        layer.append(
          h('div', { class: 'pw-clock' }, h('small', { text: date.charAt(0).toUpperCase() + date.slice(1) }), h('strong', { text: time })),
          h('div', { class: 'pw-user' }, h('img', { src: AVATAR, alt: '', width: 74, height: 74 }), h('strong', { text: 'Roger Gonzalbo' }), h('div', { class: 'pw-field' }, pwd, h('button', { type: 'button', class: 'pw-go', 'aria-label': 'Entrar', text: '→', onclick: unlock })), h('small', { class: 'pw-tip', text: 'Pista: no hay contraseña. Pulsa Intro.' })));
        setTimeout(() => pwd.focus({ preventScroll: true }), 300);
      }
      screenRoot.append(layer);
    }

    /* ---- Atajos ---- */
    const stage = document.getElementById('stage');
    const stageOnScreen = () => { const r = stage?.getBoundingClientRect(); return r && r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5; };
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && stageOnScreen()) { e.preventDefault(); openSpotlight(); }
      if (e.key === 'Escape' && spot) spot.close();
    });

    /* ---- Código Konami: vuelta rápida por la pantalla ---- */
    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let kpos = 0;
    document.addEventListener('keydown', (e) => {
      kpos = (e.key === KONAMI[kpos] || e.key.toLowerCase() === KONAMI[kpos]) ? kpos + 1 : (e.key === KONAMI[0] ? 1 : 0);
      if (kpos < KONAMI.length) return;
      kpos = 0;
      const bike = h('div', { class: 'gp-bike', 'aria-hidden': 'true', text: '🏍️' });
      screenRoot.append(bike);
      toast('Modo JuniorGP', 'Seis temporadas en el box se notan en los detalles', './assets/macos/apps/kpg.svg');
      setTimeout(() => bike.remove(), 2600);
    });

    /* ---- Dock: etiquetas al pasar el ratón, como en macOS ---- */
    const relabel = b => { const t = b.getAttribute('title'); if (t) { b.dataset.label = t; b.setAttribute('aria-label', t); b.removeAttribute('title'); } };
    const dockBtns = document.querySelectorAll('.dock-app-btn');
    dockBtns.forEach(relabel);
    // El cambio de idioma vuelve a poner el title traducido: lo pasamos a la etiqueta
    const mo = new MutationObserver(list => list.forEach(m => relabel(m.target)));
    dockBtns.forEach(b => mo.observe(b, { attributes: true, attributeFilter: ['title'] }));
  }

  // site.js define window.MacWM al arrancar: esperamos a que exista
  let tries = 0;
  (function boot() { if (window.MacWM && document.querySelector('.macos-menubar')) init(); else if (tries++ < 100) setTimeout(boot, 100); })();
})();
