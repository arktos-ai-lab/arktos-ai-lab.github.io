// Corpora catalogue: client-side search over the prerendered list. No tracking, state lives in the URL hash.
(function () {
  var list = document.getElementById('results'); if (!list) return;
  var items = Array.prototype.slice.call(list.children);
  var q = document.getElementById('q'), lang = document.getElementById('lang'), sort = document.getElementById('sort');
  var aud = document.getElementById('aud'), count = document.getElementById('count'), none = document.getElementById('none');
  var reset = document.getElementById('reset');
  var chips = Array.prototype.slice.call(document.querySelectorAll('button.chip[data-mod],button.chip[data-tier]'));
  var order = items.slice();
  function norm(s) { return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, ''); }
  function on(c) { return c.getAttribute('aria-pressed') === 'true'; }
  function selected(attr) { return chips.filter(function (c) { return c.hasAttribute('data-' + attr) && on(c); }).map(function (c) { return c.getAttribute('data-' + attr); }); }
  function score(li, toks) {
    var hay = li.dataset.hay, name = li.dataset.name, s = 0, i, t;
    for (i = 0; i < toks.length; i++) {
      t = toks[i];
      if (name.indexOf(t) === 0) s += 8; else if (name.indexOf(' ' + t) >= 0) s += 6; else if (name.indexOf(t) >= 0) s += 4;
      else if (new RegExp('(^|[^a-z0-9])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(hay)) s += 2;
      else return -1;
    }
    return s;
  }
  function readHash() {
    var p = new URLSearchParams(location.hash.slice(1));
    q.value = p.get('q') || ''; lang.value = p.get('lang') || ''; sort.value = p.get('sort') || 'rel';
    var m = (p.get('mod') || '').split(','), t = (p.get('tier') || '').split(',');
    chips.forEach(function (c) { c.setAttribute('aria-pressed', (c.dataset.mod && m.indexOf(c.dataset.mod) >= 0) || (c.dataset.tier && t.indexOf(c.dataset.tier) >= 0) ? 'true' : 'false'); });
    aud.setAttribute('aria-pressed', p.get('aud') === '1' ? 'true' : 'false');
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim()); if (lang.value) p.set('lang', lang.value); if (sort.value !== 'rel') p.set('sort', sort.value);
    var m = selected('mod'), t = selected('tier'); if (m.length) p.set('mod', m.join(',')); if (t.length) p.set('tier', t.join(','));
    if (on(aud)) p.set('aud', '1');
    var h = p.toString(); history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  }
  function run() {
    var toks = norm(q.value).split(/\s+/).filter(Boolean), m = selected('mod'), t = selected('tier'), shown = [];
    items.forEach(function (li) {
      var ok = true, s = 0;
      if (m.length && !m.some(function (x) { return (' ' + li.dataset.mod + ' ').indexOf(' ' + x + ' ') >= 0; })) ok = false;
      if (ok && t.length && t.indexOf(li.dataset.tier) < 0) ok = false;
      if (ok && lang.value && (' ' + li.dataset.langs + ' ').indexOf(' ' + lang.value + ' ') < 0) ok = false;
      if (ok && on(aud) && li.dataset.basis !== 'audited') ok = false;
      if (ok && toks.length) { s = score(li, toks); if (s < 0) ok = false; }
      li.hidden = !ok; li._s = s; if (ok) shown.push(li);
    });
    var by = sort.value;
    shown.sort(function (a, b) {
      if (by === 'name') return a.dataset.name < b.dataset.name ? -1 : 1;
      if (by === 'rec' || !toks.length) return (b.dataset.records - a.dataset.records) || (a.dataset.name < b.dataset.name ? -1 : 1);
      return (b._s - a._s) || (b.dataset.records - a.dataset.records);
    });
    shown.forEach(function (li) { list.appendChild(li); });
    var active = toks.length || m.length || t.length || lang.value || on(aud);
    count.textContent = shown.length + (shown.length === 1 ? ' dataset' : ' datasets') + (active ? ' of ' + items.length : '');
    none.hidden = shown.length > 0; reset.hidden = !active; writeHash();
  }
  q.addEventListener('input', run); lang.addEventListener('change', run); sort.addEventListener('change', run);
  chips.concat([aud]).forEach(function (c) { c.addEventListener('click', function () { c.setAttribute('aria-pressed', on(c) ? 'false' : 'true'); run(); }); });
  reset.addEventListener('click', function () { q.value = ''; lang.value = ''; chips.concat([aud]).forEach(function (c) { c.setAttribute('aria-pressed', 'false'); }); run(); q.focus(); });
  window.addEventListener('hashchange', function () { readHash(); run(); });
  readHash(); run();
})();
