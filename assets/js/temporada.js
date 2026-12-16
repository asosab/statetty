// temporada.js — logo y favicon de temporada en statetty.com.
// Consulta GET /api/statetty/temporada (público, nodeLab). Si hay temporada
// vigente: reemplaza los <link> de favicon, el logo de marca
// (img[data-stt-logo]) y fija el title (texto hover). Si la API falla o no
// hay temporada, queda el logo default. ?stt_temporada=<slug> fuerza la
// vista previa de una temporada (sin cache). Plan:
// opencode/nodelab/PLAN/temporadas-logo.md
(function () {
  'use strict';
  var SS = 'stt_temporada_v1';
  var TTL_MS = 60 * 1000; // revalida cada 60 s: la sessionStorage sobrevive al refresco

  function base() {
    var b = (window.STATETTY_CONFIG && window.STATETTY_CONFIG.WS_API_BASE) || 'https://api.statetty.com/api/';
    return b.replace(/\/?$/, '/');
  }
  function slugPreview() {
    var m = /[?&]stt_temporada=([a-z0-9-]+)/i.exec(location.search);
    return m ? m[1].toLowerCase() : '';
  }
  function setLink(rel, sizes, href) {
    if (!href) return;
    var sel = 'link[rel="' + rel + '"]' + (sizes ? '[sizes="' + sizes + '"]' : '');
    var l = document.querySelector(sel);
    if (!l) {
      l = document.createElement('link');
      l.rel = rel;
      if (sizes) l.setAttribute('sizes', sizes);
      document.head.appendChild(l);
    }
    l.href = href;
  }
  function aplicar(t) {
    if (!t) return;
    var f = t.favicon || {};
    setLink('icon', '32x32', f.icon32 || f.ico);
    setLink('icon', '16x16', f.icon16 || f.ico);
    setLink('shortcut icon', null, f.ico);
    setLink('apple-touch-icon', '180x180', f.appleTouch);
    var imgs = document.querySelectorAll('img[data-stt-logo]');
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (t.logo) {
        im.src = t.logo;
        if (im.hasAttribute('data-src')) im.setAttribute('data-src', t.logo); // logos lazyload (headerp)
      }
      if (t.hover) {
        im.title = t.hover;
        var a = im.closest('a');
        if (a) a.title = t.hover;
      }
    }
  }
  function pedir(cb) {
    var s = slugPreview();
    if (s) {
      fetch(base() + 'statetty/temporada?preview=' + encodeURIComponent(s))
        .then(function (r) { return r.json(); })
        .then(function (j) { cb(j && j.temporada); })
        .catch(function () { cb(null); });
      return;
    }
    try {
      var c = sessionStorage.getItem(SS);
      if (c !== null) {
        var e0 = JSON.parse(c);
        if (e0 && Date.now() - e0.ts < TTL_MS) { cb(e0.t); return; }
      }
    } catch (e) { /* sin sessionStorage */ }
    fetch(base() + 'statetty/temporada')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var t = (j && j.temporada) || null;
        try { sessionStorage.setItem(SS, JSON.stringify({ ts: Date.now(), t: t })); } catch (e) { /* ok */ }
        cb(t);
      })
      .catch(function () { cb(null); });
  }
  function init() { pedir(aplicar); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
