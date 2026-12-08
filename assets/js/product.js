/* ElectroDB — product detail page (?slug=...) */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fetchJson(p) { return fetch(p).then(function (r) { return r.json(); }); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function label(key) { return key.replace(/([A-Z])/g, ' $1').replace(/^./, function (c) { return c.toUpperCase(); }); }

  var slug = new URLSearchParams(location.search).get('slug');
  var root = document.getElementById('productRoot');
  if (!slug) { root.innerHTML = '<p class="no-results">No product selected.</p>'; return; }

  Promise.all([fetchJson('data/products.json'), fetchJson('data/brands.json'), fetchJson('data/categories.json'), fetchJson('data/series.json')])
    .then(function (res) {
      var p = null;
      res[0].products.forEach(function (x) { if (x.slug === slug) p = x; });
      if (!p) { root.innerHTML = '<p class="no-results">Product not found.</p>'; return; }
      var brand = byId(res[1].brands, p.brandId), cat = byId(res[2].categories, p.categoryId), series = byId(res[3].series, p.seriesId);
      document.getElementById('pageTitle').textContent = p.name + ' — Full Specifications | ElectroDB';
      document.getElementById('pageDesc').setAttribute('content', p.name + ' full specifications, variants and market availability on ElectroDB.');

      var markets = (p.markets || []).map(function (m) { return '<span class="badge badge-market">' + (m === 'IN' ? '🇮🇳 India' : '🌐 International') + '</span>'; }).join(' ');
      var hero = '<section class="product-hero">' +
        (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" style="max-height:260px;border-radius:12px">' : '') +
        '<span class="p-brand">' + esc(brand ? brand.name : '') + (series ? ' · ' + esc(series.name) : '') + '</span>' +
        '<h1>' + esc(p.name) + '</h1>' +
        '<span class="badge badge-' + esc(p.availability) + '">' + esc(p.availability) + '</span>' +
        '<div class="chip-row">' + markets +
        (cat ? '<span class="badge badge-market">' + esc(cat.name) + '</span>' : '') +
        (p.launchYear ? '<span class="badge badge-market">Launched ' + esc(p.launchYear) + '</span>' : '') +
        (p.screenSizeInch ? '<span class="badge badge-market">' + esc(p.screenSizeInch) + '-inch display</span>' : '') + '</div>' +
        ((p.highlights || []).length ? '<ul class="p-highlights">' + p.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="card-actions"><button class="btn btn-primary" id="addCompare" type="button">Add to Compare</button></div></section>';

      var specRows = Object.keys(p.specs || {}).map(function (k) {
        return '<tr><td>' + esc(label(k)) + '</td><td>' + esc(p.specs[k]) + '</td></tr>';
      }).join('');
      var specs = specRows ? '<section class="spec-block"><h2>Specifications</h2><div class="table-wrap"><table>' + specRows + '</table></div></section>' : '';

      var variantRows = (p.variants || []).map(function (v) {
        return '<tr><td>' + esc(v.name) + '</td><td>' + esc(v.ram || '—') + '</td><td>' + esc(v.storage || '—') + '</td></tr>';
      }).join('');
      var variants = variantRows ? '<section class="spec-block"><h2>Variants</h2><div class="table-wrap"><table><tr><th>Variant</th><th>RAM / Memory</th><th>Storage / Size</th></tr>' + variantRows + '</table></div></section>' : '';

      var models = (p.modelNumbers || []).length ? '<section class="spec-block"><h2>Model Numbers</h2><p>' + p.modelNumbers.map(esc).join(', ') + '</p></section>' : '';

      root.innerHTML = hero + specs + variants + models;
      document.getElementById('addCompare').addEventListener('click', function () {
        var list = [];
        try { list = JSON.parse(localStorage.getItem('edb_compare') || '[]'); } catch (e) {}
        if (list.indexOf(p.id) === -1) {
          if (list.length >= 3) { alert('Compare list already has 3 products.'); return; }
          list.push(p.id); localStorage.setItem('edb_compare', JSON.stringify(list));
        }
        location.href = 'compare.html';
      });
    })
    .catch(function () { root.innerHTML = '<p class="no-results">Could not load the database files.</p>'; });
})();
