// codigoRegalo.js — códigos de regalo (statetty.com/?code=XXX).
//
// Al entrar con ?code= se guarda el código pendiente (localStorage, 72 h) y
// se abre un infobox sobre el mapa con la presentación del regalo: título,
// qué da (días o rango fijo), cupos, ventana de activación y geovalla (se
// dibuja tenue en el mapa). El infobox espera la sesión: sin cuenta pide
// login/registro (STT.startLogin); al llegar 'statetty:auth-ready' canjea
// solo. Código inexistente → no abre nada.
//
// Gate geo (regalo con geovalla): el tiempo no se mezcla en el corte general;
// vive en tgUser.geoAccesos y solo habilita la app dentro de la zona. Este
// script vigila el GPS (watchPosition → window.STT_CODIGO_POS, que viaja en
// `pos` de buscarMapa) y pinta las zonas vigentes del usuario en el mapa.
// Plan: opencode/nodelab/PLAN/codigos-regalo.md

(function () {
  'use strict';
  if (window.__sttCodigoRegalo) return;
  window.__sttCodigoRegalo = true;

  var LS_KEY = 'stt_codigo_regalo';
  var TTL_MS = 72 * 3600 * 1000;
  var DIA_MS = 86400000;

  function apiBase() { return (window.STATETTY_CONFIG && STATETTY_CONFIG.WS_API_BASE) || 'https://api.statetty.com/api/'; }
  function token() { return window.STT && STT.getToken ? STT.getToken() : null; }
  function usuario() { return window.STT && STT.getUsuario ? STT.getUsuario() : null; }
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function fFecha(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    return isFinite(d) ? d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  }

  // ── GPS del equipo ───────────────────────────────────────────────────────
  window.STT_CODIGO_POS = null;
  var _watchId = null;
  var _cbPos = null;
  function iniciarWatch(cb) {
    _cbPos = cb || _cbPos;
    if (_watchId != null || !navigator.geolocation) return;
    _watchId = navigator.geolocation.watchPosition(function (p) {
      var c = p && p.coords;
      if (c && isFinite(c.latitude) && isFinite(c.longitude)) {
        window.STT_CODIGO_POS = { lat: c.latitude, lng: c.longitude };
        if (_cbPos) _cbPos(window.STT_CODIGO_POS);
      }
    }, function () {}, { enableHighAccuracy: true, maximumAge: 30000 });
  }

  // ── código pendiente ─────────────────────────────────────────────────────
  function guardarPendiente(codigo) {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ codigo: codigo, ts: Date.now() })); } catch (e) {}
  }
  function leerPendiente() {
    try {
      var p = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      return p && p.codigo && (Date.now() - p.ts) < TTL_MS ? p.codigo : null;
    } catch (e) { return null; }
  }
  function borrarPendiente() { try { localStorage.removeItem(LS_KEY); } catch (e) {} }

  // ── capa tenue de geovallas en el mapa (ajena a STT_FIGURAS) ─────────────
  var _capaGeo = null;
  function pintarGeovalla(g, color) {
    if (!window.L || !window.map || !g) return;
    if (!_capaGeo) { _capaGeo = L.layerGroup().addTo(window.map); }
    var estilo = { color: color || '#17baef', weight: 2, dashArray: '6 6', fillColor: color || '#17baef', fillOpacity: 0.08 };
    (g.poligono || []).forEach(function (p) {
      var pts = (p.puntos || []).map(function (pt) { return [pt.lat, pt.lng]; });
      if (pts.length >= 3) _capaGeo.addLayer(L.polygon(pts, estilo));
    });
    (g.circunferencia || []).forEach(function (c) {
      if (isFinite(c.lat) && isFinite(c.lng) && c.radio > 0) {
        _capaGeo.addLayer(L.circle([c.lat, c.lng], Object.assign({ radius: c.radio }, estilo)));
      }
    });
  }
  function verGeovalla(g) {
    pintarGeovalla(g);
    if (!_capaGeo) return;
    try {
      var b = L.latLngBounds([]);
      _capaGeo.eachLayer(function (l) { if (l.getBounds) b.extend(l.getBounds()); });
      if (b.isValid()) window.map.fitBounds(b.pad(0.15));
    } catch (e) {}
  }

  // ── infobox ──────────────────────────────────────────────────────────────
  var _box = null;
  function cssBox() {
    if (document.getElementById('stt-crg-css')) return;
    var st = document.createElement('style');
    st.id = 'stt-crg-css';
    st.textContent =
      '#stt-crg{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:1190;'
      + 'max-width:min(420px,92vw);background:#fff;border:1px solid #d9ecf5;border-radius:14px;'
      + 'box-shadow:0 8px 30px rgba(0,0,0,.25);padding:14px 16px;font:14px/1.45 Lato,Arial,sans-serif;color:#1f2d33}'
      + '#stt-crg h3{margin:0 26px 6px 0;color:#074f66;font-size:16px}'
      + '#stt-crg .crg-mini{font-size:12px;color:#7b8f99;margin:2px 0}'
      + '#stt-crg .crg-ok{color:#2e7d32;font-weight:700}'
      + '#stt-crg .crg-err{color:#b3261e;font-weight:700}'
      + '#stt-crg .crg-btns{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}'
      + '#stt-crg button{padding:8px 14px;border-radius:8px;border:none;background:#17baef;color:#fff;'
      + 'font:600 13px Lato,Arial,sans-serif;cursor:pointer}'
      + '#stt-crg button:hover{background:#0fa4d6}'
      + '#stt-crg button.crg-gris{background:#7b8f99}'
      + '#stt-crg .crg-x{position:absolute;top:8px;right:10px;background:none!important;color:#7b8f99;font-size:18px;padding:2px 6px}';
    document.head.appendChild(st);
  }
  function cerrarBox() { if (_box) { _box.remove(); _box = null; } }
  function abrirBox(info) {
    cssBox();
    cerrarBox();
    _box = document.createElement('div');
    _box.id = 'stt-crg';
    document.body.appendChild(_box);
    _box.innerHTML = '<button class="crg-x" title="Cerrar">×</button>'
      + '<h3>🎁 ' + esc(info.titulo || 'Regalo Statetty') + '</h3>'
      + '<div id="stt-crg-cuerpo"></div>';
    _box.querySelector('.crg-x').addEventListener('click', cerrarBox);
    renderInfo(info);
  }
  function renderInfo(info) {
    var cuerpo = _box.querySelector('#stt-crg-cuerpo');
    var regalo = info.tipo === 'dias'
      ? 'Te regala <b>' + esc(info.dias) + ' día' + (info.dias === 1 ? '' : 's') + '</b> de uso.'
      : 'Te da acceso del <b>' + fFecha(info.fInicio) + '</b> al <b>' + fFecha(info.fFin) + '</b>.';
    var h = '<div>' + regalo + '</div>';
    if (info.cuposRestantes != null) h += '<div class="crg-mini">Quedan ' + info.cuposRestantes + ' cupos.</div>';
    if (info.activacion && (info.activacion.desde || info.activacion.hasta)) {
      h += '<div class="crg-mini">Se puede canjear ' + fFecha(info.activacion.desde) + ' → ' + fFecha(info.activacion.hasta) + '</div>';
    }
    if (info.tieneGeovalla) {
      h += '<div class="crg-mini">📍 Válido solo dentro de una zona' + (info.geovalla && info.geovalla.desc ? ' (' + esc(info.geovalla.desc) + ')' : '') + '. '
        + '<a href="#" id="stt-crg-verzona">Ver zona</a></div>';
    }
    if (info.estado === 'inactivo') h += '<div class="crg-err">Este regalo fue desactivado.</div>';
    else if (info.estado === 'vencido') h += '<div class="crg-err">Este regalo ya venció.</div>';
    else if (info.estado === 'agotado') h += '<div class="crg-err">Ya se agotaron los cupos de este regalo.</div>';
    else if (info.estado === 'pendiente') h += '<div class="crg-mini">Todavía no habilita; podés canjearlo a partir del ' + fFecha(info.activacion.desde) + '.</div>';
    else h += '<div class="crg-mini" id="stt-crg-estado">Esperando tu sesión…</div>';
    h += '<div class="crg-btns" id="stt-crg-btns"></div>';
    cuerpo.innerHTML = h;
    var vz = _box.querySelector('#stt-crg-verzona');
    if (vz) vz.addEventListener('click', function (e) { e.preventDefault(); verGeovalla(info.geovalla); });
    actualizarBotones(info);
  }
  function actualizarBotones(info) {
    if (info.estado !== 'vigente' && info.estado !== 'pendiente') return;
    var btns = _box.querySelector('#stt-crg-btns');
    if (token()) {
      btns.innerHTML = '<span class="crg-mini">Canjeando tu regalo…</span>';
    } else {
      btns.innerHTML = '<button id="stt-crg-login">Iniciar sesión o registrarme</button>';
      _box.querySelector('#stt-crg-login').addEventListener('click', function () {
        if (window.STT && STT.startLogin) STT.startLogin();
      });
      var est = _box.querySelector('#stt-crg-estado');
      if (est) est.textContent = 'Necesitás una cuenta para recibir el regalo.';
    }
  }
  function renderResultado(r, info) {
    var cuerpo = _box.querySelector('#stt-crg-cuerpo');
    var h;
    if (r.ok && r.yaCubierto) {
      h = '<div class="crg-ok">✓ ' + esc(r.mensaje) + '</div>';
    } else if (r.ok) {
      h = '<div class="crg-ok">✓ ¡Regalo recibido!</div>';
      if (r.estado === 'programado') {
        h += '<div>Tu acceso arranca el <b>' + fFecha(r.fInicio) + '</b> y dura hasta el <b>' + fFecha(r.fFin) + '</b>.</div>';
      } else if (r.conGeovalla) {
        h += '<div>Tenés acceso hasta el <b>' + fFecha(r.fFin) + '</b>, mientras estés dentro de la zona marcada.</div>';
      } else {
        h += '<div>Se sumaron <b>' + esc(r.diasOtorgados) + ' días</b>; tu acceso queda hasta el <b>' + fFecha(r.corteNuevo) + '</b>.</div>';
      }
    } else {
      h = '<div class="crg-err">✗ ' + esc(r.mensaje || 'No se pudo canjear el regalo.') + '</div>';
    }
    h += '<div class="crg-btns"><button id="stt-crg-cerrar" class="crg-gris">Cerrar</button></div>';
    cuerpo.innerHTML = h;
    _box.querySelector('#stt-crg-cerrar').addEventListener('click', cerrarBox);
  }

  // ── canje ────────────────────────────────────────────────────────────────
  var _canjeando = false;
  var _resuelto = false; // canje ya respondido: ningún auth-ready/interval lo reintenta
  function canjear(info) {
    if (_canjeando || _resuelto) return;
    var t = token();
    if (!t) { actualizarBotones(info); return; }
    _canjeando = true;
    var body = { codigo: info.codigo };
    if (window.STT_CODIGO_POS) { body.lat = STT_CODIGO_POS.lat; body.lng = STT_CODIGO_POS.lng; }
    fetch(apiBase() + 'statetty/codigos/canjear', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + t },
      body: JSON.stringify(body),
    }).then(function (r) { return r.json(); }).then(function (r) {
      _canjeando = false;
      _resuelto = true;
      borrarPendiente();
      renderResultado(r, info);
      if (r && r.ok && r.conGeovalla && info.geovalla) {
        pintarGeovalla(info.geovalla);
        iniciarWatch();
      }
    }).catch(function () {
      _canjeando = false;
      var est = _box && _box.querySelector('#stt-crg-estado');
      if (est) { est.textContent = 'Error de conexión; reintentá.'; est.className = 'crg-err'; }
    });
  }

  // ── accesos geo vigentes del usuario (en cualquier carga, sin ?code) ─────
  var _gateActivo = false; // las zonas se pintan una sola vez
  function activarGateGeo() {
    if (_gateActivo) return;
    var u = usuario();
    var accesos = u && u.geoAccesos;
    if (!accesos || !accesos.length) return;
    _gateActivo = true;
    accesos.forEach(function (a) { pintarGeovalla(a.geovalla, '#7b8f99'); });
    iniciarWatch();
  }

  // ── arranque ─────────────────────────────────────────────────────────────
  function main() {
    var url = new URL(location.href);
    var code = url.searchParams.get('code');
    if (code) {
      code = code.trim().toLowerCase();
      guardarPendiente(code);
      url.searchParams.delete('code');
      history.replaceState(null, '', url.toString());
    }
    var pendiente = leerPendiente();
    if (!pendiente) {
      // Sin código nuevo: igual activar el gate geo si el usuario ya tiene accesos.
      document.addEventListener('statetty:auth-ready', activarGateGeo);
      return;
    }
    // Info pública del código. Inexistente → silencio total.
    fetch(apiBase() + 'statetty/codigos/' + encodeURIComponent(pendiente))
      .then(function (r) { return r.json(); })
      .then(function (info) {
        if (!info || !info.existe) { borrarPendiente(); return; }
        abrirBox(info);
        var intento = 0;
        var espera = null;
        var alAuth = function () {
          if (_resuelto) {
            if (espera) { clearInterval(espera); espera = null; }
            return;
          }
          if (token()) {
            if (espera) { clearInterval(espera); espera = null; }
            if (info.tieneGeovalla && !window.STT_CODIGO_POS) iniciarWatch();
            canjear(info);
            activarGateGeo();
          } else {
            actualizarBotones(info);
          }
        };
        document.addEventListener('statetty:auth-ready', alAuth);
        // Si la sesión ya estaba resuelta antes de este script:
        if (token()) alAuth();
        else {
          // El canje no depende de la posición (la geovalla limita el uso, no
          // el canje): el intervalo solo vigila que llegue la sesión.
          espera = setInterval(function () {
            intento++;
            if (token() || _resuelto || intento > 120) clearInterval(espera);
            if (token()) alAuth();
          }, 1000);
        }
      })
      .catch(function () { /* sin red: no abrir nada */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
