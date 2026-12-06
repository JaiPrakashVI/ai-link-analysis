// Citeline AI Referral Snippet (no cookies, no storage, honors GPC/DNT)
(function () {
  try {
    var nav = window.navigator;
    if (!nav || nav.globalPrivacyControl || nav.doNotTrack === '1' || window.doNotTrack === '1') return;
    if (/bot|crawler|spider|headless|curl|wget/i.test(nav.userAgent || '')) return;

    var el = document.currentScript;
    var sk = el && el.getAttribute('data-site-key');
    var ep = (el && el.getAttribute('data-endpoint')) || '/collect';
    if (!sk || !nav.sendBeacon) return;

    var u = new URLSearchParams(window.location.search || '');
    var utm = (u.get('utm_source') || '').toLowerCase();
    var ref = (document.referrer || '').toLowerCase();
    var payload = JSON.stringify({
      sk: sk,
      ref: ref.slice(0, 200),
      utm: utm.slice(0, 60),
      path: (window.location.pathname || '/').slice(0, 160),
      gpc: 0,
      dnt: 0
    });
    nav.sendBeacon(ep, new Blob([payload], { type: 'text/plain' }));
  } catch (_) {}
})();
