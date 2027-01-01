/**
 * fndAgente.js — Statetty
 * -----------------------------------------------------------------------
 * Widget «🧑‍💼 Buscar agentes» del menú de usuario. Mismo contrato que
 * fndInm.js: menuUser.js reserva el contenedor (slot en el dropdown —
 * modo standalone — o sección del #toolbox — modo toolbox) y llama
 * window.STT_FND_AG.mount(containerEl, usuario, { variant }).
 *
 * Contenido (igual en ambas variantes):
 *   1. <select> de país (GET /statetty/agentes/paises; default = país
 *      del usuario, mapeado nombre→ISO).
 *   2. Input de texto libre + Buscar (y Enter). Vacío = modo explorar:
 *      los agentes más activos del país elegido.
 *   3. Resultados debajo: lista de tarjetas compactas → click abre la
 *      ficha (GET /statetty/agentes/reporte/:id) en el mismo espacio;
 *      un solo resultado abre la ficha directo.
 *
 * API pública para el respondedor (cajaAsistente.js):
 *   STT_FND_AG.buscar(texto)          — busca con el país seleccionado.
 *   STT_FND_AG.abrirYBuscar(texto)    — abre el contenedor, expande la
 *                                       sección y dispara la búsqueda.
 *
 * Endpoints (todos authenticate + esAgenteActivo en nodeLab):
 *   POST statetty/buscarAgentes {texto, pais}
 *   GET  statetty/agentes/paises
 *   GET  statetty/agentes/reporte/{id}
 */
(function () {
  'use strict';

  var SECTION_ID = 'fndAg-section';
  var STYLE_ID = 'stt-fndag-styles';
  var API = (window.STATETTY_CONFIG && STATETTY_CONFIG.WS_API_BASE) || 'https://api.statetty.com/api/';
  var PAISES_FALLBACK = [{ codigo: 'BO', nombre: 'Bolivia' }, { codigo: 'PE', nombre: 'Perú' }, { codigo: 'VE', nombre: 'Venezuela' }];
  var PAIS_A_ISO = { 'bolivia': 'BO', 'peru': 'PE', 'perú': 'PE', 'venezuela': 'VE' };

  var _usuario = null;

  // ------------------------------------------------------------------
  // Auth (mismo criterio que fndInm.js: Bearer JWT Buddy)
  // ------------------------------------------------------------------
  function isJwtToken(value) {
    return typeof value === 'string' &&
      value.split('.').length === 3 &&
      value.indexOf(' ') === -1;
  }
  function authHeaders(extra) {
    var token = window.STT && typeof window.STT.getKey === 'function'
      ? window.STT.getKey()
      : (window.publicKey || null);
    var h = extra ? Object.assign({}, extra) : {};
    if (isJwtToken(token)) h['Authorization'] = 'Bearer ' + token;
    return h;
  }
  function apiGet(path) {
    return fetch(API + path, { headers: authHeaders() }).then(function (r) { return r.json(); });
  }
  function apiPost(path, body) {
    return fetch(API + path, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json(); });
  }

  // ------------------------------------------------------------------
  // Utilidades
  // ------------------------------------------------------------------
  function esc(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML;
  }
  function usd(n) {
    return 'USD ' + Math.round(Number(n) || 0).toLocaleString('de-DE');
  }
  function fmtFecha(f) {
    var d = new Date(f);
    if (isNaN(d.getTime())) return '';
    var dd = ('0' + d.getDate()).slice(-2), mm = ('0' + (d.getMonth() + 1)).slice(-2);
    return dd + '/' + mm + '/' + d.getFullYear();
  }
  // Badge público del código RENAPSI: «RENAPSI #000123 · válido hasta el
  // 28/11/2028» — el color marca el estado: vigente verde, vencido rojo.
  function renapsiHtml(ren) {
    if (!ren || !ren.codigo) return '';
    var num = String(ren.codigo).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    var vig = ren.vigente;
    if (vig == null && ren.fechaExpiracion) vig = new Date(ren.fechaExpiracion).getTime() > Date.now();
    var off = vig === false;
    var txt = 'RENAPSI #' + num;
    var vto = fmtFecha(ren.fechaExpiracion);
    if (vto) txt += ' · válido hasta el ' + vto;
    return '<span class="fndag-renapsi' + (off ? ' fndag-renapsi-off' : '') + '">' + esc(txt) + '</span>';
  }
  function waLink(numero) {
    return 'https://wa.me/' + String(numero || '').replace(/\D/g, '');
  }
  function enlaceWeb(valor, etiqueta) {
    try {
      var url = new URL(valor);
      if (!['http:', 'https:'].includes(url.protocol)) return '';
      return '<a href="' + esc(url.href).replace(/"/g, '&quot;') + '" target="_blank" rel="noopener noreferrer">' + esc(etiqueta) + '</a>';
    } catch (_) { return ''; }
  }
  function el(id) { return document.getElementById(id); }
  function section() { return el(SECTION_ID); }

  // ------------------------------------------------------------------
  // Estilos (mínimos; paleta del toolbox / dropdown de menuUser)
  // ------------------------------------------------------------------
  function injectStyles() {
    if (el(STYLE_ID)) return;
    var css =
      '#' + SECTION_ID + ',#' + SECTION_ID + ' *,#' + SECTION_ID + ' *::before,' +
      '#' + SECTION_ID + ' *::after{box-sizing:border-box;}' +
      '#' + SECTION_ID + '{color:#2b3a42;font-size:.85rem;}' +
      '#' + SECTION_ID + ' .fndag-bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;}' +
      '#' + SECTION_ID + ' .fndag-bar select{flex:0 0 auto;max-width:45%;}' +
      '#' + SECTION_ID + ' .fndag-bar input{flex:1;min-width:110px;}' +
      '#' + SECTION_ID + ' .fndag-registro{display:grid;gap:8px;padding:10px;border:1px solid #cbdde4;border-radius:8px;background:#fff;}' +
      '#' + SECTION_ID + ' .fndag-registro label{display:grid;gap:3px;}' +
      '#' + SECTION_ID + ' .fndag-registro [hidden]{display:none!important;}' +
      '#' + SECTION_ID + ' .fndag-agencias-opciones{display:grid;gap:3px;max-height:140px;overflow:auto;}' +
      '#' + SECTION_ID + ' .fndag-agencia-nueva{display:grid;gap:8px;}' +
      '#' + SECTION_ID + ' .fndag-error-campo{color:#a32222;font-size:.8rem;}' +
      '#' + SECTION_ID + ' .fndag-registro [aria-invalid="true"]{border-color:#a32222;}' +
      '#' + SECTION_ID + ' .fndag-registro .fndag-check{display:flex;align-items:center;gap:6px;}' +
      '#' + SECTION_ID + ' .fndag-registro-acciones{display:flex;gap:8px;flex-wrap:wrap;}' +
      '#' + SECTION_ID + ' .fndag-res{display:flex;flex-direction:column;gap:6px;max-height:52vh;overflow-y:auto;}' +
      '#' + SECTION_ID + ' .fndag-item{display:flex;gap:8px;align-items:center;padding:7px 8px;' +
      'border:1px solid rgba(0,0,0,.12);border-radius:8px;cursor:pointer;background:#fff;}' +
      '#' + SECTION_ID + ' .fndag-item:hover{border-color:#17baef;background:#f4fafd;}' +
      '#' + SECTION_ID + ' .fndag-item img{width:38px;height:38px;border-radius:50%;object-fit:cover;flex:0 0 auto;background:#dde6ea;}' +
      '#' + SECTION_ID + ' .fndag-item .fndag-avatar-fallback{width:38px;height:38px;border-radius:50%;flex:0 0 auto;' +
      'background:#074f66;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;}' +
      '#' + SECTION_ID + ' .fndag-item-txt{min-width:0;flex:1;}' +
      '#' + SECTION_ID + ' .fndag-item-txt b{display:block;font-size:.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '#' + SECTION_ID + ' .fndag-item-txt span{display:block;font-size:.75rem;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '#' + SECTION_ID + ' .fndag-renapsi{display:inline-block !important;width:auto;margin-top:2px;padding:0 7px;' +
      'border:1px solid #1c7c34;border-radius:9px;background:#e6f6e8;color:#1c7c34 !important;' +
      'font-size:.68rem !important;font-weight:700;opacity:1 !important;white-space:nowrap;}' +
      '#' + SECTION_ID + ' .fndag-renapsi.fndag-renapsi-off{border-color:#b03030;background:#fdeaea;color:#b03030 !important;}' +
      '#' + SECTION_ID + ' .fndag-priv{margin-top:8px;border:1px dashed rgba(0,0,0,.25);border-radius:8px;' +
      'background:#faf7ee;padding:6px 8px;font-size:.76rem;line-height:1.5;}' +
      '#' + SECTION_ID + ' .fndag-item-n{flex:0 0 auto;font-size:.72rem;background:#e8f4fa;color:#074f66;' +
      'border-radius:10px;padding:1px 7px;}' +
      '#' + SECTION_ID + ' .fndag-ficha{border:1px solid rgba(0,0,0,.12);border-radius:10px;background:#fff;padding:10px;}' +
      '#' + SECTION_ID + ' .fndag-ficha-head{display:flex;gap:10px;align-items:center;margin-bottom:8px;}' +
      '#' + SECTION_ID + ' .fndag-ficha-head img{width:56px;height:56px;border-radius:50%;object-fit:cover;background:#dde6ea;cursor:zoom-in;}' +
      '#' + SECTION_ID + ' .fndag-ficha-head .fndag-avatar-fallback{width:56px;height:56px;border-radius:50%;background:#074f66;' +
      'color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.3rem;font-weight:700;}' +
      '#' + SECTION_ID + ' .fndag-ficha-head b{font-size:.95rem;display:block;}' +
      '#' + SECTION_ID + ' .fndag-ficha-head span{font-size:.76rem;opacity:.75;display:block;}' +
      '#' + SECTION_ID + ' .fndag-phones{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;}' +
      '#' + SECTION_ID + ' .fndag-phones a{display:inline-flex;align-items:center;gap:4px;text-decoration:none;' +
      'border:1px solid #17baef;color:#074f66;border-radius:14px;padding:2px 10px;font-size:.78rem;background:#eaf7fd;}' +
      '#' + SECTION_ID + ' .fndag-phones a:hover{background:#d3eefb;}' +
      '#' + SECTION_ID + ' .fndag-bloque{margin:8px 0 0;font-size:.8rem;line-height:1.45;}' +
      '#' + SECTION_ID + ' .fndag-bloque b{font-size:.78rem;opacity:.85;}' +
      '#' + SECTION_ID + ' .fndag-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:6px;margin-top:6px;}' +
      '#' + SECTION_ID + ' .fndag-stat{background:#f2f7fa;border-radius:8px;padding:5px 8px;text-align:center;}' +
      '#' + SECTION_ID + ' .fndag-stat b{display:block;font-size:.9rem;}' +
      '#' + SECTION_ID + ' .fndag-stat span{font-size:.68rem;opacity:.7;}' +
      '#' + SECTION_ID + ' .fndag-barra{display:flex;align-items:center;gap:6px;font-size:.74rem;margin:2px 0;}' +
      '#' + SECTION_ID + ' .fndag-barra i{display:block;height:8px;border-radius:4px;background:#17baef;min-width:2px;}' +
      '#' + SECTION_ID + ' .fndag-barra em{font-style:normal;flex:0 0 88px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '#' + SECTION_ID + ' .fndag-barra b{flex:0 0 30px;text-align:right;font-weight:600;}' +
      '#' + SECTION_ID + ' .fndag-nuevo{display:block;padding:4px 6px;border-radius:6px;text-decoration:none;color:#074f66;font-size:.78rem;}' +
      '#' + SECTION_ID + ' .fndag-nuevo:hover{background:#f2f7fa;}' +
      '#' + SECTION_ID + ' .fndag-capt-btn{border:1px solid #17baef;color:#074f66;border-radius:14px;' +
      'padding:2px 10px;font-size:.78rem;background:#eaf7fd;cursor:pointer;}' +
      '#' + SECTION_ID + ' .fndag-capt-btn:hover{background:#d3eefb;}' +
      '#' + SECTION_ID + ' .fndag-capt-btn:disabled{opacity:.5;cursor:default;}' +
      '#' + SECTION_ID + ' .fndag-capt-chk{margin-left:8px;font-size:.76rem;opacity:.85;cursor:pointer;}' +
      '#' + SECTION_ID + ' .fndag-capt-list{margin-top:4px;}' +
      '#' + SECTION_ID + ' .fndag-capt-off{opacity:.55;}' +
      '#' + SECTION_ID + ' .fndag-tend{display:inline-block;margin-top:8px;border-radius:10px;padding:2px 10px;' +
      'font-size:.74rem;background:#e6f6e8;color:#1c7c34;}' +
      '#' + SECTION_ID + ' .fndag-tend.fndag-tend-baja{background:#fdeaea;color:#b03030;}' +
      '#' + SECTION_ID + ' .fndag-egg-cv{line-height:1.5;}' +
      '#' + SECTION_ID + ' .fndag-egg-badge{display:inline-block;margin-top:2px;background:#074f66;color:#fff;' +
      'border-radius:10px;padding:1px 8px;font-size:.7rem;font-weight:600;opacity:1 !important;}' +
      '#' + SECTION_ID + ' .fndag-msg{padding:8px 4px;font-size:.8rem;opacity:.8;}' +
      // Pin de agencia sobre el mapa Leaflet (vive fuera de la sección)
      '.fndag-pin{font-size:24px;line-height:30px;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.45);}' +
      '#' + SECTION_ID + ' .fndag-volver{background:none;border:none;color:#17baef;cursor:pointer;font-size:.78rem;padding:0 0 6px;}' +
      // Paginador + caja de exportación (solo admin)
      '#' + SECTION_ID + ' .fndag-pager{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;padding:4px 0;}' +
      '#' + SECTION_ID + ' .fndag-pager button{min-width:26px;padding:2px 6px;border:1px solid rgba(0,0,0,.15);' +
      'border-radius:6px;background:#fff;cursor:pointer;font-size:.78rem;color:#2b3a42;}' +
      '#' + SECTION_ID + ' .fndag-pager button:hover{border-color:#17baef;}' +
      '#' + SECTION_ID + ' .fndag-pager button.fndag-pag-act{background:#074f66;color:#fff;border-color:#074f66;}' +
      '#' + SECTION_ID + ' .fndag-pager button:disabled{opacity:.35;cursor:default;}' +
      '#' + SECTION_ID + ' .fndag-admin{border:1px dashed rgba(0,0,0,.2);border-radius:8px;background:#faf7ee;' +
      'padding:6px 8px;font-size:.76rem;}' +
      '#' + SECTION_ID + ' .fndag-admin b{display:block;font-size:.7rem;text-transform:uppercase;letter-spacing:.04em;opacity:.6;margin-bottom:4px;}' +
      '#' + SECTION_ID + ' .fndag-admin button{margin-right:6px;padding:3px 10px;border:1px solid rgba(0,0,0,.18);' +
      'border-radius:12px;background:#fff;cursor:pointer;font-size:.76rem;color:#2b3a42;}' +
      '#' + SECTION_ID + ' .fndag-admin button:hover{border-color:#17baef;background:#f4fafd;}' +
      '#' + SECTION_ID + ' .fndag-admin textarea{width:100%;margin-top:6px;min-height:110px;font-size:.74rem;' +
      'border:1px solid rgba(0,0,0,.15);border-radius:6px;resize:vertical;background:#fff;}' +
      '#' + SECTION_ID + ' .fndag-fus-lbl{display:flex;align-items:center;padding:0 4px 0 0;flex:0 0 auto;}' +
      '#' + SECTION_ID + ' .fndag-fus-chk{width:15px;height:15px;cursor:pointer;}' +
      '#' + SECTION_ID + ' .fndag-fus-panel,#' + SECTION_ID + ' .fndag-prop-panel{margin-top:6px;}' +
      '#' + SECTION_ID + ' .fndag-fus-box{border:1px solid rgba(0,0,0,.12);background:#fff;border-radius:8px;padding:6px 8px;margin-top:6px;}' +
      '#' + SECTION_ID + ' .fndag-fus-opt{display:block;font-size:.75rem;margin:4px 0;cursor:pointer;}' +
      '#' + SECTION_ID + ' .fndag-fus-actions{margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;}' +
      '#' + SECTION_ID + ' .fndag-fus-msg{font-size:.72rem;opacity:.8;}' +
      '#' + SECTION_ID + ' .fndag-prop-item{border-top:1px dashed rgba(0,0,0,.12);padding-top:6px;margin-top:6px;}' +
      '#' + SECTION_ID + ' .fndag-prop-ids{margin:4px 0;}' +
      // Standalone (dropdown del menú de usuario, fuera del mapa)
      '#' + SECTION_ID + '.fndag-standalone{padding:2px 4px;}' +
      '#' + SECTION_ID + ' .fndag-standalone-header{display:flex;align-items:center;gap:6px;width:100%;' +
      'padding:8px 6px;cursor:pointer;font-weight:600;font-size:.85rem;color:#2b3a42;user-select:none;}' +
      '#' + SECTION_ID + ' .fndag-standalone-caret{margin-left:auto;font-size:.7rem;transition:transform .15s ease;}' +
      '#' + SECTION_ID + '.fndag-standalone-open .fndag-standalone-caret{transform:rotate(90deg);}' +
      '#' + SECTION_ID + ' .fndag-standalone-body{display:none;padding:0 6px 8px;}' +
      '#' + SECTION_ID + '.fndag-standalone-open .fndag-standalone-body{display:block;}';
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = css;
    document.head.appendChild(st);
  }

  // ------------------------------------------------------------------
  // Select de país
  // ------------------------------------------------------------------
  function paisPorDefecto(usuario) {
    var p = String((usuario && usuario.pais) || '').toLowerCase().trim();
    return PAIS_A_ISO[p] || 'BO';
  }

  // Solo admin: hasta 100 resultados con paginador y caja de exportación.
  // El servidor repite el chequeo (role admin) — esto solo oculta la UI.
  function esAdmin() {
    return !!(_usuario && _usuario.role === 'admin');
  }
  var POR_PAGINA_ADMIN = 20;
  var _ultimaBusqueda = null; // {texto, pais} — lo reusan el paginador y las exportaciones
  var _selFusion = new Map(); // id -> {id,nombre,agencia,inmueblesActivos,phoneNums}

  function poblarPaises(defecto) {
    var sel = el('fndag-pais');
    if (!sel) return;
    apiGet('statetty/agentes/paises').then(function (r) {
      var lista = (r && r.ok && r.paises && r.paises.length) ? r.paises : PAISES_FALLBACK;
      sel.innerHTML = lista.map(function (p) {
        return '<option value="' + esc(p.codigo) + '"' + (p.codigo === defecto ? ' selected' : '') + '>' +
          esc(p.nombre) + '</option>';
      }).join('');
    }).catch(function () {
      sel.innerHTML = PAISES_FALLBACK.map(function (p) {
        return '<option value="' + p.codigo + '"' + (p.codigo === defecto ? ' selected' : '') + '>' +
          p.nombre + '</option>';
      }).join('');
    });
  }

  // ------------------------------------------------------------------
  // Resultados
  // ------------------------------------------------------------------
  function resEl() {
    var sec = section();
    return sec ? sec.querySelector('.fndag-res') : null;
  }

  function msg(html) {
    var r = resEl();
    if (r) r.innerHTML = '<div class="fndag-msg">' + html + '</div>';
  }

  // Foto a pantalla completa ("modo cine"): el mismo overlay de las fotos
  // de inmuebles — showFullImage vive en mapaToolbox.html; fuera del mapa
  // se inyecta uno igual (#fndag-cine), un click lo cierra.
  function fotoCine(src) {
    if (!src) return;
    if (typeof window.showFullImage === 'function') return window.showFullImage(src);
    var ov = document.getElementById('fndag-cine');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'fndag-cine';
      ov.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100vw;height:100vh;' +
        'background:rgba(0,0,0,.9);z-index:99999;justify-content:center;align-items:center;cursor:pointer;';
      var im = document.createElement('img');
      im.style.cssText = 'max-width:95vw;max-height:95vh;object-fit:contain;';
      ov.appendChild(im);
      ov.addEventListener('click', function () { ov.style.display = 'none'; });
      document.body.appendChild(ov);
    }
    ov.querySelector('img').src = src;
    ov.style.display = 'flex';
  }

  function avatarHtml(foto, nombre, cls) {
    if (foto) return '<img src="' + esc(foto) + '" alt="" loading="lazy" onerror="this.outerHTML=\'\'">';
    var ini = String(nombre || '?').trim().charAt(0).toUpperCase() || '?';
    return '<span class="fndag-avatar-fallback ' + (cls || '') + '">' + esc(ini) + '</span>';
  }

  function renderLista(resultados, count, pagina, paginas) {
    var r = resEl();
    if (!r) return;
    var html = resultados.map(function (a) {
      var detalle = [a.agencia, a.localidad].filter(Boolean).join(' · ') || 'Sin agencia';
      var chk = esAdmin()
        ? '<label class="fndag-fus-lbl" title="Seleccionar para fusionar"><input type="checkbox" class="fndag-fus-chk" data-fusid="' + esc(a.id) + '"' + (_selFusion.has(String(a.id)) ? ' checked' : '') + '></label>'
        : '';
      return '<div class="fndag-item" data-agid="' + esc(a.id) + '" role="button" tabindex="0">' +
        chk +
        avatarHtml(a.foto, a.nombre) +
        '<div class="fndag-item-txt"><b>' + esc(a.nombre || 'Sin nombre') + '</b>' +
        renapsiHtml(a.renapsi) +
        '<span>' + esc(detalle) + '</span></div>' +
        (a.inmueblesActivos ? '<span class="fndag-item-n">' + a.inmueblesActivos + ' activos</span>' : '') +
        '</div>';
    }).join('');
    var mostrados = Math.min(count || resultados.length, esAdmin() ? 100 : count || resultados.length);
    if (!paginas && count > resultados.length) {
      html += '<div class="fndag-msg">… y ' + (count - resultados.length) + ' más. Refina el texto para acotar.</div>';
    }
    if (esAdmin() && paginas > 1) {
      html += '<div class="fndag-pager">';
      for (var p = 1; p <= paginas; p++) {
        html += '<button type="button" data-pag="' + p + '"' +
          (p === pagina ? ' class="fndag-pag-act"' : '') + (p === pagina ? ' disabled' : '') + '>' + p + '</button>';
      }
      html += '</div>';
    }
    if (esAdmin()) {
      var nsel = _selFusion.size;
      html += '<div class="fndag-admin"><b>Admin · ' + mostrados + ' de ' + count + '</b>' +
        '<button type="button" data-exp="txt">📋 Lista texto</button>' +
        '<button type="button" data-exp="csv">⬇ Contactos Google</button>' +
        '<button type="button" data-exp="fusion"' + (nsel < 2 ? ' disabled' : '') + '>🔀 Fusionar (' + nsel + ')</button>' +
        '<button type="button" data-exp="propuestas">🧩 Propuestas</button>' +
        '<div class="fndag-fus-panel"></div>' +
        '<div class="fndag-prop-panel"></div></div>';
    }
    r.innerHTML = html;
    r.querySelectorAll('.fndag-item').forEach(function (it) {
      function abrir() { ficha(it.getAttribute('data-agid'), true); }
      it.addEventListener('click', abrir);
      it.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); }
      });
    });
    r.querySelectorAll('.fndag-fus-lbl').forEach(function (lb) {
      lb.addEventListener('click', function (e) { e.stopPropagation(); });
    });
    r.querySelectorAll('.fndag-fus-chk').forEach(function (chk) {
      chk.addEventListener('click', function (e) { e.stopPropagation(); });
      chk.addEventListener('change', function (e) {
        var id = String(chk.getAttribute('data-fusid') || '');
        var ag = resultados.find(function (x) { return String(x.id) === id; });
        if (chk.checked && ag) _selFusion.set(id, ag); else _selFusion.delete(id);
        var btn = r.querySelector('[data-exp="fusion"]');
        if (btn) { btn.textContent = '🔀 Fusionar (' + _selFusion.size + ')'; btn.disabled = _selFusion.size < 2; }
      });
    });
    r.querySelectorAll('.fndag-pager button').forEach(function (b) {
      b.addEventListener('click', function () { buscar(null, parseInt(b.getAttribute('data-pag'), 10)); });
    });
    r.querySelectorAll('.fndag-admin button').forEach(function (b) {
      b.addEventListener('click', function () {
        var exp = b.getAttribute('data-exp');
        if (exp === 'fusion') return abrirPanelFusion(r);
        if (exp === 'propuestas') return cargarPropuestas(r);
        exportarResultados(exp, r);
      });
    });
  }

  function abrirPanelFusion(r) {
    var panel = r.querySelector('.fndag-fus-panel');
    if (!panel) return;
    var sel = Array.from(_selFusion.values());
    if (sel.length < 2) { panel.innerHTML = '<div class="fndag-msg">Selecciona al menos 2 agentes.</div>'; return; }
    var primariaAuto = sel.slice().sort(function (a, b) {
      var sa = /^\+?\d{8,15}$/.test(String(a.id||'')) ? 1 : 0;
      var sb = /^\+?\d{8,15}$/.test(String(b.id||'')) ? 1 : 0;
      if (sb !== sa) return sb - sa;
      return (b.inmueblesActivos||0) - (a.inmueblesActivos||0);
    })[0];
    var html = '<div class="fndag-fus-box"><b>Conservar como ficha principal:</b>';
    sel.forEach(function (a) {
      var id = String(a.id || '');
      var checked = String(primariaAuto.id) === id ? ' checked' : '';
      html += '<label class="fndag-fus-opt"><input type="radio" name="fndag-prim" value="' + esc(id) + '"' + checked + '>' +
        esc(a.nombre || 'Sin nombre') + ' · ' + esc(a.agencia || 'sin agencia') + ' · <small>' + esc(id) + '</small>' +
        (a.inmueblesActivos ? ' · ' + a.inmueblesActivos + ' act.' : '') + '</label>';
    });
    html += '<div class="fndag-fus-actions">' +
      '<button type="button" class="fndag-fus-ok">Confirmar fusión</button>' +
      '<button type="button" class="fndag-fus-cancel">Cancelar</button>' +
      '<span class="fndag-fus-msg"></span></div></div>';
    panel.innerHTML = html;
    panel.querySelector('.fndag-fus-cancel').addEventListener('click', function () { panel.innerHTML = ''; });
    panel.querySelector('.fndag-fus-ok').addEventListener('click', function () {
      var chosen = panel.querySelector('input[name="fndag-prim"]:checked');
      var primaria = chosen ? chosen.value : String(primariaAuto.id);
      var ids = sel.map(function (x) { return String(x.id); }).filter(Boolean);
      var msgEl = panel.querySelector('.fndag-fus-msg');
      if (ids.length < 2) { if (msgEl) msgEl.textContent = 'Faltan agentes.'; return; }
      if (!confirm('Fusionar ' + ids.length + ' fichas en ' + primaria + '? Esto no se puede deshacer desde la web.')) return;
      if (msgEl) msgEl.textContent = 'Fusionando…';
      apiPost('statetty/agentes/fusionar', { ids: ids, primaria: primaria }).then(function (resp) {
        if (!resp || !resp.ok) {
          if (msgEl) msgEl.textContent = 'Error: ' + esc((resp && (resp.error || resp.message)) || 'no se pudo');
          return;
        }
        _selFusion.clear();
        panel.innerHTML = '<div class="fndag-msg">Fusionado en ' + esc(resp.primaria) + '. Absorbidos: ' + ((resp.absorbidos||[]).length) + '.</div>';
        buscar(_ultimaBusqueda ? _ultimaBusqueda.texto : '', 1);
      }).catch(function () { if (msgEl) msgEl.textContent = 'Error de conexión.'; });
    });
  }

  function cargarPropuestas(r) {
    var panel = r.querySelector('.fndag-prop-panel');
    if (!panel) return;
    panel.innerHTML = '<div class="fndag-msg">Cargando propuestas…</div>';
    apiGet('statetty/agentes/propuestas').then(function (resp) {
      if (!resp || !resp.ok) { panel.innerHTML = '<div class="fndag-msg">Error cargando propuestas.</div>'; return; }
      var props = resp.propuestas || [];
      if (!props.length) { panel.innerHTML = '<div class="fndag-msg">No hay propuestas pendientes.</div>'; return; }
      var html = '<div class="fndag-fus-box"><b>Propuestas pendientes (' + props.length + ')</b>';
      props.slice(0, 30).forEach(function (p, idx) {
        var ids = (p.docIds && p.docIds.length ? p.docIds : (p.keys || []));
        html += '<div class="fndag-prop-item" data-pidx="' + idx + '"><div><b>' + esc(p.nombre || '(sin nombre)') + '</b> <small>' + esc((p.evidencia||[]).join(',')) + '</small></div>';
        html += '<div class="fndag-prop-ids">';
        ids.forEach(function (id, i) {
          html += '<label class="fndag-fus-opt"><input type="radio" name="fndag-prop-' + idx + '" value="' + esc(id) + '"' + (i===0?' checked':'') + '><small>' + esc(id) + '</small></label>';
        });
        html += '</div><div class="fndag-fus-actions">' +
          '<button type="button" class="fndag-prop-ok" data-pname="' + esc(p.nombre || '') + '" data-pidx="' + idx + '">Confirmar</button>' +
          '<button type="button" class="fndag-prop-no" data-pname="' + esc(p.nombre || '') + '" data-pidx="' + idx + '">Descartar</button>' +
          '<span class="fndag-fus-msg"></span></div></div>';
      });
      html += '</div>';
      panel.innerHTML = html;
      panel.querySelectorAll('.fndag-prop-no').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nombre = btn.getAttribute('data-pname') || '';
          var box = btn.closest('.fndag-prop-item'); var msgEl = box && box.querySelector('.fndag-fus-msg');
          if (msgEl) msgEl.textContent = 'Descartando…';
          apiPost('statetty/agentes/propuestas/resolver', { nombre: nombre, accion: 'rechazar' }).then(function (rr) {
            if (!rr || !rr.ok) { if (msgEl) msgEl.textContent = 'Error.'; return; }
            if (box) box.remove();
          }).catch(function(){ if (msgEl) msgEl.textContent = 'Error de conexión.'; });
        });
      });
      panel.querySelectorAll('.fndag-prop-ok').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nombre = btn.getAttribute('data-pname') || '';
          var idx = btn.getAttribute('data-pidx');
          var box = btn.closest('.fndag-prop-item'); var msgEl = box && box.querySelector('.fndag-fus-msg');
          var chosen = panel.querySelector('input[name="fndag-prop-' + idx + '"]:checked');
          var primaria = chosen ? chosen.value : null;
          if (msgEl) msgEl.textContent = 'Fusionando…';
          apiPost('statetty/agentes/propuestas/resolver', { nombre: nombre, accion: 'confirmar', primaria: primaria }).then(function (rr) {
            if (!rr || !rr.ok) { if (msgEl) msgEl.textContent = 'Error: ' + esc((rr&&(rr.error||rr.message))||''); return; }
            if (box) box.remove();
            buscar(_ultimaBusqueda ? _ultimaBusqueda.texto : '', 1);
          }).catch(function(){ if (msgEl) msgEl.textContent = 'Error de conexión.'; });
        });
      });
    }).catch(function () { panel.innerHTML = '<div class="fndag-msg">Error de conexión.</div>'; });
  }

  // Exportación admin: una sola llamada con porPagina=100 trae todo el
  // resultado (con phoneNums); el texto lista «nombre — celular» y el CSV
  // sigue el formato que importa Google Contacts.
  function exportarResultados(modo, res) {
    if (!_ultimaBusqueda) return;
    var box = res.querySelector('.fndag-admin');
    apiPost('statetty/buscarAgentes', {
      texto: _ultimaBusqueda.texto, pais: _ultimaBusqueda.pais, pagina: 1, porPagina: 100
    }).then(function (r2) {
      var lista = (r2 && r2.ok && r2.resultados) || [];
      if (!box) return;
      var viejo = box.querySelector('textarea');
      if (viejo) viejo.remove();
      if (modo === 'txt') {
        var lineas = lista.map(function (a) {
          var cel = (a.phoneNums || []).join(' / ') || 'sin celular';
          return (a.nombre || 'Sin nombre') + ' — ' + cel;
        });
        var ta = document.createElement('textarea');
        ta.readOnly = true;
        ta.value = lineas.join('\n');
        box.appendChild(ta);
        ta.select();
        try { navigator.clipboard.writeText(ta.value); } catch (e) {}
      } else {
        var maxTel = Math.max(1, Math.max.apply(null, lista.map(function (a) {
          return (a.phoneNums || []).length;
        })));
        var head = ['Name'];
        for (var i = 1; i <= maxTel; i++) head.push('Phone ' + i + ' - Value');
        var filas = [head.join(',')].concat(lista.map(function (a) {
          var tels = (a.phoneNums || []).map(function (n) {
            return '+' + String(n).replace(/\D/g, '');
          });
          while (tels.length < maxTel) tels.push('');
          return ['"' + String(a.nombre || '').replace(/"/g, '""') + '"']
            .concat(tels.map(function (t) { return '"' + t + '"'; })).join(',');
        }));
        var blob = new Blob([filas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        var a2 = document.createElement('a');
        a2.href = URL.createObjectURL(blob);
        a2.download = 'agentes-statetty.csv';
        document.body.appendChild(a2);
        a2.click();
        setTimeout(function () { URL.revokeObjectURL(a2.href); a2.remove(); }, 400);
      }
    });
  }

  // ------------------------------------------------------------------
  // Ficha
  // ------------------------------------------------------------------
  function barra(it) {
    var w = Math.max(2, Math.min(100, it.pct || 0));
    return '<div class="fndag-barra"><em>' + esc(it.k) + '</em>' +
      '<i style="width:' + w + '%"></i><b>' + (it.pct || 0) + '%</b></div>';
  }

  function fichaHtml(d) {
    var a = d.agente || {}, st = d.stats || {};
    var html = '<div class="fndag-ficha">';

    html += '<div class="fndag-ficha-head">' + avatarHtml(a.foto, a.nombre) +
      '<div style="min-width:0"><b>' + esc(a.nombre || 'Sin nombre') + '</b>' +
      renapsiHtml(a.renapsi) +
      (d.agencia && d.agencia.nombre ? '<span>🏢 ' + esc(d.agencia.nombre) + '</span>' : '<span>Sin agencia registrada</span>') +
      (d.perfil ? '<span>' + esc(d.perfil) + '</span>' : '') + '</div></div>';

    if (d.phones && d.phones.length) {
      html += '<div class="fndag-phones">' + d.phones.filter(function (p) { return p.numero; }).map(function (p) {
        return '<a href="' + waLink(p.numero) + '" target="_blank" rel="noopener">💬 ' + esc(p.numero) + '</a>';
      }).join('') + '</div>';
    }

    // Licencia y email son públicos (regla del dueño, 2026-12-16): la
    // línea sale en la ficha de cualquier usuario con tiempo activo.
    var contacto = [];
    if (a.licencia) contacto.push('🪪 Licencia: ' + esc(a.licencia));
    if (a.email) contacto.push('✉️ ' + esc(a.email));
    if (a.URL) { var webAgente = enlaceWeb(a.URL, 'Web del agente'); if (webAgente) contacto.push(webAgente); }
    if (d.agencia && d.agencia.URL) { var webAgencia = enlaceWeb(d.agencia.URL, 'Web de la agencia'); if (webAgencia) contacto.push(webAgencia); }
    if (contacto.length) html += '<div class="fndag-bloque">' + contacto.join(' · ') + '</div>';

    if (d.agencia && (d.agencia.direccion || (d.agencia.lat && d.agencia.lng))) {
      html += '<div class="fndag-bloque">📍 ' + esc(d.agencia.direccion || [d.agencia.localidad, d.agencia.region].filter(Boolean).join(', '));
      if (d.agencia.lat && d.agencia.lng) {
        html += ' · <a href="#" class="fndag-vermapa">ver en el mapa</a>';
      }
      html += '</div>';
    }

    if (d.paralelas && d.paralelas.length) {
      html += '<div class="fndag-bloque">🔗 También capta para: ' +
        esc(d.paralelas.map(function (p) { return p.nombre; }).filter(Boolean).join(', ')) + '</div>';
    }

    html += '<div class="fndag-stats">';
    var stats = [
      [st.inmueblesTotal, 'inmuebles'], [st.inmueblesActivos, 'activos'],
      [st.inmueblesVendidos, 'vendidos'], [st.inmueblesAlquilados, 'alquilados'],
      [st.promedioCaptacionesMes ? st.promedioCaptacionesMes.toFixed(1) : null, 'captaciones/mes'],
      [st.mesesActivo, 'meses registrados'],
      [st.diasPromedioEnMercado ? Math.round(st.diasPromedioEnMercado) : null, 'días en mercado'],
    ];
    stats.forEach(function (s) {
      if (s[0] == null || s[0] === 0) return;
      html += '<div class="fndag-stat"><b>' + esc(s[0]) + '</b><span>' + s[1] + '</span></div>';
    });
    html += '</div>';

    if (st.ticketMin || st.ticketMax) {
      html += '<div class="fndag-bloque">💵 Ticket venta: ' + usd(st.ticketMin) + ' – ' + usd(st.ticketMax) +
        ' (mediana ' + usd(st.ticketMediana) + ')</div>';
    }

    var c = d.cartera || {};
    if ((c.tipos && c.tipos.length) || (c.negocios && c.negocios.length)) {
      html += '<div class="fndag-bloque"><b>🏘️ Cartera</b>';
      (c.tipos || []).slice(0, 5).forEach(function (t) { html += barra(t); });
      (c.negocios || []).forEach(function (t) { html += barra(t); });
      if (c.zonasTop && c.zonasTop[0]) html += '<div style="margin-top:2px">Zona principal: ' + esc(c.zonasTop[0].zona) + '</div>';
      html += '</div>';
    }

    if (d.nuevos && d.nuevos.length) {
      html += '<div class="fndag-bloque"><b>🆕 Nuevos este mes (' + d.nuevos.length + ')</b>' +
        d.nuevos.map(function (p) {
          return '<a class="fndag-nuevo" href="/inmueble/' + encodeURIComponent(p._id) + '" target="_blank" rel="noopener">' +
            esc(p.tipoInmueble || 'Inmueble') + ' en ' + esc(String(p.tipoNegocio || '—').toLowerCase()) +
            ' · ' + usd(p.precio) + ' · ' + esc(p.zona || '—') + '</a>';
        }).join('') + '</div>';
    }

    // Todas las captaciones del agente: el botón es el único disparo.
    // Con «Ver en el mapa» corre una búsqueda normal ya preparada con un
    // celular del agente (el backend lo resuelve a todos sus números —
    // modo captador); sin el check, lista debajo. «Incluye las inactivas»
    // decide el estado en ambos destinos.
    html += '<div class="fndag-bloque">' +
      '<button type="button" class="fndag-capt-btn">📋 Ver captaciones</button>' +
      '<label class="fndag-capt-chk"><input type="checkbox" class="fndag-capt-inac" checked> Incluye las inactivas</label>' +
      '<label class="fndag-capt-chk"><input type="checkbox" class="fndag-capt-mapa" checked> Ver en el mapa</label>' +
      '<div class="fndag-capt-list"></div></div>';

    if (d.tendencia) {
      var signo = d.tendencia.variacion >= 0 ? '+' : '';
      html += '<span class="fndag-tend' + (d.tendencia.variacion < 0 ? ' fndag-tend-baja' : '') + '">📈 ' +
        d.tendencia.nuevosCount + ' este mes vs. ' + Number(d.tendencia.promedioMes).toFixed(1) +
        ' promedio (' + signo + d.tendencia.variacion + '%)</span>';
    }

    // Bloque privado — el servidor solo lo envía a role==='admin'
    // (CI del cert renapsi, CITE y empresas donde es rep. legal).
    if (d.privado) {
      var pv = d.privado, lineas = [];
      if (pv.documento) lineas.push('CI: ' + esc(pv.documento));
      if (pv.cite) lineas.push('CITE: ' + esc(pv.cite));
      (pv.renapsiEmpresas || []).forEach(function (e) {
        lineas.push('Empresa: ' + esc(e.razonSocial || '') + (e.nit ? ' · NIT ' + esc(e.nit) : '') +
          (e.codigo ? ' · ' + esc(e.codigo) : ''));
      });
      if (lineas.length) {
        html += '<div class="fndag-priv"><b>🔒 Solo admin</b>' +
          lineas.map(function (l) { return '<div>' + l + '</div>'; }).join('') + '</div>';
      }
    }

    html += '</div>';
    return html;
  }

  // «Ver captaciones»: el botón es el único disparo y los checks
  // (marcados por defecto) son pasivos — solo definen qué hace el click.
  // · «Ver en el mapa» marcado → búsqueda normal preparada: el buscador de
  //   inmuebles recibe todos los celulares del agente unidos con « o » en
  //   «Debe incluir» (modo captador, sin geografía). Si el formulario no
  //   está en la página se cae a pines públicos o deep-link.
  // · «Ver en el mapa» apagado → lista bajo la ficha via endpoint
  //   captaciones (un solo fetch trae activas + retiradas).
  // · «Incluye las inactivas» decide el estado en ambos destinos: el
  //   «Estado del inmueble» de la búsqueda (Todos vs. Solo activos) o el
  //   filtro de la lista.
  function wireCaptaciones(res, agenteId, fichaData) {
    var btn = res.querySelector('.fndag-capt-btn');
    if (!btn) return;
    var chk = res.querySelector('.fndag-capt-inac');
    var chkMapa = res.querySelector('.fndag-capt-mapa');
    var box = res.querySelector('.fndag-capt-list');
    var _capt = null, _enMapa = false;
    var hayMapa = function () { return !!(window.map && window.L && window.STT_MAPA_PUBLICO); };
    function listaFiltrada() {
      var conInac = !!(chk && chk.checked);
      return (_capt || []).filter(function (c) { return conInac || c.activo; });
    }
    function msgError(r2) {
      if (!box) return;
      var t = (r2 && r2.error === 'demasiadas_busquedas')
        ? 'Demasiadas búsquedas seguidas — espera un momento.'
        : 'No se pudieron cargar las captaciones.';
      box.innerHTML = '<div class="fndag-msg">' + esc(t) + '</div>';
    }
    function pintar() {
      if (!box || !_capt) return;
      var conInac = !!(chk && chk.checked);
      var lista = listaFiltrada();
      var nAct = _capt.filter(function (c) { return c.activo; }).length;
      var titulo = nAct + ' activa' + (nAct === 1 ? '' : 's') +
        (conInac ? ' · ' + (_capt.length - nAct) + ' inactiva' + ((_capt.length - nAct) === 1 ? '' : 's') : '');
      box.innerHTML = '<div class="fndag-msg">' + esc(titulo) + '</div>' +
        (lista.length ? lista.map(function (p) {
          return '<a class="fndag-nuevo' + (p.activo ? '' : ' fndag-capt-off') +
            '" href="/inmueble/' + encodeURIComponent(p._id) + '" target="_blank" rel="noopener">' +
            esc(p.tipoInmueble || 'Inmueble') + ' en ' + esc(String(p.tipoNegocio || '—').toLowerCase()) +
            ' · ' + usd(p.precio) + ' · ' + esc(p.zona || '—') +
            (p.fecha ? ' · ' + fmtFecha(p.fecha) : '') +
            (p.activo ? '' : ' · retirada') +
            (p.duplicado ? ' · dup' : '') + '</a>';
        }).join('') : '<div class="fndag-msg">Sin captaciones registradas.</div>');
    }
    // Respaldo cuando el buscador de inmuebles no está en la página:
    // limpia el mapa y pinta los pines simples (popups con «Ver ficha»).
    function pintarMapa(cerrarPanel) {
      if (!hayMapa()) return;
      limpiarEstadoMapa();
      window.STT_MAPA_PUBLICO.pintar(captacionesAMapa(listaFiltrada()));
      _enMapa = true;
      if (cerrarPanel) {
        try { if (window.STT_TOOLBOX && STT_TOOLBOX.cerrar) STT_TOOLBOX.cerrar(false); } catch (e) {}
      }
    }
    // fetch único; un error del servidor NO toca los checks (la
    // preferencia del usuario no se borra por un fallo de red).
    function cargar(luego) {
      var seguro = function () {
        try { luego(); }
        catch (e) { try { console.warn('fndag captaciones:', e && e.message); } catch (_) {} }
      };
      if (_capt) { seguro(); return; }
      btn.disabled = true;
      apiGet('statetty/agentes/' + encodeURIComponent(agenteId) + '/captaciones?inactivas=1').then(function (r2) {
        btn.disabled = false;
        if (!r2 || !r2.ok || !r2.data) { msgError(r2); return; }
        _capt = r2.data.captaciones || [];
        seguro();
      }).catch(function () { btn.disabled = false; msgError(); });
    }
    // Todos los celulares del agente unidos con " o " en UN item del
    // whiteList (plan listas-logicas: dentro del item las alternativas
    // son OR). Cada una resuelve al agente → sus phones + agenteID, y si
    // alguna no está consolidada su propio regex de 8 dígitos igual
    // matchea — cobertura total de todos los números registrados.
    function telefonos() {
      return ((fichaData && fichaData.phones) || [])
        .map(function (p) { return p && p.numero; })
        .filter(Boolean)
        .join(' o ');
    }
    function irAlMapa() {
      window.location.href = '/?captaciones=' + encodeURIComponent(agenteId) +
        ((chk && chk.checked) ? '&inactivas=1' : '');
    }
    btn.addEventListener('click', function () {
      if (chkMapa && chkMapa.checked) {
        if (prepararBusqueda(telefonos(), !!(chk && chk.checked))) return;
        if (hayMapa()) { cargar(function () { pintar(); pintarMapa(true); }); return; }
        irAlMapa();
        return;
      }
      cargar(pintar);
    });
    // Los checks repintan solo lo que ya está visible (sin fetch): la
    // lista filtra de nuevo al instante y el mapa de respaldo repinta;
    // marcar «Ver en el mapa» no dispara nada hasta el próximo click.
    if (chk) chk.addEventListener('change', function () {
      if (!_capt) return;
      pintar();
      if (_enMapa) pintarMapa(false);
    });
    if (chkMapa) chkMapa.addEventListener('change', function () {
      if (!chkMapa.checked && _enMapa) {
        _enMapa = false;
        try { window.STT_MAPA_PUBLICO.limpiar(); } catch (e) {}
      }
    });
  }

  // Búsqueda normal preparada desde las captaciones: resetea el
  // formulario del buscador (#fndInm-form) y rellena «Debe incluir» con
  // los celulares del agente unidos con « o » — mismo pipeline que el
  // usuario (overlay, polling, renderMap con pines ricos, selección y
  // círculo). La búsqueda debe traer TODO lo del captador: sin antigüedad
  // (el def del form es 3 meses), sin exclusiones (el def de blackList es
  // «infocasas») y sin zona (el modo captador la ignora, pero si algún
  // celular no se detecta como tal, una zona vieja filtraría de más).
  // «Estado del inmueble» queda Todos o Solo activos según el check.
  // Ojo: el backend defaultea antiguedad=3 cuando el param viene vacío,
  // por eso se manda 999 meses (≈sin límite) y no ''.
  // No se usa #fndInm-btn-reset porque su click abre un confirm().
  // Devuelve false cuando el buscador no está montado en la página.
  function prepararBusqueda(telefonos, conInactivas) {
    var btnBuscar = document.getElementById('fndInm-btn-buscar');
    var form = document.getElementById('fndInm-form');
    if (!telefonos || !btnBuscar || !form) return false;
    form.reset();
    var set = function (name, v) {
      var el = form.elements[name];
      if (!el) return;
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    set('whiteList', telefonos);
    set('blackList', '');
    set('antiguedad', '999');
    set('pMin', '0');
    set('latlng', '');
    set('lat', '');
    set('lng', '');
    set('dist', '');
    set('activos', conInactivas ? '2' : '1');
    btnBuscar.click();
    try { if (window.STT_TOOLBOX && STT_TOOLBOX.cerrar) STT_TOOLBOX.cerrar(false); } catch (e) {}
    return true;
  }

  // Limpia el estado visible del mapa: figuras dibujadas, pines de la
  // búsqueda anterior (con sus overlays del modo agente), círculo/cruz de
  // renderMap, selección y el pin de agencia de este widget.
  function limpiarEstadoMapa() {
    if (!window.map || !window.L) return;
    try { if (_pinAg) { window.map.removeLayer(_pinAg); _pinAg = null; } } catch (e) {}
    try { if (window.STT_FIGURAS && STT_FIGURAS.limpiar) STT_FIGURAS.limpiar(); } catch (e) {}
    try {
      (window.markers || []).forEach(function (o) {
        [o && o.overlay, o && o.nuevoOverlay].forEach(function (l) {
          if (l && window.map.hasLayer(l)) window.map.removeLayer(l);
        });
      });
    } catch (e) {}
    try {
      ['circuloBusqueda', 'cruzCentro'].forEach(function (g) {
        var l = window[g];
        if (l && window.map.hasLayer(l)) window.map.removeLayer(l);
      });
      window.seleccionados = [];
    } catch (e) {}
  }

  // Forma que entiende STT_MAPA_PUBLICO.pintar(): lat/lng numéricos,
  // marca del brocker, popup con «Ver ficha» a la página local.
  function captacionesAMapa(lista) {
    return (lista || []).filter(function (c) {
      return isFinite(parseFloat(c.lat)) && isFinite(parseFloat(c.lng));
    }).map(function (c) {
      return {
        lat: c.lat, lng: c.lng, tipoInmueble: c.tipoInmueble,
        tipoNegocio: c.tipoNegocio, precio: c.precio, nombre: c.nombre,
        dormitorios: c.dormitorios, banos: c.banos, m2c: c.m2c, m2t: c.m2t,
        brocker: c.brocker, url: '/inmueble/' + encodeURIComponent(c._id),
        _id: c._id, activo: c.activo,
      };
    });
  }

  // ?captaciones=<id>[&inactivas=1]: deep-link desde una página sin mapa.
  // En la portada espera al buscador de inmuebles y corre la misma
  // búsqueda normal preparada del botón; si el buscador nunca monta, cae
  // a los pines públicos sobre el mapa.
  function intentarCaptacionesDeUrl(intentos) {
    try {
      var q = new URLSearchParams(window.location.search);
      var agId = q.get('captaciones');
      if (!agId) return;
      var formListo = !!document.getElementById('fndInm-btn-buscar');
      var mapaListo = !!(window.map && window.L && window.STT_MAPA_PUBLICO);
      if (!formListo && !(mapaListo && intentos <= 0)) {
        if (intentos > 0) setTimeout(function () { intentarCaptacionesDeUrl(intentos - 1); }, 600);
        return;
      }
      var conInac = q.get('inactivas') === '1';
      apiGet('statetty/agentes/' + encodeURIComponent(agId) + '/captaciones?inactivas=1').then(function (r2) {
        if (!r2 || !r2.ok || !r2.data) return;
        var tel = (r2.data.phones || []).filter(Boolean).join(' o ');
        if (formListo && tel && prepararBusqueda(tel, conInac)) return;
        if (mapaListo) {
          limpiarEstadoMapa();
          var lista = (r2.data.captaciones || []).filter(function (c) { return conInac || c.activo; });
          window.STT_MAPA_PUBLICO.pintar(captacionesAMapa(lista));
        }
      });
      q.delete('captaciones'); q.delete('inactivas');
      var resto = q.toString();
      try { history.replaceState(null, '', window.location.pathname + (resto ? '?' + resto : '')); } catch (e) {}
    } catch (e) {}
  }

  // ------------------------------------------------------------------
  // Pin de la agencia en el mapa de Statetty (no se sale a Google Maps)
  // ------------------------------------------------------------------
  var _pinAg = null;
  function pinAgenciaMapa(lat, lng, titulo, detalle) {
    if (!window.map || !window.L) return false;
    try { if (_pinAg) window.map.removeLayer(_pinAg); } catch (e) {}
    _pinAg = window.L.marker([lat, lng], {
      icon: window.L.divIcon({
        className: 'fndag-pin', html: '🏢',
        iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -26]
      })
    }).addTo(window.map);
    _pinAg.bindPopup('<b>' + esc(titulo || 'Agencia') + '</b>' + (detalle ? '<br>' + esc(detalle) : ''));
    var z = (window.map.getZoom && window.map.getZoom()) || 0;
    window.map.flyTo([lat, lng], Math.max(z, 16), { duration: 1.2 });
    setTimeout(function () { if (_pinAg) _pinAg.openPopup(); }, 1250);
    return true;
  }

  // Variante standalone fuera del mapa: enlace profundo a la portada.
  // STT_GEO ya centra con ?lat&lng&z; ?pin= es la etiqueta del marcador
  // que intentarPinDeUrl() pinta cuando el mapa termina de cargar.
  function urlMapaAgencia(ag) {
    var txt = ag.nombre || 'Agencia';
    var dir = ag.direccion || [ag.localidad, ag.region].filter(Boolean).join(', ');
    return '/?lat=' + ag.lat + '&lng=' + ag.lng + '&z=16&pin=' +
      encodeURIComponent(txt + (dir ? ' · ' + dir : ''));
  }

  function intentarPinDeUrl(intentos) {
    try {
      var q = new URLSearchParams(window.location.search);
      var lat = parseFloat(q.get('lat')), lng = parseFloat(q.get('lng'));
      var txt = q.get('pin');
      if (!isFinite(lat) || !isFinite(lng) || !txt) return;
      if (!window.map || !window.L) {
        if (intentos > 0) setTimeout(function () { intentarPinDeUrl(intentos - 1); }, 600);
        return;
      }
      var parts = txt.split('·');
      pinAgenciaMapa(lat, lng, (parts[0] || '').trim(), (parts.slice(1).join('·') || '').trim());
      // El pin es efímero: se pinta una vez y se quita de la URL para que
      // una recarga no lo vuelva a traer. lat/lng/z quedan — el mapa ya
      // los consumió (y guarda su posición aparte, como siempre).
      q.delete('pin');
      var resto = q.toString();
      try { history.replaceState(null, '', window.location.pathname + (resto ? '?' + resto : '')); } catch (e) {}
    } catch (e) {}
  }

  // ------------------------------------------------------------------
  // Huevo de pascua: el fundador no es asesor — su ficha es su perfil.
  // ------------------------------------------------------------------
  var FUNDADOR_DIGS = '74189700';
  function esFundador(d) {
    try {
      var nom = String((d.agente && d.agente.nombre) || '')
        .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (/alejandro\s+sosa/.test(nom)) return true;
      return (d.phones || []).some(function (p) {
        return String(p.numero || '').replace(/\D/g, '').indexOf(FUNDADOR_DIGS) !== -1;
      });
    } catch (e) { return false; }
  }

  function eggHtml() {
    return '<div class="fndag-ficha">' +
      '<div class="fndag-ficha-head"><img src="/assets/images/asosab.jpg" alt="Alejandro Sosa Briceño">' +
      '<div style="min-width:0"><b>Alejandro Sosa Briceño</b>' +
      '<span class="fndag-egg-badge">CEO y fundador de Statetty</span></div></div>' +
      '<div class="fndag-phones">' +
      '<a href="https://wa.me/59174189700" target="_blank" rel="noopener">💬 +591 74189700</a></div>' +
      '<div class="fndag-bloque fndag-egg-cv">Ingeniero de software y constructor de productos. ' +
      'Fundó Statetty en 2024 para poner los datos del mercado al servicio de los agentes. ' +
      'Fue asesor asociado de RE/MAX Central Bolivia, creó GrazePoint (premio «App with the ' +
      'Greatest Local Impact» del NASA Space Apps Challenge 2026) y creó, puso en funcionamiento ' +
      'y dirigió el call center del Gobierno Municipal de Santa Cruz durante la pandemia.</div>' +
      '<a class="fndag-nuevo" href="https://asosab.github.io/cv/" target="_blank" rel="noopener">Currículum completo →</a>' +
      '</div>';
  }

  var _ultimaLista = null;
  function ficha(id, conVolver) {
    if (!id) return;
    msg('Cargando ficha…');
    apiGet('statetty/agentes/reporte/' + encodeURIComponent(id)).then(function (r) {
      var res = resEl();
      if (!res) return;
      if (!r || !r.ok || !r.data) {
        res.innerHTML = '<div class="fndag-msg">No se pudo cargar la ficha de este agente.</div>';
        return;
      }
      res.innerHTML =
        (conVolver && _ultimaLista ? '<button type="button" class="fndag-volver">← Volver a la lista</button>' : '') +
        (esFundador(r.data) ? eggHtml() : fichaHtml(r.data));
      var btn = res.querySelector('.fndag-volver');
      if (btn) btn.addEventListener('click', function () {
        renderLista(_ultimaLista.resultados, _ultimaLista.count, _ultimaLista.pagina, _ultimaLista.paginas);
      });
      var fotoHead = res.querySelector('.fndag-ficha-head img');
      if (fotoHead) fotoHead.addEventListener('click', function () { fotoCine(fotoHead.src); });
      var lnk = res.querySelector('.fndag-vermapa');
      if (lnk) lnk.addEventListener('click', function (e) {
        e.preventDefault();
        var ag = r.data.agencia || {};
        if (!pinAgenciaMapa(ag.lat, ag.lng, ag.nombre, ag.direccion)) {
          window.location.href = urlMapaAgencia(ag);
        }
      });
      wireCaptaciones(res, id, r.data);
    }).catch(function () { msg('Error de conexión cargando la ficha.'); });
  }

  // ------------------------------------------------------------------
  // Búsqueda
  // ------------------------------------------------------------------
  function formularioRegistro(registro) {
    var r = resEl();
    if (!r) return;
    r.innerHTML = '<form class="fndag-registro">' +
      '<strong>Registrar agente</strong>' +
      '<label>Teléfono<input name="phone" readonly></label>' +
      '<label>País<input name="pais" readonly></label>' +
      '<label>Nombre<input name="nombre" required maxlength="80"></label>' +
      '<label>Apellido<input name="apellido" required maxlength="100"></label>' +
      '<label>Ciudad o localidad<input name="localidad" required maxlength="120"></label>' +
      '<label>Región o departamento<input name="region" maxlength="120"></label>' +
      '<label class="fndag-check"><input type="checkbox" name="libre"> Agente libre</label>' +
      '<div class="fndag-agencia-campo"><label>Agencia<input name="agencia" required maxlength="120" autocomplete="off"></label>' +
      '<div class="fndag-agencias-opciones"></div><small class="fndag-agencia-estado" role="status"></small></div>' +
      '<div class="fndag-agencia-nueva" hidden><strong>Datos de la nueva agencia</strong>' +
      '<label>Teléfono de la agencia<input name="agenciaTelefono" type="tel" maxlength="60" disabled></label>' +
      '<label>Correo de la agencia<input name="agenciaEmail" type="email" maxlength="254" disabled></label>' +
      '<label>Dirección de la agencia<input name="agenciaDireccion" maxlength="250" disabled></label>' +
      '<label>URL de la agencia<input name="agenciaURL" type="url" placeholder="https://" maxlength="500" disabled></label></div>' +
      '<small class="fndag-libre-nota" hidden>Se usará el nombre del agente como agencia.</small>' +
      '<label>Sexo<select name="sexo"><option value="U">Sin especificar</option><option value="F">Femenino</option><option value="M">Masculino</option></select></label>' +
      '<label>Correo<input type="email" name="email" maxlength="254"></label>' +
      '<label>Licencia<input name="licencia" maxlength="120"></label>' +
      '<label>Dirección del agente<input name="direccion" maxlength="250"></label>' +
      '<label>URL del agente<input name="URL" type="url" placeholder="https://" maxlength="500"></label>' +
      '<div class="fndag-registro-acciones"><button type="submit">Guardar agente</button><button type="button" class="fndag-cancelar">Cancelar</button></div>' +
      '<div class="fndag-registro-msg" role="status"></div></form>';
    var form = r.querySelector('form'), f = form.elements;
    f.phone.value = registro.telefono;
    f.pais.value = registro.paisNombre || registro.pais;
    f.localidad.value = registro.localidad || '';
    f.region.value = registro.region || '';
    var campoAgencia = form.querySelector('.fndag-agencia-campo');
    var nuevaAgencia = form.querySelector('.fndag-agencia-nueva');
    var opcionesAgencia = form.querySelector('.fndag-agencias-opciones');
    var estadoAgencia = form.querySelector('.fndag-agencia-estado');
    var agenciaId = '', consultaClave = '', seleccionObligatoria = false, secuencia = 0, espera;
    function limpiarErrores() {
      form.querySelectorAll('.fndag-error-campo').forEach(function (n) { n.remove(); });
      form.querySelectorAll('[aria-invalid="true"]').forEach(function (n) {
        n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby');
      });
    }
    function mostrarErrores(campos) {
      var primero;
      Object.keys(campos || {}).forEach(function (nombre) {
        var campo = f[nombre];
        if (!campo || campo.disabled) return;
        var aviso = document.createElement('span');
        aviso.className = 'fndag-error-campo';
        aviso.id = 'fndag-error-' + nombre;
        aviso.textContent = campos[nombre];
        campo.parentNode.appendChild(aviso);
        campo.setAttribute('aria-invalid', 'true');
        campo.setAttribute('aria-describedby', aviso.id);
        if (!primero && !campo.readOnly) primero = campo;
      });
      if (primero) primero.focus();
    }
    form.addEventListener('input', function () { limpiarErrores(); });
    function mostrarNuevaAgencia(mostrar) {
      nuevaAgencia.hidden = !mostrar;
      [f.agenciaTelefono, f.agenciaEmail, f.agenciaDireccion, f.agenciaURL].forEach(function (campo) { campo.disabled = !mostrar; });
    }
    function claveAgencia() { return f.localidad.value.trim() + '|' + f.agencia.value.trim(); }
    function consultarAgencia() {
      var clave = claveAgencia(), texto = f.agencia.value.trim(), ciudad = f.localidad.value.trim();
      var turno = ++secuencia;
      if (f.libre.checked || !texto || !ciudad) return Promise.resolve(false);
      estadoAgencia.textContent = 'Buscando agencias…';
      return apiPost('statetty/agentes/agencias-registro', { pais: registro.pais, localidad: ciudad, texto: texto })
        .then(function (respuesta) {
          if (turno !== secuencia || clave !== claveAgencia() || f.libre.checked) return false;
          if (!respuesta || !respuesta.ok) throw new Error('consulta');
          consultaClave = clave;
          agenciaId = respuesta.exacta ? respuesta.exacta.id : '';
          seleccionObligatoria = !!respuesta.requiereSeleccion;
          mostrarNuevaAgencia(!agenciaId && !seleccionObligatoria);
          estadoAgencia.textContent = seleccionObligatoria ? 'Elige una de las agencias con ese nombre.' :
            agenciaId ? 'Agencia existente' : 'Si no eliges una opción, se registrará una nueva agencia.';
          opcionesAgencia.textContent = '';
          (respuesta.opciones || []).forEach(function (ag) {
            var b = document.createElement('button');
            b.type = 'button';
            b.textContent = [ag.nombre, ag.direccion].filter(Boolean).join(' · ');
            b.addEventListener('click', function () {
              clearTimeout(espera); ++secuencia;
              f.agencia.value = ag.nombre; agenciaId = ag.id; consultaClave = claveAgencia(); seleccionObligatoria = false;
              opcionesAgencia.textContent = ''; mostrarNuevaAgencia(false);
              estadoAgencia.textContent = 'Agencia existente';
            });
            opcionesAgencia.appendChild(b);
          });
          return true;
        }).catch(function () {
          if (turno === secuencia) estadoAgencia.textContent = 'No se pudieron consultar las agencias. Inténtalo de nuevo.';
          return false;
        });
    }
    function cambiarAgencia() {
      clearTimeout(espera); ++secuencia;
      agenciaId = ''; consultaClave = ''; seleccionObligatoria = false; opcionesAgencia.textContent = ''; estadoAgencia.textContent = '';
      mostrarNuevaAgencia(false);
      if (!f.libre.checked && f.agencia.value.trim() && f.localidad.value.trim()) {
        espera = setTimeout(consultarAgencia, 250);
      }
    }
    f.agencia.addEventListener('input', cambiarAgencia);
    f.localidad.addEventListener('input', cambiarAgencia);
    f.libre.addEventListener('change', function () {
      f.agencia.disabled = f.libre.checked;
      f.agencia.required = !f.libre.checked;
      campoAgencia.hidden = f.libre.checked;
      cambiarAgencia();
      form.querySelector('.fndag-libre-nota').hidden = !f.libre.checked;
    });
    form.querySelector('.fndag-cancelar').addEventListener('click', function () { buscar(); });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var boton = form.querySelector('[type=submit]'), estado = form.querySelector('.fndag-registro-msg');
      limpiarErrores();
      boton.disabled = true;
      clearTimeout(espera);
      if (!f.libre.checked && consultaClave !== claveAgencia()) {
        var consultada = await consultarAgencia();
        if (!consultada || !agenciaId) {
          estado.textContent = consultada ? 'Revisa los datos de la nueva agencia y vuelve a guardar.' : 'No se pudo comprobar la agencia.';
          boton.disabled = false; return;
        }
      }
      if (!f.libre.checked && seleccionObligatoria) {
        estado.textContent = 'Selecciona la agencia correspondiente.';
        boton.disabled = false; return;
      }
      estado.textContent = 'Guardando…';
      apiPost('statetty/agentes/registro-manual', {
        phone: f.phone.value, pais: registro.pais, nombre: f.nombre.value, apellido: f.apellido.value,
        libre: f.libre.checked, agencia: f.agencia.value, sexo: f.sexo.value, email: f.email.value,
        agenciaId: agenciaId, agenciaTelefono: nuevaAgencia.hidden ? '' : f.agenciaTelefono.value,
        agenciaEmail: nuevaAgencia.hidden ? '' : f.agenciaEmail.value,
        agenciaDireccion: nuevaAgencia.hidden ? '' : f.agenciaDireccion.value,
        agenciaURL: nuevaAgencia.hidden ? '' : f.agenciaURL.value, URL: f.URL.value,
        licencia: f.licencia.value, direccion: f.direccion.value, localidad: f.localidad.value, region: f.region.value
      }).then(function (respuesta) {
        if (respuesta && respuesta.ok) { ficha(respuesta.id, false); return; }
        if (respuesta && respuesta.campos) {
          mostrarErrores(respuesta.campos);
          estado.textContent = 'Corrige los campos señalados y vuelve a guardar.';
          boton.disabled = false; return;
        }
        var errores = { telefono_registrado: 'Este teléfono ya está registrado. Vuelve a buscarlo.',
          telefono_agencia_invalido: 'Revisa el teléfono de la agencia e incluye el código de área si corresponde.',
          email_agencia_invalido: 'Revisa el correo de la agencia.', agencia_no_encontrada: 'Vuelve a seleccionar la agencia.',
          datos_invalidos: 'Faltan datos obligatorios. Revisa nombre, apellido, teléfono y agencia.',
          email_invalido: 'Revisa el correo del agente.', ciudad_invalida: 'Revisa la ciudad del agente.',
          sin_confianza: 'Tu cuenta necesita confianza 5 o superior para registrar agentes.',
          error_interno: 'El servidor no pudo completar el registro. Busca el teléfono antes de repetir el alta.' };
        estado.textContent = errores[respuesta && respuesta.error] || 'El servidor rechazó el registro. Inténtalo de nuevo.';
        if (respuesta && respuesta.error === 'error_interno') {
          var etapas = { agencia: ' Falló el guardado de la agencia.', agente: ' Falló el guardado del agente.',
            ficha: ' Falló la preparación de la ficha.', consulta: ' Falló la consulta inicial.' };
          estado.textContent += etapas[respuesta.etapa] || '';
        }
        if (respuesta && respuesta.referencia) estado.textContent += ' Referencia ' + respuesta.referencia + '.';
        boton.disabled = false;
      }).catch(function () { estado.textContent = 'No se pudo confirmar el guardado. Busca el teléfono antes de repetir el alta.'; boton.disabled = false; });
    });
    f.nombre.focus();
  }

  function buscar(texto, pagina) {
    var input = el('fndag-texto'), sel = el('fndag-pais');
    var q = (texto != null ? texto : (input && input.value) || '').trim();
    if (input && texto != null) input.value = q;
    var pais = sel ? sel.value : '';
    _ultimaBusqueda = { texto: q, pais: pais };
    _selFusion.clear();
    msg('Buscando…');
    var body = { texto: q, pais: pais };
    if (esAdmin()) { body.pagina = pagina || 1; body.porPagina = POR_PAGINA_ADMIN; }
    return apiPost('statetty/buscarAgentes', body).then(function (r) {
      if (!r || !r.ok) {
        msg(r && r.error === 'sin_tiempo'
          ? 'El buscador de agentes requiere una cuenta con tiempo activo.'
          : 'No se pudo buscar (' + esc(r && r.error || 'error') + ').');
        return;
      }
      if (r.paisDetectado && sel) {
        var detectado = r.paisDetectado;
        if (!Array.prototype.some.call(sel.options, function (o) { return o.value === detectado.codigo; })) {
          var opcion = document.createElement('option');
          opcion.value = detectado.codigo;
          opcion.textContent = detectado.nombre;
          sel.appendChild(opcion);
        }
        sel.value = detectado.codigo;
        _ultimaBusqueda.pais = detectado.codigo;
      }
      if (!r.resultados || !r.resultados.length) {
        _ultimaLista = null;
        msg('Sin coincidencias' + (q ? ' para «' + esc(q) + '»' : ' en este país') + '.');
        if (r.registro) {
          var boton = document.createElement('button');
          boton.type = 'button';
          boton.textContent = 'Registrar este teléfono';
          boton.addEventListener('click', function () { formularioRegistro(r.registro); });
          resEl().appendChild(boton);
        }
        return;
      }
      if (r.resultados.length === 1 && !(r.paginas > 1)) {
        _ultimaLista = null;
        ficha(r.resultados[0].id, false);
        return;
      }
      _ultimaLista = { resultados: r.resultados, count: r.count, pagina: r.pagina || 1, paginas: r.paginas || 1 };
      renderLista(r.resultados, r.count, r.pagina, r.paginas);
    }).catch(function () { msg('Error de conexión buscando agentes.'); });
  }

  // ------------------------------------------------------------------
  // Construcción
  // ------------------------------------------------------------------
  function buildBody(usuario) {
    var body = document.createElement('div');
    body.innerHTML =
      '<div class="fndag-bar">' +
        '<select id="fndag-pais" aria-label="País"><option value="' + paisPorDefecto(usuario) + '">…</option></select>' +
        '<input type="text" id="fndag-texto" placeholder="nombre, agencia, teléfono, renapsi…" aria-label="Buscar agente">' +
        '<button type="button" id="fndag-btn">Buscar</button>' +
      '</div>' +
      '<div class="fndag-res"></div>';

    var input = body.querySelector('#fndag-texto');
    body.querySelector('#fndag-btn').addEventListener('click', function () { buscar(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); buscar(); }
    });
    // Selects/inputs dentro del menú no deben cerrar el dropdown ni el
    // acordeón del toolbox al hacer click.
    body.addEventListener('click', function (e) { e.stopPropagation(); });
    return body;
  }

  function buildSection(usuario, opts) {
    var variant = (opts && opts.variant === 'standalone') ? 'standalone' : 'toolbox';
    var section = document.createElement('div');
    section.id = SECTION_ID;

    if (variant === 'toolbox') {
      section.className = 'section';
      var header = document.createElement('div');
      header.className = 'section-header';
      header.textContent = '🧑‍💼 Buscar agentes';
      var body = document.createElement('div');
      body.className = 'section-body';
      body.appendChild(buildBody(usuario));
      section.appendChild(header);
      section.appendChild(body);
    } else {
      section.className = 'fndag-standalone';
      var header = document.createElement('div');
      header.className = 'fndag-standalone-header';
      header.setAttribute('role', 'button');
      header.setAttribute('tabindex', '0');
      header.setAttribute('aria-expanded', 'false');
      header.innerHTML = '<span>🧑‍💼 Buscar agentes</span><span class="fndag-standalone-caret">▸</span>';
      var body = document.createElement('div');
      body.className = 'fndag-standalone-body';
      body.appendChild(buildBody(usuario));
      function toggle() {
        var open = section.classList.toggle('fndag-standalone-open');
        header.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      header.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
      header.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
      section.appendChild(header);
      section.appendChild(body);
    }
    return section;
  }

  // ------------------------------------------------------------------
  // API pública
  // ------------------------------------------------------------------
  function mount(containerEl, usuario, opts) {
    if (document.getElementById(SECTION_ID)) return false;
    if (!containerEl) containerEl = document.getElementById('toolbox');
    if (!containerEl) return false;
    injectStyles();
    _usuario = usuario || null;
    containerEl.appendChild(buildSection(usuario, opts));
    poblarPaises(paisPorDefecto(usuario));
    intentarPinDeUrl(8);
    intentarCaptacionesDeUrl(8);
    return true;
  }

  // Abre el contenedor (toolbox o dropdown ya abierto por quien llama),
  // expande la sección y dispara la búsqueda. Punto de entrada del
  // comando {cmd:buscar_agentes:...} del respondedor.
  // `pre` opcional ({resultados, count}): la regla nombre-agente ya corrió
  // la búsqueda en el servidor — se pinta sin volver a buscar (misma
  // semántica que buscar(): 1 → ficha, >1 → lista).
  function abrirYBuscar(texto, pre) {
    var sec = section();
    if (!sec) return;
    if (sec.classList.contains('section')) {
      // Acordeón del toolbox: mismo efecto que el click en .section-header
      // (mapa.js delega el toggle en document; agregamos .active directo).
      document.querySelectorAll('#toolbox .section').forEach(function (s) { s.classList.remove('active'); });
      sec.classList.add('active');
    } else {
      sec.classList.add('fndag-standalone-open');
    }
    var input = el('fndag-texto');
    if (input) { input.value = texto || ''; input.focus(); }
    if (pre && pre.resultados && pre.resultados.length) {
      var sel = el('fndag-pais');
      _ultimaBusqueda = { texto: texto || '', pais: sel ? sel.value : '' };
      if (pre.resultados.length === 1) {
        _ultimaLista = null;
        ficha(pre.resultados[0].id, false);
        return;
      }
      var count = pre.count || pre.resultados.length;
      _ultimaLista = { resultados: pre.resultados, count: count, pagina: 1, paginas: 1 };
      renderLista(pre.resultados, count, 1, 1);
      return;
    }
    buscar(texto || '');
  }

  window.STT_FND_AG = window.STT_FND_AG || {};
  window.STT_FND_AG.mount = mount;
  window.STT_FND_AG.buscar = buscar;
  window.STT_FND_AG.abrirYBuscar = abrirYBuscar;
})();
