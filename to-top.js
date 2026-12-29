// "Back to top" button: shows after one screen of scrolling, on the homepage and the blog.
(function () {
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.hidden = true;
  btn.setAttribute('aria-label', 'Back to top of page');
  btn.title = 'Back to top';
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  btn.addEventListener('click', function () {
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Keyboard and screen reader users continue from the top too.
    var home = document.querySelector('.wordmark');
    if (home) home.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  });
  function sync() { btn.hidden = window.scrollY < window.innerHeight * 0.8; }
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  document.body.appendChild(btn);
  sync();
})();
