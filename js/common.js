/* ==========================================================================
   IMG OIL S.A.S. — utilidades compartidas (catálogo y detalle)
   ========================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    company: 'IMG OIL S.A.S.',
    whatsapp: '573213691898',
    email: 'admin@imgoil.com',
    dataUrl: 'data/products.js?v=45',
    placeholder: 'assets/img/favicon-64.png'
  };

  /* ---------- Íconos (SVG inline, sin peticiones extra) ---------- */
  const ICONS = {
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    cart: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6"/></svg>',
    download: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 16.6A4.5 4.5 0 0 0 17.5 8h-1.3A7 7 0 1 0 4 14.9"/><path d="M12 12v9"/><path d="m8 17 4 4 4-4"/></svg>',
    close: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    trash: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.3-1.7A11.8 11.8 0 0 0 23.8 12 11.7 11.7 0 0 0 20.4 3.6z"/></svg>'
  };

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const productUrl = (p) => 'producto.html?id=' + encodeURIComponent(p.id);

  /* ---------- Carga de datos (script asíncrono: funciona también abriendo el archivo localmente) ---------- */
  let dataPromise = null;
  function loadProducts() {
    if (window.IMG_PRODUCTS) return Promise.resolve(window.IMG_PRODUCTS);
    if (dataPromise) return dataPromise;
    dataPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = CONFIG.dataUrl;
      s.async = true;
      s.onload = () => (window.IMG_PRODUCTS ? resolve(window.IMG_PRODUCTS) : reject(new Error('Datos vacíos')));
      s.onerror = () => reject(new Error('No se pudo cargar ' + CONFIG.dataUrl));
      document.head.appendChild(s);
    });
    return dataPromise;
  }

  /* ---------- Almacenamiento local ---------- */
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem('imgoil:' + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, val) { try { localStorage.setItem('imgoil:' + key, JSON.stringify(val)); } catch (e) { /* modo privado */ } }
  };
  const favs = new Set(store.get('favs', []));
  let quote = store.get('quote', {}); // { clave: cantidad }; clave = id o "id@@presentación" si el producto tiene opciones
  const KEY_SEP = '@@';
  const quoteKey = (id, opt) => opt ? id + KEY_SEP + opt : id;
  const splitKey = (k) => { const i = k.indexOf(KEY_SEP); return i < 0 ? [k, ''] : [k.slice(0, i), k.slice(i + KEY_SEP.length)]; };

  function isFav(id) { return favs.has(id); }
  function toggleFav(id) {
    favs.has(id) ? favs.delete(id) : favs.add(id);
    store.set('favs', Array.from(favs));
    updateBadges();
    document.dispatchEvent(new CustomEvent('favs:change', { detail: { id } }));
    return favs.has(id);
  }
  function addToQuote(id, qty = 1) {
    quote[id] = Math.min(999, (quote[id] || 0) + qty);
    store.set('quote', quote);
    updateBadges();
    renderQuote();
  }
  function setQuoteQty(id, qty) {
    if (qty <= 0) delete quote[id]; else quote[id] = Math.min(999, qty);
    store.set('quote', quote);
    updateBadges();
    renderQuote();
  }

  /* ---------- Lazy load de imágenes ----------
     - IntersectionObserver con margen de 250px para que la imagen llegue justo antes de verse.
     - Atributo nativo loading="lazy" como respaldo.
     - El contenedor muestra un skeleton (shimmer) hasta el evento load. */
  let io = null;
  function loadImg(img) {
    const src = img.getAttribute('data-src');
    if (!src) return;
    const set = img.getAttribute('data-srcset');
    if (set) { img.srcset = set; img.removeAttribute('data-srcset'); }
    img.src = src;
    img.removeAttribute('data-src');
  }
  function onImgDone(img) {
    const wrap = img.closest('.lazy-wrap');
    if (wrap) wrap.classList.add('is-loaded');
  }
  function observeLazy(root = document) {
    const imgs = $$('img[data-src]', root);
    imgs.forEach((img) => {
      img.addEventListener('load', () => onImgDone(img), { once: true });
      img.addEventListener('error', () => {
        if (!img.dataset.fallback) { img.dataset.fallback = '1'; img.src = CONFIG.placeholder; } else onImgDone(img);
      });
    });
    if ('IntersectionObserver' in window) {
      if (!io) {
        io = new IntersectionObserver((entries) => {
          entries.forEach((e) => { if (e.isIntersecting) { loadImg(e.target); io.unobserve(e.target); } });
        }, { rootMargin: '250px 0px' });
      }
      imgs.forEach((img) => io.observe(img));
    } else {
      imgs.forEach(loadImg);
    }
  }
  // Fotos AVIF: "<id>.avif" (800 px) + "<id>-400.avif" (400 px) -> srcset para que el celular baje la versión liviana.
  function srcsetFor(src) {
    return /\.avif$/i.test(src) ? `${src.replace(/\.avif$/i, '-400.avif')} 400w, ${src} 800w` : '';
  }
  function lazyImg(src, alt, { w = 400, h = 400, cls = '', eager = false, sizes = '(max-width: 720px) 46vw, 260px' } = {}) {
    const set = srcsetFor(src);
    // eager = primera fila visible (mejora LCP): se carga de inmediato con prioridad alta.
    if (eager) {
      return `<img src="${esc(src)}"${set ? ` srcset="${set}" sizes="${sizes}"` : ''} alt="${esc(alt)}" width="${w}" height="${h}" decoding="async" fetchpriority="high" class="${cls}" onload="this.closest('.lazy-wrap')&&this.closest('.lazy-wrap').classList.add('is-loaded')">`;
    }
    return `<img data-src="${esc(src)}"${set ? ` data-srcset="${set}" sizes="${sizes}"` : ''} alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async" class="${cls}">`;
  }

  /* ---------- Tarjeta de producto ---------- */
  function stockHTML(p) {
    if (p.stock == null) return '<p class="stock">Disponible bajo pedido</p>';
    return p.stock > 0 ? `<p class="stock">Stock(${p.stock})</p>` : '<p class="stock out">Stock(0)</p>';
  }
  /* ---------- Productos estrella (campo "featured" en los datos: 1 = el primero) ----------
     El puesto se cuenta dentro de su categoría, como "1º en Aceites hidráulicos". */
  let rankMap = null;
  function starRank(p) {
    if (!p.featured) return 0;
    if (!rankMap) {
      rankMap = new Map(); const perCat = new Map();
      (window.IMG_PRODUCTS || []).filter((x) => x.featured).sort((a, b) => a.featured - b.featured)
        .forEach((x) => { const n = (perCat.get(x.category) || 0) + 1; perCat.set(x.category, n); rankMap.set(x.id, n); });
    }
    return rankMap.get(p.id) || 0;
  }
  const FIRE_ICON = '<svg class="fire-ico" viewBox="0 0 16 20" width="11" height="14" aria-hidden="true" focusable="false"><path fill="#ffd23f" d="M8 0c.6 3.2 4.8 5.6 5.8 9.6C15 14.7 12 20 8 20s-7-3.6-6.6-8c.3-2.6 1.8-4.2 2.8-5.4.2 1.8.9 2.9 2 3.6C5.6 6.6 6.4 3.2 8 0z"/><path fill="#fff" d="M8.4 10.2c.4 1.9 2.6 3 2.6 5.3 0 2.1-1.4 3.5-3 3.5s-3-1.3-3-3.2c0-1.4.8-2.3 1.4-2.9.2.9.6 1.4 1.2 1.7-.2-1.6.1-3.2.8-4.4z"/></svg>';
  function starHTML(p) {
    const r = starRank(p);
    return r ? `<span class="badge-best">${FIRE_ICON}Más vendido</span><p class="card-rank">${r}º en ${esc(p.category)}</p>` : '';
  }

  function cardHTML(p, { eager = false } = {}) {
    const fav = isFav(p.id);
    const soldOut = p.stock === 0;
    const rank = starRank(p);
    return `<article class="card${rank ? ' card-star' : ''}" data-id="${esc(p.id)}">
      ${rank ? `<span class="badge-best">${FIRE_ICON}Más vendido</span>` : ''}
      <button type="button" class="fav-btn" data-fav="${esc(p.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de' : 'Agregar a'} favoritos: ${esc(p.name)}">${ICONS.heart}</button>
      <div class="card-media lazy-wrap">${lazyImg(p.images[0], p.name, { eager })}</div>
      <div class="chips"><span class="chip chip-brand">${esc(p.brand)}</span><span class="chip chip-pres">${esc(p.presentation)}</span></div>
      <h2 class="card-title"><a href="${productUrl(p)}">${esc(p.name)}</a></h2>
      ${rank ? `<p class="card-rank">${rank}º en ${esc(p.category)}</p>` : ''}
      <p class="card-ref">Ref: ${esc(p.ref)}</p>
      ${stockHTML(p)}
      <div class="card-actions">
        <button type="button" class="btn btn-sm" data-add="${esc(p.id)}" ${soldOut ? 'disabled' : ''}>${ICONS.cart} ${soldOut ? 'Sin existencias' : 'Agregar a cotización'}</button>
      </div>
    </article>`;
  }
  function skeletonCards(n) {
    let html = '';
    for (let i = 0; i < n; i++) {
      html += `<div class="card sk-card" aria-hidden="true">
        <div class="card-media"><span class="skeleton sk-fill"></span></div>
        <div class="chips"><span class="chip skeleton">Marca</span><span class="chip skeleton">Presentación</span></div>
        <h2 class="card-title"><a class="skeleton">Nombre del producto</a></h2>
        <p class="card-ref"><span class="skeleton sk-inline">Ref: IMG-0000</span></p>
        <p class="stock"><span class="skeleton sk-inline">Disponible bajo pedido</span></p>
        <div class="card-actions"><span class="btn btn-sm skeleton">Agregar a cotización</span></div>
      </div>`;
    }
    return html;
  }

  /* ---------- Cotización (drawer) ---------- */
  let productsById = {};
  function setProducts(list) { productsById = Object.fromEntries(list.map((p) => [p.id, p])); renderQuote(); }

  function quoteCount() { return Object.values(quote).reduce((a, b) => a + b, 0); }
  function updateBadges() {
    const q = $('#quoteCount');
    if (q) { const n = quoteCount(); q.textContent = n > 99 ? '99+' : n; q.hidden = n === 0; }
    const f = $('#favCount');
    if (f) { f.textContent = favs.size; f.hidden = favs.size === 0; }
  }
  function quoteMessage() {
    const lines = Object.entries(quote).map(([k, qty]) => {
      const [id, opt] = splitKey(k);
      const p = productsById[id];
      return p ? `• ${qty} x ${p.name} (${opt || p.presentation}) — Ref: ${p.ref}` : null;
    }).filter(Boolean);
    return `Hola IMG OIL, quisiera una cotización de los siguientes productos:\n\n${lines.join('\n')}\n\nGracias.`;
  }
  function waLink(text) { return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`; }

  function renderQuote() {
    const body = $('#quoteBody');
    if (!body) return;
    const ids = Object.keys(quote).filter((k) => productsById[splitKey(k)[0]]);
    if (!ids.length) {
      body.innerHTML = '<p class="q-empty">Aún no ha agregado productos a su cotización.</p>';
      $('#quoteSend').setAttribute('aria-disabled', 'true');
      $('#quoteSend').removeAttribute('href');
      return;
    }
    body.innerHTML = ids.map((id) => {
      const [pid, opt] = splitKey(id);
      const p = productsById[pid];
      const pres = p.options && p.options.length
        ? `<select class="q-opt" data-qo="${esc(id)}" aria-label="Presentación de ${esc(p.name)}">${p.options.map((o) => `<option${o === opt ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
        : esc(p.presentation);
      return `<div class="q-item">
        <img src="${esc(p.images[0].replace(/\.avif$/i, '-400.avif'))}" alt="" width="64" height="64" loading="lazy" decoding="async">
        <div><h3><a href="${productUrl(p)}">${esc(p.name)}</a></h3><p>${esc(p.brand)} · ${pres} · Ref: ${esc(p.ref)}</p>
          <div class="qty" role="group" aria-label="Cantidad">
            <button type="button" data-q="${esc(id)}" data-d="-1" aria-label="Disminuir">−</button>
            <input type="number" min="1" max="999" value="${quote[id]}" data-qi="${esc(id)}" aria-label="Cantidad de ${esc(p.name)}">
            <button type="button" data-q="${esc(id)}" data-d="1" aria-label="Aumentar">+</button>
          </div></div>
        <button type="button" class="icon-btn" data-q="${esc(id)}" data-d="remove" aria-label="Quitar ${esc(p.name)}">${ICONS.trash}</button>
      </div>`;
    }).join('');
    const send = $('#quoteSend');
    send.removeAttribute('aria-disabled');
    send.href = waLink(quoteMessage());
  }

  let lastFocus = null;
  function openDrawer() {
    const d = $('#quoteDrawer'), o = $('#overlay');
    lastFocus = document.activeElement;
    o.hidden = false; d.hidden = false;
    requestAnimationFrame(() => { o.classList.add('open'); d.classList.add('open'); });
    $('#quoteClose').focus();
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    const d = $('#quoteDrawer'), o = $('#overlay');
    d.classList.remove('open'); o.classList.remove('open');
    setTimeout(() => { d.hidden = true; if (!$('.filters.open')) o.hidden = true; }, 250);
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------- Cabecera ---------- */
  function initHeader() {
    $('#quoteBtn') && $('#quoteBtn').addEventListener('click', openDrawer);
    $('#quoteClose') && $('#quoteClose').addEventListener('click', closeDrawer);
    $('#overlay') && $('#overlay').addEventListener('click', () => { if ($('#quoteDrawer.open')) closeDrawer(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#quoteDrawer.open')) closeDrawer(); });

    // Eventos delegados: favoritos, agregar, cantidades en drawer
    document.addEventListener('click', (e) => {
      const fav = e.target.closest('[data-fav]');
      if (fav) {
        e.preventDefault();
        const on = toggleFav(fav.dataset.fav);
        $$(`[data-fav="${CSS.escape(fav.dataset.fav)}"]`).forEach((b) => {
          b.setAttribute('aria-pressed', on);
          b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^(Quitar de|Agregar a)/, on ? 'Quitar de' : 'Agregar a'));
        });
        toast(on ? 'Agregado a favoritos' : 'Eliminado de favoritos');
        return;
      }
      const add = e.target.closest('[data-add]');
      if (add) {
        const qtyInput = add.dataset.qtyFrom ? $(add.dataset.qtyFrom) : null;
        const qty = qtyInput ? Math.max(1, parseInt(qtyInput.value, 10) || 1) : 1;
        const p = productsById[add.dataset.add];
        // Presentación: la elegida en la ficha, o la primera opción si se agrega desde el listado
        const optInput = add.dataset.optFrom ? $(add.dataset.optFrom + ':checked') : null;
        const opt = p && p.options && p.options.length ? (optInput ? optInput.value : p.options[0]) : '';
        addToQuote(quoteKey(add.dataset.add, opt), qty);
        toast(`${qty} × ${p ? p.name : 'producto'}${opt ? ' (' + opt + ')' : ''} agregado a la cotización`);
        return;
      }
      const q = e.target.closest('[data-q]');
      if (q) {
        const id = q.dataset.q;
        if (q.dataset.d === 'remove') setQuoteQty(id, 0);
        else setQuoteQty(id, (quote[id] || 0) + parseInt(q.dataset.d, 10));
      }
    });
    document.addEventListener('change', (e) => {
      const qi = e.target.closest('[data-qi]');
      if (qi) setQuoteQty(qi.dataset.qi, Math.max(0, parseInt(qi.value, 10) || 0));
      const qo = e.target.closest('[data-qo]');
      if (qo) { // cambiar presentación en el drawer: mueve la cantidad a la nueva clave
        const oldKey = qo.dataset.qo, n = quote[oldKey] || 0, newKey = quoteKey(splitKey(oldKey)[0], qo.value);
        if (newKey !== oldKey) { delete quote[oldKey]; quote[newKey] = Math.min(999, (quote[newKey] || 0) + n); store.set('quote', quote); updateBadges(); renderQuote(); }
      }
    });
    $('#quoteClear') && $('#quoteClear').addEventListener('click', () => { quote = {}; store.set('quote', quote); updateBadges(); renderQuote(); });
    updateBadges();
  }

  document.addEventListener('DOMContentLoaded', initHeader);

  window.IMG = {
    CONFIG, ICONS, $, $$, esc, norm, debounce, productUrl,
    loadProducts, setProducts, isFav, toggleFav, observeLazy, lazyImg, cardHTML, skeletonCards,
    stockHTML, waLink, toast, store, openDrawer, starHTML
  };
})();
