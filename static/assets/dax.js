/* DAX listener consent – Global's DAX (via Revma) asked for the listener's consent string on every stream request.
   1. If a certified IAB TCF consent tool (Google's "Privacy & messaging" CMP) is on the page, read its consent
      string and keep a copy in localStorage (dax_tc) so the player pop-up / app can use it too.
   2. dax.stream(url) adds gdpr=1&gdpr_consent=<string> to the stream address (plus the usual t= cache-buster).
      With no consent string it returns exactly what the players used before: url?t=<time>.
   3. <script src="/assets/dax.js" data-cmp="pub-…"> also loads Google's consent tool on pages that have no AdSense
      code. Until a European regulations message is published in AdSense › Privacy & messaging, it shows nothing.
   The site's own cookie pop-up calls dax.on(fn) and steps aside once Google's tool is answering. */
(function (w, d) {
  if (w.dax) return;
  var K = 'dax_tc', tc = '', ga = 1, last = null, cbs = [], me = d.currentScript;
  try { var s = JSON.parse(localStorage.getItem(K) || 'null'); if (s && s.tc) { tc = s.tc; ga = s.ga === 0 ? 0 : 1; } } catch (e) { }
  function fire(x) { last = x; cbs.forEach(function (f) { try { f(x); } catch (e) { } }); }
  function hook() {
    if (typeof w.__tcfapi !== 'function') return false;
    try {
      w.__tcfapi('addEventListener', 2, function (x, ok) {
        if (!ok || !x) return;
        if (x.tcString && (x.eventStatus === 'tcloaded' || x.eventStatus === 'useractioncomplete')) {
          tc = x.tcString; ga = x.gdprApplies === false ? 0 : 1;
          try { localStorage.setItem(K, JSON.stringify({ tc: tc, ga: ga, at: new Date().toISOString() })); } catch (e) { }
          fire(x);
        } else if (x.eventStatus === 'cmpuishown') fire(x);
      });
    } catch (e) { }
    return true;
  }
  var pub = me && me.getAttribute('data-cmp');
  if (pub && !w.__daxCmp) {
    w.__daxCmp = 1;
    var sc = d.createElement('script'); sc.async = true; sc.src = 'https://fundingchoicesmessages.google.com/i/' + pub + '?ers=1';
    (d.head || d.documentElement).appendChild(sc);
    (function sig() { if (w.frames.googlefcPresent) return; if (d.body) { var f = d.createElement('iframe'); f.style.cssText = 'width:0;height:0;border:0;position:absolute;left:-1000px;top:-1000px;display:none'; f.name = 'googlefcPresent'; d.body.appendChild(f); } else setTimeout(sig, 0); })();
  }
  if (!hook()) { var n = 0, t = setInterval(function () { if (hook() || ++n > 60) clearInterval(t); }, 250); }
  w.dax = {
    stream: function (b) { var u = b + (b.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(); if (tc) u += '&gdpr=' + ga + '&gdpr_consent=' + encodeURIComponent(tc); return u; },
    on: function (f) { cbs.push(f); if (last) try { f(last); } catch (e) { } },
    tc: function () { return tc; },
    // purpose 1 (store/read on device) – used to decide Google Analytics when Google's tool is in charge
    analytics: function (x) { return !!(x && x.purpose && x.purpose.consents && x.purpose.consents[1]); },
    settings: function () { if (w.googlefc && w.googlefc.callbackQueue && w.googlefc.showRevocationMessage) { w.googlefc.callbackQueue.push(w.googlefc.showRevocationMessage); return true; } return false; }
  };
  w.daxStream = w.dax.stream;
})(window, document);
