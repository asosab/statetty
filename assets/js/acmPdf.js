// ---------------------------------------------
// acmPdf.js - Informe ACM imprimible (A4 vertical, multipágina)
// ---------------------------------------------
// Documento propio del análisis automático (plan acm-buscador, D8) guiado por
// «acm-enriquecido-captacion.md»: veredicto en una página (M1), mercado del
// segmento (M6/M8), cancha de fútbol de métodos (M2), expectativa vs mercado
// (M4), minimapa del sujeto y comparables (M5), competencia e historial con
// fotos, estrategia y neto en mano (M11), checklist de visita (M16) y anexo
// metodológico (M20). Consume window.__acmData (respuesta de POST /statetty/acm).
// Stack: jsPDF + autotable + html2canvas + Leaflet, todo por CDN bajo demanda.
//
// Uso: window.STT_ACM_PDF.imprimir(window.__acmData)

(function () {
  var JSPDF_URL = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
  var AUTOTABLE_URL = "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js";
  var H2C_URL = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
  var LEAFLET_CSS = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
  var LEAFLET_JS = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
  // Cache de imágenes del propio API (reemplaza al proxy Netlify, que cobraba
  // y cerró): el servidor descarga la remota una vez y la sirve como local.
  var IMG_PROXY = ((window.STATETTY_CONFIG && STATETTY_CONFIG.WS_API_BASE) || "https://api.statetty.com/api/")
    + "imagenes/imagen/remota?url=";

  // Etapa en curso para diagnóstico: queda en el catch con el error exacto.
  var _etapa = "inicio";
  function etapa(n) { _etapa = n; console.log("[Statetty] [info] acmPdf.etapa:", n); }

  function loadScript(url) {
    return new Promise(function (resolve, reject) {
      if (document.querySelector('script[src="' + url + '"]')) { resolve(); return; }
      var s = document.createElement("script");
      s.src = url;
      s.onload = resolve;
      s.onerror = function () {
        console.log("[Statetty] [error] acmPdf.loadScript falló:", url);
        reject(new Error("Error al cargar " + url));
      };
      document.head.appendChild(s);
    });
  }

  function loadCss(url) {
    if (document.querySelector('link[href="' + url + '"]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = url;
    document.head.appendChild(l);
  }

  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    loadCss(LEAFLET_CSS);
    return loadScript(LEAFLET_JS);
  }

  function usd(n) { return n == null ? "—" : "USD " + Math.round(n).toLocaleString("en-US"); }
  function usdK(n) {
    if (n == null) return "—";
    var v = Math.round(n);
    return v >= 1e6 ? "$" + (v / 1e6).toFixed(2).replace(/0+$/, "").replace(/\.$/, "") + "M"
      : v >= 1e3 ? "$" + Math.round(v / 1e3) + "K" : "$" + v;
  }
  function num(n) { return n == null ? "—" : Math.round(n).toLocaleString("en-US"); }
  // Duración legible: 679 → "22 meses y 9 días", 15 → "15 días", 60 → "2 meses".
  function diasTexto(d) {
    if (d == null) return "—";
    d = Math.round(d);
    if (d < 30) return d + (d === 1 ? " día" : " días");
    var m = Math.floor(d / 30), r = d - m * 30;
    var sm = m + (m === 1 ? " mes" : " meses");
    return r ? sm + " y " + r + (r === 1 ? " día" : " días") : sm;
  }
  // Compacta para gráficos/tablas: 679 → "22m 9d", 15 → "15d", 60 → "2m".
  function diasCorto(d) {
    if (d == null) return "—";
    d = Math.round(d);
    if (d < 30) return d + "d";
    var m = Math.floor(d / 30), r = d - m * 30;
    return m + "m" + (r ? " " + r + "d" : "");
  }
  // helvetica del jsPDF es Latin-1: flechas/menos-tipográfico/desigual/casilla
  // salen como basura ( «oferta!'cierre», «& Estado real» ) — se traducen.
  function txt(s) {
    return (s == null ? "" : String(s))
      .replace(/\*\*/g, "")
      .replace(/→/g, "->").replace(/−/g, "-").replace(/≠/g, "no es")
      .replace(/☐/g, "[ ]").replace(/≥/g, ">=").replace(/≤/g, "<=")
      // Emojis y símbolos fuera de WinAnsi: jsPDF los dibuja como «þ»/«<þ».
      // Se conservan ASCII, Latin-1 (acentos, ñ, ¿), puntuación CP1252 común
      // y \n (\x0A): los saltos de línea separan párrafos en splitTextToSize.
      .replace(/\t/g, " ")
      .replace(/[^\x0A\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, "")
      .replace(/[^\S\n]{2,}/g, " ");
  }
  function proxify(url) { return url ? IMG_PROXY + encodeURIComponent(url) : url; }

  async function urlToBase64(url) {
    var resp = await fetch(proxify(url));
    if (!resp.ok) throw new Error("foto http " + resp.status);
    var blob = await resp.blob();
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onloadend = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function cropToSquare(base64) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var side = Math.min(img.width, img.height);
        var sx = (img.width - side) / 2, sy = (img.height - side) / 2;
        var canvas = document.createElement("canvas");
        canvas.width = canvas.height = Math.min(side, 400);   // límite de peso
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function () { resolve(null); };
      img.src = base64;
    });
  }

  /** Primera foto de cada item, recortada a cuadrado (sin romper si falla). */
  async function fotosDe(items, max) {
    var out = {};
    var conFoto = (items || []).filter(function (i) {
      return Array.isArray(i.fotos) && i.fotos.length && i.fotos[0];
    }).slice(0, max);
    for (var k = 0; k < conFoto.length; k++) {
      var it = conFoto[k];
      try {
        var b64 = await urlToBase64(it.fotos[0]);
        out[it._id || k] = await cropToSquare(b64);
      } catch (e) {
        out[it._id || k] = null;
        console.log("[Statetty] [warn] acmPdf.fotosDe falló para", it.fotos[0], e && e.message);
      }
    }
    return out;
  }

  // ------------------------------------------------------------------
  // Minimapa (M5): sujeto (pin grande) + comparables activos (números)
  // + retirados (grises). Misma técnica que generarMapaInmuebles de
  // inmueblesPdf.js: Leaflet offscreen + espera de tiles + html2canvas.
  // opts.colorAct cambia el color de los numerados (el mapa de zonas
  // equivalentes los dibuja en naranja para distinguirlos).
  // ------------------------------------------------------------------
  function generarMapaAcm(sujeto, activos, inactivos, opts) {
    return new Promise(function (resolve) {
      var colorAct = (opts && opts.colorAct) || '#17baef';
      var coords = [];
      var mk = function (html, size, anchor) {
        return L.divIcon({ className: "acm-pin", html: html, iconSize: [size, size], iconAnchor: [size / 2, anchor != null ? anchor : size / 2] });
      };
      // Los círculos se renderizan SIN texto: html2canvas coloca mal el
      // texto con line-height/flex (la letra cae al borde inferior del
      // círculo). Las etiquetas se dibujan después directo en el canvas
      // capturado, centradas con textBaseline:'middle' (ver terminar()).
      var etiquetas = [];
      var circulo = function (size, border, bg) {
        return '<div style="background:' + bg + ';border:' + border + 'px solid #fff;'
          + (bg === '#ffd166' ? 'border-color:#0f2733;' : '')
          + 'border-radius:50%;width:' + size + 'px;height:' + size + 'px;box-sizing:border-box;'
          + 'box-shadow:0 1px 3px rgba(0,0,0,.4);"></div>';
      };
      var capas = [];
      if (sujeto.lat != null && sujeto.lng != null) {
        capas.push(L.marker([sujeto.lat, sujeto.lng], {
          icon: mk(circulo(34, 3, '#ffd166'), 34)
        }));
        coords.push([sujeto.lat, sujeto.lng]);
        etiquetas.push({ lat: sujeto.lat, lng: sujeto.lng, txt: 'S', fontSize: 16, fg: '#0f2733' });
      }
      (activos || []).forEach(function (it, i) {
        if (it.lat == null || it.lng == null) return;
        capas.push(L.marker([it.lat, it.lng], {
          icon: mk(circulo(24, 2, colorAct), 24)
        }));
        coords.push([it.lat, it.lng]);
        etiquetas.push({ lat: it.lat, lng: it.lng, txt: String(i + 1), fontSize: 11, fg: '#fff' });
      });
      (inactivos || []).forEach(function (it) {
        if (it.lat == null || it.lng == null) return;
        capas.push(L.marker([it.lat, it.lng], {
          icon: mk(circulo(16, 2, '#8a9aa5'), 16)
        }));
        coords.push([it.lat, it.lng]);
        etiquetas.push({ lat: it.lat, lng: it.lng, txt: '·', fontSize: 12, fg: '#fff' });
      });
      if (!coords.length) return resolve(null);

      var mapDiv = document.createElement("div");
      mapDiv.style.cssText = "width:760px;height:360px;position:absolute;left:-9999px;transform:none;";
      document.body.appendChild(mapDiv);
      var map = L.map(mapDiv, { zoomControl: false, preferCanvas: true });
      var tileLayer = L.tileLayer("https://api.statetty.com/api/tiles/osm/{z}/{x}/{y}.png", { crossOrigin: true }).addTo(map);
      capas.forEach(function (c) { c.addTo(map); });
      map.fitBounds(L.latLngBounds(coords), { padding: [40, 40], maxZoom: 16 });

      var capturado = false;
      var limite = Date.now() + 15000;
      function tilesListos() {
        var imgs = mapDiv.querySelectorAll(".leaflet-tile");
        for (var i = 0; i < imgs.length; i++) {
          if (!imgs[i].complete || !imgs[i].naturalWidth) return false;
        }
        return imgs.length > 0;
      }
      function terminar() {
        if (capturado) return;
        capturado = true;
        setTimeout(function () {
          // Posición de cada etiqueta en píxeles del contenedor, antes de
          // capturar (el iconAnchor es el centro del círculo → el punto del
          // latlng coincide con el centro del marcador).
          etiquetas.forEach(function (e) {
            var p = map.latLngToContainerPoint([e.lat, e.lng]);
            e.x = p.x; e.y = p.y;
          });
          html2canvas(mapDiv, { useCORS: true, backgroundColor: "#fff", removeContainer: true })
            .then(function (canvas) {
              var s = canvas.width / mapDiv.offsetWidth;
              // Canvas nuevo: el contexto del canvas de html2canvas queda con
              // un transform residual (traslada para compensar left:-9999px)
              // y fillText dibujaba fuera del lienzo — círculos sin números.
              var out = document.createElement("canvas");
              out.width = canvas.width; out.height = canvas.height;
              var c2d = out.getContext("2d");
              c2d.drawImage(canvas, 0, 0);
              c2d.textAlign = "center"; c2d.textBaseline = "middle";
              etiquetas.forEach(function (e) {
                c2d.font = "bold " + Math.round(e.fontSize * s) + "px sans-serif";
                c2d.fillStyle = e.fg;
                c2d.fillText(e.txt, e.x * s, e.y * s);
              });
              document.body.removeChild(mapDiv);
              resolve(out.toDataURL("image/png"));
            })
            .catch(function () { document.body.removeChild(mapDiv); resolve(null); });
        }, 300);
      }
      tileLayer.on("tileerror", function (e) {
        setTimeout(function () { try { e.tile.src = e.tile.src; } catch (_) {} }, 800);
      });
      map.once("moveend", function () {
        tileLayer.once("load", function () {
          var iv = setInterval(function () {
            if (tilesListos() || Date.now() > limite) { clearInterval(iv); terminar(); }
          }, 200);
        });
      });
      setTimeout(function () { if (!capturado) terminar(); }, 15000);
    });
  }

  // ------------------------------------------------------------------
  // Helpers de dibujo
  // ------------------------------------------------------------------
  function pieDePagina(doc, data, pagina) {
    var w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight();
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(120);
    var usuario = (window.STT && window.STT.getUsuario) ? window.STT.getUsuario() : null;
    var agente = usuario ? [usuario.nombre || [usuario.first_name, usuario.last_name].filter(Boolean).join(" "), usuario.agencia, usuario.waphone].filter(Boolean).join(" · ") : "";
    doc.text(txt(agente), w - 10, h - 5, { align: "right" });
    doc.text("Statetty · " + (data.meta && data.meta.fecha ? data.meta.fecha.slice(0, 10) : "") + " · pág. " + pagina, 10, h - 5);
    doc.setTextColor(0);
  }

  function tituloSeccion(doc, t, y) {
    doc.setFont("helvetica", "bold"); doc.setFontSize(13);
    doc.text(t, 14, y);
    doc.setDrawColor(23, 186, 239); doc.setLineWidth(0.6);
    doc.line(14, y + 1.5, 196, y + 1.5);
    return y + 7;
  }

  function parrafo(doc, texto, y, alto) {
    if (!texto) return y;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10);
    var lineas = doc.splitTextToSize(txt(texto), 182);
    doc.text(lineas, 14, y);
    return y + lineas.length * 4.6 + (alto || 2);
  }

  function notaLectura(doc, texto, y) {   // una frase de lectura bajo cada gráfico
    doc.setFont("helvetica", "italic"); doc.setFontSize(8.5); doc.setTextColor(90);
    doc.text(txt(texto), 14, y);
    doc.setTextColor(0);
    return y + 5;
  }

  function tabla(doc, head, rows, y) {
    // Celdas de texto pasan por txt(): títulos/zonas scrapeadas traen emojis
    // que jsPDF dibuja como «þ» (ej. «‼️ CASA EN VENTA…»).
    var safe = function (r) { return (r || []).map(function (c) { return typeof c === "string" ? txt(c) : c; }); };
    doc.autoTable({
      startY: y, head: [safe(head)], body: (rows || []).map(safe),
      styles: { fontSize: 8, cellPadding: 1.6 },
      headStyles: { fillColor: [23, 186, 239], textColor: 255 },
      margin: { left: 14, right: 14 }
    });
    return doc.lastAutoTable.finalY + 6;
  }

  function fichaRow(i) {
    // Avisos muertos scrapeados traen títulos basura ("404 Pagina no
    // encontrada"): se sustituyen por el tipo + dirección si la hay.
    var tit = txt(i.titulo || i.nombre || i.direccion || "").trim();
    // Título basura (404 scrapeado o todo-emoji que quedó vacío tras el saneo
    // WinAnsi) se trata como sin datos: dirección, o tipo si tampoco hay.
    if (tit.length < 3 || /404|pagina no encontrada|page not found/i.test(tit)) tit = txt(i.direccion || i.tipoInmueble || "aviso retirado");
    if (i.zonaEquivalente) tit = "≈ " + tit + " (" + txt(i.zonaEquivalente) + ")";
    return [
      tit.slice(0, 60),
      i.tipoInmueble || "-",
      usd(i.precio),
      i.m2c ? num(i.m2c) : (i.m2t ? num(i.m2t) : "-"),
      i.dormitorios != null ? i.dormitorios : "-",
      i.domDias != null ? diasCorto(i.domDias) : (i.tOfertado != null ? i.tOfertado + " m" : "-")
    ];
  }

  /** Verifica que y + h alto quepa en la página; si no, salta de página. */
  function espacio(doc, y, h) {
    if (y + h > 282) { doc.addPage(); return 20; }
    return y;
  }

  // ------------------------------------------------------------------
  // Gráficos vectoriales (sin librerías: rectas y barras jsPDF)
  // ------------------------------------------------------------------

  /** Barras de índices 0-100 de la zona (M8). */
  function barIndices(doc, items, y, altoBarra) {
    altoBarra = altoBarra || 5;
    items.forEach(function (it) {
      if (it.valor == null) return;
      doc.setFont("helvetica", "normal"); doc.setFontSize(9);
      doc.text(it.label, 14, y + 3.6);
      doc.setDrawColor(210); doc.setFillColor(240);
      doc.roundedRect(60, y, 110, altoBarra, 1, 1, "FD");
      var v = Math.max(0, Math.min(100, it.valor));
      doc.setFillColor.apply(doc, it.color || [23, 186, 239]);
      if (v > 0) doc.roundedRect(60, y, 110 * v / 100, altoBarra, 1, 1, "F");
      doc.setFont("helvetica", "bold");
      doc.text(String(Math.round(v)) + (it.pct ? " (pct " + it.pct + ")" : ""), 174, y + 3.6);
      y += altoBarra + 3;
    });
    return y + 2;
  }

  /** Cancha de fútbol (M2): rango de cada método + líneas de valor y expectativa.
   *  Etiquetas a la izquierda (x 14-52) y bandas en x 55-190 para que no se pisen. */
  function futbolField(doc, metodos, valorRef, expectativa, y) {
    var x0 = 55, x1 = 190, top = y, altoM = 11;
    var lo = Infinity, hi = 0;
    metodos.forEach(function (m) {
      if (m.min != null && m.min < lo) lo = m.min;
      if (m.max != null && m.max > hi) hi = m.max;
    });
    if (valorRef) { lo = Math.min(lo, valorRef); hi = Math.max(hi, valorRef); }
    if (expectativa) { lo = Math.min(lo, expectativa); hi = Math.max(hi, expectativa); }
    if (!isFinite(lo) || hi <= lo) return y;
    lo *= 0.92; hi *= 1.08;
    var X = function (v) { return x0 + (x1 - x0) * (v - lo) / (hi - lo); };

    metodos.forEach(function (m, i) {
      var yy = top + i * altoM;
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
      doc.text(m.nombre, 14, yy + 4, { align: "left", maxWidth: 38 });
      if (m.min != null && m.max != null) {
        doc.setFillColor(200, 230, 245); doc.setDrawColor(23, 186, 239);
        doc.roundedRect(X(m.min), yy, Math.max(X(m.max) - X(m.min), 2), 6, 1.5, 1.5, "FD");
        doc.setFontSize(6.5);
        doc.text(usdK(m.min), X(m.min), yy + 9.5, { align: "center" });
        doc.text(usdK(m.max), X(m.max), yy + 9.5, { align: "center" });
        if (m.punto) {
          doc.setFillColor(15, 39, 51);
          doc.circle(X(m.punto), yy + 3, 1.1, "F");
        }
      } else {
        doc.setTextColor(120); doc.text("(sin muestra)", x0 + 4, yy + 4); doc.setTextColor(0);
      }
    });
    var fin = top + metodos.length * altoM + 1;
    if (valorRef) {
      doc.setDrawColor(15, 39, 51); doc.setLineWidth(0.7);
      doc.line(X(valorRef), top - 1, X(valorRef), fin);
      doc.setFontSize(8); doc.setFont("helvetica", "bold");
      doc.text("estimado " + usdK(valorRef), Math.min(X(valorRef) + 1, 160), top - 2);
    }
    if (expectativa) {
      doc.setDrawColor(255, 140, 0); doc.setLineWidth(0.7);
      doc.line(X(expectativa), top - 1, X(expectativa), fin);
      doc.setFontSize(8); doc.setFont("helvetica", "bold");
      doc.setTextColor(200, 110, 0);
      doc.text("expectativa " + usdK(expectativa), Math.min(Math.max(X(expectativa) + 1, 58), 160), fin + 4);
      doc.setTextColor(0);
    }
    return fin + 6;
  }

  /** Percentil del precio pensado dentro de la oferta (M4). */
  function stripExpectativa(doc, c, precio, y) {
    if (c.q1 == null || c.q3 == null || precio == null) return y;
    var lo = Math.min(c.q1 * 0.8, precio * 0.95), hi = Math.max(c.q3 * 1.2, precio * 1.05);
    var X = function (v) { return 20 + 170 * (v - lo) / (hi - lo); };
    doc.setFillColor(230); doc.rect(20, y, 170, 6, "F");
    doc.setFillColor(23, 186, 239); doc.rect(X(c.q1), y, X(c.q3) - X(c.q1), 6, "F");
    if (c.mediana) { doc.setDrawColor(15, 39, 51); doc.setLineWidth(0.8); doc.line(X(c.mediana), y - 1, X(c.mediana), y + 7); }
    doc.setDrawColor(255, 140, 0); doc.setLineWidth(0.8);
    doc.line(X(precio), y - 2, X(precio), y + 8);
    doc.setFontSize(7); doc.setFont("helvetica", "normal");
    doc.text(usdK(c.q1), X(c.q1), y + 11, { align: "center" });
    doc.text(usdK(c.q3), X(c.q3), y + 11, { align: "center" });
    doc.setTextColor(200, 110, 0); doc.setFont("helvetica", "bold");
    doc.text("precio pensado " + usdK(precio) + " (percentil " + (c.posicionPrecioSujetoPct != null ? c.posicionPrecioSujetoPct : "?") + ")",
      Math.min(Math.max(X(precio), 24), 180), y - 3, { align: "center" });
    doc.setTextColor(0);
    return y + 15;
  }

  /** Barras de escenarios de precio (rapido/objetivo/agresivo/cierre). */
  function barrasEscenarios(doc, e, y) {
    var filas = [
      ["Venta rápida", e.rapido, [255, 209, 102]],
      ["Precio objetivo", e.objetivo, [23, 186, 239]],
      ["Posicionamiento alto", e.agresivo, [31, 143, 191]],
      ["Cierre realista estimado", e.precioCierreEst, [46, 158, 79]]
    ].filter(function (f) { return f[1] != null; });
    if (!filas.length) return y;
    var max = Math.max.apply(null, filas.map(function (f) { return f[1]; }));
    // Escala con reserva para la etiqueta: 196 (margen der) - 70 (inicio) -
    // ~18 mm de precio -> la barra más larga no empuja el precio al borde
    // (antes w=130: «Posicionamiento alto» cortaba el «$189K» fuera de página).
    var anchoMax = 108;
    filas.forEach(function (f) {
      doc.setFont("helvetica", "normal"); doc.setFontSize(9);
      doc.text(f[0], 14, y + 4);
      doc.setFillColor.apply(doc, f[2]);
      var w = anchoMax * f[1] / max;
      doc.roundedRect(70, y, w, 5.5, 1, 1, "F");
      doc.setFont("helvetica", "bold");
      doc.text(usdK(f[1]), 72 + w, y + 4);
      y += 8.5;
    });
    return y + 2;
  }

  /** DOM de cada retirado (barras horizontales ordenadas + mediana). */
  function barrasDom(doc, items, mediana, y) {
    var doms = (items || []).map(function (i) { return i.domDias; }).filter(function (d) { return d != null && d > 0; }).sort(function (a, b) { return a - b; });
    if (!doms.length) return y;
    var max = Math.max.apply(null, doms.concat([mediana || 0]));
    doms.forEach(function (d, i) {
      doc.setFillColor(138, 154, 165);
      var w = 150 * d / max;
      doc.rect(50, y, w, 4.5, "F");
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
      doc.text("#" + (i + 1), 14, y + 3.4);
      doc.text(diasCorto(d), 44, y + 3.4, { align: "right" });
      doc.text(String(d), 52 + w, y + 3.4);
      y += 6.2;
    });
    if (mediana != null) {
      var xm = 50 + 150 * mediana / max;
      doc.setDrawColor(255, 140, 0); doc.setLineWidth(0.7);
      doc.line(xm, y - doms.length * 6.2, xm, y);
      doc.setFontSize(7.5); doc.setTextColor(200, 110, 0);
      doc.text("mediana " + diasTexto(mediana), Math.min(xm + 1, 150), y - doms.length * 6.2 + 3);
      doc.setTextColor(0);
    }
    return y + 3;
  }

  /** Galería de fotos: filas de 4 tarjetas foto + precio + m² (+ días). */
  function galeria(doc, items, fotos, y, etiquetaDom) {
    var conFoto = (items || []).filter(function (i) { return i._id && fotos[i._id]; });
    if (!conFoto.length) return y;
    var porFila = 4, w = 44, h = 30, gap = 2.5, capH = 8;
    var rowY = y;
    for (var k = 0; k < conFoto.length; k++) {
      var col = k % porFila;
      if (col === 0) {
        if (k > 0) rowY += h + capH;
        rowY = espacio(doc, rowY, h + capH + 2);          // fila nueva: asegurar alto
      }
      var it = conFoto[k];
      var x = 14 + col * (w + gap);
      try { doc.addImage(fotos[it._id], "JPEG", x, rowY, w, h); } catch (_) { continue; }
      doc.setFont("helvetica", "normal"); doc.setFontSize(6.5);
      var cap = usdK(it.precio) + " · " + ((it.m2c || it.m2t) ? num(it.m2c || it.m2t) + "m²" : "-")
        + (etiquetaDom && it.domDias != null ? " · " + diasCorto(it.domDias) : "");
      doc.text(cap, x + w / 2, rowY + h + 3, { align: "center" });
    }
    return rowY + h + capH;
  }

  // ------------------------------------------------------------------
  // Armar el informe
  // ------------------------------------------------------------------
  async function imprimir(data) {
    if (!data || !data.ok) { alert("No hay datos de ACM para imprimir."); return; }
    try {
      if (typeof showLoader === "function") showLoader();
      etapa("cargar jsPDF");
      await loadScript(JSPDF_URL);
      etapa("cargar autotable");
      await loadScript(AUTOTABLE_URL);
      etapa("cargar html2canvas");
      await loadScript(H2C_URL);
      etapa("cargar leaflet");
      await loadLeaflet().catch(function (e) { console.log("[Statetty] [warn] acmPdf leaflet no cargó:", e && e.message); });
      var jsPDF = window.jspdf && window.jspdf.jsPDF;
      if (!jsPDF) throw new Error("window.jspdf.jsPDF indefinido tras cargar el script");
      etapa("crear documento");
      var doc = new jsPDF("p", "mm", "a4");
      var s = data.sujeto || {}, z = data.zona || {}, e = data.estimacion || {},
        c = data.competencia || {}, h = data.historial || {}, ing = data.ingreso || {},
        t = data.textos || {}, ti = data.tierra || {}, zc = data.zonasComparables || [];

      var fecha = (data.meta && data.meta.fecha ? data.meta.fecha.slice(0, 10) : "");
      etapa("pagina 1: veredicto + ficha sujeto");

      // ===== Página 1: veredicto (M1) =====
      doc.setFont("helvetica", "bold"); doc.setFontSize(19);
      doc.text("Análisis Comparativo de Mercado", 14, 20);
      doc.setFontSize(10); doc.setFont("helvetica", "normal");
      doc.text("Informe para el propietario · Statetty · " + fecha, 14, 27);

      // Tarjeta de veredicto
      doc.setFillColor(15, 39, 51);
      doc.roundedRect(14, 33, 182, 30, 2, 2, "F");
      doc.setTextColor(255);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9);
      doc.text("Precio de lista recomendado", 20, 41);
      doc.setFont("helvetica", "bold"); doc.setFontSize(20);
      doc.text(usd(e.objetivo || e.valor), 20, 52);
      doc.setFontSize(9); doc.setFont("helvetica", "normal");
      var detalles = [
        "Rango sano: " + (c.q1 ? usdK(c.q1) + " – " + usdK(c.q3) : "—"),
        "Cierre esperado: " + usd(e.precioCierreEst),
        "Tiempo esperado: ~" + diasTexto(h.domMedianaDias),
        "Confianza: " + (e.confianza || "—")
      ];
      doc.text(detalles.slice(0, 2).join("   ·   "), 100, 46, { align: "left" });
      doc.text(detalles.slice(2).join("   ·   "), 100, 54, { align: "left" });
      doc.setTextColor(0);

      var y = 70;
      // Sujeto
      var filasSujeto = [
        ["Tipo / operación", (s.tipo || "inmueble") + " · " + (s.operacion || "—") + (s.operacionInferida ? " (inferida del precio)" : "")],
        ["Ubicación", (s.lat != null ? s.lat.toFixed(5) + ", " + s.lng.toFixed(5) : "—") + (z.nombre ? " — " + z.nombre : "")],
        ["m² construcción / terreno", (s.m2c != null ? num(s.m2c) : "—") + " / " + (s.m2t != null ? num(s.m2t) : "—")],
        ["Dormitorios / baños", (s.dormitorios != null ? s.dormitorios : "—") + " / " + (s.banos != null ? s.banos : "—")]
      ];
      if (s.precioSupuesto != null) {
        filasSujeto.push(["Precio pensado", usd(s.precioSupuesto) + (s.rango ? " (rango " + usd(s.rango[0]) + " – " + usd(s.rango[1]) + ")" : "")]);
      }
      y = tabla(doc, ["Inmueble evaluado", ""], filasSujeto, y);
      y = parrafo(doc, t.resumen, y);

      // Minimapa (M5): solo comparables locales — los de zonas equivalentes
      // (zonasFallback) se dibujan en un segundo mapa en la página de
      // competencia para que este conserve la escala del barrio.
      etapa("minimapa (M5)");
      var mapaData = null;
      var itemsLoc = (c.items || []).filter(function (i) { return !i.zonaEquivalente; });
      if (window.L && (itemsLoc.length || h.items && h.items.length)) {
        mapaData = await generarMapaAcm(s, itemsLoc.slice(0, 8), (h.items || []).slice(0, 10));
        console.log("[Statetty] [info] acmPdf minimapa:", mapaData ? "ok" : "sin imagen");
      }
      if (mapaData) {
        y = espacio(doc, y, 96);
        doc.addImage(mapaData, "PNG", 14, y, 182, 86);
        y = notaLectura(doc, "S = su inmueble · números azules = competencia activa · puntos grises = retirados del mercado (24 meses).", y + 91);
      }

      // ===== Página 2: mercado del segmento (M6) + barrio (M8) =====
      etapa("pagina 2: mercado + barrio");
      doc.addPage(); y = tituloSeccion(doc, "El mercado de su segmento", 20);

      // Meses de inventario (M6): activos / absorción presumida, con rango
      var moi = null;
      if (h.absorcionMes != null && h.absorcionMes > 0 && c.n != null) {
        moi = Math.round((c.n / h.absorcionMes) * 10) / 10;
        var etiquetaMoi = moi < 4 ? "mercado de vendedor" : moi <= 6 ? "mercado equilibrado" : "mercado de comprador";
        y = tabla(doc, ["Indicador de mercado", "Valor"], [
          ["Meses de inventario (oferta ÷ absorción)", "~" + moi + " meses — " + etiquetaMoi],
          ["Oferta activa comparable", num(c.n) + " inmuebles" + (c.radioUsadoKm ? " en " + c.radioUsadoKm + " km" : "")],
          ["Retirados (24 meses) / absorción", num(h.n) + " / ~" + h.absorcionMes + " por mes"],
          ["Mediana de la oferta", usd(c.mediana)],
          ["Demanda en Statetty", z.mercado && z.mercado.demandScore != null
            ? (z.mercado.demandScore > 0 ? "score " + z.mercado.demandScore + "/100 (actividad dentro de la plataforma)" : "sin demanda registrada")
            : "—"],
          ["Tendencia 90 días (celda)", z.mercado && z.mercado.tendencia90dPct != null ? (z.mercado.tendencia90dPct > 0 ? "+" : "") + z.mercado.tendencia90dPct + " %" : "—"]
        ], y);
      }
      y = parrafo(doc, t.competencia, y);

      // Índices del barrio en percentiles (M8)
      y = espacio(doc, y, 55);
      y = tituloSeccion(doc, "El barrio, frente al resto de la ciudad", y + 2);
      var indices = [];
      // Ruido 0 / movilidad 0 no son un "0 medido": el modelo deriva ambos de
      // las líneas de micro y sin líneas el nivel real es desconocido (se
      // estima bajo). No se dibuja la barra ni entra a fortalezas/objeciones.
      var sinDato = [];
      if (z.ruido && z.ruido.index != null) {
        if (z.ruido.index > 0) indices.push({ label: "Ruido (alto = peor)", valor: z.ruido.index, pct: z.ruido.pctCiudad, color: [214, 69, 69] });
        else sinDato.push("ruido");
      }
      if (z.micros && z.micros.mobilityScore != null) {
        if (z.micros.mobilityScore > 0) indices.push({ label: "Movilidad (micros)", valor: z.micros.mobilityScore, color: [23, 186, 239] });
        // Score 0 con líneas <150 m sí es dato de transporte (se mencionan en
        // el texto): no es «sin medición», solo índice agregado bajo.
        else if (!z.micros.lineas150m) sinDato.push("movilidad");
      }
      if (z.verde && z.verde.greenIndex != null) indices.push({ label: "Índice verde", valor: z.verde.greenIndex, pct: z.verde.pctCiudad, color: [46, 158, 79] });
      if (z.nse && z.nse.nse != null) indices.push({ label: "Nivel socioeconómico", valor: z.nse.nse, color: [255, 209, 102] });
      if (z.clima && z.clima.score != null) indices.push({ label: "Confort climático", valor: z.clima.score, color: [150, 120, 200] });
      if (indices.length) {
        var yAntes = y;
        y = barIndices(doc, indices, y);
        // Fortalezas y objeciones automáticas (M8)
        var fortalezas = indices.filter(function (i) { return i.pct != null ? i.pct >= 75 : i.valor >= 75; });
        var objeciones = indices.filter(function (i) { return i.pct != null ? i.pct <= 25 : i.valor <= 25; });
        if (fortalezas.length) y = notaLectura(doc, "Fortalezas para el aviso: " + fortalezas.map(function (i) { return i.label.toLowerCase(); }).join(", ") + ".", y);
        if (objeciones.length) y = notaLectura(doc, "Objeciones previsibles: " + objeciones.map(function (i) { return i.label.toLowerCase(); }).join(", ") + " — preparar respuesta.", y);
      }
      if (sinDato.length) y = notaLectura(doc, "Sin datos de " + sinDato.join(" ni ") + " en esta zona: se estima nivel bajo, verificar en la visita.", y);
      var filasZona = [];
      if (z.anillo != null) filasZona.push(["Anillo / distancia al centro", "Anillo " + z.anillo + " · " + (z.distanciaCentroKm || "—") + " km"]);
      if (z.micros && z.micros.puntaMasCercanaM != null) filasZona.push(["Punta de ruta más cercana", z.micros.puntaMasCercanaM + " m"]);
      if (ti.usdM2) filasZona.push(["Valor de la tierra", usd(ti.usdM2) + "/m² (" + (ti.activosN + ti.inactivosN) + " lotes)"]);
      (z.referencias || []).slice(0, 3).forEach(function (r) { filasZona.push(["Referencia", r.nombre + " · " + r.distM + " m"]); });
      if (filasZona.length) y = tabla(doc, ["Dato", "Valor"], filasZona, y);
      y = parrafo(doc, t.zona, y);

      // ===== Página 3: valor (M2/M4) + estrategia =====
      etapa("pagina 3: metodos + escenarios");
      doc.addPage(); y = tituloSeccion(doc, "Cuánto vale: los métodos", 20);

      // Cancha de fútbol (M2) con los métodos disponibles
      var metodos = [];
      if (c.q1 != null && c.q3 != null) metodos.push({ nombre: "Comparables locales", min: c.q1, max: c.q3, punto: c.mediana });
      if (e.componentes && e.componentes.terreno != null && e.componentes.construccion != null) {
        metodos.push({ nombre: "Tierra + construcción", min: Math.round((e.componentes.terreno + e.componentes.construccion) * 0.9), max: Math.round((e.componentes.terreno + e.componentes.construccion) * 1.1), punto: e.componentes.terreno + e.componentes.construccion });
      }
      if (z.mercado && z.mercado.pm2Mediana && s.m2c) {
        var vCel = z.mercado.pm2Mediana * s.m2c;
        metodos.push({ nombre: "USD/m² de la celda", min: Math.round(vCel * 0.85), max: Math.round(vCel * 1.15), punto: Math.round(vCel) });
      }
      if (z.nse && z.nse.pm2VentaMz && s.m2t) {
        var vMz = z.nse.pm2VentaMz * s.m2t;
        metodos.push({ nombre: "Tierra (manzano censo)", min: Math.round(vMz * 0.8), max: Math.round(vMz * 1.2), punto: Math.round(vMz) });
      }
      if (ing.alquilerIdeal && ing.capRateZona) {
        var vCap = ing.alquilerIdeal * 12 / (ing.capRateZona / 100);
        metodos.push({ nombre: "Capitalización (alquiler)", min: Math.round(vCap * 0.85), max: Math.round(vCap * 1.15), punto: Math.round(vCap) });
      }
      if (metodos.length) {
        y = futbolField(doc, metodos, e.valor, s.precioSupuesto, y);
        y = notaLectura(doc, "Cada banda es un método independiente; donde convergen, ahí está el valor." + (s.precioSupuesto != null ? " La línea naranja es el precio pensado." : ""), y);
      }

      // Expectativa vs mercado (M4)
      if (s.precioSupuesto != null && c.q1 != null) {
        y = espacio(doc, y, 40);
        y = tituloSeccion(doc, "El precio pensado frente a la oferta", y + 2);
        y = stripExpectativa(doc, c, s.precioSupuesto, y);
        var brecha = c.mediana ? Math.round((s.precioSupuesto - c.mediana) / c.mediana * 100) : null;
        y = notaLectura(doc, brecha != null
          ? "El precio pensado está " + (brecha > 0 ? brecha + " % por encima" : Math.abs(brecha) + " % por debajo") + " de la mediana de la competencia."
          : "La banda azul marca la mitad central de la oferta (cuartiles).", y);
      }

      // Escenarios
      y = espacio(doc, y, 45);
      y = tituloSeccion(doc, "Escenarios de precio", y + 2);
      y = barrasEscenarios(doc, e, y);
      y = parrafo(doc, t.estrategia, y);

      // Neto en mano (M11 simplificado, parámetros declarados)
      if (e.precioCierreEst) {
        var comision = 0.04, transf = 0.03;   // parámetros declarados, el asesor los confirma
        var neto = Math.round(e.precioCierreEst * (1 - comision - transf));
        y = espacio(doc, y, 20);
        y = tabla(doc, ["Precio neto estimado en mano", ""], [
          ["Cierre estimado - comisión inmobiliaria 4 % - gastos de transferencia 3 %", usd(neto)],
          ["Nota", "Porcentajes de referencia editables; el asesor confirma tasas y costos reales."]
        ], y);
      }

      // ===== Página 4: competencia =====
      etapa("pagina 4: competencia + fotos");
      doc.addPage(); y = tituloSeccion(doc, "Competencia activa (los rivales)", 20);
      if (c.items && c.items.length) {
        y = tabla(doc, ["Inmueble", "Tipo", "Precio", "m²", "Dorm", "Ofertado"],
          c.items.map(fichaRow), y);
        var fotosAct = await fotosDe(c.items, 8);
        if (Object.keys(fotosAct).length) {
          y = espacio(doc, y, 44);
          y = galeria(doc, c.items.slice(0, 8), fotosAct, y, false);
          y = notaLectura(doc, "Fotos de los avisos comparables — referencia visual de qué ofrece la competencia.", y);
        }
      }
      y = parrafo(doc, t.competencia, y);

      // Comparables de zonas equivalentes (fallback por NSE/tierra): mapa
      // propio con zoom amplio — el minimapa de la portada solo muestra la
      // zona del sujeto a buena escala (regla del dueño 2026-11-30).
      var itemsEq = c.itemsEquivalentes || [];
      if (itemsEq.length && window.L) {
        var mapaEq = await generarMapaAcm(s, itemsEq.slice(0, 8), null, { colorAct: '#f4a261' });
        if (mapaEq) {
          y = espacio(doc, y, 100);
          y = tituloSeccion(doc, "Comparables de zonas equivalentes", y + 2);
          doc.addImage(mapaEq, "PNG", 14, y, 182, 86);
          y += 91;
          if (c.zonasFallback && c.zonasFallback.length) {
            y = tabla(doc, ["Zona equivalente", "Distancia", "Comparables"],
              c.zonasFallback.map(function (z2) {
                return [txt(z2.nombre), z2.distKm != null ? z2.distKm + " km" : "—", z2.n != null ? z2.n : "—"];
              }), y);
          }
          y = notaLectura(doc, "Números naranjas = inmuebles de zonas con el mismo nivel socioeconómico y valor de tierra (se usaron porque había menos de 4 comparables cerca del inmueble evaluado).", y);
        }
      }

      // ===== Página 5: historial =====
      etapa("pagina 5: historial + DOM");
      doc.addPage();
      y = tituloSeccion(doc, "Lo que salió del mercado (" + (h.ventanaMeses || 24) + " meses)", 20);
      y = barrasDom(doc, h.items, h.domMedianaDias, y + 2);
      y = notaLectura(doc, "Cada barra es un inmueble comparable retirado: tiempo desde su publicación hasta su retiro (venta o alquiler presumido).", y);
      if (h.items && h.items.length) {
        y = espacio(doc, y, 50);
        y = tabla(doc, ["Inmueble", "Tipo", "Precio", "m²", "Dorm", "Días hasta retiro"],
          h.items.map(fichaRow), y);
        var fotosHist = await fotosDe(h.items, 8);
        if (Object.keys(fotosHist).length) {
          y = espacio(doc, y, 44);
          y = galeria(doc, h.items.slice(0, 8), fotosHist, y, true);
        }
      }
      y = parrafo(doc, t.historial, y);
      y = parrafo(doc, t.notaDesactivacion, y);

      // ===== Página 6: opciones + zonas + plan =====
      etapa("pagina 6: ingreso + checklist + metodologia");
      doc.addPage(); y = tituloSeccion(doc, "Vender, alquilar o poner a trabajar", 20);
      var filasIng = [];
      if (ing.alquilerIdeal) filasIng.push(["Alquiler ideal", usd(ing.alquilerIdeal) + "/mes" + (ing.alquilerRango ? " (rango " + usd(ing.alquilerRango[0]) + "–" + usd(ing.alquilerRango[1]) + ")" : "")]);
      if (ing.capRateZona != null) filasIng.push(["Cap rate de la zona", "~" + ing.capRateZona + " % anual"]);
      if (ing.ingresoComercialMes) filasIng.push(["Uso comercial", "~" + usd(ing.ingresoComercialMes) + "/mes (USD " + ing.comercialPm2 + "/m²)" + (ing.yieldComercial ? " · yield " + ing.yieldComercial + " %" : "")]);
      if (filasIng.length) y = tabla(doc, ["Concepto", "Valor"], filasIng, y);
      y = parrafo(doc, t.ingreso, y);

      if (zc.length) {
        y = espacio(doc, y, 40);
        y = tituloSeccion(doc, "Qué compra el mismo presupuesto en otras zonas", y + 2);
        y = tabla(doc, ["Zona", "Precio mediano", "USD/m²", "Dif. %", "Dist."],
          zc.map(function (x) {
            return [x.zona || x.cellId, usd(x.medianPrice), x.pm2Mediano ? usd(x.pm2Mediano) : "—",
              x.diferenciaPct != null ? (x.diferenciaPct > 0 ? "+" : "") + x.diferenciaPct + " %" : "—",
              x.distKm != null ? x.distKm + " km" : "—"];
          }), y);
        y = parrafo(doc, t.comparativa, y);
      }

      // Checklist de visita (M16)
      y = espacio(doc, y, 42);
      y = tituloSeccion(doc, "Para afinar el número en la visita", y + 2);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9);
      ["Estado real: excelente / bueno / regular / a refaccionar",
       "m² exactos construidos y de terreno (papeles)",
       "Año de construcción y última refacción",
       "Ruido real de la calle a hora pico",
       "Documentación en regla y deuda pendiente",
       "Piso, vista y orientación (si aplica)"].forEach(function (item) {
        doc.text("[ ]  " + item, 18, y); y += 5.2;
      });
      y = notaLectura(doc, "Cada ítem confirmado sube la confianza del estimado: lo que el algoritmo no ve, lo aporta la visita.", y + 2);

      // Anexo metodológico (M20)
      y = espacio(doc, y, 45);
      y = tituloSeccion(doc, "Metodología y límites", y + 4);
      y = parrafo(doc, t.metodologia, y);
      var cortes = "Datos al " + fecha + " · comparables n=" + (c.n || 0) + " · retirados n=" + (h.n || 0)
        + " · lotes de tierra n=" + ((ti.activosN || 0) + (ti.inactivosN || 0)) + ". Vigencia sugerida del informe: " + diasTexto(30) + ".";
      y = notaLectura(doc, cortes, y);
      if (data.limitaciones && data.limitaciones.length) {
        doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(90);
        data.limitaciones.forEach(function (l) {
          var ls = doc.splitTextToSize("• " + txt(l), 182);
          y = espacio(doc, y, ls.length * 4 + 2);
          doc.text(ls, 14, y); y += ls.length * 4 + 1;
        });
        doc.setTextColor(0);
      }

      var total = doc.internal.getNumberOfPages();
      for (var p = 1; p <= total; p++) { doc.setPage(p); pieDePagina(doc, data, p); }

      var nombre = "ACM_" + (s.tipo || "inmueble") + "_" + fecha + ".pdf";
      etapa("guardar pdf");
      doc.save(nombre.replace(/[^\w.-]+/g, "_"));
    } catch (err) {
      var resumen = {};
      try {
        var d = data || {};
        resumen = {
          ok: d.ok, etapa: _etapa,
          sujetoKeys: Object.keys(d.sujeto || {}),
          compItems: (d.competencia && d.competencia.items || []).length,
          histItems: (d.historial && d.historial.items || []).length,
          textosKeys: Object.keys(d.textos || {}),
          tieneL: !!window.L, tieneJsPDF: !!(window.jspdf && window.jspdf.jsPDF),
          tieneAutotable: !!(window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable),
          tieneH2C: typeof html2canvas !== "undefined"
        };
      } catch (_) { /* resumen falló, va igual */ }
      console.log("[Statetty] [error] STT_ACM_PDF.imprimir etapa=" + _etapa + ":", err);
      if (err && err.stack) console.log("[Statetty] [error] stack:", err.stack);
      console.log("[Statetty] [error] resumen datos:", resumen);
      alert("No se pudo generar el PDF del ACM.\nEtapa: " + _etapa + "\n" + (err && err.message ? err.message : err));
    } finally {
      if (typeof hideLoader === "function") hideLoader();
    }
  }

  window.STT_ACM_PDF = { imprimir: imprimir };
})();
