/*!
 * Buscador IA: búsqueda de vehículos en lenguaje natural.
 *
 * Uso con etiqueta:
 *   <div id="buscador-ia"></div>
 *   <script src="/vendor/buscador-ia/buscador-ia.js" defer
 *           data-site="quadis" data-target="#buscador-ia"
 *           data-endpoint="/api/buscador-ia/search" data-accent="#F5A400"></script>
 *
 * Hereda la tipografía de la página; se puede forzar con la variable CSS --buscador-ia-font.
 *
 * Uso desde Vue u otro framework:
 *   window.BuscadorIA.mount(elemento, { site: 'quadis', endpoint: '/api/buscador-ia/search' })
 *
 * Emite el evento "buscador-ia:result" en el elemento y, si existe, empuja
 * "buscador_ia_search" / "buscador_ia_click" a window.dataLayer (GTM).
 */
(function () {
  'use strict';

  var DEFAULT_EXAMPLES = [
    'Un SUV híbrido para la familia, menos de 400 € al mes',
    'Mi primer coche, automático y que pueda entrar en Barcelona',
    'Algo para ir a esquiar con dos niños y el perro',
    'Un eléctrico con mucha autonomía para viajar',
    'Un deportivo descapotable, me da igual el precio',
  ];

  var STYLES = `
    :host { --accent: #F5A400; --ink: #000000; --muted: #5c5c5c; --line: rgba(0,0,0,.12);
            --surface: #ffffff; --soft: #f0f0f0; --radius: 38px; --pill: 999px;
            all: initial; display: block; font-family: var(--buscador-ia-font, inherit); color: var(--ink); }
    * { box-sizing: border-box; }
    .wrap { position: relative; width: 100%; }

    form { position: relative; display: flex; align-items: center; gap: 10px; padding: 7px 7px 7px 22px;
           background: var(--surface); border-radius: var(--pill); isolation: isolate;
           box-shadow: 0 23px 33px -18px rgba(0,0,0,.45); }
    form::before { content: ""; position: absolute; inset: -2px; border-radius: var(--pill); z-index: -1;
           background: conic-gradient(from var(--angle, 0deg), transparent 0 55%, var(--accent) 80%, var(--ink) 92%, transparent 100%);
           opacity: 0; transition: opacity .4s ease; animation: spin 2.6s linear infinite; }
    form:focus-within::before, form.busy::before { opacity: 1; }
    form::after { content: ""; position: absolute; inset: 0; border-radius: var(--pill); background: var(--surface); z-index: -1; }
    @property --angle { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
    @keyframes spin { to { --angle: 360deg; } }

    .spark { flex: none; width: 22px; height: 22px; color: var(--accent); }
    form.busy .spark { animation: pulse 1s ease-in-out infinite; }
    @keyframes pulse { 50% { transform: scale(.8) rotate(20deg); opacity: .6; } }

    .field { position: relative; flex: 1; min-width: 0; }
    input { width: 100%; border: 0; outline: 0; background: transparent; font: inherit; font-size: 17px;
            color: var(--ink); padding: 14px 0; }
    .ghost { position: absolute; inset: 0; display: flex; align-items: center; pointer-events: none;
             color: var(--muted); font-size: 17px; white-space: nowrap; overflow: hidden; }
    .ghost .caret { display: inline-block; width: 2px; height: 1.1em; margin-left: 2px; background: var(--accent);
                    animation: blink 1s steps(1) infinite; }
    @keyframes blink { 50% { opacity: 0; } }
    input:not(:placeholder-shown) + .ghost, input:focus + .ghost { opacity: 0; }

    button.go { flex: none; display: inline-flex; align-items: center; gap: 8px; border: 0; cursor: pointer;
                font: inherit; font-weight: 600; font-size: 17px; color: #fff; background: var(--ink);
                height: 50px; padding: 0 24px; border-radius: var(--pill); box-shadow: 0 4px 10px rgba(0,0,0,.2);
                transition: transform .2s cubic-bezier(.2,.8,.2,1), background-color .25s, color .25s; }
    button.go:hover { transform: translateY(-1px); background: var(--accent); color: var(--ink); }
    button.go:active { transform: translateY(1px) scale(.98); }
    button.go:disabled { cursor: progress; opacity: .85; }
    button.go svg { width: 18px; height: 18px; transition: transform .25s cubic-bezier(.2,.8,.2,1); }
    button.go:hover svg { transform: translateX(3px); }

    .panel { overflow: hidden; display: grid; grid-template-rows: 0fr; transition: grid-template-rows .5s cubic-bezier(.2,.8,.2,1); }
    .panel.open { grid-template-rows: 1fr; }
    .panel > div { min-height: 0; }
    .card { position: relative; overflow: hidden; margin-top: 14px; padding: 28px 32px 30px; background: var(--surface);
            border-radius: var(--radius); box-shadow: 0 23px 33px -14px rgba(0,0,0,.45); }
    .card::before { content: ""; position: absolute; top: 0; left: 40px; width: 96px; height: 8px; background: var(--accent);
            clip-path: polygon(0 0, 100% 0, 88% 100%, 0 100%); transform-origin: left; animation: slash .6s cubic-bezier(.2,.8,.2,1) both; }
    @keyframes slash { from { transform: scaleX(0); } }

    .thinking { display: flex; flex-direction: column; gap: 10px; }
    .bar { height: 12px; border-radius: 6px; background: linear-gradient(90deg, var(--soft) 0%, #e2e2e2 40%, var(--soft) 80%);
           background-size: 200% 100%; animation: shimmer 1.2s linear infinite; }
    .bar:nth-child(2) { width: 70%; } .bar:nth-child(3) { width: 45%; }
    @keyframes shimmer { to { background-position: -200% 0; } }

    .summary { margin: 0 0 16px; font-size: 22px; line-height: 1.3; font-weight: 600; letter-spacing: -.01em; }
    .summary span { display: inline-block; opacity: 0; transform: translateY(6px); filter: blur(4px);
                    animation: word .5s cubic-bezier(.2,.8,.2,1) forwards; }
    @keyframes word { to { opacity: 1; transform: none; filter: none; } }

    .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 14px; padding: 0; list-style: none; }
    .chip { display: inline-flex; gap: 6px; align-items: baseline; padding: 8px 14px; border-radius: var(--pill);
            background: var(--soft); font-size: 14px; opacity: 0; transform: scale(.8);
            animation: pop .45s cubic-bezier(.34,1.56,.64,1) forwards; }
    .chip::before { content: ""; flex: none; align-self: center; width: 9px; height: 12px; background: var(--accent);
            clip-path: polygon(45% 0, 100% 0, 55% 100%, 0 100%); }
    .chip b { font-weight: 600; } .chip small { color: var(--muted); font-size: 12px; }
    @keyframes pop { to { opacity: 1; transform: none; } }

    .note { margin: 0 0 10px; font-size: 14px; color: var(--muted); line-height: 1.45; }
    .note strong { color: var(--ink); }

    .actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 16px; }
    a.cta { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; text-decoration: none; font-weight: 600; font-size: 17px;
            color: var(--ink); background: var(--accent); height: 50px; padding: 0 26px; border-radius: var(--pill);
            box-shadow: 0 4px 10px rgba(0,0,0,.2); transition: transform .2s cubic-bezier(.2,.8,.2,1), gap .2s, background-color .25s, color .25s; }
    a.cta:hover { transform: translateY(-1px); gap: 12px; background: var(--ink); color: #fff; }
    a.cta svg { width: 18px; height: 18px; flex: none; }
    .count { font-size: 14px; color: var(--muted); }
    .error { color: var(--ink); font-size: 15px; }
    .error a { color: var(--ink); font-weight: 600; text-decoration-color: var(--accent); text-decoration-thickness: 3px; }

    @media (max-width: 560px) {
      form { padding-left: 16px; } input, .ghost { font-size: 16px; }
      button.go span { display: none; } button.go { width: 50px; padding: 0; justify-content: center; }
      .card { padding: 22px 20px 24px; border-radius: 28px; } .summary { font-size: 19px; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; }
    }
  `;

  var ICON_SPARK = '<svg class="spark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9zM19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z"/></svg>';
  var ICON_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'text') { node.textContent = attrs[key]; } else { node.setAttribute(key, attrs[key]); }
    });
    (children || []).forEach(function (child) { if (child) { node.appendChild(child); } });
    return node;
  }

  function track(event, data) {
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(Object.assign({ event: event }, data));
    }
  }

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function mount(host, options) {
    var given = {};
    Object.keys(options || {}).forEach(function (key) {
      if (options[key] !== undefined && options[key] !== null) { given[key] = options[key]; }
    });
    var opts = Object.assign({
      endpoint: '/api/buscador-ia/search',
      site: 'quadis',
      accent: null,
      examples: DEFAULT_EXAMPLES,
      cta: 'Ver coches',
    }, given);

    var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    var style = el('style');
    style.textContent = STYLES;
    root.appendChild(style);
    if (opts.accent) { host.style.setProperty('--accent', opts.accent); }

    var input = el('input', { type: 'text', placeholder: ' ', autocomplete: 'off', enterkeyhint: 'search',
      'aria-label': 'Describe el vehículo que buscas', maxlength: '300' });
    var ghostText = el('span');
    var ghost = el('div', { class: 'ghost', 'aria-hidden': 'true' }, [ghostText, el('span', { class: 'caret' })]);
    var button = el('button', { class: 'go', type: 'submit' });
    button.innerHTML = '<span>Buscar</span>' + ICON_ARROW;

    var form = el('form', { role: 'search' });
    form.innerHTML = ICON_SPARK;
    form.appendChild(el('div', { class: 'field' }, [input, ghost]));
    form.appendChild(button);

    var content = el('div');
    var panel = el('div', { class: 'panel', 'aria-live': 'polite' }, [content]);
    root.appendChild(el('div', { class: 'wrap' }, [form, panel]));

    startTypewriter(ghostText, opts.examples);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var query = input.value.trim();
      if (query.length < 3) { input.focus(); return; }
      search(query);
    });

    function show(card) {
      content.replaceChildren(card);
      panel.classList.add('open');
    }

    function search(query) {
      form.classList.add('busy');
      button.disabled = true;
      show(el('div', { class: 'card' }, [el('div', { class: 'thinking' }, [el('div', { class: 'bar' }), el('div', { class: 'bar' }), el('div', { class: 'bar' })])]));

      fetch(opts.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ site: opts.site, q: query }),
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) { return { ok: response.ok, status: response.status, body: body }; });
        })
        .then(function (res) {
          if (!res.ok) { throw res; }
          renderResult(res.body);
          track('buscador_ia_search', { buscador_ia_query: query, buscador_ia_filters: res.body.filters.length, buscador_ia_count: res.body.count });
          host.dispatchEvent(new CustomEvent('buscador-ia:result', { detail: Object.assign({ query: query }, res.body), bubbles: true, composed: true }));
        })
        .catch(function (res) {
          var body = (res && res.body) || {};
          var message = res && res.status === 429
            ? 'Has hecho muchas búsquedas seguidas. Espera un minuto y vuelve a probar.'
            : body.error || (body.errors ? 'Describe un poco más lo que buscas.' : 'No he podido completar la búsqueda.');
          var error = el('p', { class: 'error', text: message + ' ' });
          if (body.fallback_url) { error.appendChild(el('a', { href: body.fallback_url, text: 'Ir al buscador' })); }
          show(el('div', { class: 'card' }, [error]));
        })
        .finally(function () {
          form.classList.remove('busy');
          button.disabled = false;
        });
    }

    function renderResult(data) {
      var summary = el('p', { class: 'summary' });
      data.summary.split(/\s+/).forEach(function (word, index) {
        var span = el('span', { text: word });
        span.style.animationDelay = (index * 45) + 'ms';
        summary.appendChild(span);
        summary.appendChild(document.createTextNode(' '));
      });

      var chips = el('ul', { class: 'chips' });
      data.filters.forEach(function (filter, index) {
        var chip = el('li', { class: 'chip' }, [el('small', { text: filter.label }), el('b', { text: filter.value })]);
        chip.style.animationDelay = (250 + index * 70) + 'ms';
        chips.appendChild(chip);
      });

      var card = el('div', { class: 'card' }, [summary, data.filters.length ? chips : null]);

      if (data.relaxed.length) {
        var relaxedNote = el('p', { class: 'note' });
        relaxedNote.appendChild(el('strong', { text: 'Sin resultados con todo lo que pides. ' }));
        relaxedNote.appendChild(document.createTextNode('He quitado: ' + data.relaxed.map(function (f) { return f.label + ' (' + f.value + ')'; }).join(', ') + '.'));
        card.appendChild(relaxedNote);
      }

      if (data.unsupported.length) {
        card.appendChild(el('p', { class: 'note', text: 'Esto no lo puedo filtrar, pero un asesor te ayuda encantado: ' + data.unsupported.join('; ') + '.' }));
      }

      var label = data.count === null || data.count === undefined
        ? opts.cta
        : (data.count === 1 ? 'Ver el coche' : 'Ver los ' + data.count.toLocaleString('es-ES') + ' coches');
      var cta = el('a', { class: 'cta', href: data.url });
      cta.textContent = label;
      cta.insertAdjacentHTML('beforeend', ICON_ARROW);
      cta.addEventListener('click', function () { track('buscador_ia_click', { buscador_ia_url: data.url }); });

      card.appendChild(el('div', { class: 'actions' }, [cta]));
      show(card);
    }
  }

  function startTypewriter(target, examples) {
    if (reducedMotion()) { target.textContent = examples[0]; return; }
    var exampleIndex = 0;
    var charIndex = 0;
    var deleting = false;

    (function tick() {
      var text = examples[exampleIndex];
      charIndex += deleting ? -1 : 1;
      target.textContent = text.slice(0, charIndex);

      var delay = deleting ? 22 : 45 + Math.random() * 40;
      if (!deleting && charIndex === text.length) { deleting = true; delay = 2200; }
      if (deleting && charIndex === 0) { deleting = false; exampleIndex = (exampleIndex + 1) % examples.length; delay = 350; }
      setTimeout(tick, delay);
    })();
  }

  window.BuscadorIA = { mount: mount };

  var script = document.currentScript;
  if (script && script.dataset.site) {
    var boot = function () {
      var target = script.dataset.target ? document.querySelector(script.dataset.target) : null;
      if (!target) { target = document.createElement('div'); script.parentNode.insertBefore(target, script); }
      mount(target, {
        site: script.dataset.site,
        endpoint: script.dataset.endpoint || undefined,
        accent: script.dataset.accent || null,
        cta: script.dataset.cta || undefined,
      });
    };
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
  }
})();
