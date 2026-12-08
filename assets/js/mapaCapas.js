/**
 * mapaCapas.js — toolbox de capas del mapa unificado (esquina inferior
 * izquierda). Pedido del dueño 2026-11-21.
 *
 * - Selector de tipo de mapa: Calles (OSM) / Satélite (Esri) / Relieve
 *   (OpenTopoMap). Usa window.STT_MAPA_BASE que expone mapa.js.
 * - Checkbox «Ruido»: malla fina del raster (~120 m, endpoint
 *   statetty/ruido/malla) — diferencia cuadra a cuadra. Si hay figuras
 *   dibujadas con ✏️ (btn-lapiz) o 📍 (btn-pin) la capa se limita a esas
 *   zonas; si no, cubre la vista actual y se actualiza al mover el mapa.
 *   Solo hay datos para Santa Cruz (sczmicros); fuera de cobertura avisa.
 * - Checkbox «Rutas de micros»: pinta TODAS las líneas que cruzan la zona
 *   (endpoint statetty/rutasMicros/capas) + los resultados de búsqueda del
 *   toolbox (vía window.STT_RUTAS_MICROS).
 * - Checkbox «Nivel socioeconómico»: manzanos censales por decil NSE
 *   (endpoint statetty/nse/manzanas). Solo cuentas activas con tiempo
 *   (regla del dueño 2026-12-03), igual que la capa «Demanda WhatsApp».
 * - Solo se muestran los elementos que muestran algo (regla del dueño
 *   2026-12-05): GET statetty/capas/disponibles devuelve la cobertura cerca
 *   del centro del mapa y lo que exige cuenta activa se oculta sin sesión;
 *   si el endpoint no responde, todo queda visible como antes.
 * - Las secciones se pliegan en sus títulos (acordeón: solo una abierta a la
 *   vez) para que el menú completo quepa en la vista de celular.
 *
 * La capa de ruido también se puede alternar desde la sección «Ruido urbano»
 * del toolbox de rutas (botón stt-rm-mostrar-ruido → STT_CAPAS.ruido.alternar).
 */
(function () {
  'use strict';

  if (window.__mapaCapasInit) return;
  window.__mapaCapasInit = true;

  var API_CELDAS = 'statetty/ruido/malla';
  var API_CLIMA_CELDAS = 'statetty/clima/celdas';
  var API_VERDE_CELDAS = 'statetty/verde/celdas';
  var API_NSE_MANZANAS = 'statetty/nse/manzanas';
  var API_RUTAS_CAPAS = 'statetty/rutasMicros/capas';
  var API_DIVISIONES = 'statetty/divisiones';
  var API_LEYENDA = 'statetty/ruido/leyenda';
  var API_DEMANDA_CELDAS = 'statetty/waRadar/celdas';
  var API_DEMANDA_AREA = 'statetty/waRadar/area';
  var API_CAPAS_DISPONIBLES = 'statetty/capas/disponibles';

  var mapa = null;
  var control = null;
  var selTipo = null, chkRuido = null, chkRutas = null,
      chkVerdeSat = null, chkVerdeCalle = null, chkNse = null;
  var chkTemp = null, chkAmp = null, chkLluvia = null;
  var chkDemanda = null, selDemandaVentana = null, selDemandaRelleno = null;
  var chkDemandaPiden = null, chkDemandaOpac = null;
  var chkDivDist = null, chkDivArea = null, chkDivLim = null, chkDivConc = null;
  var estRuido = null, leyendaBox = null;
  var panelCapas = null, panelHome = null;

  // ── cache de sesión compartido (assets/js/capasCache.js) ──────────────────
  // Cobertura por grilla: solo se piden las celdas nunca vistas; apagar y
  // encender capas, volver a una zona o dibujar figuras sobre zona cubierta
  // no repite peticiones (persiste en sessionStorage hasta cerrar la pestaña).
  var CC = window.STT_CAPAS_CACHE;
  var figApi = CC.fig;
  var FUENTE_RUIDO = CC.definir('ruido', {
    celdaDeg: 0.01,
    dims: function (ctx) { return 'p' + ctx.paso; },
    idItem: function (c) { return (c.centro || c.anillo[0]).join(','); },
    centroItem: function (c) { return c.centro; }
  });
  var FUENTE_CLIMA = CC.definir('clima', {
    celdaDeg: 0.01,
    idItem: function (c) { return c.h3; },
    centroItem: function (c) { return c.centro; }
  });
  var FUENTE_VERDE = CC.definir('verde', {
    celdaDeg: 0.01,
    idItem: function (c) { return c.h3; },
    centroItem: function (c) { return c.centro; }
  });
  var FUENTE_NSE = CC.definir('nse', {
    celdaDeg: 0.01,
    idItem: function (m) { return m.codigo || (m.centro || [0, 0]).join(','); },
    // $geoIntersects: la manzana entra aunque su centro quede fuera del bbox.
    enZona: function (m, bb, fig) {
      var minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
      (m.anillos || []).forEach(function (ring) {
        (ring || []).forEach(function (p) {
          if (p[0] < minLng) minLng = p[0]; if (p[0] > maxLng) maxLng = p[0];
          if (p[1] < minLat) minLat = p[1]; if (p[1] > maxLat) maxLat = p[1];
        });
      });
      if (maxLng < bb.minLng || minLng > bb.maxLng || maxLat < bb.minLat || minLat > bb.maxLat) return false;
      if (figApi.hay(fig) && !(m.centro && figApi.dentro(m.centro[0], m.centro[1], fig))) return false;
      return true;
    }
  });
  var FUENTE_DEMANDA = CC.definir('demanda-wa', {
    celdaDeg: 0.01,
    idItem: function (c) { return c.h3; },
    centroItem: function (c) {
      if (!window.h3) return null;
      var la = h3.cellToLatLng(c.h3);
      return [la[1], la[0]];   // [lng,lat]
    }
  });
  var FUENTE_RED = CC.definir('rutas-red', {
    celdaDeg: 0.02,
    idItem: function (r) { return (r.id || r.route_id || r.nombre) + '|' + (r.viaje || r.linea || ''); },
    enZona: function (r, bb) {
      var cs = r.coords || [];
      if (!cs.length) return false;
      var minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
      cs.forEach(function (c) {
        if (c[0] < minLat) minLat = c[0]; if (c[0] > maxLat) maxLat = c[0];
        if (c[1] < minLng) minLng = c[1]; if (c[1] > maxLng) maxLng = c[1];
      });
      return !(maxLng < bb.minLng || minLng > bb.maxLng || maxLat < bb.minLat || minLat > bb.maxLat);
    }
  });

  var capaRuido = null;          // L.layerGroup con los cuadros de la malla
  var ruidoActivo = false;
  var peticionRuido = 0;
  var leyendaCats = null;
  var debounceMove = null;

  // ── capa de rutas de micros (red completa de la zona) ──
  var capaRed = null;
  var redActiva = false;
  var peticionRed = 0;

  // ── capa de clima (temperature/lluvia por celda) ──
  var capaClima = null;
  var climaModo = null;          // 'temp' | 'amplitud' | 'lluvia'
  var peticionClima = 0;

  // ── capas de índice verde ────────────────────────────────────────────────
  // Dos vistas comparables sobre la misma consulta /verde/celdas:
  //  satélite → copa arbórea vista desde arriba (Sentinel-2, relleno)
  //  calle    → verde que ve el peatón (GVI sobre panos GSV, anillo)
  // Solapadas se lee la divergencia: copa alta + anillo rojo = verde
  // privado (patios) vs verde experimentable en la vereda.
  var capaVerdeSat = null, capaVerdeCalle = null;
  var verdeSatActivo = false, verdeCalleActivo = false;
  var peticionVerde = 0;

  // ── capa de nivel socioeconómico (Censo 2024, por manzano) ──────────────
  var capaNse = null;
  var nseActivo = false;
  var peticionNse = 0;

  // ── capas de división administrativa (Guía Urbana GAM SCZ) ──────────────
  // Un solo fetch de /divisiones (estático, ~23 geometrías) repartido en 4
  // sub-capas con checkbox propio: distritos, área urbana, límite municipal
  // y límites conciliados. No dependen del viewport → sin moveend.
  var capaDiv = null;            // L.layerGroup contenedor
  var subCapasDiv = {};          // capa → L.geoJSON
  var divisionesData = null;     // Features cacheados tras el primer fetch

  // ── helpers de sesión / red ────────────────────────────────────────────────
  function sesionActiva() {
    var token = window.STT && window.STT.getToken ? window.STT.getToken() : '';
    var u = window.STT && window.STT.getUsuario ? window.STT.getUsuario() : null;
    return !!(token && u && u.hasTime);
  }

  function baseApi() {
    return (window.STATETTY_CONFIG && STATETTY_CONFIG.WS_API_BASE) || '';
  }

  function tokenFresco() {
    return (window.STT && window.STT.getTokenFresco)
      ? window.STT.getTokenFresco()
      : Promise.resolve(window.STT && window.STT.getToken ? window.STT.getToken() : '');
  }

  function getAuthed(url) {
    return tokenFresco().then(function (token) {
      return fetch(baseApi() + url, {
        headers: token ? { 'Authorization': 'Bearer ' + token } : {}
      });
    });
  }

  // Escribe el estado del ruido en el control y en la sección del toolbox
  // de rutas (si existe) para que ambos lugares muestren lo mismo.
  function avisarRuido(txt, esError) {
    if (estRuido) {
      estRuido.textContent = txt || '';
      estRuido.className = 'stt-capas-estado' + (esError ? ' error' : '');
    }
    var res = document.getElementById('stt-rm-resultados-ruido');
    if (res) {
      res.innerHTML = txt
        ? '<div class="stt-rm-item' + (esError ? ' error' : '') + '">' + txt + '</div>'
        : '';
    }
  }

  // ── geometría de figuras (✏️ polígono / 📍 circunferencia) ────────────────
  // Delegados a STT_CAPAS_CACHE.fig (los paneles ya no duplican la lógica).
  function figurasActuales() { return figApi.actuales(); }
  function hayFiguras(fig) { return figApi.hay(fig); }
  function bboxDeFiguras(fig) { return figApi.bbox(fig); }
  function distM(lat1, lng1, lat2, lng2) { return figApi.distM(lat1, lng1, lat2, lng2); }
  // ¿El centro de la celda cae dentro de alguna figura dibujada?
  function dentroDeFiguras(centro, fig) { return figApi.dentro(centro[0], centro[1], fig); }

  // ── capa de ruido ──────────────────────────────────────────────────────────
  // Índice efectivo: el solapamiento de muchas rutas sube el piso del
  // etiquetado (44 rutas encima no puede verse «Moderado'). Regla del dueño.
  function idxEfectivo(ruido, rutas) {
    var piso = (rutas >= 50) ? 85 : (rutas >= 25 ? 60 : 0);
    return Math.max(ruido || 0, piso);
  }
  function colorRuido(v, rutas) {
    v = idxEfectivo(v, rutas);
    if (v <= 0) return '#e5e7eb';
    if (v <= 25) return '#fde047';
    if (v <= 55) return '#f97316';
    if (v <= 80) return '#ef4444';
    return '#7c3aed';
  }

  function etiquetaRuido(c) {
    var v = idxEfectivo(c.ruido, c.rutas);
    if (c.ruido == null) return 'Sin datos';
    if (v <= 0) return 'Sin aporte de buses';
    if (v <= 25) return 'Bajo';
    if (v <= 55) return 'Moderado';
    if (v <= 80) return 'Alto';
    return 'Intenso';
  }

  var rendererRuido = null;
  function pintarCeldas(celdas, pasoM) {
    if (!mapa) return;
    if (!capaRuido) capaRuido = L.layerGroup().addTo(mapa);
    if (!rendererRuido) rendererRuido = L.canvas({ padding: 0.5 });
    capaRuido.clearLayers();
    var pintadas = 0;
    celdas.forEach(function (c) {
      // malla: anillo [lng,lat]; celdas H3 (endpoint viejo): poligono igual
      var ring = c.anillo || c.poligono;
      if (!Array.isArray(ring) || ring.length < 4) return;
      // GeoJSON [lng,lat] → Leaflet [lat,lng]
      var coords = ring.map(function (p) { return [p[1], p[0]]; });
      var color = colorRuido(c.ruido, c.rutas);
      var poly = L.polygon(coords, {
        color: color, weight: 0.6, opacity: 0.9,
        fillColor: color, fillOpacity: c.ruido > 0 ? 0.5 : 0.35,
        renderer: rendererRuido
      });
      poly.bindTooltip(
        '<b>' + etiquetaRuido(c) + '</b> · índice ' + (c.ruido == null ? '—' : c.ruido) +
        (c.max != null ? ' (pico ' + c.max + ')' : '') +
        (c.rutas ? ' · ' + c.rutas + ' rutas' : '') +
        (c.distM != null ? ' · a ' + c.distM + ' m de la ruta más cercana' : ''),
        { sticky: true }
      );
      poly.addTo(capaRuido);
      pintadas++;
    });
    if (!pintadas) {
      avisarRuido('No hay celdas con datos de ruido en esta zona.', true);
      return;
    }
    var maxRutas = 0, maxRuido = 0;
    celdas.forEach(function (c) {
      if (c.rutas > maxRutas) maxRutas = c.rutas;
      if (c.ruido > maxRuido) maxRuido = c.ruido;
    });
    avisarRuido(pintadas + ' zonas (~' + (pasoM || pasoRuidoActual) + ' m) · índice máx ' + maxRuido +
      (maxRutas ? ' · hasta ' + maxRutas + ' rutas solapadas' : '') +
      '. Pasa el cursor para ver el detalle.', false);
  }

  function filasLeyendaRuido() {
    var cats = leyendaCats || [
      { min: 0, max: 0, label: 'Sin aporte de buses', color: '#e5e7eb' },
      { min: 1, max: 25, label: 'Bajo', color: '#fde047' },
      { min: 26, max: 55, label: 'Moderado', color: '#f97316' },
      { min: 56, max: 80, label: 'Alto', color: '#ef4444' },
      { min: 81, max: 100, label: 'Intenso', color: '#7c3aed' }
    ];
    cats.forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'stt-capas-leyenda-row';
      row.innerHTML = '<span class="stt-capas-chip" style="background:' + c.color + '"></span>' + c.label;
      leyendaBox.appendChild(row);
    });
  }

  // Reconstruye la leyenda juntando las capas activas (ruido + NSE).
  function repintarLeyenda() {
    if (!leyendaBox) return;
    leyendaBox.innerHTML = '';
    var algo = false;
    if (ruidoActivo) { filasLeyendaRuido(); algo = true; }
    if (nseActivo) { filasLeyendaNse(); algo = true; }
    if (demandaActivo) { filasLeyendaDemanda(); algo = true; }
    leyendaBox.style.display = algo ? '' : 'none';
  }

  function cargarLeyenda() {
    if (leyendaCats) { repintarLeyenda(); return; }
    CC.unaVez('ruido-leyenda', function () {
      return getAuthed(API_LEYENDA).then(function (r) { return r.json(); });
    }).then(function (d) {
      if (d && d.categorias) { leyendaCats = d.categorias; repintarLeyenda(); }
    }).catch(function () {});
  }

  function bboxDeZona(fig) {
    if (hayFiguras(fig)) return bboxDeFiguras(fig);
    var b = mapa.getBounds();
    return { minLat: b.getSouth(), maxLat: b.getNorth(), minLng: b.getWest(), maxLng: b.getEast() };
  }

  var reqId = 0;

  // Items ya filtrados por la capa de cache a la zona real (bbox + figuras).
  function terminarCeldas(celdas, fig, pasoM) {
    if (!celdas.length) {
      pintarCeldas([], pasoM || pasoRuidoActual);
      avisarRuido(hayFiguras(fig)
        ? 'La zona marcada no tiene datos de ruido (cobertura: Santa Cruz).'
        : 'Esta vista no tiene datos de ruido (cobertura: Santa Cruz).', true);
      repintarLeyenda();
      return;
    }
    pintarCeldas(celdas, pasoM || pasoRuidoActual);
    cargarLeyenda();
  }

  // Paso de la malla según el tamaño de la zona: figuras o vista de pocos
  // cientos de metros → 30 m (detalle de cuadra); zona media → 60 m;
  // vista de ciudad → 120 m. El servidor auto-coarsen si hace falta.
  function pasoSegunZona(bb) {
    var w = distM(bb.minLat, bb.minLng, bb.minLat, bb.maxLng);
    var h = distM(bb.minLat, bb.minLng, bb.maxLat, bb.minLng);
    var max = Math.max(w, h);
    if (max <= 1500) return 30;
    if (max <= 4000) return 60;
    return 120;
  }
  var pasoRuidoActual = 120;

  function actualizarRuido() {
    if (!ruidoActivo || !mapa) return;
    // El ruido es público (regla del dueño): sin sesión también se muestra.
    var fig = figurasActuales();
    var bb = bboxDeZona(fig);
    var paso = pasoSegunZona(bb);
    pasoRuidoActual = paso;
    reqId++;
    var miReq = reqId;
    peticionRuido = miReq;
    avisarRuido('Cargando ruido…', false);
    FUENTE_RUIDO.obtener({ bbox: bb, fig: fig, paso: paso }, function (bbF, ctx) {
      var q = 'minLng=' + bbF.minLng + '&minLat=' + bbF.minLat +
              '&maxLng=' + bbF.maxLng + '&maxLat=' + bbF.maxLat + '&paso=' + ctx.paso;
      return getAuthed(API_CELDAS + '?' + q).then(function (r) {
        if (!r.ok) { var e = new Error('http'); e.status = r.status; throw e; }
        return r.json();
      }).then(function (d) {
        if (!d || d.ok === false) { var e2 = new Error('sin_datos'); e2.status = 0; throw e2; }
        // El servidor puede devolver otro paso (auto-coarsen): la cobertura se
        // marca bajo el paso REAL para que la misma zona no se repida.
        return { items: d.celdas || [], dims: 'p' + (d.pasoM || ctx.paso), truncado: !!d.truncado };
      });
    }).then(function (res) {
      if (peticionRuido !== miReq || !ruidoActivo) return;
      // '~N m' del aviso: el paso real puede diferir del pedido (coarsen).
      var ps = (res.dimsUsados || []).map(function (d) { return +String(d).slice(1); }).filter(Boolean);
      terminarCeldas(res.items, fig, ps.length ? Math.min.apply(null, ps) : null);
    }).catch(function (err) {
      if (peticionRuido !== miReq || !ruidoActivo) return;
      var s = err && err.status;
      avisarRuido(
        s === 429 ? 'Demasiadas consultas. Espera un minuto.' :
        s === 0 ? 'Sin datos de ruido en esta zona.' :
        s ? 'No se pudo cargar el ruido (' + s + ').' :
        'Falló la consulta de ruido. Revisa tu conexión.', true);
    });
  }

  // ── capa de clima ──────────────────────────────────────────────────────────
  // Métricas por celda (de /clima/celdas): actual.t, amplitud, actual.lluvia.
  function colorTemp(t) {
    if (t == null) return '#e5e7eb';
    // 15 °C azul → 22 verde → 30 naranja → 38 rojo
    var stops = [[15, 59, 130, 246], [22, 34, 197, 94], [30, 249, 115, 22], [38, 220, 38, 38]];
    for (var i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        var a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0]);
        return 'rgb(' + Math.round(a[1] + (b[1] - a[1]) * k) + ',' +
          Math.round(a[2] + (b[2] - a[2]) * k) + ',' + Math.round(a[3] + (b[3] - a[3]) * k) + ')';
      }
    }
    return 'rgb(180,20,20)';
  }
  function colorAmp(a) {
    if (a == null) return '#e5e7eb';
    // amplitud 0-15 °C: verde estable → rojo contrastado
    var k = Math.max(0, Math.min(1, a / 15));
    return 'hsl(' + Math.round(120 - k * 120) + ',70%,' + Math.round(45 + k * 10) + '%)';
  }
  function colorLluvia(l, prob) {
    var mm = l || 0, p = prob || 0;
    if (mm <= 0.2 && p < 20) return '#e5e7eb';
    var k = Math.max(0, Math.min(1, (mm + p * 0.1) / 20));
    return 'hsl(210,75%,' + Math.round(75 - k * 35) + '%)';
  }
  function valorClima(c, modo) {
    if (modo === 'temp') return c.actual ? c.actual.t ?? c.actual.sensacion : null;
    if (modo === 'amplitud') return c.amplitud;
    if (modo === 'lluvia') return c.actual ? { lluvia: c.actual.lluvia, prob: c.actual.probLluvia } : null;
    return null;
  }
  function colorDe(c, modo) {
    var v = valorClima(c, modo);
    if (modo === 'lluvia') return colorLluvia(v ? v.lluvia : 0, v ? v.prob : 0);
    if (modo === 'temp') return colorTemp(typeof v === 'number' ? v : null);
    return colorAmp(typeof v === 'number' ? v : null);
  }
  function etiquetaClima(c, modo) {
    var v = valorClima(c, modo);
    if (modo === 'temp') return v == null ? 'sin dato' : Math.round(v * 10) / 10 + ' °C';
    if (modo === 'amplitud') return v == null ? 'sin dato' : v + ' °C de amplitud';
    if (modo === 'lluvia') {
      if (!v) return 'sin dato';
      return (v.lluvia ? v.lluvia + ' mm' : '0 mm') + (v.prob != null ? ' · ' + v.prob + '% prob.' : '');
    }
    return '';
  }

  function pintarClima(celdas, modo) {
    if (!mapa) return;
    if (!capaClima) capaClima = L.layerGroup().addTo(mapa);
    capaClima.clearLayers();
    var pintadas = 0;
    celdas.forEach(function (c) {
      var ring = c.poligono;
      if (!Array.isArray(ring) || ring.length < 4) return;
      var coords = ring.map(function (p) { return [p[1], p[0]]; });
      var color = colorDe(c, modo);
      var poly = L.polygon(coords, {
        color: color, weight: 0.6, opacity: 0.9,
        fillColor: color, fillOpacity: 0.45
      });
      poly.bindTooltip('<b>' + etiquetaClima(c, modo) + '</b>', { sticky: true });
      poly.addTo(capaClima);
      pintadas++;
    });
    if (!pintadas) avisarRuido('No hay datos de clima en esta zona.', true);
  }

  function actualizarClima() {
    if (!climaModo || !mapa) return;
    var fig = figurasActuales();
    var bb = bboxDeZona(fig);
    peticionClima++;
    var miReq = peticionClima;
    FUENTE_CLIMA.obtener({ bbox: bb, fig: fig }, function (bbF) {
      var q = 'minLng=' + bbF.minLng + '&minLat=' + bbF.minLat +
              '&maxLng=' + bbF.maxLng + '&maxLat=' + bbF.maxLat;
      return fetch(baseApi() + API_CLIMA_CELDAS + '?' + q)
        .then(function (r) { if (!r.ok) { var e = new Error('http'); e.status = r.status; throw e; } return r.json(); })
        .then(function (d) {
          if (!d || d.ok === false) { var e2 = new Error('sin_datos'); e2.status = 0; throw e2; }
          return { items: d.celdas || [] };
        });
    }).then(function (res) {
      if (peticionClima !== miReq || !climaModo) return;
      if (!res.items.length) { pintarClima([], climaModo); return; }
      pintarClima(res.items, climaModo);
    }).catch(function (err) {
      if (peticionClima !== miReq || !climaModo) return;
      avisarRuido(err && err.status === 0 ? 'Sin datos de clima en esta zona.' : 'Falló la consulta de clima.', true);
    });
  }

  function activarClima(modo) {
    climaModo = modo;
    if (chkTemp) chkTemp.checked = modo === 'temp';
    if (chkAmp) chkAmp.checked = modo === 'amplitud';
    if (chkLluvia) chkLluvia.checked = modo === 'lluvia';
    if (!capaClima && mapa) capaClima = L.layerGroup().addTo(mapa);
    actualizarClima();
  }
  function desactivarClima() {
    climaModo = null;
    [chkTemp, chkAmp, chkLluvia].forEach(function (c) { if (c) c.checked = false; });
    if (capaClima && mapa) { capaClima.clearLayers(); mapa.removeLayer(capaClima); }
    capaClima = null;
  }

  // ── capa de índice verde ─────────────────────────────────────────────────
  // Rampa rojo→verde sobre greenIndex 0-100 (hoy = % copa vista por satélite;
  // el tooltip desglosa las fuentes que ya aportaron a la celda).
  function colorVerde(v) {
    if (v == null) return '#e5e7eb';
    var k = Math.max(0, Math.min(1, v / 100));
    return 'hsl(' + Math.round(k * 120) + ',60%,40%)';
  }
  function etiquetaVerde(c) {
    var v = c.verde;
    if (v == null) return 'Sin datos';
    if (v < 20) return 'Muy bajo';
    if (v < 40) return 'Bajo';
    if (v < 60) return 'Medio';
    if (v < 80) return 'Alto';
    return 'Muy alto';
  }
  function detalleVerde(c) {
    var partes = [];
    if (c.copa != null) partes.push('copa satélite ' + c.copa + ' %');
    if (c.gvi != null) partes.push('verde en calle ' + c.gvi + (c.gviPuntos ? ' (' + c.gviPuntos + ' obs.)' : ''));
    if (c.arboles) partes.push(c.arboles + ' árboles censados');
    if (c.lst != null) partes.push('superficie ' + c.lst + ' °C');
    if (!partes.length) return 'sin detalle';
    return partes.join(' · ');
  }

  function pintarVerde(celdas) {
    if (!mapa) return;
    if (verdeSatActivo && !capaVerdeSat) capaVerdeSat = L.layerGroup().addTo(mapa);
    if (verdeCalleActivo && !capaVerdeCalle) capaVerdeCalle = L.layerGroup().addTo(mapa);
    if (capaVerdeSat) capaVerdeSat.clearLayers();
    if (capaVerdeCalle) capaVerdeCalle.clearLayers();
    var nSat = 0, nCalle = 0;
    celdas.forEach(function (c) {
      var ring = c.poligono;
      if (!Array.isArray(ring) || ring.length < 4) return;
      var coords = ring.map(function (p) { return [p[1], p[0]]; });
      var tooltip =
        '<b>' + etiquetaVerde(c) + '</b> · índice verde ' + (c.verde == null ? '—' : c.verde) +
        '<br>' + detalleVerde(c);
      // satélite: hexágono relleno por % copa
      if (capaVerdeSat) {
        var colS = colorVerde(c.copa);
        L.polygon(coords, {
          color: colS, weight: 0.6, opacity: 0.9,
          fillColor: colS, fillOpacity: 0.45
        }).bindTooltip(tooltip, { sticky: true }).addTo(capaVerdeSat);
        nSat++;
      }
      // calle: anillo por GVI — se superpone al relleno satélite
      if (capaVerdeCalle && c.gvi != null) {
        L.polygon(coords, {
          color: colorVerde(c.gvi), weight: 3.5, opacity: 1,
          fill: false, interactive: false
        }).addTo(capaVerdeCalle);
        nCalle++;
      }
    });
    if (!nSat && !nCalle) {
      avisarRuido('No hay datos de índice verde en esta zona (cobertura: Santa Cruz).', true);
      return;
    }
    var msg = [];
    if (verdeSatActivo) msg.push(nSat + ' zonas vista satélite');
    if (verdeCalleActivo) msg.push(nCalle ? nCalle + ' con dato de calle (anillo)' : 'sin levantamiento callejero aquí');
    avisarRuido(msg.join(' · ') + '. Pasa el cursor para el detalle.', false);
  }

  function actualizarVerde() {
    if ((!verdeSatActivo && !verdeCalleActivo) || !mapa) return;
    var fig = figurasActuales();
    var bb = bboxDeZona(fig);
    peticionVerde++;
    var miReq = peticionVerde;
    FUENTE_VERDE.obtener({ bbox: bb, fig: fig }, function (bbF) {
      var q = 'minLng=' + bbF.minLng + '&minLat=' + bbF.minLat +
              '&maxLng=' + bbF.maxLng + '&maxLat=' + bbF.maxLat;
      return fetch(baseApi() + API_VERDE_CELDAS + '?' + q)
        .then(function (r) { if (!r.ok) { var e = new Error('http'); e.status = r.status; throw e; } return r.json(); })
        .then(function (d) {
          if (!d || d.ok === false) { var e2 = new Error('sin_datos'); e2.status = 0; throw e2; }
          return { items: d.celdas || [] };
        });
    }).then(function (res) {
      if (peticionVerde !== miReq || (!verdeSatActivo && !verdeCalleActivo)) return;
      pintarVerde(res.items);
    }).catch(function (err) {
      if (peticionVerde !== miReq) return;
      avisarRuido(err && err.status === 0 ? 'Sin datos de índice verde en esta zona.' : 'Falló la consulta de índice verde.', true);
    });
  }

  function encenderVerdeSat() {
    if (!mapa) { avisarRuido('El mapa aún no está listo.', true); return; }
    verdeSatActivo = true;
    if (!capaVerdeSat) capaVerdeSat = L.layerGroup().addTo(mapa);
    actualizarVerde();
  }
  function apagarVerdeSat() {
    verdeSatActivo = false;
    if (chkVerdeSat) chkVerdeSat.checked = false;
    if (capaVerdeSat && mapa) { capaVerdeSat.clearLayers(); mapa.removeLayer(capaVerdeSat); }
    capaVerdeSat = null;
    if (!verdeCalleActivo) { peticionVerde++; avisarRuido('', false); }
  }
  function encenderVerdeCalle() {
    if (!mapa) { avisarRuido('El mapa aún no está listo.', true); return; }
    verdeCalleActivo = true;
    if (!capaVerdeCalle) capaVerdeCalle = L.layerGroup().addTo(mapa);
    actualizarVerde();
  }
  function apagarVerdeCalle() {
    verdeCalleActivo = false;
    if (chkVerdeCalle) chkVerdeCalle.checked = false;
    if (capaVerdeCalle && mapa) { capaVerdeCalle.clearLayers(); mapa.removeLayer(capaVerdeCalle); }
    capaVerdeCalle = null;
    if (!verdeSatActivo) { peticionVerde++; avisarRuido('', false); }
  }

  // ── capa de nivel socioeconómico (Censo 2024 + mercado Statetty) ──────────
  // Rampa RdYlGn por decil nacional del ingreso estimado (10 = más alto);
  // sin ficha censal el INE suprime el dato → gris.
  var NSE_COLORES = ['#a50026', '#d73027', '#f46d43', '#fdae61', '#fee08b',
                     '#d9ef8b', '#a6d96a', '#66bd63', '#1a9850', '#006837'];
  function colorNse(decil) {
    if (decil == null) return '#e5e7eb';
    return NSE_COLORES[Math.max(1, Math.min(10, decil)) - 1];
  }
  function etiquetaNse(m) {
    if (m.nse == null) return 'Sin ficha censal';
    var banda = m.decil >= 9 ? 'alto' : m.decil >= 6 ? 'medio-alto' :
                m.decil >= 4 ? 'medio' : m.decil >= 2 ? 'medio-bajo' : 'bajo';
    return 'NSE ' + banda + ' · decil ' + m.decil + '/10';
  }
  function detalleNse(m) {
    var p = [];
    if (m.ing != null) p.push('ingreso est. ~Bs ' + m.ing + '/mes por persona');
    if (m.eduSup != null) p.push('educ. superior ' + m.eduSup + '%');
    if (m.saludPriv != null) p.push('salud privada ' + m.saludPriv + '%');
    if (m.internet != null) p.push('internet ' + m.internet + '%');
    if (m.personas) p.push(m.personas + ' personas');
    if (m.pm2 != null) {
      p.push('venta ~$us ' + m.pm2 + '/m²' + (m.pm2i != null && m.pm2x != null ? ' (rango ' + m.pm2i + '–' + m.pm2x + ')' : '') +
             (m.tipo ? ', más ' + m.tipo.toLowerCase() : '') + (m.nVenta ? ' · ' + m.nVenta + ' ofertas' : ''));
    }
    return p.join('<br>');
  }

  function filasLeyendaNse() {
    var row = document.createElement('div');
    row.className = 'stt-capas-leyenda-row';
    row.innerHTML = '<b>NSE (Censo 2024)</b>';
    leyendaBox.appendChild(row);
    [[1, 2, 'bajo'], [3, 5, 'medio-bajo'], [6, 7, 'medio-alto'], [8, 10, 'alto']]
      .forEach(function (g) {
        var r = document.createElement('div');
        r.className = 'stt-capas-leyenda-row';
        var g1 = NSE_COLORES[g[0] - 1], g2 = NSE_COLORES[g[1] - 1];
        r.innerHTML = '<span class="stt-capas-chip" style="background:linear-gradient(90deg,' + g1 + ',' + g2 + ')"></span>' +
                      'deciles ' + g[0] + '–' + g[1] + ' (' + g[2] + ')';
        leyendaBox.appendChild(r);
      });
    var g0 = document.createElement('div');
    g0.className = 'stt-capas-leyenda-row';
    g0.innerHTML = '<span class="stt-capas-chip" style="background:#e5e7eb"></span>sin ficha censal';
    leyendaBox.appendChild(g0);
  }

  var rendererNse = null;
  function pintarNse(manzanas, fig) {
    if (!mapa) return;
    if (!capaNse) capaNse = L.layerGroup().addTo(mapa);
    if (!rendererNse) rendererNse = L.canvas({ padding: 0.5 });
    capaNse.clearLayers();
    var pintadas = 0;
    manzanas.forEach(function (m) {
      if (hayFiguras(fig) && !(m.centro && dentroDeFiguras(m.centro, fig))) return;
      var color = colorNse(m.decil);
      (m.anillos || []).forEach(function (ring) {
        if (!Array.isArray(ring) || ring.length < 3) return;
        var coords = ring.map(function (p) { return [p[1], p[0]]; });
        L.polygon(coords, {
          color: color, weight: 0.5, opacity: 0.85,
          fillColor: color, fillOpacity: m.nse != null ? 0.5 : 0.3,
          renderer: rendererNse
        }).bindTooltip(
          '<b>' + (m.nombre || 'Manzano') + '</b>' +
          (m.municipio ? ' · ' + m.municipio : '') +
          '<br>' + etiquetaNse(m) +
          (detalleNse(m) ? '<br>' + detalleNse(m) : ''),
          { sticky: true }
        ).addTo(capaNse);
        pintadas++;
      });
    });
    if (!pintadas) {
      avisarRuido('No hay manzanos censados en esta zona.', true);
      return;
    }
    avisarRuido(pintadas + ' manzanos · rojo=bajo, verde=alto (ingreso est. por decil nacional). Pasa el cursor para el detalle.', false);
  }

  // Carga razonable: solo cuando la zona cabe en ~0.12° por lado (~13 km).
  function zonaCabeNse(bb) {
    return (bb.maxLng - bb.minLng) <= 0.12 && (bb.maxLat - bb.minLat) <= 0.12;
  }

  function actualizarNse() {
    if (!nseActivo || !mapa) return;
    if (!sesionActiva()) { apagarNse(); avisarRuido('Inicia sesión con una cuenta activa para ver el nivel socioeconómico.', true); return; }
    var fig = figurasActuales();
    var bb = bboxDeZona(fig);
    if (!zonaCabeNse(bb)) {
      avisarRuido('Acerca el mapa a un barrio o zona para ver el nivel socioeconómico por manzano.', true);
      return;
    }
    peticionNse++;
    var miReq = peticionNse;
    avisarRuido('Cargando nivel socioeconómico…', false);
    FUENTE_NSE.obtener({ bbox: bb, fig: fig }, function (bbF) {
      var q = 'minLng=' + bbF.minLng + '&minLat=' + bbF.minLat +
              '&maxLng=' + bbF.maxLng + '&maxLat=' + bbF.maxLat;
      return getAuthed(API_NSE_MANZANAS + '?' + q)
        .then(function (r) { if (!r.ok) { var e = new Error('http'); e.status = r.status; throw e; } return r.json(); })
        .then(function (d) {
          if (!d || d.ok === false) { var e2 = new Error('sin_datos'); e2.status = 0; throw e2; }
          return { items: d.manzanas || [] };
        });
    }).then(function (res) {
      if (peticionNse !== miReq || !nseActivo) return;
      pintarNse(res.items, fig);
    }).catch(function (err) {
      if (peticionNse !== miReq) return;
      if (err && err.status === 403) { apagarNse(); avisarRuido('Tu cuenta no tiene tiempo activo para ver el nivel socioeconómico.', true); return; }
      avisarRuido(err && err.status === 0 ? 'Sin datos de NSE en esta zona.' : 'Falló la consulta de nivel socioeconómico.', true);
    });
  }

  function encenderNse() {
    if (!mapa) { avisarRuido('El mapa aún no está listo.', true); return; }
    if (!sesionActiva()) {
      if (chkNse) chkNse.checked = false;
      avisarRuido('Inicia sesión con una cuenta activa para ver el nivel socioeconómico.', true);
      return;
    }
    nseActivo = true;
    if (!capaNse) capaNse = L.layerGroup().addTo(mapa);
    repintarLeyenda();
    actualizarNse();
  }

  function apagarNse() {
    nseActivo = false;
    peticionNse++;
    if (chkNse) chkNse.checked = false;
    if (capaNse && mapa) { capaNse.clearLayers(); mapa.removeLayer(capaNse); }
    capaNse = null;
    repintarLeyenda();
    avisarRuido('', false);
  }

  // ── capa de demanda WhatsApp (radar semanal, plan radar-wa-semanal §9) ─────
  // Toda la capa exige sesión activa (hasTime): sin sesión el checkbox invita a
  // iniciar sesión y el servidor responde sin_tiempo. Celdas H3 por ventana
  // 7/30/90d con vistas combinables: relleno intensidad|presupuesto|oportunidad|
  // ninguno (nEq ponderado, mediana USD, índice demanda/oferta), marcadores
  // «qué piden» encima y opacidad opcional por pedidos. Click → /waRadar/area.
  var capaDemanda = null;
  var demandaActivo = false;
  var demandaRelleno = 'intensidad'; // intensidad|presupuesto|oportunidad|ninguno
  var demandaPiden = false;          // marcadores por operación dominante encima
  var demandaOpacidad = false;       // opacidad por pedidos con relleno presupuesto|oportunidad
  var demandaVentana = 7;            // 7|30|90
  var peticionDemanda = 0;
  var NEGOCIO_COLOR = { venta: '#8b5cf6', alquiler: '#17baef', anticretico: '#eebf3f' };

  function resDemandaPorZoom() {
    var z = mapa ? mapa.getZoom() : 12;
    return z >= 15 ? 8 : 7;   // §9.3 zoom semántico
  }

  function cuantiles(vals, k) {
    // 5 clases por cuantiles sobre valores positivos; devuelve cortes crecientes
    var a = (vals || []).filter(function (v) { return v > 0; }).sort(function (x, y) { return x - y; });
    var cortes = [];
    for (var i = 1; i < k; i++) cortes.push(a.length ? a[Math.floor(a.length * i / k)] : 0);
    return cortes;
  }

  function colorDemanda(c, cortes, relleno) {
    if (relleno === 'presupuesto') {
      if (c.medianaUSD == null) return '#cbd5e1';   // gris: n<5
      var idx = 0;
      while (idx < cortes.length && c.medianaUSD > cortes[idx]) idx++;
      return ['#dbeafe', '#93c5fd', '#60a5fa', '#3b82f6', '#1d4ed8'][idx];
    }
    if (relleno === 'oportunidad') {
      if (c.indice == null) return '#e5e7eb';
      // divergente naranja→azul centrada en ~1: >1 más demanda que oferta (azul)
      if (c.indice >= 2) return '#1d4ed8';
      if (c.indice >= 1.3) return '#60a5fa';
      if (c.indice >= 0.8) return '#cbd5e1';
      if (c.indice >= 0.4) return '#fdba74';
      return '#ea580c';
    }
    // intensidad: un tono, opacidad por clase (clase en fillOpacity)
    return '#17baef';
  }

  function opacidadDemanda(c, cortes, relleno) {
    // Intensidad siempre gradúa por nEq; con relleno presupuesto|oportunidad la
    // opacidad por pedidos es opcional (checkbox «Opacidad por pedidos»).
    var porPedidos = relleno === 'intensidad' ||
      (demandaOpacidad && (relleno === 'presupuesto' || relleno === 'oportunidad'));
    if (!porPedidos) return 0.55;
    var v = c.nEq || c.n || 0, idx = 0;
    while (idx < cortes.length && v > cortes[idx]) idx++;
    return 0.35 + idx * 0.1;   // 0,35–0,75 (§9.11)
  }

  function h3Coords(id) {
    if (!window.h3) return null;
    return h3.cellToBoundary(id);   // [[lat,lng]…] — con flag true sería GeoJSON [lng,lat] y L.polygon los invertiría
  }

  function detalleCelda(c) {
    // Detalle de la celda: círculo res8 (~0,8 km) alrededor del centro.
    if (!window.h3 || !sesionActiva()) return;
    var centro = h3.cellToLatLng(c.h3);
    var body = {
      figura: { tipo: 'circulo', centro: { lat: centro[0], lng: centro[1] }, radioKm: h3.getResolution(c.h3) >= 8 ? 0.6 : 2 }
    };
    tokenFresco().then(function (token) {
      return fetch(baseApi() + API_DEMANDA_AREA, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify(body)
      });
    }).then(function (r) { return r.json(); }).then(function (d) {
      var dd = d && d.data;
      if (!d || !dd) return;
      var html;
      if (dd.pocos) {
        html = '<b>Pocos requerimientos</b><br>para mostrar detalle aquí.';
      } else {
        var combos = (dd.mezcla || []).slice(0, 4).map(function (m) {
          return m.tipo + ' ' + m.negocio + ' (' + Math.round(m.n) + ')';
        }).join(' · ');
        var pres = (dd.presupuestos || []).filter(function (p) { return p.mediana; }).slice(0, 2).map(function (p) {
          return p.tipo + ' ' + p.negocio + ': $us ' + p.mediana.toLocaleString('es-BO');
        }).join('<br>');
        var car = (dd.caracteristicas || []).map(function (x) { return x.nombre; }).join(', ');
        html = '<b>Demanda en la zona</b><br>' +
          dd.n7d + ' pedidos en 7d · ' + dd.n30d + ' en 30d' +
          (combos ? '<br>' + combos : '') +
          (pres ? '<br>' + pres : '') +
          (car ? '<br>Piden: ' + car : '');
      }
      L.popup({ maxWidth: 280 }).setLatLng(centro).setContent(html).openOn(mapa);
    }).catch(function () { /* silencio: el popup es extra */ });
  }

  function pintarDemanda(celdas, resp) {
    if (!mapa || !window.h3) { avisarRuido('Falta la librería de celdas (h3).', true); return; }
    if (!capaDemanda) capaDemanda = L.layerGroup().addTo(mapa);
    capaDemanda.clearLayers();
    var relleno = demandaRelleno;
    var cortesColor = cuantiles(celdas.map(function (c) { return relleno === 'presupuesto' ? c.medianaUSD : (c.nEq || c.n); }), 5);
    var cortesOpac = cuantiles(celdas.map(function (c) { return c.nEq || c.n; }), 5);
    var pintadas = 0;
    celdas.forEach(function (c) {
      var tooltip = '<b>' + (c.n || 0) + ' pedidos</b>' +
        (c.negocioTop ? ' · ' + c.negocioTop : '') +
        (c.tipoTop ? ' · ' + c.tipoTop : '') +
        (c.medianaUSD != null ? '<br>mediana $us ' + c.medianaUSD.toLocaleString('es-BO') : '') +
        (c.indice != null ? '<br>índice demanda/oferta ' + c.indice : '') +
        '<br><i>click para el detalle</i>';
      if (relleno !== 'ninguno') {
        var coords = h3Coords(c.h3);
        if (coords) {
          var col = colorDemanda(c, cortesColor, relleno);
          L.polygon(coords, {
            color: col, weight: 0.7, opacity: 0.9,
            fillColor: col, fillOpacity: opacidadDemanda(c, cortesOpac, relleno)
          }).bindTooltip(tooltip, { sticky: true })
            .on('click', function () { detalleCelda(c); }).addTo(capaDemanda);
        }
      }
      if (demandaPiden) {
        var centro = h3.cellToLatLng(c.h3);
        L.circleMarker(centro, {
          radius: Math.max(4, Math.sqrt(c.n || 1) * 4),
          color: '#fff', weight: 1.5,
          fillColor: NEGOCIO_COLOR[c.negocioTop] || '#64748b', fillOpacity: 0.8
        }).bindTooltip(tooltip, { sticky: true })
          .on('click', function () { detalleCelda(c); }).addTo(capaDemanda);
      }
      pintadas++;
    });
    if (!pintadas) {
      avisarRuido('Pocos requerimientos en esta zona para la ventana elegida (umbral n≥' + ((resp && resp.umbral) || 3) + ').', true);
      repintarLeyenda();
      return;
    }
    var descRelleno = { intensidad: 'intensidad ponderada por área', presupuesto: 'mediana presupuestada', oportunidad: 'índice demanda/oferta' };
    var partes = [];
    if (relleno !== 'ninguno') partes.push(descRelleno[relleno]);
    if (demandaOpacidad && (relleno === 'presupuesto' || relleno === 'oportunidad')) partes.push('opacidad por pedidos');
    if (demandaPiden) partes.push('puntos por operación dominante');
    avisarRuido(pintadas + ' celdas · ' + partes.join(' + ') + ' · ventana ' + demandaVentana + 'd · click en una celda para el detalle.', false);
    repintarLeyenda();
  }

  function filasLeyendaDemanda() {
    var chip = function (color, label) {
      var row = document.createElement('div');
      row.className = 'stt-capas-leyenda-row';
      row.innerHTML = '<span class="stt-capas-chip" style="background:' + color + '"></span>' + label;
      leyendaBox.appendChild(row);
    };
    if (demandaRelleno === 'intensidad') chip('#17baef', 'Demanda WA · más opaco = más pedidos');
    if (demandaRelleno === 'presupuesto') {
      chip('#1d4ed8', 'Presupuesto mediano alto');
      chip('#dbeafe', 'Presupuesto mediano bajo');
      chip('#cbd5e1', 'Pocos presupuestos (n<5)');
    }
    if (demandaRelleno === 'oportunidad') {
      chip('#1d4ed8', 'Más demanda que oferta');
      chip('#ea580c', 'Más oferta que demanda');
      chip('#e5e7eb', 'Demanda baja para el índice');
    }
    if (demandaPiden) {
      chip(NEGOCIO_COLOR.venta, 'Piden venta');
      chip(NEGOCIO_COLOR.alquiler, 'Piden alquiler');
      chip(NEGOCIO_COLOR.anticretico, 'Piden anticrético');
    }
  }

  function actualizarDemanda() {
    if (!demandaActivo || !mapa) return;
    if (!sesionActiva()) { apagarDemanda(); avisarRuido('Inicia sesión con una cuenta activa para ver la demanda.', true); return; }
    if (demandaRelleno === 'ninguno' && !demandaPiden) {
      if (capaDemanda) capaDemanda.clearLayers();
      avisarRuido('Elegí un relleno o marcá «Qué piden» para ver la demanda.', true);
      repintarLeyenda();
      return;
    }
    var fig = figurasActuales();
    var bb = bboxDeZona(fig);
    var res = resDemandaPorZoom();
    // El modo al servidor solo decide si calcula `indice` (oportunidad); los
    // checkboxes de pintado no cambian la respuesta → mismo bucket de cache.
    var modoApi = demandaRelleno === 'oportunidad' ? 'oportunidad' : 'intensidad';
    var dims = demandaVentana + '|' + modoApi + '|' + res;
    peticionDemanda++;
    var miReq = peticionDemanda;
    avisarRuido('Cargando demanda…', false);
    FUENTE_DEMANDA.obtener({ bbox: bb, fig: fig, dims: dims }, function (bbF) {
      var q = 'minLng=' + bbF.minLng + '&minLat=' + bbF.minLat +
              '&maxLng=' + bbF.maxLng + '&maxLat=' + bbF.maxLat +
              '&ventana=' + demandaVentana + '&modo=' + modoApi + '&res=' + res;
      return getAuthed(API_DEMANDA_CELDAS + '?' + q)
        .then(function (r) { if (!r.ok) { var e = new Error('http'); e.status = r.status; throw e; } return r.json(); })
        .then(function (d) {
          var dd = d && d.data;
          if (!dd || !d.succes) { var e2 = new Error('sin_datos'); e2.status = 0; throw e2; }
          return { items: dd.celdas || [], resp: dd };
        });
    }).then(function (res2) {
      if (peticionDemanda !== miReq || !demandaActivo) return;
      pintarDemanda(res2.items, res2.resp);
    }).catch(function (err) {
      if (peticionDemanda !== miReq) return;
      if (err && err.status === 403) { apagarDemanda(); avisarRuido('Tu cuenta no tiene tiempo activo para ver la demanda.', true); return; }
      avisarRuido(err && err.status === 0 ? 'Sin datos de demanda en esta zona.' : 'Falló la consulta de demanda.', true);
    });
  }

  function encenderDemanda() {
    if (!mapa) { avisarRuido('El mapa aún no está listo.', true); return; }
    if (!sesionActiva()) {
      if (chkDemanda) chkDemanda.checked = false;
      avisarRuido('Inicia sesión con una cuenta activa para ver la demanda.', true);
      return;
    }
    demandaActivo = true;
    if (!capaDemanda) capaDemanda = L.layerGroup().addTo(mapa);
    repintarLeyenda();
    actualizarDemanda();
  }

  function apagarDemanda() {
    demandaActivo = false;
    peticionDemanda++;
    if (chkDemanda) chkDemanda.checked = false;
    if (capaDemanda && mapa) { capaDemanda.clearLayers(); mapa.removeLayer(capaDemanda); }
    capaDemanda = null;
    repintarLeyenda();
  }

  // «Opacidad por pedidos» solo aplica cuando el relleno es presupuesto u
  // oportunidad: con intensidad ya es inherente y con ninguno no hay hexágonos.
  // demandaOpacidad es la fuente de verdad; el checkbox la refleja.
  function sincronizarOpacidad() {
    var ok = demandaRelleno === 'presupuesto' || demandaRelleno === 'oportunidad';
    if (!ok) demandaOpacidad = false;
    if (chkDemandaOpac) {
      chkDemandaOpac.disabled = !ok;
      chkDemandaOpac.checked = !!demandaOpacidad;
    }
  }

  // ── división administrativa ──────────────────────────────────────────────
  function cargarDivisiones() {
    if (divisionesData) return Promise.resolve(divisionesData);
    return CC.consulta('divisiones', 'todas', function () {
      return fetch(baseApi() + API_DIVISIONES).then(function (r) {
        return r.ok ? r.json() : null;
      });
    }, { ttlMs: 24 * 3600e3 }).then(function (d) {
      divisionesData = (d && d.divisiones) || [];
      return divisionesData;
    });
  }

  function estiloDivision(f) {
    var p = (f && f.properties) || {};
    if (p.capa === 'distritos')
      return { color: '#8e44ad', weight: 2, opacity: 0.9, dashArray: '5 4',
               fillColor: '#8e44ad', fillOpacity: 0.05 };
    if (p.capa === 'limite')
      return { color: '#b3261e', weight: 3, opacity: 0.95, fillOpacity: 0 };
    if (p.capa === 'limites_conciliados')
      return { color: '#e67e22', weight: 2.5, opacity: 0.9, dashArray: '8 6' };
    // area_urbana: ampliaciones (p1..p3, dm14/dm15) con trazo discontinuo
    var amp = p.key !== 'area_urbana';
    return { color: '#074f66', weight: 2, opacity: 0.9, dashArray: amp ? '6 4' : null,
             fillColor: '#074f66', fillOpacity: amp ? 0.05 : 0.08 };
  }

  function tooltipDivision(f, layer) {
    var p = (f && f.properties) || {};
    layer.bindTooltip('<b>' + (p.nombre || '') + '</b>' +
      (p.aprobacion ? ' · ' + p.aprobacion : '') +
      (p.observacion ? '<br>' + p.observacion : ''), { sticky: true });
  }

  function encenderDivision(capa) {
    if (!mapa) { avisarRuido('El mapa aún no está listo.', true); return; }
    if (!capaDiv) capaDiv = L.layerGroup().addTo(mapa);
    if (subCapasDiv[capa]) return;
    avisarRuido('Cargando división administrativa…');
    cargarDivisiones().then(function (feats) {
      var sub = feats.filter(function (f) {
        return f.properties && f.properties.capa === capa;
      });
      if (!sub.length) { avisarRuido('Sin datos de esa capa.', true); return; }
      var capaActiva = L.geoJSON(sub, {
        style: estiloDivision,
        onEachFeature: tooltipDivision
      });
      subCapasDiv[capa] = capaActiva;
      capaDiv.addLayer(capaActiva);
      avisarRuido('', false);
    }).catch(function () {
      avisarRuido('Falló la consulta de división administrativa.', true);
    });
  }

  function apagarDivision(capa) {
    var sub = subCapasDiv[capa];
    if (capaDiv && sub) capaDiv.removeLayer(sub);
    delete subCapasDiv[capa];
    if (capaDiv && mapa && !capaDiv.getLayers().length) {
      mapa.removeLayer(capaDiv); capaDiv = null;
    }
    avisarRuido('', false);
  }

  function encenderRuido() {
    if (!mapa) { avisarRuido('El mapa aún no está listo.', true); return; }
    // El ruido es público (regla del dueño): sin sesión también se muestra.
    ruidoActivo = true;
    if (chkRuido) chkRuido.checked = true;
    if (!capaRuido) capaRuido = L.layerGroup().addTo(mapa);
    var fig = figurasActuales();
    if (hayFiguras(fig)) {
      // centra la vista en la zona dibujada para que el ruido se vea
      var b = bboxDeFiguras(fig);
      if (b) mapa.fitBounds([[b.minLat, b.minLng], [b.maxLat, b.maxLng]], { padding: [40, 40] });
    }
    actualizarRuido();
  }

  function apagarRuido() {
    ruidoActivo = false;
    peticionRuido++;
    if (chkRuido) chkRuido.checked = false;
    if (capaRuido && mapa) { capaRuido.clearLayers(); mapa.removeLayer(capaRuido); }
    capaRuido = null;
    repintarLeyenda();
    avisarRuido('', false);
  }

  function alternarRuido() {
    if (ruidoActivo) apagarRuido(); else encenderRuido();
  }

  // ── rutas de micros (capas dibujadas por rutasMicros.js) ──────────────────
  // ── red de rutas de micros (capa propia del panel) ─────────────────────────
  // A diferencia de los resultados de búsqueda del toolbox, esta capa pinta
  // TODAS las líneas que cruzan la zona (figuras o vista actual).
  function colorRuta(nombre) {
    var h = 0;
    for (var i = 0; i < nombre.length; i++) h = (h * 31 + nombre.charCodeAt(i)) | 0;
    return 'hsl(' + (Math.abs(h) % 360) + ',65%,42%)';
  }

  // Parámetros t ∈ [0,1] donde el segmento a→b cruza el borde de alguna
  // figura (unión de polígonos y círculos), ordenados e incluyendo 0 y 1.
  function cortesSegmento(latA, lngA, latB, lngB, fig) {
    var ts = [0, 1];
    var dx = lngB - lngA, dy = latB - latA;
    if (!dx && !dy) return ts;
    // círculos: |P + t·d − C| = r en metros (proyección afín local; el mismo
    // t sirve para interpolar de vuelta en grados).
    (fig.circunferencia || []).forEach(function (c) {
      var mLng = 111320 * Math.cos(c.lat * Math.PI / 180), mLat = 111320;
      var ax = (lngA - c.lng) * mLng, ay = (latA - c.lat) * mLat;
      var ex = (lngB - lngA) * mLng, ey = (latB - latA) * mLat;
      var qa = ex * ex + ey * ey;
      var qb = 2 * (ax * ex + ay * ey);
      var qc = ax * ax + ay * ay - c.radio * c.radio;
      var disc = qb * qb - 4 * qa * qc;
      if (!qa || disc <= 0) return;
      var sq = Math.sqrt(disc);
      [(-qb - sq) / (2 * qa), (-qb + sq) / (2 * qa)].forEach(function (t) {
        if (t > 1e-9 && t < 1 - 1e-9) ts.push(t);
      });
    });
    // polígonos: cruce paramétrico con cada arista, en grados (puntoEnPoligono
    // también trabaja en grados, así el test adentro/afuera es consistente).
    (fig.poligono || []).forEach(function (pol) {
      var pts = pol.puntos || [];
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var ex = pts[i].lng - pts[j].lng, ey = pts[i].lat - pts[j].lat;
        var den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-12) continue;
        var qx = pts[j].lng - lngA, qy = pts[j].lat - latA;
        var t = (qx * ey - qy * ex) / den;
        var s = (qx * dy - qy * dx) / den;
        if (t > 1e-9 && t < 1 - 1e-9 && s >= -1e-9 && s <= 1 + 1e-9) ts.push(t);
      }
    });
    return ts.sort(function (a, b) { return a - b; });
  }

  // Recorta la polilínea a los tramos que caen dentro de las figuras.
  // A diferencia de un filtro por vértices, calcula el cruce real de cada
  // segmento con el borde del polígono/círculo: una ruta que atraviesa el
  // dibujo sin vértices dentro también se dibuja.
  function recortarRuta(coords, fig) {
    if (!hayFiguras(fig)) return [coords];
    var seg = [], cur = [];
    function cerrar() { if (cur.length >= 2) seg.push(cur); cur = []; }
    function interpola(a, b, t) {
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    for (var i = 1; i < coords.length; i++) {
      var a = coords[i - 1], b = coords[i];
      if (a[0] === b[0] && a[1] === b[1]) continue;
      var ts = cortesSegmento(a[0], a[1], b[0], b[1], fig);
      for (var k = 0; k + 1 < ts.length; k++) {
        var t0 = ts[k], t1 = ts[k + 1];
        if (t1 - t0 < 1e-9) continue;
        var mid = interpola(a, b, (t0 + t1) / 2);
        if (!dentroDeFiguras([mid[1], mid[0]], fig)) { cerrar(); continue; }
        if (!cur.length) cur.push(interpola(a, b, t0));
        cur.push(interpola(a, b, t1));
      }
    }
    cerrar();
    return seg;
  }

  var rendererRed = null;
  function pintarRed(rutas, fig) {
    if (!mapa) return;
    if (!capaRed) capaRed = L.layerGroup().addTo(mapa);
    if (!rendererRed) rendererRed = L.canvas({ padding: 0.5 });
    capaRed.clearLayers();
    var pintadas = 0, lineas = 0;
    rutas.forEach(function (r) {
      var coords = r.coords || [];
      if (coords.length < 2) return;
      var tramos = recortarRuta(coords, fig);
      tramos.forEach(function (seg) {
        L.polyline(seg, {
          color: colorRuta(String(r.nombre || r.route_id || '')), weight: 2.5,
          opacity: 0.55, renderer: rendererRed
        }).bindTooltip(
          '<b>' + (r.nombre || 'Ruta') + '</b>' +
          (r.direccion ? '<br>' + r.direccion : '') +
          (r.sentido ? ' · ' + r.sentido : ''),
          { sticky: true }
        ).addTo(capaRed);
        lineas++;
      });
      if (tramos.length) pintadas++;
    });
    avisarRuido(pintadas ? pintadas + ' líneas de micros en la zona (' + lineas + ' tramos). Pasa el cursor para ver el detalle.'
      : 'No hay rutas de micros en esta zona (cobertura: Santa Cruz).', !pintadas);
  }

  function actualizarRed() {
    if (!redActiva || !mapa) return;
    if (!sesionActiva()) {
      avisarRuido('Inicia sesión con una cuenta de agente para ver las rutas.', true);
      return;
    }
    var fig = figurasActuales();
    var bb = bboxDeZona(fig);
    peticionRed++;
    var miReq = peticionRed;
    FUENTE_RED.obtener({ bbox: bb, fig: fig }, function (bbF) {
      var q = 'minLng=' + bbF.minLng + '&minLat=' + bbF.minLat +
              '&maxLng=' + bbF.maxLng + '&maxLat=' + bbF.maxLat;
      return getAuthed(API_RUTAS_CAPAS + '?' + q).then(function (r) {
        if (!r.ok) { var e = new Error('http'); e.status = r.status; throw e; }
        return r.json();
      }).then(function (d) {
        if (!d || d.ok === false) { var e2 = new Error('sin_datos'); e2.status = 0; throw e2; }
        return { items: d.rutas || [] };
      });
    }).then(function (res) {
      if (peticionRed !== miReq || !redActiva) return;
      pintarRed(res.items, fig);
    }).catch(function (err) {
      if (peticionRed !== miReq || !redActiva) return;
      var s = err && err.status;
      avisarRuido(
        (s === 401 || s === 403) ? 'Inicia sesión con una cuenta de agente para ver las rutas.' :
        s === 429 ? 'Demasiadas consultas. Espera un minuto.' :
        s === 0 ? 'Sin datos de rutas en esta zona.' :
        s ? 'No se pudieron cargar las rutas (' + s + ').' :
        'Falló la consulta de rutas.', true);
    });
  }

  function encenderRed() {
    if (!mapa) { avisarRuido('El mapa aún no está listo.', true); return; }
    if (!sesionActiva()) {
      avisarRuido('Inicia sesión con una cuenta de agente para ver las rutas.', true);
      if (chkRutas) chkRutas.checked = false;
      return;
    }
    redActiva = true;
    if (!capaRed) capaRed = L.layerGroup().addTo(mapa);
    alternarRutas(true);          // también muestra resultados de búsqueda si los hay
    actualizarRed();
  }

  function apagarRed() {
    redActiva = false;
    peticionRed++;
    if (capaRed && mapa) { capaRed.clearLayers(); mapa.removeLayer(capaRed); }
    capaRed = null;
    alternarRutas(false);
  }

  function alternarRutas(visible) {
    if (window.STT_RUTAS_MICROS && window.STT_RUTAS_MICROS.alternar) {
      window.STT_RUTAS_MICROS.alternar(visible);
    }
  }

  // ── tipo de mapa ───────────────────────────────────────────────────────────
  function cambiarTipo() {
    if (window.STT_MAPA_BASE && selTipo) {
      window.STT_MAPA_BASE.cambiar(selTipo.value);
    }
  }

  // ── cobertura y visibilidad del menú ───────────────────────────────────────
  // El panel solo muestra los elementos que muestran algo: capas sin datos
  // cerca del centro del mapa (GET statetty/capas/disponibles) y capas que
  // exigen cuenta activa sin sesión (data-req="sesion") se ocultan. Si la
  // consulta de cobertura falla (API vieja, sin red), todo queda visible.
  var cobertura = null;          // {capa: bool} una vez respondida
  var coberturaCentro = null;    // centro de la última consulta respondida
  var coberturaPend = false;

  function consultarCobertura(forzar) {
    if (!mapa || coberturaPend) return;
    var c = mapa.getCenter();
    // La cobertura es a escala ciudad: solo se repide si el centro se movió
    // de verdad (>0,4° ≈ 40 km), no en cada paneo.
    if (!forzar && coberturaCentro &&
        Math.abs(c.lat - coberturaCentro.lat) < 0.4 &&
        Math.abs(c.lng - coberturaCentro.lng) < 0.4) return;
    coberturaPend = true;
    var centroPedido = { lat: c.lat, lng: c.lng };
    fetch(baseApi() + API_CAPAS_DISPONIBLES + '?lat=' + c.lat + '&lng=' + c.lng)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.capas) {
          cobertura = d.capas;
          coberturaCentro = centroPedido;
          actualizarVisibilidad();
        }
      })
      .catch(function () { /* sin cobertura: todo visible, como antes */ })
      .then(function () { coberturaPend = false; });
  }

  // Oculta/muestra cada elemento con data-capa según cobertura y sesión. Una
  // capa encendida conserva su control aunque salga de cobertura o la sesión
  // caiga (apagarla sigue siendo posible mientras se ve el checkbox).
  function actualizarVisibilidad() {
    if (!panelCapas) return;
    var sesion = sesionActiva();
    panelCapas.querySelectorAll('[data-capa]').forEach(function (el) {
      var capa = el.getAttribute('data-capa');
      var visible = !(cobertura && cobertura[capa] === false);
      if (visible && el.getAttribute('data-req') === 'sesion' && !sesion) visible = false;
      if (!visible && el.querySelector('input:checked')) visible = true;
      el.classList.toggle('stt-capas-oculto', !visible);
    });
  }

  // Acordeón: el título de cada sección pliega/despliega su contenido y solo
  // una sección queda abierta a la vez (el menú entero debe caber en celular).
  function engancharAcordeon(div) {
    div.addEventListener('click', function (e) {
      var sub = e.target && e.target.closest ? e.target.closest('.stt-capas-sub') : null;
      if (!sub || !div.contains(sub)) return;
      var sec = sub.parentNode;
      var abrir = !sec.classList.contains('abierta');
      div.querySelectorAll('.stt-capas-sec.abierta').forEach(function (s) {
        s.classList.remove('abierta');
        var b = s.querySelector('.stt-capas-sub');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (abrir) {
        sec.classList.add('abierta');
        sub.setAttribute('aria-expanded', 'true');
      }
    });
  }

  // ── montaje del control ────────────────────────────────────────────────────
  var CSS_ID = 'stt-capas-styles';
  function inyectarEstilos() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style');
    s.id = CSS_ID;
    s.textContent =
      '.stt-capas{background:rgba(255,255,255,.95);border:1px solid #cfe9f5;border-radius:10px;' +
        'padding:8px 10px;font-size:12px;color:#04364a;line-height:1.6;min-width:170px;}' +
      '.stt-capas-tit{font-weight:700;margin-bottom:4px;}' +
      '.stt-capas label{display:flex;align-items:center;gap:6px;margin:2px 0;cursor:pointer;}' +
      '.stt-capas select{flex:1;padding:2px 4px;border:1px solid #cfe9f5;border-radius:6px;' +
        'font-size:12px;color:#04364a;background:#fff;}' +
      '.stt-capas-estado{margin-top:6px;font-size:11px;color:#074f66;line-height:1.4;min-height:1em;}' +
      '.stt-capas-estado.error{color:#b3261e;}' +
      '.stt-capas-leyenda{margin-top:6px;border-top:1px dashed #d9ecf5;padding-top:5px;display:none;}' +
      '.stt-capas-leyenda-row{white-space:nowrap;font-size:11px;}' +
      // Secciones plegables (acordeón): el título pliega/despliega su bloque
      // y solo una sección puede estar abierta — así el menú cabe en celular.
      '.stt-capas-sub{display:flex;width:100%;align-items:center;justify-content:space-between;gap:6px;' +
        'margin-top:6px;padding:4px 0 2px;border:0;border-top:1px dashed #d9ecf5;' +
        'background:none;font:inherit;font-weight:700;color:#04364a;cursor:pointer;text-align:left;}' +
      '.stt-capas-sub::after{content:"\\25B8";font-size:11px;transition:transform .15s;}' +
      '.stt-capas-sec.abierta>.stt-capas-sub::after{transform:rotate(90deg);}' +
      '.stt-capas-sec-c{display:none;}' +
      '.stt-capas-sec.abierta>.stt-capas-sec-c{display:block;}' +
      '.stt-capas-oculto{display:none!important;}' +
      // Subir el control para no pisar el botón de menú admin (esquina inf-izq).
      '.leaflet-control.stt-capas{margin-bottom:72px;}' +
      '.stt-capas-chip{display:inline-block;width:10px;height:10px;border-radius:2px;' +
        'margin-right:5px;vertical-align:-1px;}' +
      // #caja (z-index 1100) ocupa el centro o la base según el estado del
      // mapa. El panel de capas siempre flota como icono/toolbox justo sobre
      // la caja (z-index 1150, bajo el header) para que nunca se solapen:
      // si estorba, basta un toque para plegarlo a icono.
      // Icono/toolbox a la IZQUIERDA, base a la altura de la caja (nunca la
      // solapa). Estado abierto/cerrado persistente (localStorage).
      '.stt-capas-movil{position:fixed;left:12px;transform:none;' +
        'z-index:1150;display:none;flex-direction:column;align-items:flex-start;gap:0;' +
        'transition:bottom .5s ease,left .5s ease;}' +
      '.stt-capas-movil.visible{display:flex;}' +
      // Caja desplegada por encima de los iconos (el icono de equipamientos
      // vive en la misma zona); iconos solapados quedan en 1150.
      '.stt-capas-movil:not(.colapsado){z-index:1160;}' +
      '.stt-capas-movil .stt-capas{margin:0;max-width:86vw;}' +
      '.stt-capas-movil.colapsado .stt-capas{display:none;}' +
      '.stt-capas-movil:not(.colapsado) .stt-capas-icono{display:none;}' +
      '.stt-capas-icono{width:44px;height:44px;border-radius:50%;padding:0;' +
        'border:1px solid #cfe9f5;background:rgba(255,255,255,.95);color:#04364a;' +
        'font-size:20px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.25);}' +
      '.stt-capas-icono:active{transform:scale(.94);}' +
      '.stt-capas-tit{display:flex;align-items:center;justify-content:space-between;gap:10px;}' +
      '.stt-capas-cerrar{display:none;border:0;background:none;color:#04364a;' +
        'font-size:15px;line-height:1;cursor:pointer;padding:2px 4px;opacity:.7;}' +
      '.stt-capas-cerrar:hover{opacity:1;}' +
      '.stt-capas-movil .stt-capas-cerrar{display:inline-flex;align-items:center;justify-content:center;}';
    document.head.appendChild(s);
  }

  function montarControl() {
    if (control || !mapa) return;
    inyectarEstilos();
    control = L.control({ position: 'bottomleft' });
    control.onAdd = function () {
      var div = L.DomUtil.create('div', 'stt-capas');
      panelCapas = div;
      div.innerHTML =
        '<div class="stt-capas-tit"><span>🗺️ Capas</span>' +
          '<button type="button" class="stt-capas-cerrar" id="stt-capas-cerrar" ' +
            'title="Cerrar" aria-label="Cerrar capas">✕</button></div>' +
        '<label>Tipo de mapa <select id="stt-capa-tipo">' +
          '<option value="calles">Calles</option>' +
          '<option value="satelite">Satélite</option>' +
          '<option value="relieve">Relieve</option>' +
        '</select></label>' +
        '<label data-capa="ruido"><input type="checkbox" id="stt-capa-ruido"> Ruido</label>' +
        '<label data-capa="rutas" data-req="sesion"><input type="checkbox" id="stt-capa-rutas"> Rutas de micros</label>' +
        '<div class="stt-capas-sec" data-capa="divisiones">' +
          '<button type="button" class="stt-capas-sub" aria-expanded="false">División administrativa</button>' +
          '<div class="stt-capas-sec-c">' +
            '<label title="Polígonos de los 13 distritos urbanos/rurales + el Distrito Industrial (Guía Urbana GAM SCZ).">' +
              '<input type="checkbox" id="stt-capa-distritos"> Distritos</label>' +
            '<label title="Perímetro del área urbana y sus ampliaciones aprobadas (polígonos 1–3), más los cascos urbanos de Paurito y Montero Hoyos.">' +
              '<input type="checkbox" id="stt-capa-areaurb"> Área urbana</label>' +
            '<label title="Límite jurisdiccional del municipio de Santa Cruz de la Sierra (Ley 54/2015).">' +
              '<input type="checkbox" id="stt-capa-limite"> Límite municipal</label>' +
            '<label title="Líneas de límite conciliado con Cotoca (2019) y La Guardia (convenio intermunicipal).">' +
              '<input type="checkbox" id="stt-capa-limites"> Límites conciliados</label>' +
          '</div>' +
        '</div>' +
        '<div class="stt-capas-sec" data-capa="clima">' +
          '<button type="button" class="stt-capas-sub" aria-expanded="false">Clima</button>' +
          '<div class="stt-capas-sec-c">' +
            '<label title="Temperatura actual en cada zona (°C), de Open-Meteo. Áreas cálidas en rojo, frescas en azul.">' +
              '<input type="checkbox" id="stt-capa-temp"> Temperatura actual</label>' +
            '<label title="Amplitud anual = diferencia entre el mes más caliente y el más frío del clima típico (NASA POWER, 25 años). Verde = clima estable todo el año; rojo = veranos muy calurosos e inviernos frescos.">' +
              '<input type="checkbox" id="stt-capa-amp"> Amplitud anual</label>' +
            '<label title="Lluvia de hoy en cada zona: milímetros caídos y probabilidad del día (pronóstico Open-Meteo, 7 días).">' +
              '<input type="checkbox" id="stt-capa-lluvia"> Lluvia hoy</label>' +
          '</div>' +
        '</div>' +
        '<div class="stt-capas-sec" data-capa="verde">' +
          '<button type="button" class="stt-capas-sub" aria-expanded="false">Verde</button>' +
          '<div class="stt-capas-sec-c">' +
            '<label title="Copa arbórea vista por satélite (Sentinel-2), 0–100 por zona. Verde intenso = más cubierta; rojo = zona desnuda. Cobertura: Santa Cruz de la Sierra.">' +
              '<input type="checkbox" id="stt-capa-verde-sat"> Verde satélite</label>' +
            '<label title="Verde que ve el peatón: índice GVI 0–100 calculado sobre panoramas de calle (anillo sobre el hexágono). Verde intenso = calle muy arbolada; rojo = vereda desnuda. Cobertura: levantamiento por distritos de SCZ.">' +
              '<input type="checkbox" id="stt-capa-verde-calle"> Verde en calle</label>' +
          '</div>' +
        '</div>' +
        '<div class="stt-capas-sec" data-capa="nse" data-req="sesion">' +
          '<button type="button" class="stt-capas-sub" aria-expanded="false">Censo 2024</button>' +
          '<div class="stt-capas-sec-c">' +
            '<label title="Nivel socioeconómico estimado por manzano censal (INE Censo 2024): decil nacional del ingreso por persona predicho con la Encuesta de Hogares 2025, cruzado con precio de venta $us/m² de la oferta Statetty. Rojo = bajo, verde = alto; gris = manzano sin ficha (el INE suprime manzanos chicos). Solo cuentas activas.">' +
              '<input type="checkbox" id="stt-capa-nse"> Nivel socioeconómico</label>' +
          '</div>' +
        '</div>' +
        '<div class="stt-capas-sec" data-capa="demanda" data-req="sesion">' +
          '<button type="button" class="stt-capas-sub" aria-expanded="false">Demanda WhatsApp</button>' +
          '<div class="stt-capas-sec-c">' +
            '<label title="Requerimientos de inmuebles publicados por asesores en grupos de WhatsApp: qué buscan, dónde y con qué presupuesto. Solo cuentas activas.">' +
              '<input type="checkbox" id="stt-capa-demanda"> Requerimientos</label>' +
            '<label title="Ventana de tiempo de la demanda">Ventana <select id="stt-capa-demanda-ventana">' +
              '<option value="7">7 días</option><option value="30">30 días</option><option value="90">90 días</option>' +
            '</select></label>' +
            '<label title="Relleno de las celdas: Intensidad = dónde se busca · Presupuesto = mediana $us · Oportunidad = demanda/oferta · Ninguno = solo puntos">Relleno <select id="stt-capa-demanda-relleno">' +
              '<option value="intensidad">Intensidad</option><option value="presupuesto">Presupuesto</option>' +
              '<option value="oportunidad">Oportunidad</option><option value="ninguno">Ninguno</option>' +
            '</select></label>' +
            '<label title="Puntos por celda: tamaño = pedidos, color = operación dominante. Se suma al relleno elegido."><input type="checkbox" id="stt-capa-demanda-piden"> Qué piden</label>' +
            '<label title="Con relleno Presupuesto u Oportunidad: más opaco = más pedidos en la celda"><input type="checkbox" id="stt-capa-demanda-opacidad"> Opacidad por pedidos</label>' +
          '</div>' +
        '</div>' +
        '<div class="stt-capas-estado" id="stt-capa-estado"></div>' +
        '<div class="stt-capas-leyenda" id="stt-capas-leyenda"></div>';
      selTipo = div.querySelector('#stt-capa-tipo');
      chkRuido = div.querySelector('#stt-capa-ruido');
      chkRutas = div.querySelector('#stt-capa-rutas');
      estRuido = div.querySelector('#stt-capa-estado');
      leyendaBox = div.querySelector('#stt-capas-leyenda');
      if (window.STT_MAPA_BASE) selTipo.value = window.STT_MAPA_BASE.actual || 'calles';
      // «Rutas de micros» arranca deschequeado: solo se marca al encender la
      // capa (checkbox propio o evento stt:rutas-dibujadas). Marcarlo aquí sin
      // activar la red dejaba un estado fantasma (pedido del dueño 2026-11-24).
      L.DomEvent.disableClickPropagation(div);
      L.DomEvent.disableScrollPropagation(div);
      div.querySelector('#stt-capas-cerrar').addEventListener('click', cerrarCapasMovil);
      selTipo.addEventListener('change', cambiarTipo);
      chkRuido.addEventListener('change', function () {
        if (chkRuido.checked) encenderRuido(); else apagarRuido();
      });
      chkTemp = div.querySelector('#stt-capa-temp');
      chkAmp = div.querySelector('#stt-capa-amp');
      chkLluvia = div.querySelector('#stt-capa-lluvia');
      chkRutas.addEventListener('change', function () {
        if (chkRutas.checked) encenderRed(); else apagarRed();
      });
      chkDivDist = div.querySelector('#stt-capa-distritos');
      chkDivArea = div.querySelector('#stt-capa-areaurb');
      chkDivLim = div.querySelector('#stt-capa-limite');
      chkDivConc = div.querySelector('#stt-capa-limites');
      chkDivDist.addEventListener('change', function () {
        if (chkDivDist.checked) encenderDivision('distritos'); else apagarDivision('distritos');
      });
      chkDivArea.addEventListener('change', function () {
        if (chkDivArea.checked) encenderDivision('area_urbana'); else apagarDivision('area_urbana');
      });
      chkDivLim.addEventListener('change', function () {
        if (chkDivLim.checked) encenderDivision('limite'); else apagarDivision('limite');
      });
      chkDivConc.addEventListener('change', function () {
        if (chkDivConc.checked) encenderDivision('limites_conciliados'); else apagarDivision('limites_conciliados');
      });
      chkTemp.addEventListener('change', function () {
        if (chkTemp.checked) activarClima('temp'); else desactivarClima();
      });
      chkAmp.addEventListener('change', function () {
        if (chkAmp.checked) activarClima('amplitud'); else desactivarClima();
      });
      chkLluvia.addEventListener('change', function () {
        if (chkLluvia.checked) activarClima('lluvia'); else desactivarClima();
      });
      chkVerdeSat = div.querySelector('#stt-capa-verde-sat');
      chkVerdeCalle = div.querySelector('#stt-capa-verde-calle');
      chkVerdeSat.addEventListener('change', function () {
        if (chkVerdeSat.checked) encenderVerdeSat(); else apagarVerdeSat();
      });
      chkVerdeCalle.addEventListener('change', function () {
        if (chkVerdeCalle.checked) encenderVerdeCalle(); else apagarVerdeCalle();
      });
      chkNse = div.querySelector('#stt-capa-nse');
      chkNse.addEventListener('change', function () {
        if (chkNse.checked) encenderNse(); else apagarNse();
      });
      chkDemanda = div.querySelector('#stt-capa-demanda');
      selDemandaVentana = div.querySelector('#stt-capa-demanda-ventana');
      selDemandaRelleno = div.querySelector('#stt-capa-demanda-relleno');
      chkDemandaPiden = div.querySelector('#stt-capa-demanda-piden');
      chkDemandaOpac = div.querySelector('#stt-capa-demanda-opacidad');
      chkDemanda.addEventListener('change', function () {
        if (chkDemanda.checked) encenderDemanda(); else apagarDemanda();
      });
      selDemandaVentana.addEventListener('change', function () {
        demandaVentana = Number(selDemandaVentana.value) || 7;
        if (demandaActivo) actualizarDemanda();
      });
      selDemandaRelleno.addEventListener('change', function () {
        demandaRelleno = selDemandaRelleno.value || 'intensidad';
        sincronizarOpacidad();
        if (demandaActivo) actualizarDemanda();
      });
      chkDemandaPiden.addEventListener('change', function () {
        demandaPiden = chkDemandaPiden.checked;
        if (demandaActivo) actualizarDemanda();
      });
      chkDemandaOpac.addEventListener('change', function () {
        demandaOpacidad = chkDemandaOpac.checked;
        if (demandaActivo) actualizarDemanda();
      });
      sincronizarOpacidad();
      engancharAcordeon(div);
      actualizarVisibilidad();
      return div;
    };
    control.addTo(mapa);
  }

  function esperarMapa() {
    if (window.map) { conectarMapa(window.map); return; }
    var intentos = 0;
    var iv = setInterval(function () {
      intentos++;
      if (window.map) { clearInterval(iv); conectarMapa(window.map); }
      else if (intentos > 80) clearInterval(iv);
    }, 250);
  }

  function conectarMapa(m) {
    if (mapa) return;
    mapa = m;
    montarControl();
    iniciarModoMovil();
    consultarCobertura(true);
    // La visibilidad por sesión se reevalúa cuando llega o cambia el usuario.
    document.addEventListener('statetty:key-ready', actualizarVisibilidad);
    document.addEventListener('statetty:user-updated', actualizarVisibilidad);
    // Sin figuras dibujadas, la zona de ruido sigue la vista del usuario.
    mapa.on('moveend', function () {
      consultarCobertura();
      if (mapa && !hayFiguras(figurasActuales())) {
        clearTimeout(debounceMove);
        debounceMove = setTimeout(function () {
          if (ruidoActivo) actualizarRuido();
          if (climaModo) actualizarClima();
          if (redActiva) actualizarRed();
          if (verdeSatActivo || verdeCalleActivo) actualizarVerde();
          if (nseActivo) actualizarNse();
          if (demandaActivo) actualizarDemanda();
        }, 600);
      }
    });
    mapa.on('zoomend', function () {
      // zoom semántico (§9.3): la resolución h3 de la demanda sigue al zoom
      if (demandaActivo) actualizarDemanda();
    });
    // Las figuras (✏️/📍) cambian la zona de ruido/clima/rutas si están activas.
    document.addEventListener('stt:figuras-cambio', function () {
      if (ruidoActivo) actualizarRuido();
      if (climaModo) actualizarClima();
      if (redActiva) actualizarRed();
      if (verdeSatActivo || verdeCalleActivo) actualizarVerde();
      if (nseActivo) actualizarNse();
      if (demandaActivo) actualizarDemanda();
    });
    // Cuando rutasMicros dibuja rutas, el check «Rutas de micros» se marca
    // y se muestra la capa (si estaba oculta).
    document.addEventListener('stt:rutas-dibujadas', function () {
      if (chkRutas && !chkRutas.checked) { chkRutas.checked = true; encenderRed(); }
    });
    // Enlace profundo §9.10: ?capa=demandaWA|demanda&relleno=…&piden=1&
    // opacidad=1&ventana=… (Telegram, blog y cascada). Compat: ?modo=piden se
    // mapea a relleno=ninguno+marcadores; intensidad/presupuesto/oportunidad al
    // relleno homónimo. Sin sesión, encenderDemanda pide iniciarla.
    try {
      var q = new URLSearchParams(window.location.search);
      var capaQ = (q.get('capa') || '').toLowerCase();
      if (capaQ === 'demandawa' || capaQ === 'demanda') {
        if (q.get('ventana')) {
          demandaVentana = Number(q.get('ventana')) || 7;
          if (selDemandaVentana) selDemandaVentana.value = String(demandaVentana);
        }
        var rellenos = ['intensidad', 'presupuesto', 'oportunidad', 'ninguno'];
        var modoQ = (q.get('modo') || '').toLowerCase();
        if (modoQ === 'piden') { demandaRelleno = 'ninguno'; demandaPiden = true; }
        else if (rellenos.includes(modoQ)) demandaRelleno = modoQ;
        var rellQ = (q.get('relleno') || '').toLowerCase();
        if (rellenos.includes(rellQ)) demandaRelleno = rellQ;
        if (q.get('piden') === '1') demandaPiden = true;
        if (q.get('opacidad') === '1') demandaOpacidad = true;
        if (selDemandaRelleno) selDemandaRelleno.value = demandaRelleno;
        if (chkDemandaPiden) chkDemandaPiden.checked = demandaPiden;
        sincronizarOpacidad();
        if (chkDemanda) chkDemanda.checked = true;
        encenderDemanda();
      }
    } catch (e) { /* URLSearchParams no disponible */ }
  }

  // ── modo flotante: el panel siempre vive como icono sobre la caja ─────────
  // Cualquier tamaño de pantalla y cualquier posición de #caja: el panel de
  // capas se muda a un contenedor fijo alineado al borde izquierdo de la caja
  // y siempre ~10 px por encima de ella (transición propia que la sigue al
  // moverse), nunca la solapa. Estado natural: icono 🗂️ (persistido en
  // localStorage). Se despliega con el icono / cierra con ✕ (z-index 1150 >
  // caja 1100), por click en la caja o en el mapa.
  var movilBox = null, btnIcono = null, cajaEl = null;
  var modoMovil = false, capasAbiertas = false;
  var cajaObs = null, movListenersOk = false;

  function posicionarMovil() {
    if (!movilBox || !cajaEl) return;
    var r = cajaEl.getBoundingClientRect();
    // Caja minimizada a icono: la fila baja a la base (misma línea que
    // #stt-ubx-btn) y este icono va a la derecha del de la caja. Se lee el
    // left fijado por mapaCaja (el rect viene con la transform a medias).
    if (cajaEl.classList.contains('min')) {
      var bx = parseFloat(cajaEl.style.left);
      if (isNaN(bx)) bx = Math.max(8, r.left);
      movilBox.style.bottom = '14px';
      movilBox.style.left = (bx + 52) + 'px';
      return;
    }
    movilBox.style.bottom = Math.max(8, window.innerHeight - r.top + 10) + 'px';
    movilBox.style.left = Math.max(8, r.left) + 'px';   // borde izquierdo de la caja
  }

  // Estado persistido: primera vez icono; luego se recuerda lo elegido.
  function setAbiertasMovil(v) {
    capasAbiertas = !!v;
    if (movilBox) movilBox.classList.toggle('colapsado', !capasAbiertas);
    if (btnIcono) btnIcono.setAttribute('aria-expanded', String(capasAbiertas));
    try { localStorage.setItem('stt-capas-abierto', capasAbiertas ? '1' : '0'); } catch (e) {}
  }

  function cerrarCapasMovil() { setAbiertasMovil(false); }

  function abiertasGuardadas() {
    try { return localStorage.getItem('stt-capas-abierto') === '1'; } catch (e) {}
    return false;
  }

  function evaluarModoMovil() {
    var activo = !!panelCapas;
    if (activo === modoMovil) { if (activo) posicionarMovil(); return; }
    modoMovil = activo;
    if (!movilBox) return;
    if (activo) {
      if (panelHome == null) panelHome = panelCapas.parentNode;
      movilBox.appendChild(panelCapas);
      setAbiertasMovil(abiertasGuardadas());   // recuerda el estado; 1.ª vez = icono
      movilBox.classList.add('visible');
      posicionarMovil();
    } else {
      movilBox.classList.remove('visible', 'colapsado');
      if (panelHome && panelCapas.parentNode !== panelHome) panelHome.appendChild(panelCapas);
    }
  }

  function iniciarModoMovil() {
    if (movListenersOk) return;
    movListenersOk = true;
    cajaEl = document.getElementById('caja');
    if (!cajaEl || typeof MutationObserver !== 'function') return;
    movilBox = document.createElement('div');
    movilBox.id = 'stt-capas-movil';
    movilBox.className = 'stt-capas-movil colapsado';
    btnIcono = document.createElement('button');
    btnIcono.type = 'button';
    btnIcono.className = 'stt-capas-icono';
    btnIcono.title = 'Capas del mapa';
    btnIcono.setAttribute('aria-label', 'Capas del mapa');
    btnIcono.setAttribute('aria-expanded', 'false');
    btnIcono.textContent = '🗂️';
    btnIcono.addEventListener('click', function () {
      if (!modoMovil) return;
      setAbiertasMovil(!capasAbiertas);
    });
    movilBox.appendChild(btnIcono);
    document.body.appendChild(movilBox);
    // La caja baja al pie por zoom (colocarCaja) o por buscar/dibujar
    // (fijarAbajo): ambos cambian su className → observer. Click en la caja
    // o su regreso al centro también repliega el panel a icono.
    cajaObs = new MutationObserver(function () { evaluarModoMovil(); });
    // 'style' además de 'class': al minimizar, el left del icono de la caja
    // lo fija mapaCaja en línea y puede moverse si aparece #stt-ubx-btn.
    cajaObs.observe(cajaEl, { attributes: true, attributeFilter: ['class', 'style'] });
    cajaEl.addEventListener('click', function () {
      if (modoMovil && capasAbiertas) cerrarCapasMovil();
    });
    // La caja tiene transición de .5 s: el icono se reubica al empezar el
    // desplazamiento (su propia transición lo hace seguir a la caja) y ante
    // resize/orientación.
    cajaEl.addEventListener('transitionstart', function (e) {
      if (e.propertyName === 'top' || e.propertyName === 'transform') posicionarMovil();
    });
    cajaEl.addEventListener('transitionend', function (e) {
      if (e.propertyName === 'top' || e.propertyName === 'transform') posicionarMovil();
    });
    window.addEventListener('resize', posicionarMovil);
    window.addEventListener('orientationchange', posicionarMovil);
    if (mapa) {
      mapa.on('click', function () { if (modoMovil && capasAbiertas) cerrarCapasMovil(); });
    }
    evaluarModoMovil();
  }

  // API para el botón de la sección «Ruido urbano» del toolbox de rutas.
  window.STT_CAPAS = {
    ruido: {
      alternar: alternarRuido,
      encender: encenderRuido,
      apagar: apagarRuido,
      activo: function () { return ruidoActivo; }
    }
  };

  function init() {
    inyectarEstilos();
    esperarMapa();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
