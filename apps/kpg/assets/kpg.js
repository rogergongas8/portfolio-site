/* Horizon (≥990px) hace scroll dentro de .page-wrapper, no en la ventana.
   Estas utilidades devuelven el desplazamiento real sea cual sea el contenedor. */
window.kpgScroll = {
  el() {
    const pw = document.querySelector('.page-wrapper');
    return pw && pw.scrollHeight > pw.clientHeight + 1 && getComputedStyle(pw).overflowY !== 'visible' ? pw : document.scrollingElement;
  },
  y() { return this.el().scrollTop; },
  max() { const el = this.el(); return el.scrollHeight - el.clientHeight; },
  /* 'scroll' no burbujea: escuchar en captura recoge el de .page-wrapper y el de la ventana */
  on(fn) { document.addEventListener('scroll', fn, { capture: true, passive: true }); },
};

/* KPG · comportamiento de las secciones propias (kpg-*) */

/* Carrusel: flechas que avanzan una "página" y se desactivan en los extremos */
if (!customElements.get('kpg-carousel')) {
  class KpgCarousel extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('[data-kpg-track]');
      this.prev = this.querySelector('[data-kpg-prev]');
      this.next = this.querySelector('[data-kpg-next]');
      if (!this.track) return;
      this.onPrev = () => this.go(-1);
      this.onNext = () => this.go(1);
      this.update = () => {
        const max = this.track.scrollWidth - this.track.clientWidth - 2;
        if (this.prev) this.prev.disabled = this.track.scrollLeft <= 2;
        if (this.next) this.next.disabled = this.track.scrollLeft >= max;
      };
      this.prev?.addEventListener('click', this.onPrev);
      this.next?.addEventListener('click', this.onNext);
      this.track.addEventListener('scroll', this.update, { passive: true });
      this.resizeObserver = new ResizeObserver(this.update);
      this.resizeObserver.observe(this.track);
      this.update();
    }
    disconnectedCallback() {
      this.prev?.removeEventListener('click', this.onPrev);
      this.next?.removeEventListener('click', this.onNext);
      this.track?.removeEventListener('scroll', this.update);
      this.resizeObserver?.disconnect();
    }
    /* El panel visible (si hay pestañas) define qué pista se mueve */
    activeTrack() {
      const visible = [...this.querySelectorAll('[data-kpg-track]')].find((t) => t.offsetParent !== null);
      return visible || this.track;
    }
    go(dir) {
      const track = this.activeTrack();
      track.scrollBy({ left: dir * track.clientWidth * 0.9, behavior: 'smooth' });
    }
    retarget() {
      this.track?.removeEventListener('scroll', this.update);
      this.resizeObserver?.disconnect();
      this.track = this.activeTrack();
      this.track.addEventListener('scroll', this.update, { passive: true });
      this.resizeObserver.observe(this.track);
      this.update();
    }
  }
  customElements.define('kpg-carousel', KpgCarousel);
}

/* Pestañas accesibles (role=tablist) */
if (!customElements.get('kpg-tabs')) {
  class KpgTabs extends HTMLElement {
    connectedCallback() {
      this.tabs = [...this.querySelectorAll('[role="tab"]')];
      this.onClick = (e) => {
        const tab = e.target.closest('[role="tab"]');
        if (tab) this.select(tab);
      };
      this.onKey = (e) => {
        const i = this.tabs.indexOf(document.activeElement);
        if (i < 0) return;
        let n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % this.tabs.length;
        if (e.key === 'ArrowLeft') n = (i - 1 + this.tabs.length) % this.tabs.length;
        if (n === null) return;
        e.preventDefault();
        this.tabs[n].focus();
        this.select(this.tabs[n]);
      };
      this.addEventListener('click', this.onClick);
      this.addEventListener('keydown', this.onKey);
    }
    disconnectedCallback() {
      this.removeEventListener('click', this.onClick);
      this.removeEventListener('keydown', this.onKey);
    }
    select(tab) {
      this.tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        const panel = this.querySelector('#' + t.getAttribute('aria-controls'));
        if (panel) {
          panel.hidden = !on;
          if (on) {
            panel.querySelectorAll('.kpg-in').forEach((el) => {
              el.classList.remove('is-in');
              requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
            });
            const track = panel.querySelector('[data-kpg-track]');
            if (track) track.scrollLeft = 0;
          }
        }
      });
      this.querySelector('kpg-carousel')?.retarget();
    }
  }
  customElements.define('kpg-tabs', KpgTabs);
}

/* Aparición suave al entrar en pantalla: cualquier elemento con .kpg-in */
(() => {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px' }
  );
  /* Titulares grandes: se parten en palabras para que suban una a una.
     Solo los que contienen texto plano (sin otros elementos dentro). */
  const SPLIT = '.kpg-h2, .kpg-col__title, .kpg-page__title, .kpg-footer__news-title';
  const split = (root) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelectorAll(SPLIT).forEach((el) => {
      if (el.classList.contains('kpg-split') || el.children.length) return;
      const words = el.textContent.trim().split(/\s+/);
      el.setAttribute('aria-label', el.textContent.trim());
      el.innerHTML = words
        .map((w, i) => `<span class="kpg-w" aria-hidden="true"><span style="--w:${i}">${w.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])}</span></span>`)
        .join(' ');
      el.classList.add('kpg-split', 'kpg-in');
    });
  };
  const scan = (root = document) => {
    split(root);
    /* tarjetas de Horizon (búsqueda, carrito, 404): mismo fundido de entrada que las nuestras */
    root.querySelectorAll('product-card:not(.kpg-in)').forEach((el, i) => {
      el.classList.add('kpg-in');
      el.style.setProperty('--i', i % 4);
    });
    root.querySelectorAll('.kpg-in:not(.is-in)').forEach((el) => io.observe(el));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => scan());
  else scan();
  /* Editor de temas y cambios de contenido sin recargar: volver a escanear */
  document.addEventListener('shopify:section:load', (e) => scan(e.target));
  document.addEventListener('kpg:swap', (e) => scan(e.target));
})();

/* Formularios que se envían solos al cambiar un <select> (p. ej. "Ordenar por") */
document.addEventListener('change', (e) => {
  const select = e.target;
  if (!(select instanceof HTMLSelectElement)) return;
  const form = select.closest('form[data-kpg-autosubmit]');
  if (form) form.requestSubmit ? form.requestSubmit() : form.submit();
});

/* Foto que "vuela" de la tarjeta a la página de producto (View Transitions de Horizon).
   Horizon lee estos atributos en 'pageswap' (assets/view-transitions.js). */
document.addEventListener('click', (e) => {
  const link = e.target.closest('.kpg-card__link[href*="/products/"]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  const card = link.closest('.kpg-card');
  const media = card.querySelector('.kpg-card__media');
  if (!media) return;
  document.querySelectorAll('[data-view-transition-triggered]').forEach((el) => el.removeAttribute('data-view-transition-triggered'));
  media.setAttribute('data-view-transition-type', 'product-image-transition');
  media.setAttribute('data-view-transition-triggered', 'true');
});

/* Parallax suave en el banner de las colecciones */
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return; /* en táctil el parallax por JS va a tirones */
  const hero = document.querySelector('.kpg-col__hero');
  if (!hero) return;
  let ticking = false;
  const update = () => {
    const r = hero.getBoundingClientRect();
    if (r.bottom > 0) hero.style.setProperty('--kpg-parallax', `${Math.min(-r.top, r.height) * 0.3}px`);
    ticking = false;
  };
  window.kpgScroll.on(() => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  });
})();

/* Cabecera de cristal + barra de progreso de lectura */
(() => {
  const root = document.documentElement;
  const bar = document.createElement('div');
  bar.className = 'kpg-progress';
  bar.setAttribute('aria-hidden', 'true');
  let ticking = false;
  const update = () => {
    const y = window.kpgScroll.y();
    root.classList.toggle('kpg-scrolled', y > 40);
    const max = window.kpgScroll.max();
    bar.style.setProperty('--p', max > 0 ? Math.min(y / max, 1).toFixed(4) : 0);
    ticking = false;
  };
  const start = () => {
    document.body.appendChild(bar);
    update();
  };
  window.kpgScroll.on(() => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* Contadores que suben de 0 a su valor al aparecer (data-kpg-count) */
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const run = (el) => {
    const target = parseInt(el.dataset.kpgCount, 10);
    if (!target) return;
    const intro = document.documentElement.classList.contains('kpg-intro-on') ? 1300 : 0;
    const dur = 1400;
    el.textContent = '0';
    setTimeout(() => {
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, intro + 700);
  };
  const start = () => document.querySelectorAll('[data-kpg-count]').forEach(run);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* Añadir rápido desde la tarjeta (botón [data-kpg-quick-add]).
   Usa el mismo evento estándar que el formulario de producto de Horizon
   (CartLinesUpdateEvent de @shopify/events): así se actualiza el icono del
   carrito y se abre el cajón del carrito igual que al añadir desde la ficha. */
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-kpg-quick-add]');
  if (!btn || btn.dataset.state === 'loading') return;
  e.preventDefault();
  const variantId = btn.dataset.kpgQuickAdd;
  const routes = (window.Theme && window.Theme.routes) || {};
  const addUrl = routes.cart_add_url ? `${routes.cart_add_url}.js` : '/cart/add.js';
  const cartUrl = routes.cart_url ? `${routes.cart_url}.js` : '/cart.js';
  const sections = [...document.querySelectorAll('cart-items-component[data-section-id]')].map((el) => el.dataset.sectionId);
  btn.dataset.state = 'loading';

  let events = null;
  let deferred = null;
  try {
    events = await import('@shopify/events');
    deferred = events.CartLinesUpdateEvent.createPromise();
    btn.dispatchEvent(
      new events.CartLinesUpdateEvent({
        action: 'add',
        context: 'product',
        lines: [{ merchandiseId: variantId, quantity: 1 }],
        promise: deferred.promise,
      })
    );
  } catch (err) {
    events = null; /* sin eventos estándar: el añadido funciona igual, solo no se refresca el cajón */
  }

  try {
    const res = await fetch(addUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items: [{ id: Number(variantId), quantity: 1 }], sections: sections.join(',') }),
    });
    const data = await res.json();
    if (!res.ok || data.status) throw new Error(data.description || data.message || 'No se pudo añadir');
    const cart = await fetch(cartUrl, { headers: { Accept: 'application/json' } }).then((r) => r.json());
    if (events && deferred) {
      deferred.resolve({
        cart: events.CartLinesUpdateEvent.createCartFromAjaxResponse(cart),
        detail: {
          items: cart.items,
          source: 'kpg-quick-add',
          sourceId: 'kpg-quick-add',
          itemCount: 1,
          productId: btn.dataset.productId,
          sections: data.sections,
          didError: false,
        },
      });
    }
    btn.dataset.state = 'added';
    btn.setAttribute('aria-label', 'Añadido al carrito');
    setTimeout(() => {
      delete btn.dataset.state;
      btn.setAttribute('aria-label', 'Añadir al carrito');
    }, 1800);
  } catch (err) {
    if (deferred) deferred.reject(err);
    delete btn.dataset.state;
    console.warn('[kpg] Añadir rápido:', err);
    /* si falla, se lleva al cliente a la ficha del producto */
    const link = btn.closest('.kpg-card')?.querySelector('.kpg-card__link');
    if (link) window.location.href = link.href;
  }
});

/* Fotos: marca .is-loaded cuando terminan de cargar (o si fallan, para no dejarlas ocultas) */
(() => {
  const SEL = '.kpg-card__media img, .kpg-page__photo > img, .kpg-ba__img';
  const mark = (img) => img.classList.add('is-loaded');
  const check = (root = document) =>
    root.querySelectorAll(SEL).forEach((img) => {
      if (img.complete) mark(img);
    });
  document.addEventListener('load', (e) => { if (e.target.matches?.(SEL)) mark(e.target); }, true);
  document.addEventListener('error', (e) => { if (e.target.matches?.(SEL)) mark(e.target); }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => check());
  else check();
  document.addEventListener('shopify:section:load', (e) => check(e.target));
  document.addEventListener('kpg:swap', (e) => check(e.target));
  /* red de seguridad: pase lo que pase, a los 4 s todas visibles */
  setTimeout(() => document.querySelectorAll(SEL).forEach(mark), 4000);
})();

/* Panel del catálogo: se abre al pasar el ratón (o enfocar con teclado) el enlace
   del menú configurado. Solo en ordenador (en móvil el CSS lo oculta). */
if (!customElements.get('kpg-mega')) {
  class KpgMega extends HTMLElement {
    connectedCallback() {
      this.panel = this.querySelector('.kpg-mega');
      const trigger = this.dataset.trigger;
      this.link = trigger ? document.querySelector(`.menu-list__link[href="${CSS.escape(trigger)}"]`) : null;
      this.header = document.querySelector('#header-component');
      if (!this.panel || !this.link) return;
      this.ac = new AbortController();
      const opt = { signal: this.ac.signal };
      const desktop = () => window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 990px)').matches;

      this.ro = new ResizeObserver(() => this.shape());
      this.ro.observe(this.querySelector('.kpg-mega__panel'));
      this.link.setAttribute('aria-controls', 'kpg-mega');
      this.link.setAttribute('aria-expanded', 'false');

      const open = () => {
        if (!desktop()) return;
        clearTimeout(this.t);
        clearTimeout(this.tc);
        if (this.classList.contains('is-open')) return;
        this.place();
        this.header?.classList.add('kpg-mega-active');
        this.link.classList.add('is-kpg-mega-open');
        this.link.setAttribute('aria-expanded', 'true');
        /* un fotograma después, para que la gota y el panel partan de su estado cerrado */
        requestAnimationFrame(() => this.classList.add('is-open'));
      };
      const close = (now) => {
        clearTimeout(this.t);
        const run = () => {
          this.classList.remove('is-open');
          this.link.setAttribute('aria-expanded', 'false');
          /* la cabecera y la píldora siguen "activas" hasta que la forma se ha recogido del todo */
          clearTimeout(this.tc);
          this.tc = setTimeout(() => {
            this.header?.classList.remove('kpg-mega-active');
            this.link.classList.remove('is-kpg-mega-open');
          }, 640);
        };
        if (now) run();
        else this.t = setTimeout(run, 200);
      };
      this.close = close;

      this.link.addEventListener('pointerenter', open, opt);
      this.link.addEventListener('pointerleave', () => close(), opt);
      this.panel.addEventListener('pointerenter', () => { clearTimeout(this.t); }, opt);
      this.panel.addEventListener('pointerleave', () => close(), opt);
      this.link.addEventListener('focus', open, opt);
      this.link.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' && this.classList.contains('is-open')) {
          e.preventDefault();
          this.querySelector('.kpg-mega__link')?.focus();
        }
      }, opt);
      this.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { close(true); this.link.focus(); }
      }, opt);
      document.addEventListener('focusin', (e) => {
        if (!this.classList.contains('is-open')) return;
        if (e.target === this.link || this.contains(e.target)) return;
        close(true);
      }, opt);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.classList.contains('is-open')) close(true);
      }, opt);
      window.kpgScroll?.on(() => { if (this.classList.contains('is-open')) close(true); });
      window.addEventListener('resize', () => close(true), opt);

      /* foto de la marca bajo el ratón / foco */
      const show = (i) => {
        this.querySelectorAll('[data-kpg-mega-index]').forEach((a) => a.classList.toggle('is-active', a.dataset.kpgMegaIndex === i));
        this.querySelectorAll('[data-kpg-mega-slide]').forEach((f) => f.classList.toggle('is-active', f.dataset.kpgMegaSlide === i));
      };
      this.querySelectorAll('[data-kpg-mega-index]').forEach((a) => {
        a.addEventListener('pointerenter', () => show(a.dataset.kpgMegaIndex), opt);
        a.addEventListener('focus', () => show(a.dataset.kpgMegaIndex), opt);
      });
    }
    disconnectedCallback() {
      this.ac?.abort();
      clearTimeout(this.t);
      clearTimeout(this.tc);
      this.ro?.disconnect();
    }
    /* coloca la caja bajo la cabecera, alineada con el enlace, y calcula el contorno único */
    place() {
      const hb = this.header?.getBoundingClientRect().bottom ?? 80;
      this.panel.style.setProperty('--kpg-mega-top', `${Math.max(0, Math.round(hb))}px`);
      const shadow = this.panel.querySelector('.kpg-mega__shadow');
      const gutter = parseFloat(getComputedStyle(this.panel).paddingLeft) || 0;
      const maxLeft = Math.max(0, this.panel.clientWidth - gutter * 2 - shadow.offsetWidth);
      const pill = this.link.querySelector('.menu-list__link-title') || this.link;
      const pr = pill.getBoundingClientRect();
      const left = Math.min(Math.max(0, pr.left - 20 - gutter), maxLeft);
      shadow.style.marginLeft = `${left}px`;
      this.panel.style.setProperty('--kpg-mega-left', `${left}px`);
      /* centro del cuello, medido desde el borde izquierdo de la caja */
      this.cx = pr.left + pr.width / 2 - (gutter + left);
      this.shape();
    }
    /* Contorno único: cuello fino + caja con esquinas redondeadas, unidos por curvas de enlace
       (cóncavas) del mismo tipo que las esquinas, para que no se vea ningún corte ni ángulo recto. */
    shape() {
      const body = this.querySelector('.kpg-mega__panel');
      if (!body || this.cx == null) return;
      const W = body.offsetWidth;
      const H = body.offsetHeight;
      if (!W || !H) return;
      const NECK = parseFloat(getComputedStyle(this.panel).getPropertyValue('--kpg-neck')) || 30;
      const R = parseFloat(getComputedStyle(body).getPropertyValue('--kpg-radius-band')) || 28;
      const NW = 46; /* ancho del cuello (parte más fina) */
      const F = 14; /* radio de las curvas de enlace */
      const half = NW / 2;
      const min = R + F + half + 6;
      const cx = Math.min(Math.max(this.cx, min), W - min);
      const x1 = cx - half;
      const x2 = cx + half;
      const d = [
        `M${x1 - F} 0`, `H${x2 + F}`,
        `A${F} ${F} 0 0 0 ${x2} ${F}`, `V${NECK - F}`, `A${F} ${F} 0 0 0 ${x2 + F} ${NECK}`,
        `H${W - R}`, `A${R} ${R} 0 0 1 ${W} ${NECK + R}`,
        `V${H - R}`, `A${R} ${R} 0 0 1 ${W - R} ${H}`,
        `H${R}`, `A${R} ${R} 0 0 1 0 ${H - R}`,
        `V${NECK + R}`, `A${R} ${R} 0 0 1 ${R} ${NECK}`,
        `H${x1 - F}`, `A${F} ${F} 0 0 0 ${x1} ${NECK - F}`, `V${F}`, `A${F} ${F} 0 0 0 ${x1 - F} 0`,
        'Z',
      ].join(' ');
      body.style.clipPath = `path('${d}')`;
      this.panel.style.setProperty('--kpg-drop-x', `${Math.round(cx)}px`);
    }
  }
  customElements.define('kpg-mega', KpgMega);
}

/* Catálogo: cambiar de marca, ordenar o paginar SIN recargar la página.
   Antes cada clic recargaba todo y la vista saltaba al principio mientras el contenido se
   movía ("tembleque"). Ahora solo se cambia el listado, en el mismo sitio, con un fundido. */
(() => {
  if (!document.querySelector('.kpg-col')) return;
  const LINKS = '.kpg-col__pills a, .kpg-col__pages a';
  let ctl;
  const fade = (on) => document.querySelector('.kpg-col__body')?.classList.toggle('is-swapping', on);
  const go = async (url, push) => {
    ctl?.abort();
    ctl = new AbortController();
    const mine = ctl;
    fade(true);
    try {
      const [res] = await Promise.all([fetch(url, { signal: mine.signal, headers: { Accept: 'text/html' } }), new Promise((r) => setTimeout(r, 170))]);
      if (!res.ok) throw new Error(String(res.status));
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const nextBody = doc.querySelector('.kpg-col__body');
      const nextHead = doc.querySelector('.kpg-col__head');
      const body = document.querySelector('.kpg-col__body');
      const head = document.querySelector('.kpg-col__head');
      if (!nextBody || !nextHead || !body || !head) throw new Error('no-col');
      head.innerHTML = nextHead.innerHTML;
      body.innerHTML = nextBody.innerHTML;
      document.title = doc.title;
      if (push) history.pushState({ kpgCol: true }, '', url);
      fade(false);
      body.dispatchEvent(new CustomEvent('kpg:swap', { bubbles: true }));
      head.dispatchEvent(new CustomEvent('kpg:swap', { bubbles: true }));
    } catch (err) {
      if (err.name === 'AbortError') return;
      window.location.href = url; /* si algo falla, navegación normal */
    }
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest(LINKS);
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const u = new URL(a.href, window.location.href);
    if (u.origin !== window.location.origin || !u.pathname.startsWith('/apps/kpg/collections/')) return;
    e.preventDefault();
    /* respuesta inmediata: la píldora pulsada pasa a "seleccionada" */
    const row = a.closest('.kpg-col__pills');
    if (row) {
      row.querySelectorAll('[aria-selected]').forEach((x) => { x.removeAttribute('aria-selected'); x.removeAttribute('aria-current'); });
      a.setAttribute('aria-selected', 'true');
      a.setAttribute('aria-current', 'page');
    }
    go(u.href, true);
  });
  /* "Ordenar por": capturamos el cambio antes que el envío automático de formularios */
  document.addEventListener('change', (e) => {
    const sel = e.target;
    if (!(sel instanceof HTMLSelectElement) || !sel.closest('.kpg-col__sort')) return;
    e.stopImmediatePropagation();
    const u = new URL(window.location.href);
    u.searchParams.set('sort_by', sel.value);
    u.searchParams.delete('page');
    go(u.href, true);
  }, true);
  window.addEventListener('popstate', () => { if (document.querySelector('.kpg-col')) go(window.location.href, false); });
})();

  if (!customElements.get('kpg-hero')) {
    class KpgHero extends HTMLElement {
      connectedCallback() {
        if (!this.hasAttribute('data-parallax')) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        /* parallax solo con ratón: en táctil el JS de scroll va a tirones y la imagen "salta" */
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        this.onScroll = () => {
          if (this.ticking) return;
          this.ticking = true;
          requestAnimationFrame(() => {
            const rect = this.getBoundingClientRect();
            if (rect.bottom > 0) {
              this.style.setProperty('--kpg-parallax', `${Math.min(-rect.top, rect.height) * 0.3}px`);
            }
            this.ticking = false;
          });
        };
        document.addEventListener('scroll', this.onScroll, { capture: true, passive: true });
        this.onScroll();
      }
      disconnectedCallback() {
        if (this.onScroll) document.removeEventListener('scroll', this.onScroll, { capture: true });
      }
    }
    customElements.define('kpg-hero', KpgHero);
  }


  if (!customElements.get('kpg-compare')) {
    class KpgCompare extends HTMLElement {
      connectedCallback() {
        this.range = this.querySelector('.kpg-ba__range');
        if (!this.range) return;
        this.onInput = () => this.set(parseFloat(this.range.value));
        this.onDown = () => this.classList.add('is-dragging');
        this.onUp = () => this.classList.remove('is-dragging');
        this.range.addEventListener('input', this.onInput);
        this.range.addEventListener('pointerdown', this.onDown);
        window.addEventListener('pointerup', this.onUp);
        this.set(parseFloat(this.dataset.start || 50));

        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          this.io = new IntersectionObserver(
            (entries) => {
              if (entries[0].isIntersecting) {
                this.io.disconnect();
                this.hint();
              }
            },
            { threshold: 0.6 }
          );
          this.io.observe(this);
        }
      }
      disconnectedCallback() {
        this.range?.removeEventListener('input', this.onInput);
        this.range?.removeEventListener('pointerdown', this.onDown);
        window.removeEventListener('pointerup', this.onUp);
        this.io?.disconnect();
        cancelAnimationFrame(this.raf);
      }
      set(v) {
        this.style.setProperty('--pos', v + '%');
        this.range.value = v;
        this.dataset.side = v < 12 ? 'after' : v > 88 ? 'before' : '';
      }
      /* barrido inicial: start -> start-18 -> start+12 -> start */
      hint() {
        const s = parseFloat(this.dataset.start || 50);
        const keys = [s, s - 18, s + 12, s];
        const dur = 1600;
        const t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        let stopped = false;
        const stop = () => (stopped = true);
        this.range.addEventListener('pointerdown', stop, { once: true });
        const step = (now) => {
          if (stopped) return;
          const p = Math.min((now - t0) / dur, 1);
          const seg = Math.min(Math.floor(p * 3), 2);
          const local = ease(p * 3 - seg);
          this.set(keys[seg] + (keys[seg + 1] - keys[seg]) * local);
          if (p < 1) this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
      }
    }
    customElements.define('kpg-compare', KpgCompare);
  }
