// Phone and tablet menu: a button that opens every header link in one list.
// It copies the links already in the header, so there is only one list to edit.
(function () {
  var top = document.querySelector('.top');
  var nav = top && top.querySelector('nav');
  if (!nav) return;

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'menu-btn';
  btn.setAttribute('aria-label', 'Menu');
  btn.setAttribute('aria-controls', 'menu-panel');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path class="m-open" d="M4 7h16M4 12h16M4 17h16"/><path class="m-close" d="M6 6l12 12M18 6L6 18"/></svg>';

  var panel = document.createElement('div');
  panel.id = 'menu-panel';
  panel.className = 'menu-panel';
  panel.setAttribute('role', 'navigation');
  panel.setAttribute('aria-label', 'Menu');
  nav.querySelectorAll('a:not(.nav-cta)').forEach(function (link) {
    var a = link.cloneNode(false);
    a.removeAttribute('class');
    a.textContent = link.textContent;
    panel.appendChild(a);
  });

  function set(open) {
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  btn.addEventListener('click', function () { set(panel.hidden); });
  panel.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', function (e) { if (!top.contains(e.target)) set(false); });
  top.addEventListener('focusout', function (e) { if (e.relatedTarget && !top.contains(e.relatedTarget)) set(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); }
  });

  set(false);
  nav.after(btn, panel);
})();
