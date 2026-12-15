/* Adaptive quality for the WebGL scenes and heavy CSS effects.
   Three tiers: 2 = high, 1 = mid, 0 = low. The page starts from device hints
   (memory, cores, Save-Data, software WebGL) and steps down, never up, when the
   measured frame time stays slow. The tier is exposed as <html data-quality>
   so CSS can drop expensive effects too. A downgrade is kept for the session. */
(function () {
  'use strict';
  const html = document.documentElement;
  const NAMES = ['low', 'mid', 'high'];
  const nav = navigator;
  const mem = nav.deviceMemory || 0;           /* Chrome/Edge only, GB */
  const cores = nav.hardwareConcurrency || 0;
  const saveData = !!(nav.connection && nav.connection.saveData);

  let tier = 2;
  if ((mem && mem <= 4) || (cores && cores <= 4)) tier = 1;
  if ((mem && mem <= 2) || (cores && cores <= 2) || saveData) tier = 0;
  try {
    const saved = sessionStorage.getItem('rg-quality');
    if (saved !== null && +saved < tier) tier = +saved;
  } catch (_) {}

  const listeners = [];
  function apply() { html.dataset.quality = NAMES[tier]; }
  apply();

  function set(next, why) {
    if (next >= tier || next < 0) return;
    tier = next;
    apply();
    try { sessionStorage.setItem('rg-quality', String(tier)); } catch (_) {}
    if (window.console && console.info) console.info('[quality] ' + NAMES[tier] + (why ? ' · ' + why : ''));
    listeners.forEach((fn) => { try { fn(tier); } catch (_) {} });
  }

  /* Frame-time sampler. Feed it the gap between two consecutive rAF frames of a
     loop that is running continuously. 40 samples ≈ under a second at 60 fps. */
  const WINDOW = 40;
  let samples = [];
  let cooldownUntil = 0;
  function sample(dt) {
    if (!(dt > 0) || dt > 1200 || document.hidden) return;
    const now = performance.now();
    if (now < cooldownUntil) return;
    samples.push(dt);
    /* A very slow frame is enough evidence: don't wait for 40 of them */
    const enough = samples.length >= WINDOW || (samples.length >= 6 && dt > 120);
    if (!enough) return;
    const sorted = samples.slice().sort((a, b) => a - b);
    const median = sorted[sorted.length >> 1];
    samples = [];
    if (median > 34 && tier > 0) {         /* below ~30 fps */
      set(tier - 1, 'median frame ' + median.toFixed(0) + ' ms');
      cooldownUntil = now + 1500;          /* let the new settings take effect */
    }
  }

  /* Software WebGL (SwiftShader, llvmpipe, WARP) means no usable GPU */
  function checkRenderer(gl) {
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      if (/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i.test(String(name))) set(0, 'software WebGL');
    } catch (_) {}
  }

  window.RGQuality = {
    get tier() { return tier; },
    get name() { return NAMES[tier]; },
    /* Pixel-ratio cap per tier: [low, mid, high] */
    dpr(caps) { return Math.min(window.devicePixelRatio || 1, caps[tier]); },
    onChange(fn) { listeners.push(fn); },
    sample,
    checkRenderer,
    downgrade: set
  };
})();
