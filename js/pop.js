/* pop!tchy – „pop“ jako citoslovce: prasknutí, které značku provází všude.
   Jeden soubor pro portál i web. Nezávisí na datech ani na zbytku aplikace.
   POP.burst(x, y, volby)  malé prasknutí (kroužek + paprsky + tečky)
   POP.big(x, y)           malý ohňostroj s nálepkou „pop!“ pro velké chvíle
   POP.bubbles(prvek, n, pres_cele_okno)   vznášející se bubliny, které prasknou pod kurzorem nebo prstem */
(function () {
  'use strict';
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLS = ['#D4FF3A', '#FF4F9A', '#A98BFF', '#F4F2EC'];
  var CSS =
    '.pp{position:fixed;left:0;top:0;width:0;height:0;z-index:9999;pointer-events:none}' +
    '.pp i{position:absolute;left:0;top:0;display:block;pointer-events:none;will-change:transform,opacity}' +
    '.pp .pp-ring{border-radius:50%;border:3px solid;box-sizing:border-box}' +
    '.pp .pp-ray{border-radius:3px;transform-origin:50% 100%}' +
    '.pp .pp-dot{border-radius:50%}' +
    '.pp .pp-word{left:auto;top:auto;font:800 15px/1 Unbounded,"Arial Black",system-ui,sans-serif;font-style:normal;letter-spacing:-.02em;padding:7px 11px 8px;border-radius:10px;background:#D4FF3A;color:#0C0A1A;border:2px solid #0C0A1A;box-shadow:3px 3px 0 #0C0A1A;white-space:nowrap}' +
    '.pp .pp-word b{color:#FF4F9A;-webkit-text-stroke:1px #0C0A1A;font-weight:800;display:inline-block;rotate:9deg;margin-left:1px}' +
    '.pp-bubs{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:-1}' +
    '.pp-k{animation:ppk .34s cubic-bezier(.3,1.7,.5,1)}@keyframes ppk{0%{scale:.9}60%{scale:1.06}}' +
    '.pp-bub{position:absolute;display:block;border-radius:50%;border:2px solid var(--bc);background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.5) 0 9%,transparent 10%),radial-gradient(circle at 50% 50%,transparent 55%,var(--bf) 100%);opacity:.75;animation:ppfloat var(--bt) ease-in-out infinite alternate,ppin .5s cubic-bezier(.3,1.7,.5,1) backwards;will-change:transform}' +
    '.pp-bubs.wide{position:fixed}' +
    '.pp-bub.gone{visibility:hidden}' +
    '@keyframes ppfloat{from{transform:translate(0,0)}to{transform:translate(var(--bx),var(--by))}}' +
    '@keyframes ppin{from{scale:0;opacity:0}}' +
    '@media (prefers-reduced-motion: reduce){.pp-bub{animation:none}}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  function el(cls, w, h, bg) { var i = document.createElement('i'); i.className = cls; i.style.width = w + 'px'; i.style.height = h + 'px'; if (bg) i.style.background = bg; return i; }
  function fly(node, frames, ms, delay, ease) { return node.animate(frames, { duration: ms, delay: delay || 0, easing: ease || 'cubic-bezier(.15,.75,.3,1)', fill: 'both' }); }

  function burst(x, y, o) {
    if (calm || !document.body.animate) return;
    o = o || {};
    var s = o.size || 1, n = o.rays || 8, c1 = o.color || COLS[0], c2 = o.color2 || COLS[1], R = 34 * s, rot = o.rot == null ? Math.random() * 360 : o.rot;
    var box = document.createElement('div'); box.className = 'pp'; box.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    // kroužek: bublina, která právě praskla
    var ring = el('pp-ring', R * 2, R * 2); ring.style.borderColor = c1; ring.style.margin = (-R) + 'px 0 0 ' + (-R) + 'px';
    box.appendChild(ring);
    fly(ring, [{ transform: 'scale(.2)', opacity: 1, borderWidth: (5 * s) + 'px' }, { transform: 'scale(1)', opacity: 0, borderWidth: '1px' }], 380);
    // paprsky
    for (var i = 0; i < n; i++) {
      var a = rot + 360 * i / n, len = (i % 2 ? 10 : 15) * s, w = Math.max(3, 4 * s);
      var ray = el('pp-ray', w, len, i % 2 ? c2 : c1); ray.style.margin = (-len) + 'px 0 0 ' + (-w / 2) + 'px';
      box.appendChild(ray);
      fly(ray, [
        { transform: 'rotate(' + a + 'deg) translateY(' + (-R * .35) + 'px) scaleY(.2)', opacity: 1 },
        { transform: 'rotate(' + a + 'deg) translateY(' + (-R * .95) + 'px) scaleY(1)', opacity: 1, offset: .45 },
        { transform: 'rotate(' + a + 'deg) translateY(' + (-R * 1.45) + 'px) scaleY(0)', opacity: 0 }
      ], 460);
    }
    // tečky mezi paprsky
    if (o.dots !== false) for (var k = 0; k < Math.round(n / 2); k++) {
      var b = (rot + 360 * (k * 2 + 1) / n + 20) * Math.PI / 180, d = R * (1.5 + Math.random() * .6), ds = (5 + Math.random() * 3) * s;
      var dot = el('pp-dot', ds, ds, COLS[(k + 2) % COLS.length]); dot.style.margin = (-ds / 2) + 'px 0 0 ' + (-ds / 2) + 'px';
      box.appendChild(dot);
      fly(dot, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(b) * d + 'px,' + Math.sin(b) * d + 'px) scale(.2)', opacity: 0 }], 560, 40);
    }
    if (o.word) {
      var wd = document.createElement('i'); wd.className = 'pp-word'; wd.innerHTML = 'pop<b>!</b>';
      wd.style.left = (R * .5) + 'px'; wd.style.bottom = (R * .7) + 'px';
      if (x > window.innerWidth - 150) { wd.style.left = 'auto'; wd.style.right = (R * .5) + 'px'; }
      box.appendChild(wd);
      fly(wd, [
        { transform: 'scale(0) rotate(-24deg)', opacity: 0 },
        { transform: 'scale(1.18) rotate(-6deg)', opacity: 1, offset: .22 },
        { transform: 'scale(1) rotate(-9deg)', opacity: 1, offset: .34 },
        { transform: 'scale(1) rotate(-9deg)', opacity: 1, offset: .78 },
        { transform: 'scale(.9) rotate(-9deg) translateY(-14px)', opacity: 0 }
      ], 1150, 60, 'ease-out');
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, o.word ? 1300 : 700);
  }

  // malý ohňostroj: hlavní prasknutí s nálepkou a dvě menší kolem
  function big(x, y) {
    if (calm) return;
    burst(x, y, { size: 1.7, rays: 12, word: true });
    setTimeout(function () { burst(x - 70 - Math.random() * 50, y + 20 - Math.random() * 70, { size: 1, color: COLS[1], color2: COLS[2] }); }, 150);
    setTimeout(function () { burst(x + 80 + Math.random() * 50, y + 40 - Math.random() * 60, { size: 1.2, color: COLS[2], color2: COLS[0] }); }, 300);
  }

  // bubliny: pomalu se vznášejí, prasknou, když se jich dotkne kurzor nebo prst, a za chvíli naskočí jinde
  function bubbles(host, n, wide) {
    if (!host || host.querySelector(':scope > .pp-bubs')) return;
    var layer = document.createElement('div'); layer.className = 'pp-bubs' + (wide ? ' wide' : ''); layer.setAttribute('aria-hidden', 'true');
    var small = window.innerWidth < 700, list = [];
    n = n || (small ? 4 : 7);
    function place(b) {
      var size = (small ? 20 : 26) + Math.random() * (small ? 26 : 46), col = COLS[Math.floor(Math.random() * 3)];
      b.r = size / 2; b.col = col;
      b.style.width = b.style.height = size + 'px';
      b.style.left = (3 + Math.random() * 90) + '%'; b.style.top = (6 + Math.random() * 80) + '%';
      b.style.setProperty('--bc', col); b.style.setProperty('--bf', col + '33');
      b.style.setProperty('--bx', (Math.random() * 60 - 30) + 'px'); b.style.setProperty('--by', (-20 - Math.random() * 50) + 'px');
      b.style.setProperty('--bt', (5 + Math.random() * 6) + 's');
    }
    for (var i = 0; i < n; i++) { var b = document.createElement('i'); b.className = 'pp-bub'; place(b); layer.appendChild(b); list.push(b); }
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.style.isolation = 'isolate';
    host.insertBefore(layer, host.firstChild);
    function popAt(cx, cy, slack) {
      list.forEach(function (b) {
        if (b.gone) return;
        var r = b.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2;
        if (Math.hypot(cx - bx, cy - by) > b.r + slack) return;
        b.gone = true; b.classList.add('gone');
        burst(bx, by, { size: Math.max(.6, b.r / 26), rays: 6, color: b.col, color2: b.col, dots: false });
        setTimeout(function () { if (!layer.isConnected) return; place(b); b.classList.remove('gone'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; b.gone = false; }, 2600 + Math.random() * 2400);
      });
    }
    var tgt = wide ? window : host;
    function mv(e) { if (!layer.isConnected) { if (wide) { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerdown', dn); } return; } if (e.pointerType !== 'touch') popAt(e.clientX, e.clientY, 2); }
    function dn(e) { if (layer.isConnected) popAt(e.clientX, e.clientY, 14); }
    tgt.addEventListener('pointermove', mv, { passive: true }); tgt.addEventListener('pointerdown', dn, { passive: true });
  }

  // prasknutí pod kliknutím na hlavní tlačítka a zaškrtávátka
  var HOT = '.btn.primary,.btn.lime,.btn.pink,.box,.starbtn,.pp-hot';
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest(HOT); if (!t || t.disabled || !e.clientX) return;
    burst(e.clientX, e.clientY, { size: .62, rays: 6, dots: false });
  }, true);
  // stisk: tlačítko se zmáčkne a vyskočí zpět
  if (!calm) document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.btn,.chip,.tabs a,.seg button,.qa a,.qa button'); if (!t || t.disabled) return;
    t.classList.remove('pp-k'); void t.offsetWidth; t.classList.add('pp-k'); setTimeout(function () { t.classList.remove('pp-k'); }, 380);
  }, true);

  window.POP = { burst: burst, big: big, bubbles: bubbles, calm: calm };
})();
