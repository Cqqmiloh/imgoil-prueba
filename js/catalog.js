/* ==========================================================================
   IMG OIL S.A.S. — Listado de productos (búsqueda, filtros, orden, paginación)
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, esc, norm, debounce, loadProducts, setProducts, cardHTML, skeletonCards, observeLazy, isFav } = window.IMG;

  const PER_PAGE = 12;
  const BRANDS_VISIBLE = 5;
  const grid = $('#grid');

  // Skeleton inmediato mientras llegan los datos
  grid.innerHTML = skeletonCards(PER_PAGE);

  let ALL = [];
  const state = { q: '', brand: new Set(), cat: new Set(), pres: new Set(), fav: false, food: false, bulk: false, sort: 'relevance', page: 1 };
  let brandsExpanded = false;

  const presType = (p) => p.presentation.split(' ')[0];
  const isFood = (p) => /\b(fm|food)\b|alimen/i.test(p.name + ' ' + p.description);
  const isBulk = (p) => /^(Tambor|Balde|Caneca|Garrafa)/.test(p.presentation);

  /* ---------- URL <-> estado (filtros compartibles y botón atrás) ---------- */
  function readURL() {
    const u = new URLSearchParams(location.search);
    state.q = u.get('q') || '';
    state.brand = new Set(u.getAll('marca').filter(Boolean));
    state.cat = new Set(u.getAll('categoria').filter(Boolean));
    state.pres = new Set(); // filtro de presentación retirado
    state.fav = u.get('favoritos') === '1';
    state.food = u.get('alimenticio') === '1';
    state.bulk = false; // filtro 'Presentación industrial' retirado
    state.sort = u.get('orden') || 'relevance';
    state.page = Math.max(1, parseInt(u.get('pagina'), 10) || 1);
  }
  function writeURL(push) {
    const u = new URLSearchParams();
    if (state.q) u.set('q', state.q);
    state.brand.forEach((v) => u.append('marca', v));
    state.cat.forEach((v) => u.append('categoria', v));
    state.pres.forEach((v) => u.append('presentacion', v));
    if (state.fav) u.set('favoritos', '1');
    if (state.food) u.set('alimenticio', '1');
    if (state.bulk) u.set('industrial', '1');
    if (state.sort !== 'relevance') u.set('orden', state.sort);
    if (state.page > 1) u.set('pagina', state.page);
    const url = location.pathname + (u.toString() ? '?' + u : '');
    history[push ? 'pushState' : 'replaceState'](null, '', url);
  }

  /* ---------- Búsqueda ---------- */
  function searchScore(p, tokens) {
    if (!tokens.length) return 1;
    let score = 0;
    for (const t of tokens) {
      if (p._name.includes(t)) score += 3;
      else if (p._meta.includes(t)) score += 1;
      else return 0; // todas las palabras deben aparecer
    }
    return score;
  }

  function applyFilters(skip) {
    const tokens = norm(state.q).split(/\s+/).filter(Boolean);
    const out = [];
    for (const p of ALL) {
      if (skip !== 'brand' && state.brand.size && !state.brand.has(p.brand)) continue;
      if (skip !== 'cat' && state.cat.size && !state.cat.has(p.category)) continue;
      if (skip !== 'pres' && state.pres.size && !state.pres.has(presType(p))) continue;
      if (state.fav && !isFav(p.id)) continue;
      if (state.food && !isFood(p)) continue;
      if (state.bulk && !isBulk(p)) continue;
      const s = searchScore(p, tokens);
      if (!s) continue;
      out.push({ p, s });
    }
    return out;
  }

  function sortList(list) {
    const by = (f) => (a, b) => f(a.p).localeCompare(f(b.p), 'es');
    switch (state.sort) {
      case 'az': return list.sort(by((p) => p.name));
      case 'za': return list.sort(by((p) => p.name)).reverse();
      case 'brand': return list.sort((a, b) => a.p.brand.localeCompare(b.p.brand, 'es') || a.p.name.localeCompare(b.p.name, 'es'));
      case 'category': return list.sort((a, b) => a.p.category.localeCompare(b.p.category, 'es') || a.p.name.localeCompare(b.p.name, 'es'));
      // Más relevantes: a igual puntaje van primero los productos estrella (featured), luego el orden del catálogo
      default: return list.sort((a, b) => b.s - a.s || (a.p.featured || 1e9) - (b.p.featured || 1e9) || a.p.order - b.p.order);
    }
  }

  /* ---------- Facetas ---------- */
  function counts(list, key) {
    const m = new Map();
    list.forEach(({ p }) => { const k = key(p); m.set(k, (m.get(k) || 0) + 1); });
    return m;
  }
  function facetHTML(name, values, selected, countMap, limit) {
    return values.map((v, i) => {
      const c = countMap.get(v) || 0;
      const id = `f-${name}-${i}`;
      const hidden = limit && i >= limit && !selected.has(v) ? ' hidden' : '';
      return `<label class="check" for="${id}"${hidden}><input type="checkbox" id="${id}" data-facet="${name}" value="${esc(v)}" ${selected.has(v) ? 'checked' : ''} ${!c && !selected.has(v) ? 'disabled' : ''}> ${esc(v)} <span class="count">${c}</span></label>`;
    }).join('');
  }
  const uniq = (key) => Array.from(new Set(ALL.map(key))).sort((a, b) => a.localeCompare(b, 'es'));
  let BRANDS = [], CATS = [], PRES = [];

  function renderFacets() {
    // ordenar marcas por cantidad total de productos
    const totalByBrand = counts(ALL.map((p) => ({ p })), (p) => p.brand);
    BRANDS = uniq((p) => p.brand).sort((a, b) => totalByBrand.get(b) - totalByBrand.get(a));
    $('#brandList').innerHTML = facetHTML('brand', BRANDS, state.brand, counts(applyFilters('brand'), (p) => p.brand), brandsExpanded ? 0 : BRANDS_VISIBLE);
    $('#brandTotal').textContent = `(${BRANDS.length})`;
    const more = $('#brandMore');
    more.hidden = BRANDS.length <= BRANDS_VISIBLE;
    more.textContent = brandsExpanded ? 'Ver menos' : 'Ver más';

    const term = norm($('#catSearch').value);
    $('#catList').innerHTML = facetHTML('cat', CATS.filter((c) => norm(c).includes(term)), state.cat, counts(applyFilters('cat'), (p) => p.category)) || '<p class="card-note">Sin coincidencias</p>';
    $('#catTotal').textContent = `(${CATS.length})`;

    $('#fFav').checked = state.fav;
    $('#fFood').checked = state.food;
    $('#sort').value = state.sort;
    if (document.activeElement !== $('#q')) $('#q').value = state.q;
  }

  function renderActiveFilters() {
    const tags = [];
    if (state.q) tags.push(['q', state.q, `“${state.q}”`]);
    state.brand.forEach((v) => tags.push(['brand', v, v]));
    state.cat.forEach((v) => tags.push(['cat', v, v]));
    state.pres.forEach((v) => tags.push(['pres', v, v]));
    if (state.fav) tags.push(['fav', '', 'Favoritos']);
    if (state.food) tags.push(['food', '', 'Grado alimenticio']);
    if (state.bulk) tags.push(['bulk', '', 'Presentación industrial']);
    $('#activeFilters').innerHTML = tags.map(([k, v, label]) =>
      `<span class="tag">${esc(label)}<button type="button" data-remove="${k}" data-value="${esc(v)}" aria-label="Quitar filtro ${esc(label)}">×</button></span>`).join('');
  }

  /* ---------- Paginación ---------- */
  function pageList(cur, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const set = new Set([1, 2, 3, total, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= total));
    if (cur <= 3) [4, 5].forEach((n) => set.add(n));
    const arr = Array.from(set).sort((a, b) => a - b);
    const out = [];
    arr.forEach((n, i) => { if (i && n - arr[i - 1] > 1) out.push('…'); out.push(n); });
    return out;
  }
  function pagerHTML(cur, total) {
    if (total <= 1) return '';
    const arrow = (dir, disabled, label, path) =>
      `<button type="button" class="page-btn arrow" data-goto="${cur + dir}" ${disabled ? 'disabled' : ''} aria-label="${label}">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${path}"/></svg></button>`;
    return arrow(-1, cur === 1, 'Página anterior', 'M19 12H5m6-6-6 6 6 6') +
      `<div class="pages">${pageList(cur, total).map((n) => n === '…'
        ? '<span class="page-gap" aria-hidden="true">…</span>'
        : `<button type="button" class="page-btn" data-goto="${n}" ${n === cur ? 'aria-current="page"' : ''} aria-label="Página ${n}">${n}</button>`).join('')}</div>` +
      arrow(1, cur === total, 'Página siguiente', 'M5 12h14m-6-6 6 6-6 6');
  }

  /* ---------- Render principal ---------- */
  function render() {
    const list = sortList(applyFilters());
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    if (state.page > pages) state.page = pages;
    const slice = list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE);

    $('#resultCount').textContent = `(${list.length} producto${list.length === 1 ? '' : 's'})`;
    $('#listTitle').firstChild.nodeValue = state.fav ? 'Mis favoritos ' : state.q ? 'Resultados de búsqueda ' : 'Todos los productos ';
    $('#favBtn').setAttribute('aria-pressed', state.fav);

    grid.innerHTML = slice.length
      // Excepción aprobada: las 2 primeras fotos son la imagen principal (LCP) en celular, van sin lazy y con prioridad alta
      ? slice.map(({ p }, i) => cardHTML(p, { eager: i < 2 })).join('')
      : `<div class="empty"><h2>No encontramos productos</h2><p>${state.fav ? 'Aún no ha marcado productos como favoritos.' : 'Pruebe con otras palabras o quite algunos filtros.'}</p>
         <button type="button" class="btn btn-sm" id="emptyClear">Ver todos los productos</button></div>`;
    grid.setAttribute('aria-busy', 'false');
    observeLazy(grid);

    $('#pagerTop').innerHTML = pagerHTML(state.page, pages);
    $('#pagerBottom').innerHTML = pagerHTML(state.page, pages);
    renderFacets();
    renderActiveFilters();
  }

  function update({ push = false, resetPage = true, scroll = false } = {}) {
    if (resetPage) state.page = 1;
    writeURL(push);
    render();
    if (scroll) $('.toolbar').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  function clearAll() {
    Object.assign(state, { q: '', fav: false, food: false, bulk: false, page: 1 });
    state.brand.clear(); state.cat.clear(); state.pres.clear();
    $('#catSearch').value = '';
    update({ push: true });
  }

  /* ---------- Eventos ---------- */
  function bind() {
    const qInput = $('#q');
    const onSearch = debounce(() => { state.q = qInput.value.trim(); update(); }, 250);
    qInput.addEventListener('input', onSearch);
    $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); state.q = qInput.value.trim(); update({ push: true }); });

    $('#filters').addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.facet) {
        const set = state[t.dataset.facet];
        t.checked ? set.add(t.value) : set.delete(t.value);
      } else if (t.id === 'fFav') state.fav = t.checked;
      else if (t.id === 'fFood') state.food = t.checked;
      else if (t.id === 'fBulk') state.bulk = t.checked;
      else return;
      update();
    });
    $('#catSearch').addEventListener('input', debounce(renderFacets, 120));
    $('#brandMore').addEventListener('click', () => { brandsExpanded = !brandsExpanded; renderFacets(); });
    $('#clearAll').addEventListener('click', clearAll);
    $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; update(); });

    document.addEventListener('click', (e) => {
      const pg = e.target.closest('[data-goto]');
      if (pg && !pg.disabled) { state.page = parseInt(pg.dataset.goto, 10); update({ push: true, resetPage: false, scroll: true }); return; }
      const rm = e.target.closest('[data-remove]');
      if (rm) {
        const k = rm.dataset.remove, v = rm.dataset.value;
        if (k === 'q') state.q = '';
        else if (['brand', 'cat', 'pres'].includes(k)) state[k].delete(v);
        else state[k] = false;
        update();
        return;
      }
      if (e.target.closest('#emptyClear')) clearAll();
    });

    $('#favBtn').addEventListener('click', () => { state.fav = !state.fav; update({ push: true }); });
    // Si se quita un favorito estando en la vista de favoritos, refrescar
    document.addEventListener('favs:change', () => { if (state.fav) { writeURL(false); render(); } else renderFacets(); });


    // Filtros en móvil (off-canvas)
    const filters = $('#filters'), overlay = $('#overlay');
    const openF = () => { filters.classList.add('open'); overlay.hidden = false; requestAnimationFrame(() => overlay.classList.add('open')); $('#filtersClose').focus(); };
    const closeF = () => { filters.classList.remove('open'); overlay.classList.remove('open'); setTimeout(() => { if (!$('#quoteDrawer.open')) overlay.hidden = true; }, 250); $('#filtersOpen').focus(); };
    $('#filtersOpen').addEventListener('click', openF);
    $('#filtersClose').addEventListener('click', closeF);
    overlay.addEventListener('click', () => { if (filters.classList.contains('open')) closeF(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && filters.classList.contains('open')) closeF(); });

    window.addEventListener('popstate', () => { readURL(); render(); });
  }


  /* ---------- Inicio ---------- */
  readURL();
  bind();
  loadProducts().then((list) => {
    ALL = list.map((p) => Object.assign(p, {
      _name: norm(p.name + ' ' + p.line),
      _meta: norm([p.brand, p.category, p.presentation, p.ref, p.description].join(' '))
    }));
    setProducts(ALL);
    CATS = uniq((p) => p.category);
    PRES = uniq(presType);
    render();
  }).catch((err) => {
    console.error(err);
    grid.setAttribute('aria-busy', 'false');
    grid.innerHTML = '<div class="empty"><h2>No se pudo cargar el catálogo</h2><p>Recargue la página o escríbanos por WhatsApp.</p></div>';
  });
})();
