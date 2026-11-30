// assets/js/radarOpciones.js — UMD: construye el `option` de ECharts para el
// radar semanal de requerimientos. El mismo archivo corre en el navegador
// (global `RadarOpciones`, página /radar/ y posts) y en nodeLab
// (`require()` desde stats/waInmuebles/ para SSR SVG→PNG).
// API: RadarOpciones.opcion(id, datos, opts) → { option, ancho, alto }.
//   id: 'g1'..'g8' | 'card_og' (1200×630) | 'card_tg' (1080×1350) | 'card_sq' (1080×1080)
//   datos: JSON público radar-<fecha>.json (para 'g7': {semanas:[...]})
//   opts: { ancho?, negocio? (filtro g3), tema? }
// Deps: solo construye objetos `option`; no requiere echarts ni DOM.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RadarOpciones = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  var PALETA = {
    azul: '#17baef', azulOscuro: '#074f66', amarillo: '#eebf3f',
    mostaza: '#f59e0b', verde: '#10b981', rojo: '#ef4444', morado: '#8b5cf6',
    texto: '#334155', gris: '#94a3b8', fondo: '#ffffff', fondoSuave: '#f5f7f9',
    serie: ['#17baef', '#eebf3f', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#0ea5e9', '#64748b']
  };
  var FUENTE = 'DejaVu Sans, Arial, sans-serif';
  var NEGOCIOS_COLOR = { venta: '#8b5cf6', alquiler: '#17baef', anticretico: '#eebf3f' };

  function cap(s) { return s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : s; }
  function fmtN(n) { return n == null ? '—' : Number(n).toLocaleString('es-BO'); }
  function fmtUsd(n) { return n == null ? '—' : '$us ' + fmtN(Math.round(n)); }
  function pctTxt(p) { return p == null ? '—' : (p > 0 ? '+' : '') + p + '%'; }

  function base(datos, opts) {
    return {
      animation: false,
      backgroundColor: PALETA.fondo,
      textStyle: { fontFamily: FUENTE, color: PALETA.texto },
      color: PALETA.serie,
      tooltip: { trigger: 'item', textStyle: { fontFamily: FUENTE } }
    };
  }

  // ------------------------------------------------------------- g1
  // Qué domina la demanda: barras horiz. apiladas 100% tipo × negocio (máx 8 tipos + otros)
  function g1(radar) {
    var combos = (radar.negocioTipo || []).slice();
    var porTipo = {};
    combos.forEach(function (c) {
      var t = cap(c.tipo || 'otro');
      if (!porTipo[t]) porTipo[t] = { total: 0, neg: {} };
      porTipo[t].total += c.n;
      porTipo[t].neg[c.negocio] = (porTipo[t].neg[c.negocio] || 0) + c.n;
    });
    var tipos = Object.keys(porTipo).sort(function (a, b) { return porTipo[b].total - porTipo[a].total; });
    var top = tipos.slice(0, 8), otros = tipos.slice(8);
    if (otros.length) {
      porTipo['Otros'] = { total: 0, neg: {} };
      otros.forEach(function (t) {
        porTipo['Otros'].total += porTipo[t].total;
        Object.keys(porTipo[t].neg).forEach(function (n) {
          porTipo['Otros'].neg[n] = (porTipo['Otros'].neg[n] || 0) + porTipo[t].neg[n];
        });
      });
      top.push('Otros');
    }
    var negocios = [];
    top.forEach(function (t) { Object.keys(porTipo[t].neg).forEach(function (n) { if (negocios.indexOf(n) < 0) negocios.push(n); }); });
    var o = base();
    o.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, textStyle: { fontFamily: FUENTE },
      formatter: function (ps) {
        var t = ps[0].name, tot = porTipo[t] ? porTipo[t].total : 0;
        var lin = [t + ' — ' + fmtN(tot) + ' pedidos'];
        ps.forEach(function (p) { lin.push(p.marker + ' ' + p.seriesName + ': ' + p.value + '%'); });
        return lin.join('<br/>');
      } };
    o.legend = { bottom: 0, textStyle: { color: PALETA.texto } };
    o.grid = { left: 8, right: 56, top: 8, bottom: 34, containLabel: true };
    o.xAxis = { type: 'value', max: 100, axisLabel: { formatter: '{value}%' }, splitLine: { lineStyle: { color: '#e2e8f0' } } };
    o.yAxis = { type: 'category', inverse: true, data: top, axisLabel: { color: PALETA.texto, fontSize: 12 } };
    o.series = negocios.map(function (n, i) {
      return {
        name: cap(n), type: 'bar', stack: 'd', barMaxWidth: 26,
        itemStyle: { color: NEGOCIOS_COLOR[n] || PALETA.serie[i % PALETA.serie.length] },
        label: { show: true, formatter: function (p) { return p.value >= 8 ? p.value + '%' : ''; }, color: '#fff', fontSize: 10 },
        data: top.map(function (t) {
          var d = porTipo[t];
          return d.total ? Math.round(((d.neg[n] || 0) / d.total) * 100) : 0;
        })
      };
    });
    // n total al final de cada barra
    o.series.push({
      name: '', type: 'bar', stack: 'd', silent: true, tooltip: { show: false },
      itemStyle: { color: 'transparent' }, legend: { show: false },
      label: { show: true, position: 'right', color: PALETA.texto, fontSize: 11,
        formatter: function (p) { return fmtN(porTipo[top[p.dataIndex]].total); } },
      data: top.map(function () { return 0; })
    });
    return { option: o, ancho: 760, alto: 400 };
  }

  // ------------------------------------------------------------- g2
  // Zonas que aceleran o frenan: dumbbell tasa semanal 30d vs n de la semana (top 10)
  function g2(radar) {
    var zonas = (radar.zonas || []).slice(0, 10);
    if (!zonas.length) return null;
    var o = base();
    o.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, textStyle: { fontFamily: FUENTE },
      formatter: function (ps) {
        var z = zonas[ps[0].dataIndex];
        return z.nombre + '<br/>Semana: ' + fmtN(z.n7d) + '<br/>Ritmo 30d: ' + fmtN(z.tasaSem30d) + '/sem';
      } };
    o.grid = { left: 8, right: 30, top: 30, bottom: 8, containLabel: true };
    o.xAxis = { type: 'value', name: 'pedidos/sem', splitLine: { lineStyle: { color: '#e2e8f0' } } };
    o.yAxis = { type: 'category', inverse: true, data: zonas.map(function (z) { return z.nombre; }),
      axisLabel: { color: PALETA.texto, fontSize: 12 } };
    o.series = [{
      type: 'custom',
      renderItem: function (params, api) {
        var y = api.coord([0, api.value(0)])[1];
        var x1 = api.coord([api.value(1), api.value(0)])[0];
        var x2 = api.coord([api.value(2), api.value(0)])[0];
        var sube = api.value(1) >= api.value(2);
        var col = sube ? PALETA.verde : PALETA.rojo;
        return {
          type: 'group',
          children: [
            { type: 'line', shape: { x1: x1, y1: y, x2: x2, y2: y }, style: { stroke: col, lineWidth: 3, opacity: 0.5 } },
            { type: 'circle', shape: { cx: x1, cy: y, r: 7 }, style: { fill: col }, z2: 2 },
            { type: 'circle', shape: { cx: x2, cy: y, r: 5 }, style: { fill: '#fff', stroke: PALETA.gris, lineWidth: 2 }, z2: 2 },
            { type: 'text', style: { x: Math.max(x1, x2) + 10, y: y - 7, text: fmtN(api.value(1)), fill: PALETA.texto, font: '12px ' + FUENTE } }
          ]
        };
      },
      data: zonas.map(function (z) { return [zonas.indexOf(z), z.n7d, z.tasaSem30d]; })
    }];
    o.graphic = [{
      type: 'group', left: 'center', top: 4,
      children: [
        { type: 'circle', shape: { cx: 6, cy: 6, r: 6 }, style: { fill: PALETA.verde } },
        { type: 'text', style: { x: 16, y: 0, text: 'esta semana', fill: PALETA.texto, font: '12px ' + FUENTE } },
        { type: 'circle', shape: { cx: 116, cy: 6, r: 4 }, style: { fill: '#fff', stroke: PALETA.gris, lineWidth: 2 } },
        { type: 'text', style: { x: 124, y: 0, text: 'ritmo de 30 días', fill: PALETA.texto, font: '12px ' + FUENTE } }
      ]
    }];
    return { option: o, ancho: 760, alto: 40 + zonas.length * 34 };
  }

  // ------------------------------------------------------------- g3
  // Cuánto presupuestan: barras flotantes p25–p75 + marca de mediana
  function g3(radar, opts) {
    var neg = opts && opts.negocio;
    var filas = (radar.presupuestos || []).filter(function (p) {
      return p.p25 != null && p.p75 != null && (!neg || p.negocio === neg);
    }).slice(0, 8);
    if (!filas.length) return null;
    var unidad = filas[0].unidad === 'usd_total' ? 'US$ total' : 'US$/mes';
    var o = base();
    o.title = { text: 'Rangos presupuestados (' + unidad + ')', left: 'center',
      textStyle: { fontSize: 14, color: PALETA.texto, fontFamily: FUENTE } };
    o.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, textStyle: { fontFamily: FUENTE },
      formatter: function (ps) {
        var f = filas[ps[0].dataIndex];
        return f.tipoInmueble + ' · ' + f.zona + '<br/>p25: ' + fmtUsd(f.p25) +
          '<br/>mediana: ' + fmtUsd(f.mediana) + '<br/>p75: ' + fmtUsd(f.p75) + '<br/>n=' + f.n;
      } };
    o.grid = { left: 8, right: 70, top: 40, bottom: 8, containLabel: true };
    o.xAxis = { type: 'value', axisLabel: { formatter: function (v) { return fmtUsd(v); } },
      splitLine: { lineStyle: { color: '#e2e8f0' } } };
    o.yAxis = { type: 'category', inverse: true,
      data: filas.map(function (f) { return cap(f.tipoInmueble) + ' · ' + f.zona; }),
      axisLabel: { color: PALETA.texto, fontSize: 11 } };
    o.series = [
      { type: 'bar', stack: 'r', silent: true, tooltip: { show: false },
        itemStyle: { color: 'transparent' }, data: filas.map(function (f) { return f.p25; }) },
      { name: 'p25–p75', type: 'bar', stack: 'r', barMaxWidth: 20,
        itemStyle: { color: PALETA.azul, borderRadius: 4, opacity: 0.75 },
        label: { show: true, position: 'right', color: PALETA.texto, fontSize: 10,
          formatter: function (p) { return fmtUsd(filas[p.dataIndex].mediana); } },
        data: filas.map(function (f) { return f.p75 - f.p25; }) },
      { name: 'mediana', type: 'scatter', symbol: 'rect', symbolSize: [3, 16],
        itemStyle: { color: PALETA.azulOscuro }, tooltip: { show: false },
        data: filas.map(function (f, i) { return [f.mediana, i]; }) }
    ];
    return { option: o, ancho: 760, alto: 70 + filas.length * 36 };
  }

  // ------------------------------------------------------------- g4
  // Qué piden además del tipo: barras horizontales top 12 características
  function g4(radar) {
    var items = (radar.caracteristicas || []).slice(0, 12);
    if (!items.length) return null;
    var o = base();
    o.tooltip = { textStyle: { fontFamily: FUENTE } };
    o.grid = { left: 8, right: 40, top: 8, bottom: 8, containLabel: true };
    o.xAxis = { type: 'value', splitLine: { lineStyle: { color: '#e2e8f0' } } };
    o.yAxis = { type: 'category', inverse: true, data: items.map(function (i) { return cap(i.nombre); }),
      axisLabel: { color: PALETA.texto, fontSize: 12 } };
    o.series = [{ type: 'bar', barMaxWidth: 20, itemStyle: { color: PALETA.morado, borderRadius: 3 },
      label: { show: true, position: 'right', color: PALETA.texto, fontSize: 11 },
      data: items.map(function (i) { return i.n7d; }) }];
    return { option: o, ancho: 760, alto: 30 + items.length * 30 };
  }

  // ------------------------------------------------------------- g5
  // Cuándo se publica: heatmap día × hora
  var DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  function g5(radar) {
    var matriz = (radar.ritmo && radar.ritmo.matriz) || [];
    if (!matriz.length) return null;
    var max = 0;
    matriz.forEach(function (m) { if (m[2] > max) max = m[2]; });
    var o = base();
    o.tooltip = { textStyle: { fontFamily: FUENTE },
      formatter: function (p) { return DIAS[p.data[0]] + ' ' + p.data[1] + ':00 — ' + p.data[2] + ' mensajes'; } };
    o.grid = { left: 8, right: 60, top: 8, bottom: 8, containLabel: true };
    o.xAxis = { type: 'category', data: DIAS, splitArea: { show: true } };
    o.yAxis = { type: 'category', inverse: true,
      data: Array.from({ length: 24 }, function (_, h) { return h + ':00'; }), splitArea: { show: true } };
    o.visualMap = { min: 0, max: max || 1, orient: 'vertical', right: 0, top: 'center',
      calculable: false, inRange: { color: ['#f0f9ff', PALETA.azul, PALETA.azulOscuro] },
      textStyle: { color: PALETA.texto } };
    o.series = [{ type: 'heatmap', data: matriz.map(function (m) { return [m[0], m[1], m[2]]; }),
      label: { show: false } }];
    return { option: o, ancho: 760, alto: 420 };
  }

  // ------------------------------------------------------------- g7
  // Evolución: líneas semanales por negocio. datos = {semanas:[radar,…]} (≥2)
  function g7(datos) {
    var semanas = (datos && datos.semanas) || [];
    if (semanas.length < 2) return null;
    var isos = semanas.map(function (s) { return s.semana && s.semana.iso || ''; });
    var negocios = [];
    semanas.forEach(function (s) {
      (s.negocioTipo || []).forEach(function (c) { if (negocios.indexOf(c.negocio) < 0) negocios.push(c.negocio); });
    });
    var o = base();
    o.tooltip = { trigger: 'axis', textStyle: { fontFamily: FUENTE } };
    o.legend = { bottom: 0, textStyle: { color: PALETA.texto } };
    o.grid = { left: 8, right: 20, top: 20, bottom: 40, containLabel: true };
    o.xAxis = { type: 'category', boundaryGap: false, data: isos };
    o.yAxis = { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#e2e8f0' } } };
    o.series = negocios.map(function (n, i) {
      return { name: cap(n), type: 'line', smooth: true, symbolSize: 6,
        itemStyle: { color: NEGOCIOS_COLOR[n] || PALETA.serie[i % PALETA.serie.length] },
        lineStyle: { width: 2.5 },
        data: semanas.map(function (s) {
          var t = 0;
          (s.negocioTipo || []).forEach(function (c) { if (c.negocio === n) t += c.n; });
          return t;
        }) };
    });
    return { option: o, ancho: 760, alto: 360 };
  }

  // ------------------------------------------------------------- g8
  // Perfil de grupos: donut de especialización
  function g8(radar) {
    var esp = (radar.gruposPerfil && radar.gruposPerfil.especializacion) || {};
    var datos = Object.keys(esp).filter(function (k) { return esp[k] > 0; })
      .map(function (k) { return { name: cap(k), value: esp[k], itemStyle: { color: NEGOCIOS_COLOR[k] || PALETA.gris } }; });
    if (!datos.length) return null;
    var o = base();
    o.tooltip = { textStyle: { fontFamily: FUENTE }, formatter: '{b}: {c} grupos ({d}%)' };
    o.legend = { bottom: 0, textStyle: { color: PALETA.texto } };
    o.series = [{ type: 'pie', radius: ['42%', '68%'], center: ['50%', '46%'],
      label: { color: PALETA.texto, formatter: '{b}\n{c}' }, data: datos }];
    return { option: o, ancho: 520, alto: 340 };
  }

  // ------------------------------------------------------------- helpers card
  function txt(x, y, texto, size, color, weight, width) {
    var t = { type: 'text', style: { x: x, y: y, text: texto, fill: color || PALETA.texto,
      font: (weight || 'normal') + ' ' + size + 'px ' + FUENTE } };
    if (width) t.style.width = width, t.style.overflow = 'break', t.style.lineHeight = size * 1.35;
    return t;
  }
  function cortar(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function miniBarras(radar, x, y, w, h, maxFilas) {
    // Barras apiladas compactas tipo×negocio para las cards (series custom)
    var combos = (radar.negocioTipo || []).slice(0, maxFilas || 5);
    var tot = 0;
    combos.forEach(function (c) { tot += c.n; });
    var max = Math.max.apply(null, combos.map(function (c) { return c.n; }).concat([1]));
    var filas = combos.map(function (c, i) {
      var yb = y + i * (h / (maxFilas || 5));
      var bw = Math.max(2, (c.n / max) * (w - 200));
      return [
        txt(x, yb + 2, cortar(cap(c.tipo) + ' ' + c.negocio, 24), 15, PALETA.texto, null, 195),
        { type: 'rect', shape: { x: x + 196, y: yb, width: bw, height: h / (maxFilas || 5) - 8, r: 3 },
          style: { fill: NEGOCIOS_COLOR[c.negocio] || PALETA.azul } },
        txt(x + 200 + bw, yb + 2, fmtN(c.n), 15, PALETA.texto)
      ];
    });
    return { type: 'group', children: [].concat.apply([], filas) };
  }
  function kpi(x, y, valor, etiqueta) {
    return { type: 'group', children: [
      txt(x, y, String(valor), 34, PALETA.azulOscuro, 'bold'),
      txt(x, y + 40, etiqueta, 15, PALETA.gris, null, 180)
    ] };
  }

  // ------------------------------------------------------------- cards
  // card_og 1200×630 · card_tg 1080×1350 · card_sq 1080×1080
  function card(radar, ancho, alto, modo) {
    var nar = radar.narrativa || {}, kp = radar.kpis || {};
    var sem = radar.semana || {};
    var o = base();
    var hijos = [];
    var margen = modo === 'og' ? 56 : 64;

    hijos.push({ type: 'rect', shape: { x: 0, y: 0, width: ancho, height: 6 }, style: { fill: PALETA.azul } });
    hijos.push(txt(margen, margen - 14, 'RADAR DE REQUERIMIENTOS · ' + (sem.iso || ''), 15, PALETA.azul, 'bold'));
    hijos.push(txt(margen, margen + 16, cortar(cap(nar.titulo) || 'Demanda declarada esta semana', modo === 'og' ? 52 : 60),
      modo === 'og' ? 38 : 44, PALETA.azulOscuro, 'bold', ancho - margen * 2));
    hijos.push(txt(margen, margen + (modo === 'og' ? 92 : 110), cortar(nar.datoAncla || '', 110),
      18, PALETA.texto, null, ancho - margen * 2));

    var yKpi = modo === 'og' ? alto - 150 : (modo === 'tg' ? alto - 160 : alto - 150);
    var xs = [margen, margen + 240, margen + 480];
    hijos.push(kpi(xs[0], yKpi, fmtN(kp.req7d), 'pedidos en 7 días'));
    hijos.push(kpi(xs[1], yKpi, pctTxt(kp.varPct), 'vs semana anterior'));
    hijos.push(kpi(xs[2], yKpi, fmtN((radar.calidad || {}).grupos), 'grupos estudiados'));

    var yGraf = margen + (modo === 'og' ? 140 : 170);
    var hGraf = yKpi - yGraf - 30;
    if (hGraf > 90) hijos.push(miniBarras(radar, margen, yGraf, ancho - margen * 2 - 60, hGraf, modo === 'og' ? 4 : 6));

    hijos.push(txt(margen, alto - 34, 'statetty.com — demanda declarada en grupos de WhatsApp', 14, PALETA.gris));
    o.graphic = hijos;
    return { option: o, ancho: ancho, alto: alto };
  }

  // ------------------------------------------------------------- dispatcher
  function opcion(id, datos, opts) {
    switch (id) {
      case 'g1': return g1(datos);
      case 'g2': return g2(datos);
      case 'g3': return g3(datos, opts);
      case 'g4': return g4(datos);
      case 'g5': return g5(datos);
      case 'g7': return g7(datos);
      case 'g8': return g8(datos);
      case 'card_og': return card(datos, 1200, 630, 'og');
      case 'card_tg': return card(datos, 1080, 1350, 'tg');
      case 'card_sq': return card(datos, 1080, 1080, 'sq');
      default: return null;
    }
  }

  return { opcion: opcion, PALETA: PALETA };
});
