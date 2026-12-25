/* IMG OIL S.A.S. — Cabecera fija, menú móvil y año del pie de página */
(function () {
  'use strict';
  var header = document.getElementById('scHeader');
  var drawer = document.getElementById('scDrawer');
  var backdrop = document.getElementById('scBackdrop');
  var burger = document.querySelector('.sc-burger');
  var closeBtn = document.querySelector('.sc-close');
  var lastFocus = null;

  if (header) {
    // Histéresis: se activa pasando 40px y se quita por debajo de 8px, así no parpadea en el límite
    var onScroll = function () {
      var y = window.scrollY, on = header.classList.contains('is-scrolled');
      if (!on && y > 40) header.classList.add('is-scrolled');
      else if (on && y < 8) header.classList.remove('is-scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function open() {
    lastFocus = document.activeElement;
    drawer.hidden = false; backdrop.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('open'); backdrop.classList.add('open'); });
    burger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('sc-lock');
    closeBtn.focus();
  }
  function close() {
    drawer.classList.remove('open'); backdrop.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('sc-lock');
    setTimeout(function () { if (!drawer.classList.contains('open')) { drawer.hidden = true; backdrop.hidden = true; } }, 300);
    if (lastFocus) lastFocus.focus();
  }
  if (burger && drawer) {
    burger.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);
    drawer.addEventListener('click', function (e) { if (e.target.closest('nav a')) close(); });
    document.addEventListener('keydown', function (e) {
      if (!drawer.classList.contains('open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {
        var f = drawer.querySelectorAll('a, button');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 991 && drawer.classList.contains('open')) close(); });
  }

  var y = document.querySelector('.sc-year');
  if (y) y.textContent = new Date().getFullYear();
})();
