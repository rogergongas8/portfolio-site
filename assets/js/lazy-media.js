/* Lazy-load videos marked with data-src: the file is only fetched when the
   video gets close to the viewport, and it plays only while visible.
   A manual pause (video.dataset.userPaused = "1") is respected. */
(function () {
  const videos = document.querySelectorAll('video[data-src]');
  if (!videos.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const load = (v) => {
    if (!v.dataset.src) return;
    v.src = v.dataset.src;
    v.removeAttribute('data-src');
    v.preload = 'metadata';
  };
  const wantsPlay = (v) => v.hasAttribute('data-lazy-autoplay') && !reduced && v.dataset.userPaused !== '1';

  if (!('IntersectionObserver' in window)) {
    videos.forEach((v) => { load(v); if (wantsPlay(v)) v.play().catch(() => {}); });
    return;
  }

  const loader = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      load(e.target);
      loader.unobserve(e.target);
    });
  }, { rootMargin: '400px 0px' });

  const player = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { load(v); if (wantsPlay(v)) v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    });
  }, { threshold: 0.25 });

  videos.forEach((v) => { loader.observe(v); player.observe(v); });
})();
