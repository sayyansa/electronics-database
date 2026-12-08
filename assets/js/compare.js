/* ElectroDB — side-by-side comparison from localStorage selection */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fetchJson(p) { return fetch(p).then(function (r) { return r.json(); }); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function label(key) { return key.replace(/([A-Z])/g, ' $1').replace(/^./, function (c) { return c.toUpperCase(); }); }

  var root = document.getElementById('compareRoot');
  var ids = [];
  try { ids = JSON.parse(localStorage.getItem('edb_compare') || '[]'); } catch (e) {}
  if (!ids.length) {
    root.innerHTML = '<p class="no-results">No products selected yet. Go to the <a href="index.html">homepage</a>, tick “Compare” on up to 3 products, then come back here.</p>';
    return;
  }

  Promise.all([fetchJson('data/products.json'), fetchJson('data/brands.json')]).then(function (res) {
    var products = ids.map(function (id) { return byId(res[0].products, id); }).filter(Boolean);
    if (!products.length) { root.innerHTML = '<p class="no-results">Selected products were not found in the database.</p>'; return; }

    var keys = [];
    products.forEach(function (p) { Object.keys(p.specs || {}).forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); }); });

    function row(name, fn) {
      return '<tr><td>' + esc(name) + '</td>' + products.map(function (p) { return '<td>' + fn(p) + '</td>'; }).join('') + '</tr>';
    }
    var html = '<div class="table-wrap"><table><tr><th></th>' + products.map(function (p) {
      var b = byId(res[1].brands, p.brandId);
      return '<th><a href="product.html?slug=' + encodeURIComponent(p.slug) + '">' + esc(p.name) + '</a><br><small>' + esc(b ? b.name : '') + '</small></th>';
    }).join('') + '</tr>';
    html += row('Availability', function (p) { return '<span class="badge badge-' + esc(p.availability) + '">' + esc(p.availability) + '</span>'; });
    html += row('Markets', function (p) { return (p.markets || []).map(function (m) { return m === 'IN' ? 'India' : 'International'; }).join(', '); });
    html += row('Launch Year', function (p) { return esc(p.launchYear || '—'); });
    html += row('Screen Size', function (p) { return p.screenSizeInch ? esc(p.screenSizeInch) + ' inch' : '—'; });
    html += row('Model Numbers', function (p) { return esc((p.modelNumbers || []).join(', ') || '—'); });
    html += row('Variants', function (p) { return (p.variants || []).map(function (v) { return esc(v.name); }).join('<br>') || '—'; });
    keys.forEach(function (k) { html += row(label(k), function (p) { return esc((p.specs || {})[k] || '—'); }); });
    html += '</table></div><p style="margin-top:16px"><button class="btn btn-light" id="clearCmp" type="button">Clear Comparison</button></p>';
    root.innerHTML = html;
    document.getElementById('clearCmp').addEventListener('click', function () {
      localStorage.setItem('edb_compare', '[]'); location.reload();
    });
  }).catch(function () { root.innerHTML = '<p class="no-results">Could not load the database files.</p>'; });
})();
