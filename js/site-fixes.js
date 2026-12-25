/* IMG OIL S.A.S. — lazy load de fondos y precarga del carrusel (se carga en <head>, es muy liviano) */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!('IntersectionObserver' in window)) return; // sin soporte: los fondos cargan normal
  root.classList.add('js-lazybg');

  var SELECTORS = [
    '[data-page="index"] .u-section-5 .u-image-1',
    '[data-page="nosotros"] .u-section-2 .u-image-1',
    '[data-page="nosotros"] .u-section-3',
    '[data-page="nosotros"] .u-section-4 .u-image-1',
    '[data-page="nosotros"] .u-section-4 .u-image-2',
    '[data-page="productos"] .u-section-2 .u-image'
  ].join(',');

  function start() {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('bg-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '300px 0px' });
    document.querySelectorAll(SELECTORS).forEach(function (el) { io.observe(el); });

    // Aparición suave de la franja de sectores
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); reveal.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.sectors').forEach(function (el) { reveal.observe(el); });
  }

  // Precarga discreta de las demás diapositivas del carrusel cuando la página ya cargó
  function preloadSlides() {
    var slides = document.querySelectorAll('#carousel-0542 .u-carousel-item:not(.u-active)');
    if (!slides.length) return;
    var small = window.matchMedia('(max-width: 767px)').matches;
    var urls = ['hero-2', 'hero-3', 'hero-4', 'hero-5', 'hero-6', 'hero-7'];
    urls.forEach(function (u, i) {
      setTimeout(function () { var im = new Image(); im.src = 'img/' + u + (small ? '-800' : '') + '.avif'; }, i * 400);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', function () {
    (window.requestIdleCallback || function (cb) { setTimeout(cb, 1200); })(preloadSlides);
  });
})();
