/* Apps nativas dentro del MacBook: Safari, Chrome, Notas, Terminal, Finder y Mail.
   Cada app registra { menu, bar, build(el, ctx) }. ctx = { open(key), projects, order }.
   Todo el texto que escribe el usuario se inserta con textContent, nunca con innerHTML. */
(function () {
  'use strict';
  const EMAIL = 'roger.gonzalbo8@gmail.com';
  const LINKEDIN = 'https://www.linkedin.com/in/rogergongas8';
  const CVS = [
    ['Roger_Gonzalbo_CV_es_Design.pdf', 'CV Diseño (ES)'],
    ['Roger_Gonzalbo_CV_en_Design.pdf', 'Design CV (EN)'],
    ['Roger_Gonzalbo_CV_es_ATS.pdf', 'CV ATS (ES)'],
    ['Roger_Gonzalbo_CV_en_ATS.pdf', 'CV ATS (EN)']
  ];
  const LIVE = {
    aisearch:   { url: './apps/buscador-ia/index.html', host: 'rumbo.local/buscador', frame: true },
    agentworld: { url: './apps/agentworld/index.html', host: 'agentworld.app', frame: true },
    bcnmap:     { url: 'https://bcnmap.vercel.app', host: 'bcnmap.vercel.app', frame: true },
    signcraft:  { url: 'https://signcraft-mu.vercel.app', host: 'signcraft-mu.vercel.app', frame: true },
    miaustico:  { url: 'https://www.miaustico.com', host: 'miaustico.com', frame: false, scroll: './assets/projects/mia_full.webp' },
    kpg:        { url: 'https://kpgraceparts.es', host: 'kpgraceparts.es', frame: false, scroll: './assets/projects/kpg_full.webp' },
    casete:     { url: './casete/index.html', host: 'casete.app', frame: true }
  };

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => { if (c != null) e.append(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  }
  const icon = (name, alt) => h('img', { src: `./assets/macos/${name}.webp`, alt: alt || '', width: 22, height: 22, draggable: 'false' });

  /* ---------- Safari y Chrome ---------- */
  function browser(kind) {
    return {
      menu: kind === 'safari' ? 'Safari' : 'Chrome',
      bar: kind === 'safari' ? 'Safari' : 'Google Chrome',
      build(el, ctx) {
        const keys = ctx.order;
        let cur = (ctx.start && keys.includes(ctx.start)) ? ctx.start : keys[0];
        let mode = (ctx.start && LIVE[cur] && (LIVE[cur].frame || LIVE[cur].scroll)) ? 'live' : 'video';
        const hist = [], fwd = [];
        const root = h('div', { class: `br br-${kind}` });
        const tabs = h('div', { class: 'br-tabs', role: 'tablist' });
        const input = h('input', { class: 'br-input', spellcheck: 'false', 'aria-label': 'Dirección' });
        const btnVideo = h('button', { type: 'button', class: 'on', text: 'Grabación' });
        const btnLive = h('button', { type: 'button', text: 'En vivo' });
        const view = h('div', { class: 'br-view' });
        const back = h('button', { type: 'button', class: 'br-nb', 'aria-label': 'Atrás', text: '‹' });
        const next = h('button', { type: 'button', class: 'br-nb', 'aria-label': 'Adelante', text: '›' });
        const reload = h('button', { type: 'button', class: 'br-nb', 'aria-label': 'Recargar', text: '↻' });
        const bar = h('div', { class: 'br-bar' },
          h('div', { class: 'br-nav' }, back, next, reload),
          h('label', { class: 'br-url' }, h('span', { class: 'br-lock', 'aria-hidden': 'true' }), input),
          h('div', { class: 'br-mode', role: 'group', 'aria-label': 'Modo' }, btnVideo, btnLive));
        if (kind === 'chrome') root.append(tabs, bar, view); else root.append(bar, tabs, view);
        el.append(root);

        const label = k => ctx.projects[k]?.menu || k;
        function renderTabs() {
          tabs.textContent = '';
          keys.forEach(k => tabs.append(h('button', {
            type: 'button', role: 'tab', class: 'br-tab' + (k === cur ? ' on' : ''), 'aria-selected': k === cur ? 'true' : 'false',
            onclick: () => go(k, 'video')
          }, h('span', { class: 'br-fav' }), h('span', { text: label(k) }))));
        }
        function showCard(title, text, href) {
          view.textContent = '';
          view.append(h('div', { class: 'br-card' }, h('h3', { text: title }), h('p', { text }),
            href ? h('a', { href, target: '_blank', rel: 'noopener noreferrer', class: 'br-open', text: 'Abrir en una pestaña nueva ↗' }) : null));
        }
        function render() {
          const p = ctx.projects[cur], live = LIVE[cur];
          input.value = live ? live.host : cur;
          btnVideo.classList.toggle('on', mode === 'video'); btnLive.classList.toggle('on', mode === 'live');
          back.disabled = !hist.length; next.disabled = !fwd.length;
          renderTabs();
          view.textContent = '';
          if (mode === 'live' && live) {
            if (live.scroll) {
              view.append(h('div', { class: 'br-scroll' }, h('img', { src: live.scroll, alt: p.menu })),
                h('a', { class: 'br-float', href: live.url, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir ↗' }));
            } else if (live.frame) {
              view.append(h('iframe', { src: live.url, title: p.menu, referrerpolicy: 'no-referrer', loading: 'eager' }),
                h('a', { class: 'br-float', href: live.url, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir ↗' }));
            } else {
              showCard('Esta web no se puede ver dentro de otra página', `${live.host} bloquea la incrustación por seguridad (X-Frame-Options). Puedes verla en una pestaña nueva o ver la grabación.`, live.url);
            }
          } else {
            view.append(h('video', { src: p.video, poster: p.poster, muted: true, loop: true, autoplay: true, playsinline: true, 'aria-label': p.menu }),
              h('div', { class: 'mac-caption' }, h('strong', { text: p.menu }), h('span', { text: p.tag })));
            view.querySelector('video').muted = true;
            view.querySelector('video').play().catch(() => {});
          }
        }
        function go(k, m, silent) {
          if (!silent) { hist.push([cur, mode]); fwd.length = 0; }
          cur = k; mode = m; render();
        }
        back.addEventListener('click', () => { if (!hist.length) return; fwd.push([cur, mode]); [cur, mode] = hist.pop(); render(); });
        next.addEventListener('click', () => { if (!fwd.length) return; hist.push([cur, mode]); [cur, mode] = fwd.pop(); render(); });
        reload.addEventListener('click', render);
        btnVideo.addEventListener('click', () => go(cur, 'video'));
        btnLive.addEventListener('click', () => go(cur, 'live'));
        input.addEventListener('keydown', e => {
          if (e.key !== 'Enter') return;
          const q = input.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
          const hit = keys.find(k => q.includes(LIVE[k].host.replace(/^www\./, '')) || q === k || q === label(k).toLowerCase());
          if (hit) go(hit, LIVE[hit].frame ? 'live' : 'video');
          else {
            view.textContent = '';
            const url = /^[\w.-]+\.[a-z]{2,}/i.test(q) ? 'https://' + q : 'https://www.google.com/search?q=' + encodeURIComponent(q);
            showCard('Solo puedo abrir mis proyectos aquí dentro', 'Internet entero no se puede incrustar en una página. Prueba con bcnmap.vercel.app o signcraft-mu.vercel.app, o ábrelo fuera.', url);
          }
        });
        input.addEventListener('focus', () => input.select());
        render();
      }
    };
  }

  /* ---------- Notas ---------- */
  const NOTE_KEY = 'portfolio-notes-v1';
  const DEFAULT_NOTES = [
    { id: 'n1', text: 'Sobre mí\nRoger Gonzalbo, ingeniero de software en Barcelona. Trabajo en Quadis con Laravel, PHP y Vue, y fuera de la jornada construyo agentes de IA y apps nativas para macOS.\n\nAntes de programar fui mecánico de competición seis temporadas en el Mundial JuniorGP: de ahí viene mi obsesión por los detalles que nadie ve.' },
    { id: 'n2', text: 'Stack\nSwift 6 y SwiftUI, Laravel y PHP, Vue y Nuxt, React y Next.js, TypeScript, Python, Postgres, Docker y Vercel.\nIA: Claude, MCP, Ollama, Groq y OpenRouter.' },
    { id: 'n3', text: 'Proyectos\n• Buscador IA: frases reales a filtros de catálogo.\n• AgentWorld: sala de control de agentes CLI para macOS.\n• BcnMap: Barcelona en directo con asistente de movilidad.\n• SignCraft: propuestas web interactivas con firma.\n• Miaustico: app para practicar los pasados en español.\n• KPG Race Parts: tienda Shopify a medida.\n• Casete: HUD en el notch del MacBook.' },
    { id: 'n4', text: 'Contacto\n' + EMAIL + '\n' + LINKEDIN.replace('https://www.', '') + '\n\nEscribe aquí lo que quieras: esta nota se guarda en tu navegador.' }
  ];
  function loadNotes() { try { const v = JSON.parse(localStorage.getItem(NOTE_KEY)); if (Array.isArray(v) && v.length) return v; } catch (_) {} return DEFAULT_NOTES.map(n => ({ ...n })); }
  function saveNotes(n) { try { localStorage.setItem(NOTE_KEY, JSON.stringify(n)); } catch (_) {} }
  const notes = {
    menu: 'Notas', bar: 'Notas',
    build(el) {
      let list = loadNotes(), sel = list[0].id;
      const ul = h('div', { class: 'nt-list', role: 'listbox', 'aria-label': 'Notas' });
      const ta = h('textarea', { class: 'nt-text', 'aria-label': 'Contenido de la nota', spellcheck: 'false' });
      const title = t => (t.split('\n')[0] || 'Nueva nota').slice(0, 40);
      const preview = t => (t.split('\n').slice(1).join(' ').trim() || 'Sin texto adicional').slice(0, 56);
      function renderList() {
        ul.textContent = '';
        list.forEach(n => ul.append(h('button', { type: 'button', role: 'option', class: 'nt-item' + (n.id === sel ? ' on' : ''), 'aria-selected': n.id === sel ? 'true' : 'false', onclick: () => { sel = n.id; ta.value = n.text; renderList(); } },
          h('strong', { text: title(n.text) }), h('span', { text: preview(n.text) }))));
      }
      ta.addEventListener('input', () => { const n = list.find(x => x.id === sel); if (n) { n.text = ta.value; saveNotes(list); renderList(); } });
      const add = h('button', { type: 'button', class: 'nt-btn', 'aria-label': 'Nueva nota', text: '+', onclick: () => { const n = { id: 'n' + Date.now(), text: '' }; list.unshift(n); sel = n.id; ta.value = ''; renderList(); saveNotes(list); ta.focus(); } });
      const del = h('button', { type: 'button', class: 'nt-btn', 'aria-label': 'Borrar nota', text: '⌫', onclick: () => { if (list.length <= 1) { list[0].text = ''; ta.value = ''; } else { list = list.filter(x => x.id !== sel); sel = list[0].id; ta.value = list[0].text; } renderList(); saveNotes(list); } });
      ta.value = list[0].text; renderList();
      el.append(h('div', { class: 'nt' }, h('aside', {}, h('div', { class: 'nt-tools' }, add, del), ul), h('section', {}, ta)));
    }
  };

  /* ---------- Terminal ---------- */
  const terminal = {
    menu: 'Terminal', bar: 'roger — zsh — 80×24',
    build(el, ctx) {
      const out = h('div', { class: 'tm-out', 'aria-live': 'polite' });
      const input = h('input', { class: 'tm-input', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Comando' });
      const prompt = h('span', { class: 'tm-prompt', text: 'roger@macbook ~ % ' });
      const root = h('div', { class: 'tm', onclick: () => input.focus() }, out, h('div', { class: 'tm-line' }, prompt, input));
      el.append(root);
      const hist = []; let hi = 0;
      const line = (t, cls) => { out.append(h('div', { class: cls || '', text: t })); root.scrollTop = root.scrollHeight; };
      const link = (label, href) => { out.append(h('div', {}, h('a', { href, target: '_blank', rel: 'noopener noreferrer', text: label }))); };
      const names = ctx.order;
      const find = q => names.find(k => k === q || (ctx.projects[k].menu.toLowerCase().replace(/\s+/g, '') === q.replace(/\s+/g, '')));
      const cmds = {
        help: () => ['Comandos: help, whoami, about, stack, projects, open <proyecto>, contact, cv, ls, date, clear', 'Prueba: open bcnmap'].forEach(t => line(t)),
        whoami: () => line('roger — ingeniero de software, Barcelona'),
        about: () => ['Roger Gonzalbo. Laravel, Vue y LLMs en Quadis.', 'Fuera de horas: agentes de IA y utilidades nativas para macOS.', 'Seis temporadas de mecánico en el Mundial JuniorGP.'].forEach(t => line(t)),
        stack: () => ['Swift 6 · SwiftUI · Laravel · PHP · Vue · Nuxt · React · Next.js', 'TypeScript · Python · Postgres · Docker · Vercel', 'Claude · MCP · Ollama · Groq · OpenRouter'].forEach(t => line(t)),
        projects: () => names.forEach(k => line(`${k.padEnd(11)} ${ctx.projects[k].tag}`)),
        ls: () => line(names.join('  ')),
        date: () => line(new Date().toString()),
        clear: () => { out.textContent = ''; },
        contact: () => { line('Correo:'); link(EMAIL, 'mailto:' + EMAIL); line('LinkedIn:'); link(LINKEDIN, LINKEDIN); },
        cv: () => CVS.forEach(([f, n]) => link('↓ ' + n, './assets/cv/' + f)),
        open: a => { const k = find((a || '').toLowerCase()); if (k) { line('Abriendo ' + ctx.projects[k].menu + '…'); setTimeout(() => ctx.open(k), 350); } else line('open: no encuentro «' + (a || '') + '». Prueba: ' + names.join(', ')); },
        sudo: () => line('Buen intento. Aquí no hay permisos de administrador.')
      };
      line('Último acceso: hoy · escribe help para ver los comandos', 'tm-dim');
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          const raw = input.value.trim(); input.value = '';
          out.append(h('div', { class: 'tm-cmd', text: prompt.textContent + raw }));
          if (raw) { hist.push(raw); hi = hist.length; const [c, ...rest] = raw.split(/\s+/); (cmds[c] || (() => line(`zsh: command not found: ${c}`)))(rest.join(' ')); }
          root.scrollTop = root.scrollHeight;
        } else if (e.key === 'ArrowUp') { if (hi > 0) input.value = hist[--hi]; e.preventDefault(); }
        else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
        else if (e.key === 'Tab') { e.preventDefault(); const v = input.value; const m = v.match(/^open\s+(\S*)$/); if (m) { const k = names.find(n => n.startsWith(m[1].toLowerCase())); if (k) input.value = 'open ' + k; } else { const c = Object.keys(cmds).find(n => n.startsWith(v)); if (c) input.value = c; } }
      });
      setTimeout(() => input.focus(), 120);
    }
  };

  /* ---------- Finder ---------- */
  const finder = {
    menu: 'Finder', bar: 'Finder',
    build(el, ctx) {
      let place = 'Proyectos';
      const side = h('div', { class: 'fd-side' }), grid = h('div', { class: 'fd-grid' });
      function render() {
        side.textContent = ''; grid.textContent = '';
        ['Proyectos', 'Documentos'].forEach(p => side.append(h('button', { type: 'button', class: p === place ? 'on' : '', onclick: () => { place = p; render(); }, text: p })));
        if (place === 'Proyectos') {
          ctx.order.forEach(k => { const p = ctx.projects[k]; grid.append(h('button', { type: 'button', class: 'fd-item', onclick: () => ctx.open(k) }, h('img', { src: p.poster, alt: '', loading: 'lazy' }), h('span', { text: p.menu }))); });
        } else {
          CVS.forEach(([f, n]) => grid.append(h('a', { class: 'fd-item fd-file', href: './assets/cv/' + f, download: true }, h('span', { class: 'fd-doc', text: 'PDF' }), h('span', { text: n }))));
          grid.append(h('a', { class: 'fd-item fd-file', href: LINKEDIN, target: '_blank', rel: 'noopener noreferrer' }, h('span', { class: 'fd-doc', text: 'in' }), h('span', { text: 'LinkedIn' })));
        }
      }
      render();
      el.append(h('div', { class: 'fd' }, side, grid));
    }
  };

  /* ---------- Mail ---------- */
  const mail = {
    menu: 'Mail', bar: 'Nuevo mensaje',
    build(el) {
      const subj = h('input', { class: 'ml-in', value: 'Hola Roger', 'aria-label': 'Asunto' });
      const body = h('textarea', { class: 'ml-body', 'aria-label': 'Mensaje', placeholder: 'Cuéntame qué necesitas…' });
      const send = h('button', { type: 'button', class: 'ml-send', text: 'Enviar', onclick: () => { location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subj.value) + '&body=' + encodeURIComponent(body.value); } });
      el.append(h('div', { class: 'ml' },
        h('div', { class: 'ml-row' }, h('label', { text: 'Para:' }), h('span', { class: 'ml-to', text: EMAIL })),
        h('div', { class: 'ml-row' }, h('label', { text: 'Asunto:' }), subj), body,
        h('div', { class: 'ml-foot' }, h('small', { text: 'Se abrirá tu app de correo con el mensaje listo.' }), send)));
    }
  };

  window.MacNative = { safari: browser('safari'), chrome: browser('chrome'), notes, terminal, finder, mail };
})();
