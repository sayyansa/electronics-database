/* ElectroDB — homepage: load data, search, filters, compare selection */
(function () {
  'use strict';
  var state = { categories: [], brands: [], series: [], products: [], market: 'ALL', compare: [] };
  try { state.compare = JSON.parse(localStorage.getItem('edb_compare') || '[]'); } catch (e) { state.compare = []; }

  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function fetchJson(path) { return fetch(path).then(function (r) { if (!r.ok) throw new Error(path); return r.json(); }); }

  Promise.all([
    fetchJson('data/categories.json'), fetchJson('data/brands.json'),
    fetchJson('data/series.json'), fetchJson('data/products.json')
  ]).then(function (res) {
    state.categories = res[0].categories; state.brands = res[1].brands;
    state.series = res[2].series; state.products = res[3].products;
    buildFilters(); buildCategories(); render();
  }).catch(function () {
    document.getElementById('productGrid').innerHTML = '<p class="no-results">Could not load the database files. Please try again later.</p>';
  });

  function buildCategories() {
    var wrap = document.getElementById('categoryGrid');
    wrap.innerHTML = state.categories.map(function (c) {
      var n = state.products.filter(function (p) { return p.categoryId === c.id; }).length;
      return '<div class="category-card" data-cat="' + c.id + '"><span class="cat-icon">' + esc(c.icon || '📦') + '</span>' +
        esc(c.name) + '<span class="cat-count"><br>' + n + ' products</span></div>';
    }).join('');
    wrap.addEventListener('click', function (e) {
      var card = e.target.closest('.category-card'); if (!card) return;
      document.getElementById('filterCategory').value = card.getAttribute('data-cat');
      render(); document.getElementById('productGrid').scrollIntoView({ behavior: 'smooth' });
    });
  }

  function buildFilters() {
    var cat = document.getElementById('filterCategory'), br = document.getElementById('filterBrand'), se = document.getElementById('filterSeries');
    state.categories.forEach(function (c) { cat.insertAdjacentHTML('beforeend', '<option value="' + c.id + '">' + esc(c.name) + '</option>'); });
    state.brands.forEach(function (b) { br.insertAdjacentHTML('beforeend', '<option value="' + b.id + '">' + esc(b.name) + '</option>'); });
    state.series.forEach(function (s) { se.insertAdjacentHTML('beforeend', '<option value="' + s.id + '">' + esc(s.name) + '</option>'); });
    ['filterCategory', 'filterBrand', 'filterSeries', 'filterScreen', 'filterAvailability'].forEach(function (id) {
      document.getElementById(id).addEventListener('change', render);
    });
    document.getElementById('globalSearch').addEventListener('input', render);
    document.getElementById('clearFilters').addEventListener('click', function () {
      ['filterCategory', 'filterBrand', 'filterSeries', 'filterScreen', 'filterAvailability'].forEach(function (id) { document.getElementById(id).value = ''; });
      document.getElementById('globalSearch').value = ''; render();
    });
    document.querySelectorAll('.market-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.market-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active'); state.market = btn.getAttribute('data-market'); render();
      });
    });
  }

  function screenMatch(p, range) {
    if (!range) return true;
    var parts = range.split('-'), lo = parseFloat(parts[0]), hi = parseFloat(parts[1]);
    var s = parseFloat(p.screenSizeInch) || 0;
    if (s === 0) return lo === 0;
    return s >= lo && s < hi || (lo === 0 && s <= hi);
  }

  function filtered() {
    var q = document.getElementById('globalSearch').value.trim().toLowerCase();
    var cat = document.getElementById('filterCategory').value, br = document.getElementById('filterBrand').value,
        se = document.getElementById('filterSeries').value, sc = document.getElementById('filterScreen').value,
        av = document.getElementById('filterAvailability').value;
    return state.products.filter(function (p) {
      if (state.market !== 'ALL' && (p.markets || []).indexOf(state.market) === -1) return false;
      if (cat && p.categoryId !== cat) return false;
      if (br && p.brandId !== br) return false;
      if (se && p.seriesId !== se) return false;
      if (av && p.availability !== av) return false;
      if (!screenMatch(p, sc)) return false;
      if (q) {
        var brand = byId(state.brands, p.brandId), series = byId(state.series, p.seriesId);
        var hay = (p.name + ' ' + (brand ? brand.name : '') + ' ' + (series ? series.name : '') + ' ' + (p.modelNumbers || []).join(' ')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function render() {
    var list = filtered();
    document.getElementById('resultCount').textContent = list.length + ' product' + (list.length === 1 ? '' : 's') + ' found';
    document.getElementById('noResults').hidden = list.length > 0;
    document.getElementById('productGrid').innerHTML = list.map(function (p) {
      var brand = byId(state.brands, p.brandId);
      var hl = (p.highlights || []).slice(0, 3).map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('');
      var markets = (p.markets || []).map(function (m) { return '<span class="badge badge-market">' + (m === 'IN' ? 'India' : 'International') + '</span>'; }).join(' ');
      var checked = state.compare.indexOf(p.id) !== -1 ? 'checked' : '';
      return '<article class="product-card">' +
        (p.image ? '<img class="p-img" src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy">' : '') +
        '<span class="p-brand">' + esc(brand ? brand.name : '') + '</span>' +
        '<h3><a href="product.html?slug=' + encodeURIComponent(p.slug) + '">' + esc(p.name) + '</a></h3>' +
        '<span class="p-meta">' + (p.screenSizeInch ? p.screenSizeInch + '-inch · ' : '') + esc(p.launchYear || '') + '</span>' +
        '<span class="badge badge-' + esc(p.availability) + '">' + esc(p.availability) + '</span> ' + markets +
        (hl ? '<ul class="p-highlights">' + hl + '</ul>' : '') +
        '<div class="card-actions"><label class="compare-check"><input type="checkbox" class="cmp" data-id="' + p.id + '" ' + checked + '> Compare</label>' +
        '<a class="btn btn-light btn-sm" href="product.html?slug=' + encodeURIComponent(p.slug) + '">Details</a></div>' +
        '</article>';
    }).join('');
    document.querySelectorAll('.cmp').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-id');
        if (cb.checked) { if (state.compare.length >= 3) { cb.checked = false; alert('You can compare up to 3 products.'); return; } state.compare.push(id); }
        else state.compare = state.compare.filter(function (x) { return x !== id; });
        localStorage.setItem('edb_compare', JSON.stringify(state.compare)); renderTray();
      });
    });
    renderTray();
  }

  function renderTray() {
    var tray = document.getElementById('compareTray');
    if (state.compare.length === 0) { tray.hidden = true; return; }
    tray.hidden = false;
    document.getElementById('compareTrayText').textContent = state.compare.length + ' selected for comparison';
    document.getElementById('compareClear').onclick = function () {
      state.compare = []; localStorage.setItem('edb_compare', '[]'); render();
    };
  }
})();
