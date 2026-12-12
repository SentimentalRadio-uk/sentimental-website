/* DAX: send the listener's TCF consent string to Revma (gdpr_consent=). Needs an IAB TCF CMP on the page; without one nothing changes. */
(function(w){if(w.daxStream)return;var tc='';function hook(){if(typeof w.__tcfapi!=='function')return false;try{w.__tcfapi('addEventListener',2,function(d,ok){if(ok&&d&&d.tcString&&(d.eventStatus==='tcloaded'||d.eventStatus==='useractioncomplete'))tc=d.tcString})}catch(e){}return true}if(!hook()){var n=0,t=setInterval(function(){if(hook()||++n>40)clearInterval(t)},500)}w.daxStream=function(b){return b+(b.indexOf('?')<0?'?':'&')+'t='+Date.now()+(tc?'&gdpr_consent='+encodeURIComponent(tc):'')}})(window);
/* Sentimental Radio – player, live song feed, schedule, catch-up, playlist search, cookie consent */
(function () {
  var SR = window.SR || {}, au = document.getElementById('radio'), $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var cur = null;

  /* ---------- live radio ---------- */
  function playing(on) { document.body.classList.toggle('is-playing', on); var b = $('#listen'); if (b) { b.setAttribute('aria-pressed', on); $('.listen__t', b).textContent = on ? 'Stop' : 'Listen live'; } $$('[data-play]').forEach(function (x) { if (x.classList.contains('btn')) x.textContent = on ? '■ Stop' : '▶ Listen live'; }); }
  function play() { au.src = daxStream(SR.stream); au.play().catch(function () { }); }
  function stop() { au.pause(); au.removeAttribute('src'); au.load(); }
  function toggle() { au.paused || !au.src ? play() : stop(); }
  if (au) {
    au.addEventListener('playing', function () { playing(true); meta(); });
    au.addEventListener('pause', function () { playing(false); });
    $$('#listen,[data-play]').forEach(function (b) { b.addEventListener('click', toggle); });
  }
  var NM = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.MediaSession;
  function meta() {
    var n = cur || { title: 'Sentimental Radio', artist: 'Every track takes you back' }, art = n.art || location.origin + '/brand/icon-512.png';
    try { if ('mediaSession' in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: n.title, artist: n.artist + ' · Sentimental Radio', artwork: [{ src: art, sizes: '512x512' }] }); navigator.mediaSession.setActionHandler('play', play); navigator.mediaSession.setActionHandler('pause', stop); } } catch (e) { }
    try { if (NM) { NM.setMetadata({ title: n.title, artist: n.artist + ' · Sentimental Radio', artwork: [{ src: art, sizes: '512x512' }] }); NM.setPlaybackState({ playbackState: au.paused ? 'paused' : 'playing' }); NM.setActionHandler({ action: 'play' }, play); NM.setActionHandler({ action: 'pause' }, stop); } } catch (e) { }
  }

  /* ---------- songs ---------- */
  function q(s) { return encodeURIComponent((s.artist + ' ' + s.title.replace(/\(.*?\)/g, '')).trim()); }
  function buy(s) {
    var ap = s.apple || ('https://music.apple.com/gb/search?term=' + q(s));
    return '<a target="_blank" rel="noopener" href="' + esc(ap) + '">Apple Music</a><a target="_blank" rel="noopener" href="https://www.amazon.co.uk/s?k=' + q(s) + '&i=digital-music">Amazon</a><a target="_blank" rel="noopener" href="https://open.spotify.com/search/' + q(s) + '">Spotify</a>';
  }
  function when(s) { try { return new Date(s.at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/London' }).replace(' ', ''); } catch (e) { return ''; } }
  function card(s) { var a = s.art || '/brand/icon-512.png'; return '<li class="song"><img loading="lazy" alt="" src="' + esc(a) + '" onerror="this.onerror=null;this.src=\'/brand/icon-512.png\'"><div><time>' + esc(when(s)) + '</time><b>' + esc(s.title) + '</b><span>' + esc(s.artist) + '</span><span class="buy">' + buy(s) + '</span></div></li>'; }
  var last = '';
  function show(d) {
    var list = (d && d.recent) || []; if (!list.length) return;
    var n = list[0]; cur = n; var key = n.artist + '|' + n.title;
    if (key !== last) {
      last = key;
      var np = $('#np'); if (np) { np.hidden = false; $('#np-title').textContent = n.title; $('#np-artist').textContent = n.artist; $('#np-art').src = n.art || '/brand/icon-192.png'; }
      [['hn', 'hn'], ['pl', 'pl']].forEach(function (p) { var t = $('#' + p[0] + '-title'); if (t) { t.textContent = n.title; $('#' + p[0] + '-artist').textContent = n.artist; $('#' + p[0] + '-art').src = n.art || '/brand/icon-512.png'; $('#' + p[0] + '-buy').innerHTML = buy(n); } });
      if (!au.paused) meta();
    }
    var r = $('#recent'); if (r) { var rn = +(r.getAttribute('data-n') || 12); r.innerHTML = list.slice(1, 1 + rn).map(card).join('') + (r.getAttribute('data-more') ? '<li class="song song--more"><a href="/played/"><span>What was that song?</span><b>→</b></a></li>' : ''); }
  }
  function upd() { if (document.hidden && au.paused) return; fetch('/api/nowplaying', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(show).catch(function () { }); }
  upd(); setInterval(upd, 30000); document.addEventListener('visibilitychange', function () { if (!document.hidden) upd(); });

  /* ---------- schedule ---------- */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function ukNow() { var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()); var o = {}; p.forEach(function (x) { o[x.type] = x.value; }); return { day: o.weekday, hm: o.hour + ':' + o.minute }; }
  function markNow(root, day) { var n = ukNow(); if (n.day !== day) return; var rows = $$('.show', root), on = null; rows.forEach(function (r) { if (r.dataset.t <= n.hm) on = r; }); if (on) on.classList.add('is-now'); }
  var tabs = $$('.tabs button');
  if (tabs.length) {
    var pick = function (d) { tabs.forEach(function (t) { t.setAttribute('aria-selected', t.dataset.day === d); }); $$('.sched__day').forEach(function (p) { p.hidden = p.dataset.day !== d; }); };
    tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t.dataset.day); }); });
    var today = ukNow().day; pick(today); var p = $('.sched__day[data-day="' + today + '"]'); if (p) markNow(p, today);
  }
  var tl = $('#today-list');
  if (tl && window.SCHED) {
    var d = ukNow().day, items = window.SCHED[d] || [];
    tl.innerHTML = '<ul class="shows">' + items.map(function (it) { var nm = it.href ? '<a href="' + it.href + '">' + esc(it.n) + '</a>' : esc(it.n); return '<li class="show" data-t="' + it.t + '"><span class="show__t">' + it.t + '</span><img src="' + it.img + '" alt="" loading="lazy"><span><b>' + nm + '</b><span>' + esc(it.d) + '</span></span></li>'; }).join('') + '</ul>';
    markNow(tl, d);
  }

  /* ---------- catch-up ---------- */
  var dlg = $('#ep-dlg');
  if (dlg) {
    var fr = $('#ep-frame'), ea = $('#ep-audio');
    var open = function (b) {
      if (!au.paused) stop();
      $('#ep-title').textContent = b.dataset.title;
      var u = b.dataset.episode;
      if (/\.(mp3|m4a|aac)(\?|$)/i.test(u)) { fr.parentNode.hidden = true; ea.hidden = false; ea.src = u; ea.play().catch(function () { }); }
      else { ea.hidden = true; ea.removeAttribute('src'); fr.parentNode.hidden = false; fr.src = u; }
      dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
    };
    var wire = function (root) { $$('[data-episode]', root).forEach(function (b) { b.addEventListener('click', function () { open(b); }); }); };
    wire(document);
    dlg.addEventListener('close', function () { fr.src = 'about:blank'; ea.pause(); ea.removeAttribute('src'); });
    // newest editions straight from the programme feeds
    var nice = function (it) {
      var d = it.date ? new Date(it.date) : null;
      if (d && !isNaN(d)) { var day = d.getDate(), sfx = (day % 10 === 1 && day !== 11) ? 'st' : (day % 10 === 2 && day !== 12) ? 'nd' : (day % 10 === 3 && day !== 13) ? 'rd' : 'th'; return day + sfx + ' ' + d.toLocaleDateString('en-GB', { month: 'long' }); }
      return it.title;
    };
    fetch('/api/catchup').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return;
      $$('.cu[data-feed]').forEach(function (sec) {
        var l = (d[sec.dataset.feed] || []).filter(function (i) { return i.audio || i.link; }); if (!l.length) return;
        var nm = sec.dataset.name, u = function (i) { return i.audio || i.link; };
        var h = '<button class="btn btn--big" type="button" data-episode="' + esc(u(l[0])) + '" data-title="' + esc(nm + ' – ' + nice(l[0])) + '">▶ Play the latest (' + esc(nice(l[0])) + ')</button>';
        h += '<ul class="eps">' + l.slice(1, 10).map(function (i) { return '<li><button type="button" class="ep" data-episode="' + esc(u(i)) + '" data-title="' + esc(nm + ' – ' + nice(i)) + '">' + esc(nice(i)) + '</button></li>'; }).join('') + '</ul>';
        var box = $('.cu__eps', sec); box.innerHTML = h; wire(box);
      });
    }).catch(function () { });
  }

  /* ---------- playlist search ---------- */
  var fs = $('#findsong');
  if (fs) {
    var dsel = $('#fs-day'), hsel = $('#fs-hour'), now = new Date();
    for (var i = 0; i < 7; i++) { var dt = new Date(now.getTime() - i * 864e5); var lab = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' }); var o = document.createElement('option'); o.value = dt.toLocaleDateString('en-CA', { timeZone: 'Europe/London' }); o.textContent = lab; dsel.appendChild(o); }
    for (var h = 0; h < 24; h++) { var o2 = document.createElement('option'); o2.value = h; var h12 = h % 12 || 12; o2.textContent = h12 + (h < 12 ? 'am' : 'pm') + ' – ' + (((h + 1) % 12) || 12) + ((h + 1) % 24 < 12 ? 'am' : 'pm'); hsel.appendChild(o2); }
    hsel.value = Math.max(0, parseInt(ukNow().hm, 10) - 1);
    fs.addEventListener('submit', function (e) {
      e.preventDefault(); var out = $('#fs-out'); out.innerHTML = '<li class="songs__wait">Looking…</li>';
      // build the hour in UK time
      var day = dsel.value, hr = parseInt(hsel.value, 10);
      var guess = new Date(day + 'T' + String(hr).padStart(2, '0') + ':00:00Z');
      var off = new Date(guess.toLocaleString('en-US', { timeZone: 'Europe/London' })) - new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }));
      var from = new Date(guess.getTime() - off), to = new Date(from.getTime() + 36e5);
      fetch('/api/nowplaying?from=' + from.toISOString() + '&to=' + to.toISOString(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
        var l = (d.recent || []).slice().reverse();
        out.innerHTML = l.length ? l.map(card).join('') : '<li class="songs__wait">We have no songs saved for that hour. Please try another time.</li>';
      }).catch(function () { out.innerHTML = '<li class="songs__wait">Sorry, the playlist could not be loaded. Please try again.</li>'; });
    });
  }

  /* ---------- contact form ---------- */
  window.srSend = function (f) {
    fetch(f.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(f) })
      .then(function (r) { if (!r.ok) throw 0; f.outerHTML = '<p class="sent">Thank you – your message is on its way to us. We read every one.</p>'; })
      .catch(function () { f.submit(); });
    return false;
  };

  /* ---------- menu ---------- */
  var nb = $('.nav__btn'); if (nb) nb.addEventListener('click', function () { var n = $('.nav'); var o = n.classList.toggle('open'); nb.setAttribute('aria-expanded', o); });

  /* ---------- cookie consent (Google Analytics only after Accept) ---------- */
  var K = 'sr_consent';
  function get() { try { return localStorage.getItem(K); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(K, v); } catch (e) { } window.srConsent = v; }
  function loadGA() { if (!SR.ga || window.gtag) return; var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + SR.ga; document.head.appendChild(s); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', SR.ga, { anonymize_ip: true }); }
  function banner() {
    if ($('#sr-ck')) return;
    var d = document.createElement('div'); d.id = 'sr-ck';
    d.innerHTML = '<div class="in" role="dialog" aria-label="Cookies"><h2>Cookies on Sentimental Radio</h2><p>We’d like to use cookies to see how people use the site, so we can make it better. Nothing is set until you say yes. <a href="/privacy-policy/">Privacy policy</a></p><div class="row"><button class="btn" data-a="yes">Accept</button><button class="btn btn--line" data-a="no">Reject</button></div></div>';
    document.body.appendChild(d);
    $$('button', d).forEach(function (b) { b.addEventListener('click', function () { set(b.dataset.a === 'yes' ? 'yes' : 'no'); if (b.dataset.a === 'yes') loadGA(); d.remove(); }); });
  }
  var c = get(); window.srConsent = c;
  if (c === 'yes') loadGA(); else if (c !== 'no') banner();
  $$('[data-cookie-settings]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); banner(); }); });

})();
/* artist picks: a different few on each visit (John, 5 Dec) */
(function () {
  [].forEach.call(document.querySelectorAll('[data-pick]'), function (ul) {
    var n = +ul.getAttribute('data-pick'), more = ul.querySelector('.card--more');
    var items = [].slice.call(ul.querySelectorAll('li.card')).filter(function (li) { return li !== more; });
    for (var i = items.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = items[i]; items[i] = items[j]; items[j] = t; }
    items.forEach(function (li, i) { if (i < n) ul.insertBefore(li, more); else li.remove(); });
    ul.classList.add('is-picked');
  });
})();
