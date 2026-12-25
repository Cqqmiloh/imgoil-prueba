/* ==========================================================================
   IMG OIL S.A.S. — Ficha (detalle) de producto
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, esc, productUrl, ICONS, loadProducts, setProducts, isFav, observeLazy, lazyImg, cardHTML, skeletonCards,
    waLink, starHTML } = window.IMG;

  const root = $('#productRoot');
  const id = new URLSearchParams(location.search).get('id');
  const titleCase = (s) => s.toLowerCase().replace(/(^|[\s\-(/])([a-záéíóúñ])/g, (m, a, b) => a + b.toUpperCase());

  // Mientras cargan los datos también mostramos skeleton en relacionados
  $('#relatedGrid').innerHTML = skeletonCards(4);

  function docLink(url, label, p) {
    const href = url || waLink(`Hola IMG OIL, ¿me pueden enviar la ${label.toLowerCase()} de ${p.name} (Ref: ${p.ref})?`);
    return `<a class="doc-link" href="${esc(href)}" target="_blank" rel="noopener"${url ? ' download' : ''}>${ICONS.download} ${label}</a>`;
  }

  function stockLine(p) {
    if (p.stock == null) return '<p class="pd-stock">Disponible bajo pedido</p>';
    return p.stock > 0 ? `<p class="pd-stock">Stock (${p.stock})</p>` : '<p class="pd-stock" style="color:var(--red)">Sin existencias</p>';
  }

  function render(p, all) {
    const fav = isFav(p.id);
    const imgs = p.images.length ? p.images : [window.IMG.CONFIG.placeholder];
    const soldOut = p.stock === 0;

    root.innerHTML = `<article class="product" itemscope itemtype="https://schema.org/Product">
      <div>
        <div class="gallery">
          <div class="thumbs" role="tablist" aria-label="Imágenes del producto">
            ${imgs.map((src, i) => `<button type="button" class="thumb" role="tab" data-img="${i}" aria-current="${i === 0}" aria-label="Imagen ${i + 1}">
              <img src="${esc(src.replace(/\.avif$/i, '-400.avif'))}" alt="" width="52" height="52" loading="lazy" decoding="async"></button>`).join('')}
          </div>
          <div>
            <div class="main-image lazy-wrap" id="mainImage">
              <button type="button" class="fav-btn" data-fav="${esc(p.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de' : 'Agregar a'} favoritos: ${esc(p.name)}">${ICONS.heart}</button>
              ${lazyImg(imgs[0], p.name, { w: 600, h: 600, sizes: '(max-width: 900px) 92vw, 560px' })}
            </div>
            <span class="chip chip-brand" itemprop="brand">${esc(p.brand)}</span>
          </div>
        </div>
      </div>

      <div class="pd-info">
        ${p.featured ? `<div class="pd-star">${starHTML(p)}</div>` : ''}
        <h1 itemprop="name">${esc(p.name)}</h1>
        <div class="pd-meta">
          <span class="ref">Ref: <span itemprop="sku">${esc(p.ref)}</span></span>
          ${docLink(p.techSheet, 'Ficha Técnica', p)}
          ${docLink(p.safetySheet, 'Ficha de Seguridad', p)}
        </div>
        ${stockLine(p)}
        <p class="pd-note">Solicite su cotización y le respondemos el mismo día hábil</p>

        ${p.options && p.options.length ? `<fieldset class="pres-pick">
          <legend>Presentación</legend>
          ${p.options.map((o, i) => `<label><input type="radio" name="pres" value="${esc(o)}"${i === 0 ? ' checked' : ''}><span>${esc(o)}</span></label>`).join('')}
        </fieldset>` : ''}
        <div class="buy-box">
          <div class="qty" role="group" aria-label="Cantidad">
            <button type="button" data-step="-1" aria-label="Disminuir cantidad">−</button>
            <input type="number" id="qty" min="1" max="999" value="1" inputmode="numeric" aria-label="Cantidad">
            <button type="button" data-step="1" aria-label="Aumentar cantidad">+</button>
          </div>
          <button type="button" class="btn" data-add="${esc(p.id)}" data-qty-from="#qty" data-opt-from="input[name=pres]" ${soldOut ? 'disabled' : ''}>${ICONS.cart} ${soldOut ? 'Sin existencias' : 'Agregar a cotización'}</button>
          <a class="btn btn-wa" id="waOne" target="_blank" rel="noopener" href="#">Cotizar por WhatsApp</a>
        </div>

        <h2 class="pd-section-title">Descripción</h2>
        <p class="pd-desc" itemprop="description">${esc(p.description)}</p>

        <h2 class="pd-section-title">Especificaciones</h2>
        <table class="specs">
          <tbody>${p.specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
            <tr><th scope="row">Referencia</th><td>${esc(p.ref)}</td></tr>
          </tbody>
        </table>
      </div>
    </article>`;
    root.setAttribute('aria-busy', 'false');
    observeLazy($('#mainImage'));

    // SEO dinámico
    document.title = `${titleCase(p.name)} | IMG OIL S.A.S.`;
    const cut = (t, n) => t.length > n ? t.slice(0, t.lastIndexOf(' ', n - 1)) + '…' : t;
    const desc = cut(`${titleCase(p.name)} (${p.brand}, ${p.presentation}). ${p.description} Cotice con IMG OIL S.A.S., distribuidor en Bogotá.`, 158);
    const url = 'https://imgoil.com/' + productUrl(p);
    $('#metaDesc').setAttribute('content', desc);
    $('#ogTitle').setAttribute('content', document.title);
    $('#ogDesc').setAttribute('content', desc);
    $('#ogUrl').setAttribute('content', url);
    $('#canonical').setAttribute('href', url);
    $('#crumbName').textContent = titleCase(p.name);
    const ld = {
      '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.ref, description: p.description,
      brand: { '@type': 'Brand', name: p.brand }, category: p.category, url, image: new URL(imgs[0], location.href).href
    };
    const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(ld); document.head.appendChild(s);

    // Cantidad + WhatsApp directo
    const qty = $('#qty');
    const syncWa = () => {
      const n = Math.max(1, Math.min(999, parseInt(qty.value, 10) || 1));
      const opt = $('input[name=pres]:checked');
      $('#waOne').href = waLink(`Hola IMG OIL, quisiera cotizar ${n} x ${p.name} (${opt ? opt.value : p.presentation}) — Ref: ${p.ref}`);
    };
    root.addEventListener('click', (e) => {
      const st = e.target.closest('[data-step]');
      if (st) { qty.value = Math.max(1, Math.min(999, (parseInt(qty.value, 10) || 1) + parseInt(st.dataset.step, 10))); syncWa(); }
      const th = e.target.closest('[data-img]');
      if (th) {
        $$('.thumb', root).forEach((b) => b.setAttribute('aria-current', b === th));
        const img = $('#mainImage img');
        img.removeAttribute('srcset'); img.src = imgs[parseInt(th.dataset.img, 10)];
      }
    });
    qty.addEventListener('input', syncWa);
    root.addEventListener('change', (e) => { if (e.target.name === 'pres') syncWa(); });
    syncWa();

    // Zoom al pasar el mouse (solo dispositivos con puntero fino)
    const mi = $('#mainImage');
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      mi.addEventListener('mousemove', (e) => {
        if (e.target.closest('.fav-btn')) { mi.classList.remove('zoom'); return; }
        const r = mi.getBoundingClientRect();
        const img = mi.querySelector('img');
        img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
        mi.classList.add('zoom');
      });
      mi.addEventListener('mouseleave', () => mi.classList.remove('zoom'));
    }

    // Relacionados: misma categoría, luego misma marca
    const related = all.filter((x) => x.id !== p.id && x.category === p.category)
      .concat(all.filter((x) => x.id !== p.id && x.category !== p.category && x.brand === p.brand))
      .slice(0, 4);
    if (related.length) {
      $('#related').hidden = false;
      $('#relatedGrid').innerHTML = related.map((x) => cardHTML(x)).join('');
      observeLazy($('#relatedGrid'));
    }
  }

  function notFound() {
    root.setAttribute('aria-busy', 'false');
    root.innerHTML = `<div class="not-found"><h1>Producto no encontrado</h1><p>Es posible que el enlace haya cambiado o el producto ya no esté disponible.</p>
      <a class="btn" href="catalogo.html">Ver todos los productos</a></div>`;
    $('#crumbName').textContent = 'No encontrado';
    $('#related').hidden = true;
    document.title = 'Producto no encontrado | IMG OIL S.A.S.';
  }

  loadProducts().then((all) => {
    setProducts(all);
    const p = all.find((x) => x.id === id);
    p ? render(p, all) : notFound();
  }).catch((err) => { console.error(err); notFound(); });
})();
