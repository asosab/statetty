// ---------------------------------------------
// mapaAgente.js — render enriquecido + toolbox internals del modo agente
// del mapa unificado. Extraído del viejo mapa.js de /maps/find:
// renderMap (pines de marca, popup rico, círculo+cruz), selección de
// inmuebles, estadísticas, generación PDF/TSV, avisos modales.
// Requiere cargados antes: mapaShared.js, datos.js, acm.js, inmueblesPdf.js.
// ---------------------------------------------

// Iconos
var resultIcon = new L.Icon({
  iconUrl: '/assets/images/pointers/pointer_found.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [40, 60], iconAnchor: [20, 60], popupAnchor: [1, -54], shadowSize: [60, 60]
});

var checkOverlayIcon = L.divIcon({
  className: 'check-overlay',
  html: '✔️',
  iconSize: [30, 30],
  iconAnchor: [1, 60] // ✔️ sobre la mitad superior del marker
});

// Capa "nuevo": borde verde transparente sobre el pointer_<inmobiliaria>.png
// cuando el inmueble tiene una antigüedad de una semana o menos.
var nuevoOverlayIcon = new L.Icon({
  iconUrl: '/assets/images/pointers/pointer_nuevo.png',
  iconSize: [40, 60], iconAnchor: [20, 60], popupAnchor: [1, -54]
});

/** --------------------------------------------------------------------------------------- calcularBoundsDesdeLocations
 * Calcula bounds y centro óptimo a partir de locations visibles
 */
function calcularBoundsDesdeLocations(locs){ try {
  if(!Array.isArray(locs)||!locs.length)return null;
  let group=new L.featureGroup(locs.map(l=>L.marker([l.lat,l.lng])));
  let bounds=group.getBounds(),center=bounds.getCenter();
  return {bounds,center};
} catch (e) {console.log('calcularBoundsDesdeLocations error',e);} }

/** ----------------------------------------------------------------------------------------------- dispersarCoordenadas
 * Detecta grupos de coordenadas "solapadas" (misma coordenada exacta o a
 * menos de 10 metros) y redistribuye en círculo a `metrosD` metros alrededor
 * del ancla, para que cada puntero tenga su propio espacio clickeable.
 * La detección es transitiva (A~B, B~C => mismo grupo).
 * Muta `lat`/`lng` de los objetos dispersados; no crea copias ni reordena.
 */
function dispersarCoordenadas(metrosD = 20, locs = locations) { try {
  const UMBRAL_SOLAPE_M = 10; // metros: por debajo se considera "misma posición"
  if (!Array.isArray(locs) || locs.length < 2) return locs;

  const n = locs.length;
  const padre = Array.from({ length: n }, (_, i) => i);
  function encontrar(x) {
    while (padre[x] !== x) { padre[x] = padre[padre[x]]; x = padre[x]; }
    return x;
  }
  function unir(a, b) {
    const ra = encontrar(a), rb = encontrar(b);
    if (ra !== rb) padre[ra] = rb;
  }

  function distMetros(a, b) {
    if (!a || !b || typeof a.lat !== 'number' || typeof a.lng !== 'number' ||
        typeof b.lat !== 'number' || typeof b.lng !== 'number' ||
        isNaN(a.lat) || isNaN(a.lng) || isNaN(b.lat) || isNaN(b.lng)) return Infinity;
    return calculateDH(a.lat, a.lng, b.lat, b.lng) * 1000;
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (distMetros(locs[i], locs[j]) < UMBRAL_SOLAPE_M) unir(i, j);
    }
  }

  const grupos = new Map();
  for (let i = 0; i < n; i++) {
    const raiz = encontrar(i);
    if (!grupos.has(raiz)) grupos.set(raiz, []);
    grupos.get(raiz).push(i);
  }

  const METROS_POR_GRADO_LAT = 111320;
  function metrosADegLat(m) { return m / METROS_POR_GRADO_LAT; }
  function metrosADegLng(m, latRef) {
    const metrosPorGradoLng = METROS_POR_GRADO_LAT * Math.cos(latRef * Math.PI / 180);
    if (Math.abs(metrosPorGradoLng) < 1e-6) return 0;
    return m / metrosPorGradoLng;
  }

  let gruposConSolape = 0, totalDispersados = 0;

  grupos.forEach((indices) => {
    if (indices.length < 2) return;
    gruposConSolape++;
    const ancla = locs[indices[0]];
    const resto = indices.slice(1);
    resto.forEach((idx, k) => {
      const angulo = (2 * Math.PI * k) / resto.length;
      const dLat = metrosADegLat(metrosD) * Math.cos(angulo);
      const dLng = metrosADegLng(metrosD, ancla.lat) * Math.sin(angulo);
      locs[idx].lat = ancla.lat + dLat;
      locs[idx].lng = ancla.lng + dLng;
      totalDispersados++;
    });
  });

  if (gruposConSolape > 0) {
    console.log(`dispersarCoordenadas: ${gruposConSolape} grupo(s) con coordenadas solapadas, ${totalDispersados} inmueble(s) dispersado(s) a ${metrosD}m`);
  }

  return locs;
} catch (e) { console.log('dispersarCoordenadas error', e); return locs; } }

// -------------------------------
// Persistencia en localStorage
// -------------------------------
function guardarSeleccionados() {
  const MAX_SEL = 200;
  let ids = seleccionados.map(s => s.uid);

  if (ids.length > MAX_SEL) {
    ids = ids.slice(-MAX_SEL);
  }

  try {
    localStorage.setItem("inmueblesSeleccionados", JSON.stringify(ids));
    console.log(`✅ Guardados ${ids.length} seleccionados en localStorage`);
  } catch (e) {
    if (e.name === "QuotaExceededError" || e.code === 22) {
      console.warn("⚠️ localStorage lleno, usando backup en memoria");
      window.__backupLocalStorage = window.__backupLocalStorage || {};
      window.__backupLocalStorage["inmueblesSeleccionados"] = JSON.stringify(ids);
    } else {
      console.error("Error inesperado al guardar seleccionados", e);
    }
  }
}

function cargarSeleccionados() {
  window.__backupLocalStorage = window.__backupLocalStorage || {};

  let data = localStorage.getItem("inmueblesSeleccionados");

  if (!data && window.__backupLocalStorage["inmueblesSeleccionados"]) {
    console.warn("⚠️ Recuperando desde backup en memoria");
    data = window.__backupLocalStorage["inmueblesSeleccionados"];
  }

  try {
    return JSON.parse(data || "[]");
  } catch (e) {
    return [];
  }
}

function guardarMapa() {
  if (map) {
    const center = map.getCenter();
    const zoom = map.getZoom();
    localStorage.setItem("mapCenter", JSON.stringify([center.lat, center.lng]));
    localStorage.setItem("mapZoom", zoom);
  }
}

function cargarMapa() {
  try {
    const center = JSON.parse(localStorage.getItem("mapCenter"));
    const zoom = parseInt(localStorage.getItem("mapZoom"));
    if (Array.isArray(center) && !isNaN(zoom)) {
      return { center, zoom };
    }
  } catch (e) {}
  return null;
}

/**
 * Lista de inmuebles visibles para búsquedas, selección masiva y generación de
 * PDFs. Sin filtro de agencias: se usa todo lo que manda el servidor.
 */
function getVisibleLocations() {
  return locations;
}

/**
 * Actualiza las estadísticas visuales y asegura que los botones de acción
 * existan y estén inicializados.
 */
function actualizarEstadisticas(lista) {
  if (!lista || lista.length === 0) {
    $('#total-inmuebles').text(0);
    $('#precio-promedio').text("0,00");
    $('#mas-barato').text("-");
    $('#mas-caro').text("-");
    ensureStatsActions();
    updateButtonsState();
    return;
  }

  let promedio = calcularPromedio(lista, 'precio');
  let masBarato = lista.reduce((min, loc) => (loc.precio && loc.precio < min.precio ? loc : min), lista[0]);
  let masCaro = lista.reduce((max, loc) => (loc.precio && loc.precio > max.precio ? loc : max), lista[0]);
  $('#total-inmuebles').text(lista.length);
  $('#precio-promedio').text(formatNumber(promedio));
  $('#mas-barato').text(`${masBarato.Titulo}`);
  $('#mas-caro').text(`${masCaro.Titulo}`);

  ensureStatsActions();
  updateButtonsState();
}

/**
 * Asegura que exista #stats-actions y enlaza los handlers una sola vez.
 */
function ensureStatsActions() {
  if ($('#stats-actions').length === 0) {
    $('#stats-container').append(`
      <div id="stats-actions" style="margin-top:8px;">
        <button id="btn-add-sel" data-tippy-content="Agrega a la selección los inmuebles que coinciden con el texto buscado y están visibles en el mapa.">Agregar a selección</button>
        <button id="btn-remove-sel" data-tippy-content="Quita de la selección los inmuebles que coinciden con el texto buscado y están visibles en el mapa.">Quitar de selección</button>
        <button id="btn-keep-only" data-tippy-content="Deja en la selección solo los inmuebles que coinciden con la búsqueda actual; el resto se quita.">Mantener estos</button>
        <br>
        <button id="btn-add-all" data-tippy-content="Agrega a la selección todos los inmuebles actualmente visibles en el mapa, sin importar el texto buscado.">Agregar todos</button>
        <button id="btn-remove-all" data-tippy-content="Quita todos los inmuebles de la selección actual (vacía la lista de seleccionados).">Quitar todos</button>
        <button id="btn-add-all-except" title="Agregar todos menos los filtrados">➕ Otros</button>
      </div>
    `);
    // Estos botones se crean dinámicamente después de la inicialización
    // general de tooltips del toolbox, así que hay que engancharles Tippy acá.
    initPopupTooltips(document.getElementById('stats-actions'));
  }

  if (window.statsButtonsInit) return;
  window.statsButtonsInit = true;

  // --- handlers (usar .off para evitar duplicados si se vuelve a llamar) ---
  $('#btn-add-all').off('click').on('click', function () {
    const visibles = getVisibleLocations();
    visibles.forEach(a => {
      if (!seleccionados.some(s => s.uid === a.uid)) {
        seleccionados.push(a);
        let overlay = L.marker([a.lat, a.lng], { icon: checkOverlayIcon, interactive: false }).addTo(map);
        let obj = markers.find(m => m.dato.uid === a.uid);
        if (obj) obj.overlay = overlay;
        _pintarBtnsSel();
      }
    });
    guardarSeleccionados();
    actualizarToolbox();
    updateButtonsState();
  });

  $('#btn-remove-all').off('click').on('click', function () {
    seleccionados.slice().forEach(s => {
      const obj = markers.find(m => m.dato.uid === s.uid);
      if (obj && obj.overlay) { map.removeLayer(obj.overlay); obj.overlay = null; }
      _pintarBtnsSel();
    });
    seleccionados = [];
    guardarSeleccionados();
    actualizarToolbox();
    updateButtonsState();
  });

  $('#btn-add-sel').off('click').on('click', function () {
    const visiblesUID = new Set(getVisibleLocations().map(x => x.uid));
    (ultimosFiltrados || []).forEach(a => {
      if (!visiblesUID.has(a.uid)) return;
      if (!seleccionados.some(s => s.uid === a.uid)) {
        seleccionados.push(a);
        let overlay = L.marker([a.lat, a.lng], { icon: checkOverlayIcon, interactive: false }).addTo(map);
        let obj = markers.find(m => m.dato.uid === a.uid);
        if (obj) obj.overlay = overlay;
        _pintarBtnsSel();
      }
    });
    guardarSeleccionados();
    actualizarToolbox();
    updateButtonsState();
  });

  $('#btn-remove-sel').off('click').on('click', function () {
    const visiblesUID = new Set(getVisibleLocations().map(x => x.uid));
    (ultimosFiltrados || []).forEach(a => {
      if (!visiblesUID.has(a.uid)) return;
      seleccionados = seleccionados.filter(s => s.uid !== a.uid);
      let obj = markers.find(m => m.dato.uid === a.uid);
      if (obj && obj.overlay) { map.removeLayer(obj.overlay); obj.overlay = null; }
      _pintarBtnsSel();
    });
    guardarSeleccionados();
    actualizarToolbox();
    updateButtonsState();
  });

  $('#btn-keep-only').off('click').on('click', function () {
    const keepUIDs = new Set((ultimosFiltrados || []).map(a => a.uid));
    if (keepUIDs.size === 0) return;

    seleccionados.slice().forEach(s => {
      if (!keepUIDs.has(s.uid)) {
        seleccionados = seleccionados.filter(x => x.uid !== s.uid);
        const obj = markers.find(m => m.dato.uid === s.uid);
        if (obj && obj.overlay) { map.removeLayer(obj.overlay); obj.overlay = null; }
        _pintarBtnsSel();
      }
    });

    guardarSeleccionados();
    actualizarToolbox();
    updateButtonsState();
  });

  $('#btn-add-all-except').off('click').on('click', function () {
    const excludeUIDs = new Set((ultimosFiltrados || []).map(a => a.uid));
    const visibles = getVisibleLocations();
    visibles.forEach(a => {
      if (excludeUIDs.has(a.uid)) return;
      if (!seleccionados.some(s => s.uid === a.uid)) {
        seleccionados.push(a);
        let overlay = L.marker([a.lat, a.lng], { icon: checkOverlayIcon, interactive: false }).addTo(map);
        let obj = markers.find(m => m.dato.uid === a.uid);
        if (obj) obj.overlay = overlay;
        _pintarBtnsSel();
      }
    });
    guardarSeleccionados();
    actualizarToolbox();
    updateButtonsState();
  });
}

/** ---------------------------------------------------------------------------------------- ensureRenderColumnSelector
* Garantiza disponibilidad de renderColumnSelector cargando el script si es necesario
*/
function ensureRenderColumnSelector(){ try {
  if(typeof renderColumnSelector==="function"){renderColumnSelector();return;}
  let s=document.querySelector('script[src*="inmueblesPdf.js"]');
  if(!s){
    s=document.createElement("script");
    s.src="/assets/js/inmueblesPdf.js";
    s.onload=function(){if(typeof renderColumnSelector==="function"){renderColumnSelector();}};
    s.onerror=function(){console.log("Error cargando inmueblesPdf.js");};
    document.head.appendChild(s);
  }
} catch (e) {console.log('ensureRenderColumnSelector error',e);} }

/**
 * Actualiza enabled/disabled de los botones según el estado actual.
 */
function updateButtonsState() {
  const $addSel = $('#btn-add-sel'), $removeSel = $('#btn-remove-sel'),
        $keepOnly = $('#btn-keep-only'), $addAll = $('#btn-add-all'),
        $removeAll = $('#btn-remove-all'), $addAllExcept = $('#btn-add-all-except');

  if ($addSel.length === 0) return;

  const selCount = seleccionados.length;
  const filtCount = (ultimosFiltrados || []).length;
  const totalCount = getVisibleLocations().length;

  [$addSel,$removeSel,$keepOnly,$addAll,$removeAll,$addAllExcept].forEach($b => { if ($b.length) $b.prop('disabled', true); });

  if (filtCount > 0) {
    if ($addSel.length) $addSel.prop('disabled', false);
    if ($removeSel.length) $removeSel.prop('disabled', selCount === 0);
    if ($keepOnly.length) $keepOnly.prop('disabled', selCount === 0);
    if ($addAllExcept.length) $addAllExcept.prop('disabled', false);
  }

  if (totalCount > 0 && $addAll.length) $addAll.prop('disabled', false);
  if (selCount > 0 && $removeAll.length) $removeAll.prop('disabled', false);
}

if (!window.columnasConfig) {
  window.columnasConfig = {
    "foto":           true,
    "Titulo":         true,
    "precio":         true,
    "dormitorios":    true,
    "baños":          true,
    "m2construccion": true,
    "m2terreno":      true,
    "lat":            false,
    "lng":            false,
    "dir":            false,
    "URL":            false,
    "des":            false,
    "ambientes":      false,
    "nombre":         false,
    "precioM2C":      false,
    "precioM2T":      false,
    "broker":         false,
    "agentName":      false,
    "agentPhone":     false,
    "fechaIngreso":   false,
    "tiempoOfertado": false,
    "tipoInmueble":   false,
    "tipoNegocio":    false,
    "anoc":           false,
  };
}

function actualizarToolbox() {
  $("#sel-box").remove();
  seleccionados.sort((a, b) => (parseFloat(a.precio) || 0) - (parseFloat(b.precio) || 0));

  let html = '';
  seleccionados.forEach((s, i) => {
    html += `<div>${i + 1}. ${s.Titulo} <span class="remove-sel" data-id="${s.uid}" style="cursor:pointer; color:red;">❌</span></div>`;
  });

  if (true) {
    // #sel-section: la .section "Seleccionados & PDF" del toolbox (id fijo en
    // mapaToolbox.html; antes se buscaba por posición :nth-child(2)).
    $("#sel-section .section-body").html(`
      <div id="sel-box">
        <b>Seleccionados: ${seleccionados.length}</b>
        ${html}
        <br>
        <button id="btn-pdf-landscape" disabled>📄 PDF pantalla</button>
        <button id="btn-pdf-mobile" disabled>📱 PDF móvil</button>
        <button id="btn-tsv" disabled>⬇️ Descargar datos</button>
        <button id="btn-copiar" disabled>📋 Copiar datos</button>
        <span id="tsv-copied-msg" style="display:none;color:green;margin-left:6px;"></br>Datos copiados al portapapeles, puedes pegarlos en una hoja de cálculo</span> 
      </div>
    `);

    ensureRenderColumnSelector();
    initPDFFormPersistence();
    if (typeof fillPDFAgentFieldsFromUser === 'function') {
      var userData = window.STT && window.STT.getUsuario && window.STT.getUsuario();
      if (userData) fillPDFAgentFieldsFromUser(userData);
    }

    const chkAll = $("#pdf-show-all").prop("checked");
    const selCount = seleccionados.length;
    const habilitar = selCount > 0 || chkAll === true;

    $("#btn-pdf-landscape").prop("disabled", !habilitar);
    $("#btn-pdf-mobile").prop("disabled", !habilitar);
    $("#btn-tsv").prop("disabled", !habilitar);
    $("#btn-copiar").prop("disabled", !habilitar);

    $("#pdf-show-all").off("change").on("change", function(){
      const habilitar = seleccionados.length > 0 || this.checked === true;
      $("#btn-pdf-landscape").prop("disabled", !habilitar);
      $("#btn-pdf-mobile").prop("disabled", !habilitar);
      $("#btn-tsv").prop("disabled", !habilitar);
      $("#btn-copiar").prop("disabled", !habilitar);
    });

    function getNombreBusqueda() {
      var inputName = ($('#fndInm-nombre').val() || '').trim();
      var slotLabel = ($('#fndInm-slots-select option:selected').text() || '').trim();
      if (slotLabel === 'Búsquedas guardadas…' || slotLabel === '--- Vacío ---') slotLabel = '';
      return inputName || slotLabel || '';
    }

    $("#btn-pdf-landscape").off("click").on("click", function () {
      const showAll = $("#pdf-show-all").prop("checked");
      generarBrochurePDF(showAll ? locations : seleccionados, "landscape", seleccionados, getNombreBusqueda());
    });

    $("#btn-pdf-mobile").off("click").on("click", function () {
      const showAll = $("#pdf-show-all").prop("checked");
      generarBrochurePDF(showAll ? locations : seleccionados, "mobile", seleccionados, getNombreBusqueda());
    });

    $("#btn-tsv").off("click").on("click", function () {
      const showAll = $("#pdf-show-all").prop("checked");
      descargarTSV(showAll ? locations : seleccionados, getNombreBusqueda());
    });

    $("#btn-copiar").off("click").on("click", function () {
      const showAll = $("#pdf-show-all").prop("checked");
      copiarTSV(showAll ? locations : seleccionados).then(function (ok) {
        if (!ok) return;
        $("#tsv-copied-msg").show();
        clearTimeout($("#btn-copiar").data("sp-msg-timer"));
        $("#btn-copiar").data("sp-msg-timer", setTimeout(function () {
          $("#tsv-copied-msg").hide();
        }, 2500));
      }).catch(function (e) {
        console.log("[Statetty] [error] copiarTSV:", e);
      });
    });

  } 

  $(".remove-sel").off("click").on("click", function (e) {
    e.stopPropagation();
    let id = $(this).data("id");
    seleccionados = seleccionados.filter(s => s.uid !== id);
    guardarSeleccionados();
    let obj = markers.find(m => m.dato.uid === id);
    if (obj && obj.overlay) { map.removeLayer(obj.overlay); obj.overlay = null; }
    _pintarBtnsSel();
    actualizarToolbox();
  });

  if (typeof actualizarACM === "function") {actualizarACM();}
}

function mostrarAvisoSinResultados() {
  if (document.getElementById('modal-sinresultados-overlay')) return; // evitar duplicados

  var overlay = document.createElement('div');
  overlay.id = 'modal-sinresultados-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);z-index:99999;display:flex;justify-content:center;align-items:center;';

  var box = document.createElement('div');
  box.style.cssText = 'background:#fff;border-radius:12px;padding:32px;max-width:420px;margin:20px;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,0.3);font-family:sans-serif;';

  box.innerHTML =
    '<div style="font-size:48px;margin-bottom:12px;">🔍</div>' +
    '<p style="font-size:18px;color:#333;margin:0 0 16px;line-height:1.5;">' +
    'Tu última búsqueda no devolvió inmuebles con los criterios seleccionados. Probá ajustar tu búsqueda en el ' +
    '<a href="#" id="modal-sinresultados-menu" style="color:#2563eb;">Menú</a> → ' +
    '<a href="#" id="modal-sinresultados-fndinm" style="color:#2563eb;">Buscar Inmuebles</a>' +
    '</p>';

  overlay.appendChild(box);
  document.body.appendChild(overlay);

  document.getElementById('modal-sinresultados-menu').addEventListener('click', function (e) {
    e.preventDefault();
    _abrirMenuBuscar(false);
  });
  document.getElementById('modal-sinresultados-fndinm').addEventListener('click', function (e) {
    e.preventDefault();
    _abrirMenuBuscar(true);
  });

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) overlay.remove();
  });
}

// Links del aviso "sin resultados": "Menú" abre el panel del toolbox (o el
// dropdown del avatar en modo cta) y "Buscar Inmuebles" además despliega la
// sección fndInm. Ésta se monta async (menuUser carga fndInm.js dinámico),
// por eso el expand reintenta hasta encontrarla. Se expande por clase, no
// con click simulado: un click en un header ya activo la cerraría.
function _abrirMenuBuscar(desplegarFndInm) {
  var overlay = document.getElementById('modal-sinresultados-overlay');
  if (overlay) overlay.remove();

  if (window.STT_TOOLBOX && document.getElementById('toolbox')) {
    window.STT_TOOLBOX.abrir();
    if (window.STT_MAPA_CAJA && window.STT_MAPA_CAJA.fijarAbajo) window.STT_MAPA_CAJA.fijarAbajo();
  } else {
    var dd = document.querySelector('.stt-user-dropdown');
    var trigger = document.querySelector('.stt-user-trigger');
    if (dd && trigger && !dd.classList.contains('open')) trigger.click();
  }

  if (!desplegarFndInm) return;
  var intentos = 0;
  var timer = setInterval(function () {
    var section = document.getElementById('fndInm-section');
    if (!section) {
      if (++intentos > 20) clearInterval(timer);
      return;
    }
    clearInterval(timer);
    if (section.classList.contains('section')) {
      // Acordeón del toolbox (mapa.js): una sola sección activa a la vez.
      document.querySelectorAll('#toolbox .section.active').forEach(function (s) {
        s.classList.remove('active');
      });
      section.classList.add('active');
    } else {
      // Variante standalone dentro del dropdown del usuario.
      section.classList.add('fndinm-standalone-open');
      var h = section.querySelector('.fndinm-standalone-header');
      if (h) h.setAttribute('aria-expanded', 'true');
    }
    section.scrollIntoView({ block: 'nearest' });
  }, 250);
}

// Capa de fondo y pin ACM: se agregan una sola vez por mapa. renderMap se puede
// volver a llamar (búsqueda desde la #caja) y repetirlos duplicaría las capas.
function addBaseLayers() {
  if (!map.__baseLayers) {
    map.__baseLayers = true;
    initACMMapClickMarker(map);
    // La capa de tiles ya la puso mapa.js (capaCalles, con «© OSM | © Statetty»):
    // una segunda capa OSM idéntica duplicaba la atribución y tapaba la
    // vista satélite.
    // Regla de mapa.js: el zoom del usuario esconde el toolbox solo en
    // pantalla chica (donde el panel tapa el mapa). En desktop queda abierto
    // para seguir trabajando con los pines; cierra con ⚙, ✕ o Esc.
    // Se registra por instancia (junto al flag), no en document.ready, porque cada
    // renderMap puede crear un mapa nuevo. No lo vuelve a mostrar
    // hasta que el usuario lo abra con el avatar del menú de usuario.
    map.on('zoomstart', function () {
      if (window.STT_TOOLBOX && window.STT_TOOLBOX.esMovil()) window.STT_TOOLBOX.cerrar(false);
    });
  }
}

/** Quita lo que dibujó la llamada anterior a renderMap (pines, círculo y cruz). */
function limpiarRenderPrevio() {
  markers.forEach(function (obj) {
    var mk = obj && obj.marker ? obj.marker : obj;
    if (mk && map.hasLayer(mk)) map.removeLayer(mk);
    if (obj && obj.overlay && map.hasLayer(obj.overlay)) map.removeLayer(obj.overlay);
    if (obj && obj.nuevoOverlay && map.hasLayer(obj.nuevoOverlay)) map.removeLayer(obj.nuevoOverlay);
  });
  markers = [];
  [circuloBusqueda, cruzCentro].forEach(function (c) {
    if (c && map.hasLayer(c)) map.removeLayer(c);
  });
  circuloBusqueda = null;
  cruzCentro = null;
  seleccionados = [];
  // Los markers quedaron en cero: las cajas de las figuras recalculan (sin
  // marcar búsqueda nueva — solo refresca contra el mapa como quedó).
  if (window.STT_FIGURAS && typeof window.STT_FIGURAS.actualizarStats === 'function') {
    window.STT_FIGURAS.actualizarStats(false);
  }
}

// Centros por código de ciudad (espejo de config.ciudades del backend). Sirven
// de vista inicial mientras llegan resultados o el mapCenter del localStorage.
var CENTRO_POR_CIUDAD = {
  SCZ: [-17.7833, -63.1821],
  LIM: [-12.0953, -77.0540]
};

function centroInicialMapa() {
  try {
    var mc = JSON.parse(localStorage.getItem("mapCenter"));
    if (Array.isArray(mc) && isFinite(mc[0]) && isFinite(mc[1])) return mc;
  } catch (_) {}
  var u = (window.STT && window.STT.getUsuario) ? window.STT.getUsuario() : null;
  return CENTRO_POR_CIUDAD[(u && u.ciudad) || 'SCZ'] || CENTRO_POR_CIUDAD.SCZ;
}

function initEmptyMap() {
  // Re-carga dinámica (window.recargarMapa): si había un render anterior, sus pines
  // no deben quedar detrás del mapa vacío. En la carga inicial `map` es null y no hace nada.
  if (map) limpiarRenderPrevio();
  if (!map) {
    map = window.map || L.map('mapid').setView(centroInicialMapa(), 12);
    window.map = map;
  }
  addBaseLayers();

  // Auto-apertura del panel solo en desktop: en celular nace cerrado (abierto
  // taparía casi toda la pantalla al entrar al mapa vacío). Al abrirse, la
  // caja de búsqueda baja a la base para no quedar a media pantalla junto al
  // panel (decisión del dueño, plan home-menu-usuario-fusion-engranaje).
  var autoAbrir = !(window.STT_TOOLBOX && window.STT_TOOLBOX.esMovil());
  if (autoAbrir && window.STT_TOOLBOX) window.STT_TOOLBOX.abrir();
  if (autoAbrir && window.STT_MAPA_CAJA && window.STT_MAPA_CAJA.fijarAbajo) {
    window.STT_MAPA_CAJA.fijarAbajo();
  }

  if (autoAbrir) {
    setTimeout(function () {
      var fndInmHeader = document.querySelector('#stt-fndinm-slot .section-header');
      if (fndInmHeader) fndInmHeader.click();
    }, 300);
  }
}

/**
 * Render enriquecido en 3 pasos (streaming NDJSON, plan
 * opencode/nodelab/PLAN/busqueda-streaming-tandas.md):
 *   renderMapStreamInit({centerLat,centerLng,circleRadius,avgPrice,na,ag})
 *   renderMapAdd(locs)   — por cada tanda que llega
 *   renderMapFin()       — cierre: círculo, seleccionados, fitBounds, stats
 * renderMap(locs,...) queda como wrapper de los tres para los llamadores
 * que traen todo el resultado de una vez.
 */
var _renderCtx = null;

/** HTML del popup enriquecido, construido recién cuando el pin se abre
 *  (antes se armaban los 400 de entrada: bloqueo largo de hilo principal). */
function _popupDeDato(dato) {
  var ctx = _renderCtx || {};
  var na = ctx.na || '', ag = ctx.ag || '', avgPrice = ctx.avgPrice || 0;
  var waphoneUsuario = (window.STT && window.STT.getUsuario && window.STT.getUsuario() || {}).waphone || '';
  let url = dato.uid;

  const nombreAgente = (dato.agentName || '').trim();
  const limpio = nombreAgente
    ? nombreAgente
        .replace(/\b(lic|ing|arq|dr|dra)\.?\s+/gi,'')
        .replace(/[^\p{L}\s'-]/gu,'')
        .trim()
    : '';

  const nombreCorto   = limpio ? ' ' + limpio.split(/\s+/).slice(0,2).join(' ') : ' captador/dueño';
  const nombreCortito = limpio ? ' ' + limpio.split(/\s+/).slice(0,1).join(' ') : '';

  var cel = '';
  var celularValido = false;
  // Teléfono listo para wa.me: completa el prefijo del país del inmueble
  // (8-10 dígitos sin +) para que el link "📱 Contactar a..." aparezca.
  var tlf = telefonoConPais(dato, PAISES, typeof libphonenumber !== 'undefined' ? libphonenumber : null);
  cel = tlf.cel;
  celularValido = tlf.valido;

  let soyNa = na ? ` ${na}` : '';
  let deAg = ag ? ` de ${ag}` : '';
  let sc = (na || ag) ? ' te escribe, ' : '';
  let foto = dato.foto ? `Foto: ${dato.foto}\n\n`:'';

  const msj = `Hola${nombreCortito},${soyNa}${deAg}${sc}un gusto saludarte. Por favor, podría enviarme información sobre este inmueble, en caso de que siga disponible (${dato.Titulo})\n\nGracias de antemano\n\nlink: ${url}\n\nMensaje creado con Statetty https://statetty.com`;

  const server = STATETTY_CONFIG.WS_API_BASE;
  const linkSrv = `${server}statetty/usrClckWsInm?u=${encodeURIComponent(window.__mapUserid)}&i=${encodeURIComponent(dato._id)}`;

  const linkWA = celularValido
    ? `<button type="button" style="${popupBtnStyle()}" onclick="openWsRedirect('${linkSrv}','https://wa.me/${cel}?text=${encodeURIComponent(msj)}');return false;">📱 Contactar a${nombreCorto}</button>`
    : '';

  var circleCenter = (circuloBusqueda && circuloBusqueda.getLatLng())
    || (isFinite(ctx.centerLat) && isFinite(ctx.centerLng) ? { lat: ctx.centerLat, lng: ctx.centerLng } : null);
  var distance = circleCenter ? Math.round(calculateDH(circleCenter.lat, circleCenter.lng, dato.lat, dato.lng) * 1000) : null;
  let fotoHTML = dato.foto
    ? `<div style="width:200px;height:200px;overflow:hidden;border-radius:8px;margin:6px 0;cursor:pointer;"
           onclick="showFullImage('${dato.foto}')">
         <img src="${dato.foto}"
              style="width:100%;height:100%;object-fit:cover;object-position:center;">
       </div>`
    : "";

  var priceDiffPercent = avgPrice ? ((dato.precio - avgPrice) / avgPrice) * 100 : 0;
  var priceArrow = priceDiffPercent > 0 ? '↑' : '↓';
  var priceColor = priceDiffPercent > 0 ? 'red' : 'green';
  var priceComparisonTexto = priceArrow + Math.ceil(Math.abs(priceDiffPercent)) + '%';
  let textoDescripcion = textoDescripcionMapa(dato.des);
  let descripcion = textoDescripcion ? `<b>Descripción:</b> <span style="white-space:pre-line">${esc(textoDescripcion)}</span><br>` : '';
  let direccion = dato.dir ? `<b>Dirección:</b> ${dato.dir}<br>`:'';
  let listaMicros = [];
  if (dato.micros && dato.micros !== '') {
    listaMicros = dato.micros.split(',').map(m => m.trim()).filter(m => m !== '');
  }

  // Línea compacta de detalles: 🏡 💰$300K | 📐353 | 🏗️175 | 🛏️3 | 🛁2 | 🚗3 | 📍910m | ⚖️↓10% | 🚌8
  var tipoEmoji = getTipoEmoji(dato.tipoInmueble);
  var precioCompacto = formatCompactPrice(dato.precio);
  var detalles = [];
  // Estado del inmueble primero que los emojis informativos: 🟢 activo,
  // 🔴 inactivo, 🟡 activo con más de 12 meses de antigüedad.
  var estadoInmueble = emojiEstadoInmueble(dato);
  detalles.push(`<span data-tippy-content="${estadoInmueble.titulo}">${estadoInmueble.emoji}</span>`);
  detalles.push(`<span data-tippy-content="Tipo de inmueble: ${dato.tipoInmueble || 'No especificado'}">${tipoEmoji}</span>`);
  detalles.push(`<span data-tippy-content="Precio: USD ${formatNumber(dato.precio)}">💰${precioCompacto}</span>`);
  if (dato.m2terreno) detalles.push(`<span data-tippy-content="Superficie de terreno: ${dato.m2terreno} m²">📐${dato.m2terreno}</span>`);
  if (dato.m2construccion) detalles.push(`<span data-tippy-content="Superficie construida: ${dato.m2construccion} m²">🏗️${dato.m2construccion}</span>`);
  if (dato.dormitorios) detalles.push(`<span data-tippy-content="Dormitorios: ${dato.dormitorios}">🛏️${dato.dormitorios}</span>`);
  if (dato['baños']) detalles.push(`<span data-tippy-content="Baños: ${dato['baños']}">🛁${dato['baños']}</span>`);
  if (dato.estacionamientos) detalles.push(`<span data-tippy-content="Estacionamientos: ${dato.estacionamientos}">🚗${dato.estacionamientos}</span>`);
  if (distance !== null) detalles.push(`<span data-tippy-content="Distancia al centro del área de búsqueda">📍${distance}m</span>`);
  detalles.push(`<span data-tippy-content="Comparación de precio respecto al promedio de los resultados de esta búsqueda"><span style="color:${priceColor}">⚖️${priceComparisonTexto}</span></span>`);
  if (listaMicros.length) detalles.push(`<span data-tippy-content="Micros que pasan a menos de 250m del inmueble">🚌${listaMicros.length}</span>`);
  var detallesLine = detalles.join(' | ');

  var esNuevo = esInmuebleNuevo(dato);
  var nuevoTag = esNuevo
    ? ` <span style="color:#e63946;font-weight:bold;" data-tippy-content="Publicado hace 15 días o menos">¡Nuevo!</span>`
    : '';
  var antiguedadTexto = formatAntiguedad(dato);
  var antiguedadLine = antiguedadTexto
    ? `<div style="font-size:11px;color:#666;" data-tippy-content="Fecha de publicación estimada del inmueble">${antiguedadTexto}</div>`
    : '';

  var selMarcado = seleccionados.some(function (s) { return s.uid === dato.uid; });
  // Aviso original en OTRO portal (agregadores: hogaria→facebook, mobiliario→
  // c21/remax…): tercer botón «ver en <fuente>» tras «Ver en Statetty».
  var fuenteExt = fuenteExternaDe(dato);
  var btnRow =
    '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">' +
    popupBtnFuente('🔗 ver en ' + esc(nombreFuente(dato)), url, linkSrv, 'fuente') +
    popupBtnLink('🔗 Ver en Statetty', 'https://statetty.com/inmueble/' + encodeURIComponent(dato._id) + '?t=' + encodeURIComponent(waphoneUsuario)) +
    (fuenteExt ? popupBtnFuente('🔗 ver en ' + esc(fuenteExt.nombre), fuenteExt.url, linkSrv, 'fuenteExt') : '') +
    '<button type="button" style="' + popupBtnStyle() + '" data-tippy-content="Copy para usar en WhatsApp" ' +
      'onclick="return copyFichaWhatsApp(\'' + encodeURIComponent(dato._id) + '\', this);">🗨️ Copy</button>' +
    linkWA +
    `<button type="button" class="btn-sel" data-id="${dato.uid}" style="${popupBtnStyle('#2c7be5', selMarcado)}">${selMarcado ? 'Deseleccionar' : 'Seleccionar'}</button>` +
    desactivarInmuebleHtml(dato) +
    '</div>';

  return "<b>" + dato.Titulo + "</b>" + nuevoTag + "<br>" +
    detallesLine + "<br>" +
    antiguedadLine +
    `${descripcion}` +
    `${direccion}` +
    fotoHTML +
    btnRow;
}

/** Pin + overlays + popup perezoso de un solo inmueble. */
function _pintarLoc(dato) {
  // RE/MAX BO guarda a veces la foto como ruta relativa "listings/..."
  // → completar con el dominio para que el popup/WhatsApp/PDF no la rompan.
  if (/^\s*listings\//.test(dato.foto || '') && /remax/i.test(dato.broker || '')) {
    dato.foto = 'https://intramax.bo/storage/' + dato.foto.trim();
  }
  var brand = dato.brand;

  var icon = new L.Icon({
    iconUrl: pointerSrcDe(brand),
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [40, 60], iconAnchor: [20, 60], popupAnchor: [1, -54], shadowSize: [60, 60]
  });

  var marker = L.marker([dato.lat, dato.lng], { icon }); marker.addTo(map);

  // Si el inmueble es "nuevo" (createdAt <= 1 semana), se agrega la capa
  // pointer_nuevo.png justo encima del pointer, en las mismas coordenadas.
  var nuevoOverlay = null;
  if (esInmuebleNuevo(dato)) {
    nuevoOverlay = L.marker([dato.lat, dato.lng], { icon: nuevoOverlayIcon, interactive: false });
    nuevoOverlay.addTo(map);
  }

  // Popup perezoso: Leaflet evalúa la función en cada apertura — así el Δ% usa
  // el promedio vigente (completo una vez cerrado el stream).
  marker.bindPopup(function () { return _popupDeDato(dato); });
  markers.push({ marker, iconOriginal: icon, dato, overlay: null, nuevoOverlay });

  marker.on("popupopen", function (e) {
    initPopupTooltips(e.popup.getElement());
    var btnSel = e.popup.getElement().querySelector(".btn-sel");
    if (btnSel) btnSel.addEventListener("click", function () {
      if (seleccionados.some(s => s.uid === dato.uid)) {
        seleccionados = seleccionados.filter(s => s.uid !== dato.uid);
        let obj = markers.find(m => m.dato.uid === dato.uid);
        if (obj && obj.overlay) { map.removeLayer(obj.overlay); obj.overlay = null; }
      } else {
        seleccionados.push(dato);
        let overlay = L.marker([dato.lat, dato.lng], { icon: checkOverlayIcon, interactive: false }).addTo(map);
        let obj = markers.find(m => m.dato.uid === dato.uid);
        if (obj) obj.overlay = overlay;
      }
      guardarSeleccionados();
      actualizarToolbox();
      _pintarBtnsSel();
    });
  });
}

/** Texto/estado de los botones Seleccionar ↔ Deseleccionar en popups abiertos. */
function _pintarBtnsSel() {
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  document.querySelectorAll('.btn-sel').forEach(function (b) {
    var marcado = seleccionados.some(function (s) { return String(s.uid) === String(b.dataset.id); });
    b.textContent = marcado ? 'Deseleccionar' : 'Seleccionar';
    b.setAttribute('style', popupBtnStyle('#2c7be5', marcado));
  });
}

/** Círculo + cruz del área de búsqueda (una sola vez por render). */
function _dibujarAreaBusqueda() {
  var ctx = _renderCtx;
  if (!ctx || ctx.areaPintada) return;
  var circleCenter = L.latLng(ctx.centerLat, ctx.centerLng);
  circuloBusqueda = L.circle(circleCenter, L.extend({ radius: ctx.circleRadius }, ESTILO_AREA)).addTo(map);

  var crossIcon = L.icon({
    iconUrl: '/assets/images/cross_green.png',
    iconSize: [20, 20], iconAnchor: [10, 10], popupAnchor: [0, -10]
  });
  cruzCentro = L.marker(circleCenter, { icon: crossIcon }).addTo(map);
  // Perezoso también: el promedio definitivo llega con el fin del stream.
  cruzCentro.bindPopup(function () {
    var c = _renderCtx || {};
    return 'Coordenadas: ' + c.centerLat + ',' + c.centerLng + '<br>Valor promedio: USD' + formatNumber(c.avgPrice || 0);
  });
  ctx.areaPintada = true;
}

/** Paso 1: prepara mapa y contexto de una búsqueda nueva. */
function renderMapStreamInit(opts) {
  opts = opts || {};
  locations = [];
  _renderCtx = {
    centerLat: opts.centerLat, centerLng: opts.centerLng,
    circleRadius: opts.circleRadius, avgPrice: opts.avgPrice || 0,
    na: opts.na || '', ag: opts.ag || '',
    promSum: 0, promN: 0, areaPintada: false,
  };
  // El contenedor #mapid puede haberlo tomado antes otro bloque. Se adopta el
  // existente: Leaflet rechaza L.map() sobre un contenedor ya inicializado.
  if (!map) {
    map = window.map || L.map('mapid');
    window.map = map;
  }
  limpiarRenderPrevio();
  addBaseLayers();
  if (isFinite(_renderCtx.centerLat) && isFinite(_renderCtx.centerLng) && _renderCtx.circleRadius) {
    _dibujarAreaBusqueda();
  }
}

/** Paso 2: una tanda de inmuebles -> pines (sin tocar lo ya pintado). */
function renderMapAdd(locs) {
  var ctx = _renderCtx;
  if (!ctx) return 0;
  var nuevos = (locs || []).filter(function (l) { return isFinite(l.lat) && isFinite(l.lng); });
  if (!nuevos.length) return 0;
  locations.push.apply(locations, nuevos);
  nuevos.forEach(function (d) {
    var p = parseFloat(d.precio) || 0;
    if (p > 0) { ctx.promSum += p; ctx.promN++; }
  });
  if (ctx.promN) ctx.avgPrice = Math.round(ctx.promSum / ctx.promN);
  dispersarCoordenadas(20, locations);
  // La dispersión de la tanda pudo mover pines ya pintados: re-ubicarlos.
  markers.forEach(function (obj) {
    var d = obj && obj.dato;
    if (!d || !obj.marker) return;
    var ll = obj.marker.getLatLng();
    if (Math.abs(ll.lat - d.lat) > 1e-9 || Math.abs(ll.lng - d.lng) > 1e-9) {
      obj.marker.setLatLng([d.lat, d.lng]);
      if (obj.nuevoOverlay) obj.nuevoOverlay.setLatLng([d.lat, d.lng]);
      if (obj.overlay) obj.overlay.setLatLng([d.lat, d.lng]);
    }
  });
  nuevos.forEach(_pintarLoc);
  return nuevos.length;
}

/** Paso 3: cierre — círculo si faltaba, seleccionados, encuadre y stats. */
function renderMapFin() {
  var ctx = _renderCtx || {};
  if (!map) return;
  if (!ctx.areaPintada) {
    if (!isFinite(ctx.centerLat) || !isFinite(ctx.centerLng)) {
      if (locations.length) {
        var latSum = 0, lngSum = 0;
        locations.forEach(function (l) { latSum += l.lat; lngSum += l.lng; });
        ctx.centerLat = latSum / locations.length;
        ctx.centerLng = lngSum / locations.length;
      }
    }
    if ((!ctx.circleRadius || ctx.circleRadius <= 0) && isFinite(ctx.centerLat) && locations.length) {
      var maxKm = 0;
      locations.forEach(function (l) {
        maxKm = Math.max(maxKm, calculateDH(ctx.centerLat, ctx.centerLng, l.lat, l.lng));
      });
      ctx.circleRadius = Math.max(maxKm * 1000, 1);
    }
    if (isFinite(ctx.centerLat) && isFinite(ctx.centerLng) && ctx.circleRadius) _dibujarAreaBusqueda();
  }

  // restaurar seleccionados
  const prevSel = cargarSeleccionados();
  const visiblesSet = new Set(getVisibleLocations().map(x => x.uid));
  prevSel.forEach(id => {
    if (!visiblesSet.has(id)) return;
    let obj = markers.find(m => m.dato.uid === id);
    if (obj) {
      seleccionados.push(obj.dato);
      let overlay = L.marker([obj.dato.lat, obj.dato.lng], { icon: checkOverlayIcon, interactive: false }).addTo(map);
      obj.overlay = overlay;
    }
    _pintarBtnsSel();
  });
  guardarSeleccionados();
  actualizarToolbox();

  const visibles = getVisibleLocations();
  const calc = calcularBoundsDesdeLocations(visibles);
  if (calc && calc.bounds) { map.fitBounds(calc.bounds.pad(0.1)); }
  else if (isFinite(ctx.centerLat) && isFinite(ctx.centerLng)) { map.setView([ctx.centerLat, ctx.centerLng], 13); }

  ultimosFiltrados = getVisibleLocations();
  actualizarEstadisticas(ultimosFiltrados);

  // Las cajas informativas de las figuras dibujadas (mapaFiguras.js) recuentan
  // sus inmuebles contenidos contra los markers recién pintados.
  if (window.STT_FIGURAS && typeof window.STT_FIGURAS.actualizarStats === 'function') {
    window.STT_FIGURAS.actualizarStats();
  }

  map.off("moveend", guardarMapa);
  map.off("zoomend", guardarMapa);
  map.on("moveend", guardarMapa);
  map.on("zoomend", guardarMapa);
}

/** Wrapper de una sola llamada (compat): equivale a init + add + fin. */
function renderMap(locs, centerLat, centerLng, circleRadius, avgPrice, na, ag) {
  renderMapStreamInit({
    centerLat: centerLat, centerLng: centerLng, circleRadius: circleRadius,
    avgPrice: avgPrice, na: na, ag: ag
  });
  renderMapAdd(locs);
  renderMapFin();
}
// La #caja busca por texto y repinta con este mismo renderMap: sin este hook sus
// resultados se descartaban (window.pintar no existe y renderMap no era global).
window.renderMap = renderMap;
window.STT_RENDER = { streamInit: renderMapStreamInit, add: renderMapAdd, fin: renderMapFin };

// búsqueda por texto sobre los pines visibles (📊 Estadísticas & 🔍 Buscar del
// toolbox): resalta los que coinciden y recalcula las estadísticas.
function initFiltroTextoToolbox() {
  $('#search-input').off('input').on('input', function () {
    let query = $(this).val().toLowerCase();
    let matchCount = 0, filtrados = [];

    markers.forEach(obj => {
      let texto = (
        obj.dato.des + ' ' + obj.dato.nombre + ' ' + obj.dato.Titulo + ' ' + obj.dato.dir + ' ' + obj.dato.broker + ' ' + 
        (obj.dato.agentName || '') + ' ' +
        (obj.dato.agentPhone || '')
      ).toLowerCase();

      if (query && texto.includes(query)) {
        obj.marker.setIcon(resultIcon);
        obj.marker.setZIndexOffset(1000);
        matchCount++;
        filtrados.push(obj.dato);
      } else {
        obj.marker.setIcon(obj.iconOriginal);
        obj.marker.setZIndexOffset(0);
      }
    });

    ultimosFiltrados = filtrados;

    if (query) {$('#search-count').text(matchCount).show();actualizarEstadisticas(filtrados);} 
    else {
      $('#search-count').hide();
      const visibles = getVisibleLocations();
      actualizarEstadisticas(visibles);
      ultimosFiltrados = visibles;
    }
  });
}
