// ---------------------------------------------
// mapaShared.js — utilidades y estado compartidos por los dos renders del
// mapa unificado (público y agente). Cargar PRIMERO: declara los arreglos
// globales que leen acm.js, inmueblesPdf.js y el resto de módulos.
// ---------------------------------------------

// Estado global del mapa (top-level var = window.*): los satélites
// (acm.js, inmueblesPdf.js) los leen directo por nombre.
var map, locations = [], markers = [], seleccionados = [], ultimosFiltrados = [];
var circuloBusqueda = null, cruzCentro = null;
// Estilo único de áreas del mapa: figuras dibujadas (mapaFiguras.js) y el
// círculo de resultados de renderMap (mapaAgente.js).
var ESTILO_AREA = { color: '#17baef', weight: 2, fillColor: '#17baef', fillOpacity: 0.22 };
window.__backupLocalStorage = window.__backupLocalStorage || {};

// -------------------------------
// Utilidades generales
// -------------------------------
function calculateDH(lat1, lng1, lat2, lng2) {
  const lat1Rad = lat1 * Math.PI / 180, lng1Rad = lng1 * Math.PI / 180;
  const lat2Rad = lat2 * Math.PI / 180, lng2Rad = lng2 * Math.PI / 180;
  const dLat = lat2Rad - lat1Rad, dLng = lng2Rad - lng1Rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return 6371 * c;
}

function normalizeURL(u) {
  if (!u) return '';
  return u;
}

function formatNumber(num) {
  if (isNaN(num)) return "0";
  return new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
}

// Los nombres vienen de portales externos: siempre como texto escapado.
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

// Convierte el formato de las descripciones a texto para la ficha del mapa.
function textoDescripcionMapa(valor) {
  if (valor == null || valor === '') return '';
  var doc = new DOMParser().parseFromString(String(valor), 'text/html');
  var bloques = /^(P|DIV|LI|UL|OL|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE|TR)$/;
  function leer(nodo) {
    if (nodo.nodeType === 3) return nodo.nodeValue;
    if (nodo.nodeType !== 1) return '';
    var nombre = nodo.tagName;
    if (nombre === 'BR') return '\n';
    if (nombre === 'SCRIPT' || nombre === 'STYLE') return '';
    var contenido = Array.from(nodo.childNodes, leer).join('');
    return bloques.test(nombre) ? '\n' + contenido + '\n' : contenido;
  }
  return Array.from(doc.body.childNodes, leer).join('')
    .replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n')
    .replace(/\n+/g, '\n').trim();
}
function num(v) { return v == null || v === '' ? null : Number(v); }
function miles(v) { return Number(v).toLocaleString('es-BO'); }

function calcularPromedio(datos, prop) {
  if (!Array.isArray(datos) || datos.length === 0) return 0;
  const datosFiltrados = datos.filter(item => item && typeof item[prop] === 'number' && item[prop] >= 0);
  if (datosFiltrados.length === 0) return 0;
  const suma = datosFiltrados.reduce((acc, item) => acc + item[prop], 0);
  return Math.round(suma / datosFiltrados.length);
}

// Precio compacto para encabezados: 300000 -> "$300K", 1250000 -> "$1.25M"
function formatCompactPrice(precio) {
  var n = Number(precio) || 0;
  if (n >= 1000000) {
    var m = n / 1000000;
    var mRound = Math.round(m * 100) / 100;
    return '$' + (mRound % 1 === 0 ? mRound : mRound.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')) + 'M';
  }
  if (n >= 1000) {
    var k = n / 1000;
    var kRound = Math.round(k * 10) / 10;
    return '$' + (kRound % 1 === 0 ? kRound : kRound.toFixed(1)) + 'K';
  }
  return '$' + n;
}

// -------------------------------
// Antigüedad del inmueble
// -------------------------------
// fechaIngreso (fecha_ini) prevalece sobre createdAt SOLO si existe y es
// anterior (el inmueble ya estaba publicado antes de que el sistema lo
// captara). Si no, se usa createdAt.
function getFechaAntiguedad(dato) {
  if (!dato) return null;
  var fCreated = dato.createdAt ? new Date(dato.createdAt) : null;
  if (fCreated && isNaN(fCreated.getTime())) fCreated = null;

  var fIngreso = dato.fechaIngreso ? new Date(dato.fechaIngreso) : null;
  if (fIngreso && isNaN(fIngreso.getTime())) fIngreso = null;

  if (fIngreso && (!fCreated || fIngreso.getTime() < fCreated.getTime())) {
    return fIngreso;
  }
  return fCreated;
}

function esInmuebleNuevo(dato, diasMax = 15) {
  try {
    var fecha = getFechaAntiguedad(dato);
    if (!fecha) return false;
    var LIMITE_MS = diasMax * 24 * 60 * 60 * 1000;
    var antiguedadMs = Date.now() - fecha.getTime();
    return antiguedadMs >= 0 && antiguedadMs <= LIMITE_MS;
  } catch (e) { console.log('esInmuebleNuevo error', e); return false; }
}

// Emoji de estado del inmueble para el popup: 🔴 inactivo, 🟡 activo con más
// de 12 meses de antigüedad, 🟢 el resto. `activo` puede faltar en fichas
// viejas guardadas: sin el campo se asume activo.
function emojiEstadoInmueble(dato) {
  try {
    // apiItemToLocation deja '' cuando la ficha no trae el campo: no es "inactivo".
    var a = dato && dato.activo;
    var inactivo = a !== undefined && a !== null && a !== '' && !a;
    if (inactivo) return { emoji: '🔴', titulo: 'Inmueble inactivo' };
    var fecha = getFechaAntiguedad(dato);
    var unAnioMs = 365 * 24 * 60 * 60 * 1000;
    if (fecha && (Date.now() - fecha.getTime()) > unAnioMs) {
      return { emoji: '🟡', titulo: 'Inmueble activo, publicado hace más de 12 meses' };
    }
    return { emoji: '🟢', titulo: 'Inmueble activo' };
  } catch (e) { console.log('emojiEstadoInmueble error', e); return { emoji: '🟢', titulo: 'Inmueble activo' }; }
}

function formatAntiguedad(dato) {
  try {
    var fecha = getFechaAntiguedad(dato);
    if (!fecha) return '';
    var diffMs = Date.now() - fecha.getTime();
    if (diffMs < 0) return '';
    var dias = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    if (dias < 1) return 'Publicado hoy';
    if (dias === 1) return 'Publicado hace 1 día';
    if (dias < 30) return 'Publicado hace ' + dias + ' días';
    var meses = Math.floor(dias / 30);
    if (meses < 12) return 'Publicado hace ' + meses + (meses === 1 ? ' mes' : ' meses');
    var anios = Math.floor(dias / 365);
    return 'Publicado hace ' + anios + (anios === 1 ? ' año' : ' años');
  } catch (e) { console.log('formatAntiguedad error', e); return ''; }
}

// -------------------------------
// Emoji por tipo de inmueble — versión UNIFICADA (regex de palabra completa,
// superset de la tabla exacta del viejo mapa.js y de la de mapaSimple).
// Cada grupo: un emoji y las palabras que lo activan (minúscula, sin tildes).
// Ante varias coincidencias gana la palabra más larga.
// -------------------------------
var TIPO_INMUEBLE_EMOJI = [
  { '🏡': ['casa'] },
  { '🏢': ['departamento', 'apartment', 'monoambiente', 'penthouse', 'duplex'] },
  { '🌳': ['lote', 'terreno'] },
  { '💼': ['oficina'] },
  { '🏬': ['local comercial', 'local', 'tienda'] },
  { '🏛️': ['edificio'] },
  { '🏞️': ['quinta'] },
  { '🏘️': ['ph', 'condominio'] },
  { '🏭': ['tinglado', 'deposito', 'galpon'] },
  { '🛏️': ['habitacion', 'cuarto'] },
  { '🚗': ['garaje', 'cochera'] }
];
var EMOJI_DEFECTO = '📍';

var TIPOS_INDEX = [];
TIPO_INMUEBLE_EMOJI.forEach(function (grupo) {
  Object.keys(grupo).forEach(function (emoji) {
    grupo[emoji].forEach(function (clave) {
      TIPOS_INDEX.push({
        clave: clave,
        emoji: emoji,
        re: new RegExp('(^|[^a-z])' + clave + '([^a-z]|$)')
      });
    });
  });
});
TIPOS_INDEX.sort(function (a, b) { return b.clave.length - a.clave.length; });

function emojiTipo(tipo) {
  var t = String(tipo == null ? '' : tipo).toLowerCase().trim()
    .normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (!t) return EMOJI_DEFECTO;
  for (var i = 0; i < TIPOS_INDEX.length; i++) {
    if (TIPOS_INDEX[i].re.test(t)) return TIPOS_INDEX[i].emoji;
  }
  return EMOJI_DEFECTO;
}

// Alias del viejo mapa.js: mismo resultado, ya con la tabla unificada.
function getTipoEmoji(tipo) { return emojiTipo(tipo); }

// -------------------------------
// Marca (inmobiliaria) — versión UNIFICADA.
// Orden: `brocker`/`broker` explícito de la BD > reglas por texto (marcas
// chicas) > heurísticas por URL/nombre/teléfono > Statetty.
// La shape pública no trae brocker ni agente: siempre cae a Statetty.
// -------------------------------
var PUNTEROS = {
  bo_remax: 'remax', pe_remax: 'remax',
  bo_c21: 'c21', pe_c21: 'c21',
  bo_bien: 'bieni', bo_idi: 'idi', bo_uc: 'uc',
  bo_ic: 'ic', pe_ic: 'ic',
  bo_capital: 'capital', bo_kw: 'kw', bo_sce: 'sce',
  bo_si: 'si', pe_laenc: 'laenc', pe_nexoi: 'nexoi',
  bo_houstyle: 'houstyle', bo_tub: 'tubalcon', bo_hog: 'hogaria',
  bo_mob: 'mobiliario', bo_tari: 'tariy',
  pe_ubc: 'ubicasa', pe_urb: 'urb',
  ve_remax: 'remax', ve_rah: 'rah', ve_bic: 'bic',
  ve_hab: 'hab', ve_mp: 'mp', ve_ti: 'ti'
};

// -------------------------------
// Registro dinámico de pointers (colección `pointers` en la API).
// GET /statetty/pointers devuelve [{key,enabled,urls,imagen}]; se descarga al
// cargar el script y marcaDe/pointerSrcDe lo consultan de forma síncrona.
// Las `urls` del registro ganan a las tablas estáticas; un doc deshabilitado
// suprime la marca aunque la tabla la reconozca. Sin API → solo lo estático.
// -------------------------------
var _PTR = {};
// Respaldo local del registro (las tablas estáticas quedan solo para el caso
// en que fallen juntos la API y este caché). La API devuelve `v` = epoch que
// el dashboard bumpea con «Vaciar cachés»: al cambiar, se descarta lo viejo.
var PTR_CACHE_KEY = 'stt-pointers';
function _ptrCacheLeer() {
  try {
    var c = JSON.parse(localStorage.getItem(PTR_CACHE_KEY) || 'null');
    return (c && Array.isArray(c.items)) ? c : null;
  } catch (e) { return null; }
}
function _ptrAplicar(items) {
  _PTR = {};
  (items || []).forEach(function (it) { if (it && it.key) _PTR[String(it.key).toLowerCase()] = it; });
}
function _cargarPunteros() {
  var fin = function () {};
  try {
    var base = (window.STATETTY_CONFIG && STATETTY_CONFIG.WS_API_BASE) || '';
    var cache = _ptrCacheLeer();
    if (cache) _ptrAplicar(cache.items);
    if (!base || typeof fetch !== 'function') return Promise.resolve();
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 7000) : 0;
    return fetch(base.replace(/\/?$/, '/') + 'statetty/pointers', ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (timer) clearTimeout(timer);
        if (!d || !d.ok || !Array.isArray(d.items)) return;
        if (cache && d.v && cache.v !== d.v) {
          try { localStorage.removeItem(PTR_CACHE_KEY); } catch (e) {}
        }
        _ptrAplicar(d.items);
        try { localStorage.setItem(PTR_CACHE_KEY, JSON.stringify({ v: d.v || 0, items: d.items })); } catch (e) {}
      })
      .catch(fin);
  } catch (e) { return Promise.resolve(); }
}
window.STT = window.STT || {};
window.STT.pointersReady = _cargarPunteros();

// Match del haystack contra las urls de los pointers habilitados del registro.
function _marcaPorRegistro(hay) {
  var keys = Object.keys(_PTR);
  for (var i = 0; i < keys.length; i++) {
    var p = _PTR[keys[i]];
    if (p.enabled === false || !Array.isArray(p.urls)) continue;
    for (var j = 0; j < p.urls.length; j++) {
      if (p.urls[j] && hay.indexOf(p.urls[j]) > -1) return p.key;
    }
  }
  return null;
}

// Aplica el estado del registro a una key ya resuelta: disabled → statetty.
function _puntoFinal(key) {
  var d = _PTR[String(key).toLowerCase()];
  return (d && d.enabled === false) ? 'statetty' : key;
}

// URL de la imagen del pin: la administrada (storage del API) si el registro
// la trae, si no el archivo del sitio pointer_<key>.png.
function pointerSrcDe(key) {
  var d = _PTR[String(key || '').toLowerCase()];
  return (d && d.imagen) ? d.imagen : '/assets/images/pointers/pointer_' + (key || 'statetty') + '.png';
}

// Marcas chicas: sin brocker propio en la BD, se reconocen por otros medios.
// string = substring (minúsculas); RegExp = la que escribas.
var MARCAS_EXTRA = {
  elfaro: ['el faro', '71035001', /el-?faro/i]
};

function _haystackMarca(dato) {
  if (!dato) return '';
  return (String(dato.uid || dato.URL || dato.url || '') + ' ' +
          String(dato.agentName || '') + ' ' +
          String(dato.agentPhon || dato.agentPhone || '').replace(/\D/g, '')).toLowerCase();
}

function _marcaPorTexto(hay) {
  var claves = Object.keys(MARCAS_EXTRA);
  for (var i = 0; i < claves.length; i++) {
    var pruebas = MARCAS_EXTRA[claves[i]];
    for (var j = 0; j < pruebas.length; j++) {
      var p = pruebas[j];
      if (typeof p === 'string' ? hay.indexOf(p) > -1 : p.test(hay)) return claves[i];
    }
  }
  return null;
}

function _marcaPorUrl(hay) {
  if (hay.indexOf('houstyle') > -1) return 'houstyle';
  if (hay.indexOf('c21.com') > -1 || hay.indexOf('century21') > -1) return 'c21';
  if (hay.indexOf('remax') > -1) return 'remax';
  if (hay.indexOf('bieninmuebles') > -1) return 'bieni';
  if (hay.indexOf('dueodeinmueble') > -1) return 'idi';
  if (hay.indexOf('ultracasas') > -1) return 'uc';
  if (hay.indexOf('uno.com') > -1) return 'uno';
  if (hay.indexOf('infocasas') > -1) return 'ic';
  if (hay.indexOf('sin-intermediarios') > -1) return 'si';
  if (hay.indexOf('capitalcorp') > -1) return 'capital';
  if (hay.indexOf('santa-cruz.estate') > -1) return 'sce';
  if (hay.indexOf('laencontre.com') > -1) return 'laenc';
  if (hay.indexOf('nexoinmobiliario.pe') > -1) return 'nexoi';
  if (hay.indexOf('kw.com') > -1 || hay.indexOf('kwbolivia.com') > -1) return 'kw';
  if (hay.indexOf('tubalcon') > -1) return 'tubalcon';
  if (hay.indexOf('hogaria') > -1) return 'hogaria';
  if (hay.indexOf('mobiliario') > -1) return 'mobiliario';
  if (hay.indexOf('tariy') > -1) return 'tariy';
  if (hay.indexOf('ubicasa') > -1) return 'ubicasa';
  if (hay.indexOf('urbania') > -1) return 'urb';
  if (hay.indexOf('rentahouse') > -1 || hay.indexOf('rent-a-house') > -1) return 'rah';
  if (hay.indexOf('bolsainmobiliariacaracas') > -1 || hay.indexOf('mlscaracas') > -1) return 'bic';
  if (hay.indexOf('habitaone') > -1) return 'hab';
  if (hay.indexOf('mercadopiso') > -1) return 'mp';
  if (hay.indexOf('tachirainmuebles') > -1) return 'ti';
  return null;
}

/** Marca de un inmueble (objeto) o de una URL (string). Devuelve la clave
 *  que completa `pointer_<marca>.png` ('remax','c21','ic','statetty',…). */
function marcaDe(input) {
  if (!input) return 'statetty';
  var dato = (typeof input === 'object' && input.dato) ? input.dato : input;
  if (typeof dato === 'object' && dato) {
    var brocker = String(dato.brocker || dato.broker || '').toLowerCase();
    if (PUNTEROS[brocker]) return _puntoFinal(PUNTEROS[brocker]);
  }
  var hay = (typeof input === 'string')
    ? input.toLowerCase()
    : _haystackMarca(dato);
  return _puntoFinal(_marcaPorRegistro(hay) || _marcaPorTexto(hay) || _marcaPorUrl(hay) || 'statetty');
}

// Alias del viejo mapa.js (aceptaba marker/string/dato): misma salida.
function getBrand(input) { return marcaDe(input); }

// Nombre legible de la fuente del inmueble (botón «ver en …» del popup):
// nombre administrado del registro de pointers > tabla estática > hostname
// de la URL > 'la fuente'. A diferencia de marcaDe no castiga marcas
// deshabilitadas: el pin cae a statetty pero el portal del link es el real.
var NOMBRE_MARCA = {
  remax: 'RE/MAX', c21: 'Century 21', bieni: 'Bien Inmuebles', idi: 'IDI',
  uc: 'UltraCasas', ic: 'InfoCasas', capital: 'Capital Corp',
  kw: 'Keller Williams', sce: 'Santa Cruz Estate', si: 'Sin Intermediarios',
  laenc: 'LaEncontre', nexoi: 'Nexo Inmobiliario', houstyle: 'Houstyle',
  tubalcon: 'TuBalcón', elfaro: 'El Faro', uno: 'Uno', hogaria: 'Hogaria',
  mobiliario: 'Mobiliario', tariy: 'Tariy',
  ubicasa: 'Ubicasa', statetty: 'Statetty',
  urb: 'Urbania', rah: 'Rent-A-House',
  bic: 'Bolsa Inmobiliaria de Caracas', hab: 'HabitaOne',
  mp: 'MercadoPiso', ti: 'Táchira Inmuebles'
};

function nombreFuente(dato) {
  var key = '';
  if (dato && typeof dato === 'object') {
    var brocker = String(dato.brocker || dato.broker || '').toLowerCase();
    key = PUNTEROS[brocker] || '';
  }
  if (!key) {
    var hay = _haystackMarca(dato);
    key = _marcaPorRegistro(hay) || _marcaPorTexto(hay) || _marcaPorUrl(hay) || '';
  }
  var reg = key ? _PTR[String(key).toLowerCase()] : null;
  var nombre = (reg && reg.nombre) || (key && NOMBRE_MARCA[String(key).toLowerCase()]);
  if (nombre) return nombre;
  var m = String((dato && (dato.uid || dato.URL || dato.url)) || '')
    .match(/^https?:\/\/(?:www\.)?([^/]+)/i);
  if (!m) return 'la fuente';
  return /(^|\.)statetty\.com$/i.test(m[1]) ? 'Statetty' : m[1];
}

// ── Fuente original del aviso (agregadores: hogaria→Facebook, mobiliario→portal) ──
// Host de una URL sin prefijos de espejo (www./m.): sirve para comparar si la
// fuente original es realmente otra casa que la del pin.
function _hostDe(u) {
  var m = String(u || '').match(/^https?:\/\/([^/?#]+)/i);
  return m ? m[1].toLowerCase().replace(/^www\./, '').replace(/^m\./, '') : '';
}

// Nombre corto desde el hostname cuando la marca no está en el registro:
// facebook.com → Facebook, urbania.pe → Urbania.
function _nombreDeHost(host) {
  var partes = String(host || '').split('.').filter(Boolean);
  if (!partes.length) return 'la fuente';
  var base = partes.length >= 2 ? partes[partes.length - 2] : partes[0];
  return base.charAt(0).toUpperCase() + base.slice(1);
}

// Nombre del botón «ver en <fuente original>»: portalOrigen declarado por el
// scraper > marca conocida en la URL (pointers/tabla) > hostname.
function nombreFuenteExterna(dato, url, host) {
  var p = String((dato && dato.portalOrigen) || '').trim().slice(0, 40);
  if (p) return p.charAt(0).toUpperCase() + p.slice(1);
  var key = _marcaPorRegistro(String(url).toLowerCase()) || _marcaPorUrl(String(url).toLowerCase());
  if (key) {
    var reg = _PTR[String(key).toLowerCase()];
    var nombre = (reg && reg.nombre) || NOMBRE_MARCA[String(key).toLowerCase()];
    if (nombre) return nombre;
  }
  return _nombreDeHost(host || _hostDe(url));
}

// {url, nombre} cuando el inmueble agregado trae el aviso original en OTRO
// sitio (hogaria→facebook, mobiliario→c21/remax…). null si no trae fuente
// externa o es el mismo host que el pin (misma fuente, no duplicar botón).
function fuenteExternaDe(dato) {
  var u = String((dato && dato.fuenteExterna) || '').trim();
  if (!/^https?:\/\//i.test(u)) return null;
  var host = _hostDe(u);
  if (!host || host === _hostDe(dato && (dato.uid || dato.URL || dato.url))) return null;
  return { url: u, nombre: nombreFuenteExterna(dato, u, host) };
}

// -------------------------------
// Detección de país + teléfono wa.me
// -------------------------------
var PAISES = [
  {
    code: 'BO',
    callingCode: '591',
    polygon: [
      [-57.50, -18.17], [-58.24, -16.30], [-60.16, -16.26],
      [-63.20, -12.63], [-65.34,  -9.76], [-67.17, -10.31],
      [-68.67, -12.56], [-68.88, -12.90], [-68.96, -16.50],
      [-69.39, -15.66], [-69.59, -17.58], [-69.10, -18.26],
      [-68.76, -20.37], [-68.22, -21.49], [-67.83, -22.87],
      [-64.38, -22.80], [-62.69, -22.25], [-62.27, -20.51],
      [-60.04, -19.34], [-57.50, -18.17]
    ]
  },
  {
    code: 'PE',
    callingCode: '51',
    polygon: [
      [-69.59, -17.58], [-70.37, -18.35], [-71.38, -17.77],
      [-74.12, -15.27], [-76.42, -13.82], [-79.04,  -8.39],
      [-81.25,  -6.14], [-81.41,  -4.74], [-80.30,  -3.40],
      [-78.45,  -3.87], [-75.55,  -1.56], [-75.11,  -0.06],
      [-73.07,  -2.31], [-70.69,  -3.74], [-69.53, -10.95],
      [-68.67, -12.56], [-68.88, -12.90], [-68.96, -16.50],
      [-69.39, -15.66], [-69.59, -17.58]
    ]
  },
  {
    code: 'VE',
    callingCode: '58',
    polygon: [
      [-71.90, 12.20], [-70.20, 11.80], [-68.30, 11.35],
      [-66.90, 10.55], [-64.40, 10.65], [-62.70, 10.65],
      [-61.90, 10.75], [-61.60,  9.60], [-62.40,  8.90],
      [-60.80,  8.60], [-59.90,  8.10], [-57.20,  5.90],
      [-59.80,  4.50], [-60.70,  5.25], [-61.40,  4.50],
      [-64.00,  4.45], [-63.40,  2.20], [-65.50,  0.60],
      [-66.90,  1.20], [-67.80,  1.80], [-67.30,  3.90],
      [-67.80,  4.60], [-69.90,  4.60], [-70.20,  6.80],
      [-71.20,  6.70], [-72.40,  7.40], [-71.70,  8.80],
      [-72.40,  9.00], [-71.70, 10.30], [-72.20, 11.30],
      [-71.90, 12.20]
    ]
  }
];

function puntoEnPoligono(lat, lng, poligono) {
  var dentro = false;
  for (var i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    var xi = poligono[i][0], yi = poligono[i][1];
    var xj = poligono[j][0], yj = poligono[j][1];
    if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)
      dentro = !dentro;
  }
  return dentro;
}

function detectarPais(lat, lng) {
  for (var i = 0; i < PAISES.length; i++) {
    if (puntoEnPoligono(lat, lng, PAISES[i].polygon))
      return PAISES[i];
  }
  return null;
}

/** Teléfono listo para wa.me: completa el prefijo del país del inmueble
 *  (`pais`, con fallback al prefijo de `broker`, p. ej. `BO_remax`).
 *  Devuelve `{cel, valido}`: `cel` sin el `+`. */
function telefonoConPais(dato, paises, lib) {
  var raw = (dato && dato.agentPhone ? dato.agentPhone : '').toString().trim();
  var digits = raw.replace(/\D/g, '');
  var paisCode = String((dato && dato.pais) || '').toUpperCase();
  if (!paisCode && dato && dato.broker) {
    paisCode = String(dato.broker).split('_')[0].toUpperCase();
  }
  var cfg = null;
  for (var i = 0; i < (paises || []).length; i++) {
    if (paises[i].code === paisCode) { cfg = paises[i]; break; }
  }
  var callingCode = cfg ? cfg.callingCode : null;
  var cel = '';
  var valido = false;
  if (lib) {
    var pn = null;
    if (raw.includes('+')) {
      pn = lib.parsePhoneNumberFromString(raw);
    } else if (callingCode && digits.length >= 8 && digits.length < 11) {
      pn = lib.parsePhoneNumberFromString('+' + callingCode + digits);
    } else if (digits.length >= 8) {
      pn = lib.parsePhoneNumberFromString('+' + digits);
    }
    if (pn && pn.isValid()) { cel = pn.number.slice(1); valido = true; }
  }
  return { cel: cel, valido: valido };
}

// -------------------------------
// Tippy (tooltips) — tema 'fndinm' compartido con fndInm.js
// -------------------------------
var MAPA_TIPPY_THEME = 'fndinm';
function ensureTippyTheme() {
  if (document.getElementById('mapa-tippy-theme-style')) return;
  var css =
    '.tippy-box[data-theme~="' + MAPA_TIPPY_THEME + '"]{background-color:#25282c;color:#fff;' +
    'font-size:.72rem;line-height:1.35;border-radius:6px;' +
    'box-shadow:0 2px 8px rgba(0,0,0,.25);}' +
    '.tippy-box[data-theme~="' + MAPA_TIPPY_THEME + '"] .tippy-content{padding:6px 9px;}' +
    '.tippy-box[data-theme~="' + MAPA_TIPPY_THEME + '"] .tippy-arrow{color:#25282c;}';
  var style = document.createElement('style');
  style.id = 'mapa-tippy-theme-style';
  style.textContent = css;
  document.head.appendChild(style);
}

// Inicializa tooltips dentro de un elemento del DOM (el contenido de los
// popups se genera al vuelo: hay que correrlo en cada apertura, filtrando
// los que ya tienen instancia para no duplicar).
function initPopupTooltips(rootEl) {
  if (!rootEl) return;
  var allTargets = rootEl.querySelectorAll('[data-tippy-content]');
  if (!allTargets.length) return;
  var targets = Array.prototype.filter.call(allTargets, function (el) { return !el._tippy; });
  if (!targets.length) return;
  if (window.tippy) {
    ensureTippyTheme();
    window.tippy(targets, {
      theme: MAPA_TIPPY_THEME,
      placement: 'top',
      maxWidth: 220,
      delay: [150, 0],
      touch: true,
      appendTo: function () { return document.body; }
    });
  } else {
    targets.forEach(function (el) {
      el.title = el.getAttribute('data-tippy-content');
    });
  }
}

// -------------------------------
// Portapapeles + ficha WhatsApp
// -------------------------------
function copiarTextoPortapapeles(texto) {
  texto = String(texto || '');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(texto);
  }
  return new Promise(function (resolve, reject) {
    try {
      var ta = document.createElement('textarea');
      ta.value = texto;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      resolve();
    } catch (e) { reject(e); }
  });
}

function fichaTippyFeedback(btn, msg) {
  if (!btn || !btn._tippy || !btn._tippy.setContent) return;
  btn._tippy.setContent(msg);
  setTimeout(function () {
    if (btn._tippy) btn._tippy.setContent(btn._tippyOriginal);
  }, 1500);
}

function openWsRedirect(serverUrl, waUrl) {
  fetch(serverUrl).catch(function(e) { console.log("openWsRedirect", e); });
  window.open(waUrl, "_blank");
}

// Copia al portapapeles el texto de la ficha WhatsApp de un inmueble
// llamando a statetty/inmueble/whatsapp y mostrando el resultado en el tippy.
// Con 403 sin_tiempo el mensaje lo dice: la cuenta no tiene tiempo activo.
function copyFichaWhatsApp(encId, btn) {
  var id = decodeURIComponent(encId);
  if (!id || !btn || btn.dataset.disabled) return false;
  var base = (window.STATETTY_CONFIG && window.STATETTY_CONFIG.WS_API_BASE) || '';
  var headers = { 'Content-Type': 'application/json' };
  if (window.STT && typeof window.STT.getKey === 'function') {
    var token = window.STT.getKey();
    if (token) headers['Authorization'] = 'Bearer ' + token;
  }
  if (btn._tippyOriginal === undefined) {
    btn._tippyOriginal = btn.getAttribute('data-tippy-content') || '';
  }
  btn.dataset.disabled = '1';
  return fetch(base + 'statetty/inmueble/whatsapp', {
    method: 'POST', headers: headers, body: JSON.stringify({ _id: id }),
  })
    .then(function (r) { return r.json().then(function (b) { return { status: r.status, body: b }; }); })
    .then(function (res) {
      if (res.status === 403 || (res.body && res.body.error === 'sin_tiempo')) {
        throw new Error('sin_tiempo');
      }
      if (res.status !== 200 || !res.body || res.body.ok !== true || !res.body.data || !res.body.data.texto) {
        throw new Error((res.body && res.body.error) || 'No se pudo generar el texto.');
      }
      return copiarTextoPortapapeles(res.body.data.texto);
    })
    .then(function () { fichaTippyFeedback(btn, '¡Copiado!'); })
    .catch(function (err) {
      console.log('[Statetty] [error] copyFichaWhatsApp:', err && err.message ? err.message : err);
      fichaTippyFeedback(btn, err && err.message === 'sin_tiempo' ? 'Tu cuenta no tiene tiempo activo' : 'No se pudo copiar');
    })
    .then(function () { delete btn.dataset.disabled; return false; });
}

// ── Botones del popup de inmueble ──────────────────────────────────────────
// Estilo común de los botones de acción del popup (links convertidos y
// Desactivar). `filled` pinta el fondo del color (estado activo, ej. Seleccionar).
function popupBtnStyle(color, filled) {
  var c = color || '#2c7be5';
  return 'padding:4px 10px;font-size:12px;border:1px solid ' + c +
    ';border-radius:6px;background:' + (filled ? c : '#fff') +
    ';color:' + (filled ? '#fff' : c) + ';cursor:pointer;';
}

// Botón que abre una URL en pestaña nueva (la URL viaja en data-href para no
// meter comillas dentro del onclick).
function popupBtnLink(texto, url, tippy) {
  return '<button type="button" style="' + popupBtnStyle() + '" data-href="' + url + '"' +
    (tippy ? ' data-tippy-content="' + tippy + '"' : '') +
    ' onclick="window.open(this.dataset.href,\'_blank\');return false;">' + texto + '</button>';
}

// Click de un botón «ver en …»: con data-track registra el click vía beacon
// (usrClckWsInm, igual que «📱 Contactar») y abre la URL; sin track solo abre.
function verFuentePopup(btn) {
  var d = btn && btn.dataset ? btn.dataset : {};
  if (d.track) { openWsRedirect(d.track, d.href); }
  else if (d.href) { window.open(d.href, '_blank'); }
  return false;
}

// Botón «ver en <fuente>» con telemetría: el beacon es el mismo usrClckWsInm
// del botón Contactar (inmuebleclicks), con &c=<canal> para distinguir la
// fuente clicada ('fuente' = sitio del pin, 'fuenteExt' = aviso original).
function popupBtnFuente(texto, url, trackUrl, canal) {
  var track = String(trackUrl || '');
  if (track && canal) track += '&c=' + encodeURIComponent(canal);
  return '<button type="button" style="' + popupBtnStyle() + '" data-href="' + esc(url) + '"' +
    ' data-track="' + esc(track) + '"' +
    ' onclick="return verFuentePopup(this);">' + texto + '</button>';
}

// ── Desactivar inmueble (solo confianza>=10) ───────────────────────────────
// Gate visual: el botón solo se renderiza si el usuario tiene confianza 10.
// La autorización real la hace el servidor (route_desactivarInmueble).
function puedeDesactivarInmuebles() {
  var u = window.STT && window.STT.getUsuario && window.STT.getUsuario();
  return !!(u && Number(u.confianza) >= 10);
}

// HTML del botón para los popups de inmueble; '' cuando no aplica.
function desactivarInmuebleHtml(dato) {
  if (!puedeDesactivarInmuebles() || !dato || !dato._id) return '';
  if (dato.activo === false) return '';
  return '<button type="button" class="stt-btn-desactivar" ' +
    'style="' + popupBtnStyle('#c0392b') + '" ' +
    'data-tippy-content="Marcar el inmueble como inactivo" ' +
    'onclick="return desactivarInmueble(\'' + dato._id + '\', this)">Desactivar inmueble</button>';
}

// POST statetty/desactivarInmueble (Bearer Buddy) → marca el pin como inactivo.
function desactivarInmueble(id, btn) {
  if (!id || !btn || btn.dataset.disabled) return false;
  if (!window.confirm('¿Desactivar este inmueble? Quedará marcado como inactivo.')) return false;
  var base = (window.STATETTY_CONFIG && window.STATETTY_CONFIG.WS_API_BASE) || '';
  var headers = { 'Content-Type': 'application/json' };
  if (window.STT && typeof window.STT.getKey === 'function') {
    var token = window.STT.getKey();
    if (token) headers['Authorization'] = 'Bearer ' + token;
  }
  btn.dataset.disabled = '1';
  return fetch(base + 'statetty/desactivarInmueble', {
    method: 'POST', headers: headers, body: JSON.stringify({ inmuebleID: id }),
  })
    .then(function (r) { return r.json().then(function (b) { return { status: r.status, body: b }; }); })
    .then(function (res) {
      if (res.status !== 200 || !res.body || res.body.ok !== true) {
        throw new Error((res.body && res.body.error) || 'No se pudo desactivar.');
      }
      // El pin pasa a estado inactivo: el popup perezoso (mapaAgente) re-renderiza
      // solo; marcar el dato para que emojiEstadoInmueble muestre 🔴.
      var obj = (typeof markers !== 'undefined' && markers || []).find(function (m) {
        return m.dato && String(m.dato._id) === String(id);
      });
      if (obj) obj.dato.activo = false;
      btn.textContent = res.body.yaInactivo ? 'Ya estaba inactivo' : '✔ Inmueble desactivado';
      btn.disabled = true;
    })
    .catch(function (err) {
      console.log('[Statetty] [error] desactivarInmueble:', err && err.message ? err.message : err);
      btn.textContent = 'No se pudo desactivar';
      delete btn.dataset.disabled;
    })
    .then(function () { return false; });
}
