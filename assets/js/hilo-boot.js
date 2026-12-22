/* El hilo, paso 1: prepara el documento ANTES de que site.js mida nada.
   En modo viaje el documento solo aporta distancia de scroll: aquí se crean los tramos y se
   mudan los anclajes (#work, #cv, #contact…) a los puntos del recorrido donde hay que parar. */
(function () {
  'use strict';
  const html = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const modeBtn = $('#hiloMode');
  modeBtn?.addEventListener('click', () => {
    const u = new URL(location.href);
    u.searchParams.set('modo', html.classList.contains('hilo') ? 'lectura' : 'viaje');
    u.hash = '';
    try { sessionStorage.removeItem('rg-hilo-ko'); } catch (_) {}
    location.href = u.href;
  });
  if (!html.classList.contains('hilo')) return;
  let asked = null;
  try { asked = localStorage.getItem('rg-modo'); } catch (_) {}
  if (!window.THREE || (asked !== 'viaje' && window.RGQuality && window.RGQuality.tier === 0)) { html.classList.remove('hilo'); return; }

  const el = (cls, h) => { const d = document.createElement('div'); d.className = cls; if (h) d.style.height = h + 'lvh'; return d; };
  const mark = (track, id, u) => { const i = document.createElement('i'); i.id = id; i.style.top = u * 100 + 'lvh'; track.append(i); };

  /* Los ids de lectura ceden el sitio a los del recorrido */
  $('#work').id = 'workRead';
  $('#cv').id = 'cvRead';
  $('#contact').id = 'contactScene';

  const stage = $('#stage');
  /* Lo que acorta el muro de proyectos: igual que schedule() en hilo-scenes.js */
  const list = [...document.querySelectorAll('.hilo-beat[data-proj]')], isWall = (b) => !!b && b.classList.contains('wall');
  const extra = list.reduce((n, b, i) => n - (isWall(b) && isWall(list[i + 1]) ? 0.35 : 0), 0);
  const main = el('hilo-track', 2160 + extra * 100);
  mark(main, 'cv', 10.45);
  mark(main, 'work', 12.75);
  stage.before(main);

  const live = $('#live');
  const liveTrack = el('hilo-live-track');
  live.before(liveTrack);

  const end = el('hilo-track', 220);
  mark(end, 'contact', 1.15);
  $('#contactScene').before(end);

  /* Lienzo del avatar, hermano del escenario para ocupar toda la ventana */
  $('#hero3dStage').after($('#rogerWebglCanvas'));
  $('#stageSticky').classList.add('is-off');
  live.classList.add('is-off');
  $('#contactScene').classList.add('is-off');

  /* El menú sigue el orden de la historia */
  const bar = $('#navLinksBar');
  ['cv', 'work', 'stage'].forEach((k) => bar.append(bar.querySelector(`[data-nav="${k}"]`)));

  window.HiloFail = (why) => {
    if (window.console) console.warn('[hilo] modo lectura:', why);
    try { sessionStorage.setItem('rg-hilo-ko', '1'); } catch (_) {}
    location.reload();
  };
})();
