/* season.js – seasonal dressing for the station websites (John, 18 Dec 2026).
   Christmas: now until the end of Mon 28 Dec 2026 (UK time). New Year (29 Dec – 3 Jan) is added later.
   From Mon 4 Jan 2027 it does nothing. Settings come from the <script> tag's data- attributes:
   data-line, data-c1, data-c2 (banner colours), data-text (banner text colour), data-link (optional), data-linktext. */
(function () {
  var me = document.currentScript;
  if (!me) return;
  var now = new Date();
  var XMAS_END = Date.UTC(2026, 11, 29, 0, 0, 0);          // 29 Dec 00:00 UK (GMT) – Christmas ends
  var force = /[?&]season=xmas\b/.test(location.search);   // preview: ?season=xmas
  if (!force && now.getTime() >= XMAS_END) return;

  var d = me.dataset || {};
  var line = d.line || 'Merry Christmas!';
  var c1 = d.c1 || '#b3122e', c2 = d.c2 || '#0f6b3a', tc = d.text || '#ffffff';

  var css =
    '.ssn-bar{position:relative;z-index:50;display:flex;align-items:center;justify-content:center;gap:.6em;' +
    'padding:.55em 2.6em .55em 1em;background:linear-gradient(90deg,' + c1 + ',' + c2 + ');color:' + tc + ';' +
    'font:600 15px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:center;' +
    'box-shadow:inset 0 -3px 0 rgba(255,215,90,.85)}' +
    '.ssn-bar a{color:inherit;text-decoration:underline;text-underline-offset:2px;white-space:nowrap}' +
    '.ssn-bar svg{flex:0 0 auto;width:26px;height:26px}' +
    '.ssn-x{position:absolute;right:.5em;top:50%;transform:translateY(-50%);background:none;border:0;color:inherit;' +
    'font-size:20px;line-height:1;cursor:pointer;opacity:.8;padding:.2em .4em}' +
    '.ssn-x:hover{opacity:1}' +
    '.ssn-lights{height:14px;background:radial-gradient(circle at 7px 7px,#ffd75a 0 3px,transparent 4px) 0 0/28px 14px,' +
    'radial-gradient(circle at 21px 7px,#ff4d6d 0 3px,transparent 4px) 0 0/28px 14px,' +
    'linear-gradient(#0000 6px,rgba(0,0,0,.25) 6px 8px,#0000 8px);position:relative;z-index:49;' +
    'animation:ssn-tw 2.4s steps(2) infinite}' +
    '@keyframes ssn-tw{50%{filter:hue-rotate(160deg) brightness(1.15)}}' +
    '.ssn-snow{position:fixed;inset:0;pointer-events:none;z-index:9998}' +
    '@media (prefers-reduced-motion:reduce){.ssn-lights{animation:none}}' +
    '@media (max-width:600px){.ssn-bar{font-size:13.5px}.ssn-bar svg{width:20px;height:20px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var holly = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#1f7a3a" d="M16 15c-3-6-9-7-13-5 2 1 2 3 1 5 3-1 4 1 4 3 2-2 5-3 8-3z"/>' +
    '<path fill="#1f7a3a" d="M16 15c3-6 9-7 13-5-2 1-2 3-1 5-3-1-4 1-4 3-2-2-5-3-8-3z"/>' +
    '<circle cx="13" cy="17" r="3" fill="#d4142f"/><circle cx="19" cy="17" r="3" fill="#d4142f"/><circle cx="16" cy="13.5" r="3" fill="#e8213d"/></svg>';

  function start() {
    try { if (sessionStorage.getItem('ssn-x') === '1') return snow(); } catch (e) {}
    var bar = document.createElement('div');
    bar.className = 'ssn-bar'; bar.setAttribute('role', 'note');
    var link = d.link ? ' <a href="' + d.link + '">' + (d.linktext || 'Listen live') + ' →</a>' : '';
    bar.innerHTML = holly + '<span>' + line + link + '</span>' + holly +
      '<button type="button" class="ssn-x" aria-label="Hide the Christmas message">×</button>';
    var lights = document.createElement('div'); lights.className = 'ssn-lights'; lights.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(lights, document.body.firstChild);
    document.body.insertBefore(bar, document.body.firstChild);
    bar.querySelector('.ssn-x').onclick = function () {
      bar.remove(); lights.remove();
      try { sessionStorage.setItem('ssn-x', '1'); } catch (e) {}
    };
    snow();
  }

  function snow() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cv = document.createElement('canvas'); cv.className = 'ssn-snow'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var g = cv.getContext('2d'), W, H, flakes = [], dpr = Math.min(window.devicePixelRatio || 1, 2);
    function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var n = W < 600 ? 35 : 70;
    for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6,
      s: .3 + Math.random() * .9, w: Math.random() * 6.28, a: .45 + Math.random() * .45 });
    var run = true;
    document.addEventListener('visibilitychange', function () { run = !document.hidden; if (run) requestAnimationFrame(step); });
    function step() {
      if (!run) return;
      g.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i]; f.y += f.s; f.w += .01; f.x += Math.sin(f.w) * .35;
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
        g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fillStyle = 'rgba(232,240,252,' + f.a + ')';
        g.shadowColor = 'rgba(70,90,130,.55)'; g.shadowBlur = 3; g.fill();
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
