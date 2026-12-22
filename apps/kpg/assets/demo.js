/* Sustituye a los servicios de Shopify en esta copia: carrito en memoria de la pestaña, búsqueda y orden.
   No se cobra, no se envía ningún formulario y no se guarda ningún dato fuera de la pestaña. */
(() => {
  const P = [{"id":1000,"t":"Alerones Kawasaki zx6r 2008-2010","p":120,"u":"/apps/kpg/products/alerones-kawasaki-zx6r-2008-2010","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/12.png?v=1795429941&width=240"},{"id":1001,"t":"Tomas de aire Honda CBR 600 RR 2003-2004","p":60,"u":"/apps/kpg/products/tomas-de-aire-honda-cbr-600-rr-2003-2004","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/7.png?v=1794993977&width=240"},{"id":1002,"t":"Aleron Honda CBR 600 RR 2003-2004","p":140,"u":"/apps/kpg/products/aleron-honda-cbr-600-rr-2003-2004","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsAppImage2026-02-13at12.37.48.jpg?v=1794472722&width=240"},{"id":1003,"t":"Alerón Yamaha R7 2026","p":140,"u":"/apps/kpg/products/aleron-yamaha-r7-2026","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsAppImage2026-11-08at12.35.54.jpg?v=1794137998&width=240"},{"id":1004,"t":"Combo CBR 600 RR 2005-2006","p":200,"u":"/apps/kpg/products/combo-cbr-600-rr-2005-2006","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsApp_Image_2026-11-08_at_12.55.34.jpg?v=1794138989&width=240"},{"id":1005,"t":"Aleron Honda CBR 600 RR 2005-2006","p":140,"u":"/apps/kpg/products/aleron-honda-cbr-600-rr-2005-2006","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsApp_Image_2026-11-08_at_12.55.34_1.jpg?v=1794138988&width=240"},{"id":1006,"t":"Aleron Yamaha R1 2015-2019","p":140,"u":"/apps/kpg/products/aleron-yamaha-r1-2015-2019","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsAppImage2026-10-26at13.28.53.jpg?v=1793017750&width=240"},{"id":1007,"t":"Alerón Triumph Daytona 675 2006-2012","p":140,"u":"/apps/kpg/products/aleron-triumph-daytona-675-2006-2012","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/IMG-20251209-WA0020.jpg?v=1793017332&width=240"},{"id":1008,"t":"Alerón Suzuki GSXR 600-750 K8-K9","p":140,"u":"/apps/kpg/products/aleron-suzuki-gsxr-600-750-k8-k9","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsAppImage2026-10-26at13.10.38_1.jpg?v=1793016700&width=240"},{"id":1009,"t":"Tomas de aire Yamaha r6 2006-2007","p":100,"u":"/apps/kpg/products/tomas-de-aire-yamaha-r6-2006-2007","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsApp_Image_2026-11-08_at_20.30.45.jpg?v=1794213472&width=240"},{"id":1010,"t":"Alerones KTM Duke 790-890 2018-2024","p":70,"u":"/apps/kpg/products/alerones-ktm-duke-790-2018-2024","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsApp_Image_2026-02-12_at_11.21.10_2.jpg?v=1793088855&width=240"},{"id":1011,"t":"Tomas de aire Honda CBR 600 RR 2005-2025","p":100,"u":"/apps/kpg/products/tomas-de-aire-honda-cbr-600-rr-2005-2025","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsApp_Image_2026-11-18_at_11.39.49.jpg?v=1794998541&width=240"},{"id":1012,"t":"Alerón Yamaha r6 2006-2007","p":140,"u":"/apps/kpg/products/aleron-yamaha-r6-2006-2007","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/IMG-20251110-WA0025.jpg?v=1793014214&width=240"},{"id":1013,"t":"Alerón Kawasaki ZX10R 2008-2010","p":140,"u":"/apps/kpg/products/aleron-kawasaki-zx10r-2008-2010","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsAppImage2026-02-13at11.39.31_2.jpg?v=1793014054&width=240"},{"id":1014,"t":"Aleron Kawasaki ZX10R 2021-2025","p":140,"u":"/apps/kpg/products/aleron-kawasaki-zx10r-2021-2025","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsAppImage2026-07-07at18.22.15.jpg?v=1793013872&width=240"},{"id":1015,"t":"Aleron Honda CBR 1000 RR 2006-2007","p":140,"u":"/apps/kpg/products/aleron-honda-cbr-1000-rr-2006-2007","i":"https://cdn.shopify.com/s/files/1/1102/4570/8108/files/WhatsApp_Image_2026-10-14_at_13.40.49.jpg?v=1791994381&width=240"}], eur = (n) => n.toFixed(2).replace('.', ',') + ' €', $ = (s, r = document) => r.querySelector(s);
  const read = () => { try { return JSON.parse(sessionStorage.getItem('kpg-cart')) || {}; } catch { return {}; } };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const row = (p, q) => { const a = el('a', 'kd-line'); a.href = p.u; const i = el('img'); i.src = p.i; i.alt = ''; a.append(i, el('b', '', p.t), el('span', '', (q > 1 ? q + ' × ' : '') + eur(p.p))); return a; };
  const paint = () => {
    const c = read(), n = Object.values(c).reduce((a, b) => a + b, 0), box = $('[data-kd-lines]'), s = $('[data-kd-count]');
    s.hidden = !n; s.textContent = n; box.textContent = '';
    if (!n) return box.append(el('p', 'kd-note', 'Tu carrito está vacío.'));
    let sum = 0; for (const p of P) if (c[p.id]) { sum += p.p * c[p.id]; box.append(row(p, c[p.id])); }
    const t = el('div', 'kd-total'); t.append(el('span', '', 'Total'), el('span', '', eur(sum)));
    box.append(t, el('p', 'kd-note', 'Copia de demostración: aquí no se puede comprar.'));
  };
  const add = (id) => { const c = read(); c[id] = (c[id] || 0) + 1; try { sessionStorage.setItem('kpg-cart', JSON.stringify(c)); } catch {} paint(); };
  const real = window.fetch.bind(window), ok = (d) => new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (u, o) => {
    const s = String(u);
    if (s === '/cart/add.js') { add(JSON.parse(o.body).items[0].id); return ok({}); }
    if (s === '/cart.js') return ok({ items: [] });
    return real(u, o);
  };
  /* ordenar: el listado es estático, así que se reordena aquí */
  window.addEventListener('change', (e) => {
    const sel = e.target.closest?.('.kpg-col__sort select'); if (!sel) return;
    e.stopImmediatePropagation();
    const ul = $('.kpg-col__grid'), li = [...ul.children], cta = li.filter((x) => x.querySelector('.kpg-col__cta')), it = li.filter((x) => !cta.includes(x));
    it.forEach((x, i) => { x._o ??= i; x._p = P.find((p) => p.u === x.querySelector('a').getAttribute('href')); });
    const [k, d] = sel.value.split('-'), s = d === 'descending' ? -1 : 1;
    it.sort((a, b) => k === 'price' ? s * (a._p.p - b._p.p) || a._o - b._o : k === 'title' ? s * a._p.t.localeCompare(b._p.t, 'es') : a._o - b._o);
    ul.append(...it, ...cta);
  }, true);
  document.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target; if (!f.matches('[data-kpg-demo-form]') || f.querySelector('.kd-note')) return;
    const n = el('p', 'kd-note', 'Copia de demostración: el formulario no se envía.'); n.setAttribute('role', 'status'); f.append(n);
  });
  document.addEventListener('click', (e) => {
    const t = e.target, open = (id) => $(id).showModal(), b = t.closest('[data-kd-add]');
    if (b) { add(b.dataset.kdAdd); open('#kd-cart'); }
    else if (t.closest('[data-kd-cart]')) open('#kd-cart');
    else if (t.closest('[data-kd-menu]')) open('#kd-menu');
    else if (t.closest('[data-kd-search]')) { open('#kd-search'); find(''); }
    else if (t.closest('[data-kd-close]') || t.matches('dialog')) t.closest('dialog').close();
  });
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const find = (q) => { const ul = $('[data-kd-results]'), w = norm(q).split(/\s+/).filter(Boolean); ul.textContent = ''; const r = P.filter((p) => w.every((x) => norm(p.t).includes(x))).slice(0, 5); r.forEach((p) => { const l = el('li'); l.append(row(p, 1)); ul.append(l); }); if (!r.length) ul.append(el('li', 'kd-note', 'Sin resultados.')); };
  document.addEventListener('DOMContentLoaded', () => { paint(); $('#kd-search input').addEventListener('input', (e) => find(e.target.value)); });
})();
