/* ElectroDB — Admin panel.
   Draft-based editing: changes are stored in this browser (localStorage)
   and exported as the data/*.json files, which are then committed to
   GitHub. Change ADMIN_PASSWORD below before real use; note a static site
   cannot truly hide this password — real access control arrives with the
   server (PHP) phase. */
(function () {
  'use strict';
  var ADMIN_PASSWORD = 'admin123';
  var DRAFT_KEY = 'edb_admin_draft_v1';
  var db = { categories: [], brands: [], series: [], products: [] };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function slugify(s) { return String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function fetchJson(p) { return fetch(p).then(function (r) { return r.json(); }); }
  function saveDraft() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(db)); } catch (e) {} renderAll(); }
  function download(name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'application/json' }));
    a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
  }

  /* ---------- gate ---------- */
  document.getElementById('gateBtn').addEventListener('click', tryGate);
  document.getElementById('gatePass').addEventListener('keydown', function (e) { if (e.key === 'Enter') tryGate(); });
  function tryGate() {
    if (document.getElementById('gatePass').value === ADMIN_PASSWORD) {
      document.getElementById('gate').hidden = true;
      document.getElementById('panel').hidden = false;
      loadData();
    } else document.getElementById('gateError').hidden = false;
  }

  /* ---------- data ---------- */
  function loadData() {
    var draft = null;
    try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) {}
    if (draft && draft.products) { db = draft; renderAll(); return; }
    Promise.all([fetchJson('data/categories.json'), fetchJson('data/brands.json'), fetchJson('data/series.json'), fetchJson('data/products.json')])
      .then(function (res) {
        db.categories = res[0].categories; db.brands = res[1].brands; db.series = res[2].series; db.products = res[3].products;
        renderAll();
      }).catch(function () { alert('Could not load data files.'); });
  }

  function renderAll() { fillSelects(); renderProducts(); renderBrands(); }

  function fillSelects() {
    var pb = document.getElementById('pBrand'), pc = document.getElementById('pCategory'), ps = document.getElementById('pSeries');
    var curB = pb.value, curC = pc.value, curS = ps.value;
    pb.innerHTML = db.brands.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + '</option>'; }).join('');
    pc.innerHTML = db.categories.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    ps.innerHTML = '<option value="">— None —</option>' + db.series.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('');
    if (curB) pb.value = curB; if (curC) pc.value = curC; if (curS) ps.value = curS;
  }

  function renderProducts() {
    var q = (document.getElementById('adminSearch').value || '').toLowerCase();
    var rows = db.products.filter(function (p) { return !q || p.name.toLowerCase().indexOf(q) !== -1; }).map(function (p) {
      var b = byId(db.brands, p.brandId);
      return '<tr><td>' + esc(p.name) + '<br><small>' + esc(b ? b.name : '') + ' · ' + esc(p.availability) + '</small></td>' +
        '<td style="white-space:nowrap"><button class="btn btn-light btn-sm" data-edit-product="' + p.id + '" type="button">Edit</button> ' +
        '<button class="btn btn-danger btn-sm" data-del-product="' + p.id + '" type="button">Delete</button></td></tr>';
    }).join('');
    document.getElementById('productTable').innerHTML = rows || '<tr><td>No products.</td></tr>';
    document.getElementById('productCount').textContent = db.products.length;
  }

  function renderBrands() {
    var rows = db.brands.map(function (b) {
      var n = db.products.filter(function (p) { return p.brandId === b.id; }).length;
      return '<tr><td>' + esc(b.name) + '<br><small>' + esc(b.country || '') + ' · ' + n + ' products</small></td>' +
        '<td style="white-space:nowrap"><button class="btn btn-light btn-sm" data-edit-brand="' + b.id + '" type="button">Edit</button> ' +
        '<button class="btn btn-danger btn-sm" data-del-brand="' + b.id + '" type="button">Delete</button></td></tr>';
    }).join('');
    document.getElementById('brandTable').innerHTML = rows || '<tr><td>No brands.</td></tr>';
    document.getElementById('brandCount').textContent = db.brands.length;
  }

  document.getElementById('adminSearch').addEventListener('input', renderProducts);

  /* ---------- product form ---------- */
  function resetProductForm() {
    document.getElementById('productForm').reset();
    document.getElementById('pId').value = '';
    document.getElementById('pScreen').value = 0;
    document.getElementById('productFormTitle').textContent = 'Add Product';
  }
  document.getElementById('productFormReset').addEventListener('click', resetProductForm);

  document.getElementById('productForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('pName').value.trim(); if (!name) return;
    var brandId = document.getElementById('pBrand').value;
    var brand = byId(db.brands, brandId);
    var specs = {};
    document.getElementById('pSpecs').value.split('\n').forEach(function (line) {
      var i = line.indexOf(':'); if (i > 0) specs[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    });
    var variants = document.getElementById('pVariants').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var parts = l.split('|').map(function (x) { return x.trim(); });
      return { name: parts[0] || '', ram: parts[1] || '', storage: parts[2] || '' };
    });
    var markets = [];
    if (document.getElementById('pMarketIN').checked) markets.push('IN');
    if (document.getElementById('pMarketINTL').checked) markets.push('INTL');
    var existingId = document.getElementById('pId').value;
    var baseSlug = slugify((brand ? brand.name + ' ' : '') + name);
    var p = {
      id: existingId || baseSlug,
      slug: existingId ? (byId(db.products, existingId) || {}).slug || baseSlug : baseSlug,
      name: name, brandId: brandId,
      categoryId: document.getElementById('pCategory').value,
      seriesId: document.getElementById('pSeries').value || '',
      modelNumbers: document.getElementById('pModels').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean),
      screenSizeInch: parseFloat(document.getElementById('pScreen').value) || 0,
      launchYear: parseInt(document.getElementById('pYear').value, 10) || '',
      availability: document.getElementById('pAvailability').value,
      markets: markets,
      image: document.getElementById('pImage').value.trim(),
      highlights: document.getElementById('pHighlights').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
      specs: specs, variants: variants
    };
    if (existingId) { var i = db.products.findIndex(function (x) { return x.id === existingId; }); if (i > -1) db.products[i] = p; }
    else {
      if (byId(db.products, p.id)) { alert('A product with this name already exists. Edit it instead.'); return; }
      db.products.push(p);
    }
    saveDraft(); resetProductForm(); alert('Product saved to draft. Download products.json to publish.');
  });

  /* ---------- brand form ---------- */
  function resetBrandForm() {
    document.getElementById('brandForm').reset();
    document.getElementById('bId').value = '';
    document.getElementById('brandFormTitle').textContent = 'Add Brand';
  }
  document.getElementById('brandFormReset').addEventListener('click', resetBrandForm);

  document.getElementById('brandForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('bName').value.trim(); if (!name) return;
    var markets = [];
    if (document.getElementById('bMarketIN').checked) markets.push('IN');
    if (document.getElementById('bMarketINTL').checked) markets.push('INTL');
    var existingId = document.getElementById('bId').value;
    var b = { id: existingId || slugify(name), name: name, country: document.getElementById('bCountry').value.trim(), markets: markets };
    if (existingId) { var i = db.brands.findIndex(function (x) { return x.id === existingId; }); if (i > -1) db.brands[i] = b; }
    else { if (byId(db.brands, b.id)) { alert('Brand already exists.'); return; } db.brands.push(b); }
    saveDraft(); resetBrandForm();
  });

  /* ---------- edit / delete (event delegation) ---------- */
  document.addEventListener('click', function (e) {
    var ep = e.target.getAttribute('data-edit-product'), dp = e.target.getAttribute('data-del-product');
    var eb = e.target.getAttribute('data-edit-brand'), dbn = e.target.getAttribute('data-del-brand');
    if (ep) {
      var p = byId(db.products, ep); if (!p) return;
      document.getElementById('pId').value = p.id;
      document.getElementById('pName').value = p.name;
      fillSelects();
      document.getElementById('pBrand').value = p.brandId;
      document.getElementById('pCategory').value = p.categoryId;
      document.getElementById('pSeries').value = p.seriesId || '';
      document.getElementById('pModels').value = (p.modelNumbers || []).join(', ');
      document.getElementById('pScreen').value = p.screenSizeInch || 0;
      document.getElementById('pYear').value = p.launchYear || '';
      document.getElementById('pAvailability').value = p.availability;
      document.getElementById('pMarketIN').checked = (p.markets || []).indexOf('IN') !== -1;
      document.getElementById('pMarketINTL').checked = (p.markets || []).indexOf('INTL') !== -1;
      document.getElementById('pImage').value = p.image || '';
      document.getElementById('pHighlights').value = (p.highlights || []).join('\n');
      document.getElementById('pSpecs').value = Object.keys(p.specs || {}).map(function (k) { return k + ': ' + p.specs[k]; }).join('\n');
      document.getElementById('pVariants').value = (p.variants || []).map(function (v) { return v.name + ' | ' + (v.ram || '') + ' | ' + (v.storage || ''); }).join('\n');
      document.getElementById('productFormTitle').textContent = 'Edit Product';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (dp && confirm('Delete this product from the draft?')) {
      db.products = db.products.filter(function (x) { return x.id !== dp; }); saveDraft();
    }
    if (eb) {
      var b = byId(db.brands, eb); if (!b) return;
      document.getElementById('bId').value = b.id;
      document.getElementById('bName').value = b.name;
      document.getElementById('bCountry').value = b.country || '';
      document.getElementById('bMarketIN').checked = (b.markets || []).indexOf('IN') !== -1;
      document.getElementById('bMarketINTL').checked = (b.markets || []).indexOf('INTL') !== -1;
      document.getElementById('brandFormTitle').textContent = 'Edit Brand';
    }
    if (dbn && confirm('Delete this brand? Its products will keep a broken brand link.')) {
      db.brands = db.brands.filter(function (x) { return x.id !== dbn; }); saveDraft();
    }
  });

  /* ---------- CSV ---------- */
  function parseCsv(text) {
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; } else cur += ch; }
      else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  document.getElementById('csvImport').addEventListener('change', function (e) {
    var file = e.target.files[0]; if (!file) return;
    file.text().then(function (text) {
      var rows = parseCsv(text); if (rows.length < 2) { alert('CSV looks empty.'); return; }
      var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
      var idx = function (n) { return head.indexOf(n); };
      var added = 0, skipped = 0;
      for (var r = 1; r < rows.length; r++) {
        var row = rows[r];
        var name = (row[idx('name')] || '').trim(); if (!name) { skipped++; continue; }
        var brandName = (row[idx('brand')] || '').trim();
        var brand = db.brands.filter(function (b) { return b.name.toLowerCase() === brandName.toLowerCase(); })[0];
        if (!brand) { brand = { id: slugify(brandName), name: brandName, country: '', markets: ['IN', 'INTL'] }; db.brands.push(brand); }
        var catName = (row[idx('category')] || '').trim();
        var cat = db.categories.filter(function (c) { return c.name.toLowerCase() === catName.toLowerCase() || c.id === slugify(catName); })[0];
        var marketsRaw = (row[idx('markets')] || 'IN,INTL').toUpperCase();
        var p = {
          id: '', slug: '', name: name, brandId: brand.id,
          categoryId: cat ? cat.id : 'smartphones', seriesId: '',
          modelNumbers: (row[idx('modelnumbers')] || '').split(';').map(function (x) { return x.trim(); }).filter(Boolean),
          screenSizeInch: parseFloat(row[idx('screensizeinch')]) || 0,
          launchYear: parseInt(row[idx('launchyear')], 10) || '',
          availability: (row[idx('availability')] || 'available').toLowerCase(),
          markets: ['IN', 'INTL'].filter(function (m) { return marketsRaw.indexOf(m) !== -1; }),
          image: (row[idx('image')] || '').trim(),
          highlights: (row[idx('highlights')] || '').split(';').map(function (x) { return x.trim(); }).filter(Boolean),
          specs: {}, variants: []
        };
        p.id = slugify(brand.name + ' ' + name); p.slug = p.id;
        if (byId(db.products, p.id)) { skipped++; continue; }
        db.products.push(p); added++;
      }
      saveDraft(); alert('CSV import done. Added: ' + added + ', skipped: ' + skipped + '. Download products.json (and brands.json if new brands were created) to publish.');
    });
  });

  document.getElementById('exportCsv').addEventListener('click', function () {
    var head = ['name', 'brand', 'category', 'modelNumbers', 'screenSizeInch', 'launchYear', 'availability', 'markets', 'image', 'highlights'];
    var lines = [head.join(',')];
    db.products.forEach(function (p) {
      var b = byId(db.brands, p.brandId), c = byId(db.categories, p.categoryId);
      lines.push([p.name, b ? b.name : '', c ? c.name : '', (p.modelNumbers || []).join(';'), p.screenSizeInch || '', p.launchYear || '', p.availability, (p.markets || []).join('+'), p.image || '', (p.highlights || []).join(';')].map(csvCell).join(','));
    });
    download('products.csv', lines.join('\n'), 'text/csv');
  });
  document.getElementById('exportBrandsCsv').addEventListener('click', function () {
    var lines = ['name,country,markets'];
    db.brands.forEach(function (b) { lines.push([b.name, b.country || '', (b.markets || []).join('+')].map(csvCell).join(',')); });
    download('brands.csv', lines.join('\n'), 'text/csv');
  });

  /* ---------- JSON download / restore ---------- */
  document.querySelectorAll('[data-dl]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-dl');
      var out = { version: 1, updated: new Date().toISOString().slice(0, 10) };
      out[key] = db[key];
      download(key + '.json', JSON.stringify(out, null, 2));
    });
  });
  document.getElementById('jsonImport').addEventListener('change', function (e) {
    var file = e.target.files[0]; if (!file) return;
    file.text().then(function (text) {
      try {
        var data = JSON.parse(text);
        ['categories', 'brands', 'series', 'products'].forEach(function (k) { if (Array.isArray(data[k])) db[k] = data[k]; });
        saveDraft(); alert('Data file loaded into the draft.');
      } catch (err) { alert('That file is not valid JSON data.'); }
    });
  });
  document.getElementById('discardDraft').addEventListener('click', function () {
    if (confirm('Discard all draft changes and reload the published site data?')) {
      localStorage.removeItem(DRAFT_KEY); loadData();
    }
  });
})();
