/* Popitchy portál – efekty a ovládací prvky nezávislé na datech:
   vlastní rozbalovací nabídky, vlna po kliknutí, náklon karet za kurzorem a hlídání nové verze. */
(function () {
  'use strict';
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  var app = document.getElementById('app');
  var CHEV = '<svg class="dd-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';

  // ---------- vlastní rozbalovací nabídka ----------
  var openDd = null;
  function closeDd() { if (!openDd) return; openDd.list.hidden = true; openDd.btn.setAttribute('aria-expanded', 'false'); openDd.wrap.classList.remove('open', 'up'); openDd = null; }
  function enhance(sel) {
    if (sel.__dd || sel.closest('.dd')) return; sel.__dd = true;
    var wrap = document.createElement('div'); wrap.className = 'dd' + (sel.classList.contains('auto') ? ' auto' : '');
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel); sel.classList.add('dd-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dd-btn'; btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    var lbl = document.createElement('span'); lbl.className = 'dd-lbl'; btn.appendChild(lbl); btn.insertAdjacentHTML('beforeend', CHEV);
    var list = document.createElement('div'); list.className = 'dd-list'; list.setAttribute('role', 'listbox'); list.hidden = true;
    var me = { wrap: wrap, btn: btn, list: list };
    function sync() { var o = sel.options[sel.selectedIndex]; lbl.textContent = o ? o.textContent : ''; Array.prototype.forEach.call(list.children, function (b, i) { b.classList.toggle('on', i === sel.selectedIndex); b.setAttribute('aria-selected', i === sel.selectedIndex ? 'true' : 'false'); }); }
    Array.prototype.forEach.call(sel.options, function (o, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'dd-opt'; b.setAttribute('role', 'option');
      var t = document.createElement('span'); t.textContent = o.textContent; b.appendChild(t); b.insertAdjacentHTML('beforeend', CHECK);
      b.addEventListener('click', function (e) { e.preventDefault(); sel.selectedIndex = i; sync(); closeDd(); btn.focus(); sel.dispatchEvent(new Event('change', { bubbles: true })); });
      list.appendChild(b);
    });
    function open() {
      closeDd(); list.hidden = false; btn.setAttribute('aria-expanded', 'true'); wrap.classList.add('open');
      var r = btn.getBoundingClientRect(), h = Math.min(list.scrollHeight, 280);
      wrap.classList.toggle('up', r.bottom + h + 16 > window.innerHeight && r.top > h + 16);
      openDd = me; var cur = list.children[sel.selectedIndex]; if (cur) cur.scrollIntoView({ block: 'nearest' });
    }
    btn.addEventListener('click', function (e) { e.preventDefault(); if (openDd === me) closeDd(); else open(); });
    wrap.addEventListener('keydown', function (e) {
      var opts = Array.prototype.slice.call(list.children), ix = opts.indexOf(document.activeElement);
      if (e.key === 'Escape' && openDd === me) { e.preventDefault(); closeDd(); btn.focus(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (openDd !== me) open(); var n = ix < 0 ? sel.selectedIndex : ix + (e.key === 'ArrowDown' ? 1 : -1); n = Math.max(0, Math.min(opts.length - 1, n)); if (opts[n]) opts[n].focus(); }
    });
    wrap.appendChild(btn); wrap.appendChild(list); sync();
  }
  function scan() { Array.prototype.forEach.call(app.querySelectorAll('select.in'), enhance); }
  new MutationObserver(scan).observe(app, { childList: true, subtree: true }); scan();
  document.addEventListener('click', function (e) { if (openDd && !openDd.wrap.contains(e.target)) closeDd(); });
  window.addEventListener('hashchange', closeDd);

  // ---------- vlna po kliknutí ----------
  var RIP = '.btn,.chip,.tabs a,.side nav a,.searchbtn,.seg button,.rolepick button,.dd-btn,.dd-opt,.cday,.bottom a,.bottom button,.wk,.pillinfo,.box,.back';
  if (!calm) document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest(RIP); if (!el || el.disabled) return;
    var r = el.getBoundingClientRect(), s = document.createElement('span'), d = Math.max(r.width, r.height) * 2;
    s.className = 'rp'; s.style.width = s.style.height = d + 'px'; s.style.left = (e.clientX - r.left - d / 2) + 'px'; s.style.top = (e.clientY - r.top - d / 2) + 'px';
    el.appendChild(s); setTimeout(function () { s.remove(); }, 650);
  }, { passive: true });

  // ---------- náklon karet za kurzorem ----------
  var TILT = '.kcard,.ready,.pcard,.kpi,.ecard,.tile,.hero';
  if (hover && !calm) {
    var cur = null, raf = 0, last = null;
    document.addEventListener('pointermove', function (e) {
      last = e; if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0; var el = last.target.closest && last.target.closest(TILT);
        if (cur && cur !== el) { cur.style.transform = ''; cur = null; }
        if (!el) return; cur = el;
        var r = el.getBoundingClientRect(), x = (last.clientX - r.left) / r.width - .5, y = (last.clientY - r.top) / r.height - .5, k = el.classList.contains('hero') ? 2.200 : 6;
        el.style.transform = 'perspective(900px) rotateX(' + (-y * k).toFixed(2) + 'deg) rotateY(' + (x * k).toFixed(2) + 'deg)';
      });
    }, { passive: true });
    document.addEventListener('pointerleave', function () { if (cur) { cur.style.transform = ''; cur = null; } });
  }

  // ---------- nová verze: nahoře se objeví pruh s tlačítkem Aktualizovat ----------
  var checking = false, bar = null;
  function update() {
    var jobs = [];
    if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
    if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (x) { return x.unregister(); })); }));
    Promise.all(jobs).catch(function () { /* i tak načteme znovu */ }).then(function () { location.replace(location.pathname + location.search + (location.search ? '&' : '?') + 'r=' + Date.now() + location.hash); });
  }
  function offer(v) {
    if (bar) return;
    bar = document.createElement('div'); bar.id = 'newver'; bar.setAttribute('role', 'status');
    var t = document.createElement('span'); t.textContent = 'Vyšla nová verze ' + v + '. Máš otevřenou ' + (window.PVERSION || '?') + '.';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn primary sm'; b.textContent = 'Aktualizovat';
    b.addEventListener('click', function () { b.disabled = true; b.textContent = 'Načítám…'; update(); });
    bar.appendChild(t); bar.appendChild(b); document.body.appendChild(bar);
  }
  function checkVersion() {
    if (checking || location.protocol !== 'https:') return; checking = true;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.v && j.v !== window.PVERSION) offer(j.v); })
      .catch(function () { /* zkusíme příště */ }).then(function () { checking = false; });
  }
  checkVersion();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkVersion(); });
  setInterval(checkVersion, 60000);
  window.PFX = { offer: offer };
})();
