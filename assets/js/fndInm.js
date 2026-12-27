/**
 * fndInm.js — Statetty
 * -----------------------------------------------------------------------
 * Script GLOBAL invocado desde menuUser.js. NO es exclusivo de la página
 * del mapa ni del panel del engranaje: menuUser.js lo carga e invoca en
 * TODAS las páginas donde hay un usuario logueado, porque "Buscar
 * Inmuebles" es un ítem más del menú de usuario global (igual que "Mis
 * inmuebles" o "Mis datos"), no una función exclusiva del mapa.
 *
 * Qué hace:
 *   fndInm.js solo arma el CONTENIDO (el <select> de búsquedas guardadas
 *   + el <form> con los filtros) y lo agrega dentro de un contenedor que
 *   le pasa menuUser.js. Es menuUser.js quien decide DÓNDE vive ese
 *   contenedor en cada página, según el modo de integración que ya usa
 *   para el resto de su menú:
 *
 *   - Modo TOOLBOX (solo la página del mapa, donde existe #toolbox):
 *     el contenido se envuelve en el mismo acordeón ".section >
 *     .section-header + .section-body" que usan las secciones propias
 *     de mapa.js (.section-header con toggle delegado en
 *     $(document).on('click', '.section-header', ...)). Se monta como
 *     window.STT_FND_INM.mount(containerEl, usuario, { variant: 'toolbox' }).
 *
 *   - Modo CTA / dropdown (el resto de las páginas, sin #toolbox): el
 *     contenido se monta dentro del mismo dropdown flotante que
 *     menuUser.js despliega al tocar el ícono de usuario, arriba de los
 *     demás links del menú (Mis inmuebles / Mis datos / Mapa), para
 *     aprovechar mejor el espacio al desplegar. Como ahí no existe el
 *     acordeón de mapa.js, se monta sin envoltorio de sección propia:
 *     window.STT_FND_INM.mount(containerEl, usuario, { variant: 'standalone' }).
 *
 *   En ambos casos, "Buscar Inmuebles" queda SIEMPRE visible para el
 *   usuario logueado (sujeto solo al gate temporal de pruebas que define
 *   menuUser.js), en cualquier página del sitio.
 *
 *   El contenido en sí, sea cual sea la variante, es siempre el mismo:
 *     1. Un <select> llamado "slots" (id="fndInm-slots-select") para
 *        elegir búsquedas guardadas. Por ahora va vacío (solo el
 *        placeholder); la lógica de carga/población se agrega después.
 *     2. Un formulario (id="fndInm-form") con un campo por cada parámetro
 *        que espera recibir buscarInmuebles() (ver paramfnd.md /
 *        nodeLab/servicios/statetty/inmuebles.js:639).
 *     3. Sobre los botones Buscar/Limpiar, una fila para compartir la
 *        búsqueda como JSON: «Copiar búsqueda» lleva al portapapeles los
 *        filtros + las figuras dibujadas en el mapa; «Pegar búsqueda»
 *        valida un JSON compartido y carga sus valores (con
 *        STT_FIGURAS.cargar para el área dibujada).
 *
 *   Este script NO dispara ningún AJAX todavía: el submit del formulario
 *   está prevenido y solo arma el objeto de parámetros (getParams()) y lo
 *   pasa a window.STT_FND_INM.onSearch si existe, o lo deja en consola.
 *   Eso se conecta a la API en un paso posterior.
 *
 * Toolbox interno (fieldsets), igual en ambas variantes:
 *   - Cada grupo de parámetros es un <fieldset> que funciona como un
 *     mini-acordeón: solo se ve su <legend>; al hacer click se expande
 *     mostrando sus campos, y al desplegar uno se contraen todos los
 *     demás (solo un fieldset abierto a la vez, para ahorrar espacio).
 *   - El <legend> muestra, además del título del grupo, un resumen
 *     dinámico de los valores cargados (ej. "Ubicación y radio |
 *     -17.76, -63.18 - 2Km"), así el usuario ve de un vistazo qué hay
 *     configurado sin necesidad de expandir cada grupo.
 *   - Latitud/longitud se editan en un solo input ("lat, lng"); por
 *     dentro se separan en dos inputs ocultos (name="lat" / name="lng")
 *     que son los que finalmente arma getParams().
 *   - Cada input tiene tooltip explicando cómo afecta al resultado de
 *     la búsqueda (se muestra con foco/hover en desktop y con un tap en
 *     mobile). Cada fieldset tiene su propio tooltip colgado de un
 *     ícono "ⓘ" en el legend (aparte del texto y el caret), para no
 *     interferir con el tap que abre/cierra el fieldset.
 *
 * Dependencias (tooltips):
 *   - Los tooltips usan Tippy.js (https://atomiks.github.io/tippyjs/),
 *     liviano (~10kb) y con soporte táctil de fábrica (en mobile se
 *     muestran con un tap y se cierran al tocar fuera).
 *
 *   - Tippy.js es una dependencia GLOBAL de la app (no exclusiva de
 *     fndInm.js): se carga una sola vez, en el <head> de cada página
 *     (junto con jQuery/etc.), NO en el footer y NO desde este script.
 *     Agregar en el <head>:
 *
 *       <link rel="stylesheet" href="https://unpkg.com/tippy.js@6/dist/tippy.css">
 *       <script src="https://unpkg.com/@popperjs/core@2"></script>
 *       <script src="https://unpkg.com/tippy.js@6"></script>
 *
 *   - Si por algún motivo Tippy.js no está disponible cuando corre
 *     mount() (ej. una página que todavía no la incluyó en su <head>),
 *     fndInm.js no rompe: hace fallback automático al tooltip nativo del
 *     navegador (atributo title) y deja un console.warn avisando.
 *
 * Integración:
 *   - menuUser.js reserva primero el contenedor donde va a vivir
 *     "Buscar Inmuebles" (arriba de sus propios links, en toolbox o en
 *     el dropdown según corresponda) y recién después llama a
 *     window.STT_FND_INM.mount(containerEl, usuario, { variant }).
 *     fndInm.js no asume ni un id ni una posición fija: solo agrega su
 *     contenido dentro del containerEl que recibe.
 *   - Es idempotente: si ya existe #fndInm-section en la página no
 *     vuelve a crearla (evita duplicados si el evento de sesión se
 *     dispara más de una vez).
 *
 * Personalización:
 *   - window.STT_FND_INM_DEFAULTS puede sobreescribir los valores por
 *     defecto de cualquier campo del formulario antes de que este script
 *     se ejecute, ej: window.STT_FND_INM_DEFAULTS = { dist: 2, pMax: 500000 }
 *     (para el centro también se puede pasar { lat: -17.76, lng: -63.18 })
 *   - window.STT_FND_INM.onSearch = function(params) {...} para engancharle
 *     la búsqueda real (AJAX) cuando esté lista.
 */
(function () {
  'use strict';

  // Detecta si una credencial es un JWT Buddy (tres segmentos separados por
  // punto). Si lo es, las llamadas a la API llevan Authorization: Bearer en
  // vez de ?publicKey=/body.publicKey (transición al auth Buddy).
  function isJwtToken(value) {
    return typeof value === 'string' &&
      value.split('.').length === 3 &&
      value.indexOf(' ') === -1;
  }

  // Autenticación de la key actual: devuelve { bearer, legacy } según el
  // tipo de credencial expuesta por window.STT/auth.js.
  function authCredentials() {
    var token = window.STT && typeof window.STT.getKey === 'function'
      ? window.STT.getKey()
      : (window.publicKey || null);
    if (isJwtToken(token)) return { bearer: token, legacy: null };
    return { bearer: null, legacy: token };
  }

  var SECTION_ID = 'fndInm-section';
  var FORM_ID = 'fndInm-form';
  var SLOTS_SELECT_ID = 'fndInm-slots-select';
  var STYLE_ID = 'stt-fndinm-styles';
  var TIPPY_THEME = 'fndinm';

  // ------------------------------------------------------------------
  // Definición de campos (según paramfnd.md)
  // ------------------------------------------------------------------
  // type: 'text' | 'number' | 'select' | 'checkbox' | 'hidden' | 'latlng'
  // Cada grupo se renderiza como un <fieldset> dentro de la sección.
  // - group.tooltip: texto explicativo del grupo completo (va en el ícono ⓘ del legend)
  // - group.summary(form): arma el resumen dinámico que se muestra en el legend
  // - field.tooltip: texto explicativo de ese campo puntual (va en el input, vía Tippy.js)
  var GROUPS = [
    {
      legend: 'Búsqueda por URL',
      tooltip: 'Si este campo tiene valor, es lo único que se tiene en cuenta: se ignoran todos los demás filtros y se busca el inmueble por su URL, esté activo o inactivo.',
      fields: [
        {
          name: 'url', type: 'text', label: 'URL del inmueble',
          placeholder: 'https://…',
          tooltip: 'Pega la URL del inmueble. Si se completa, el resto del formulario se ignora: se busca solo por esta URL, sin distinguir mayúsculas, activo o inactivo.'
        }
      ],
      summary: function (form) {
        var u = getVal(form, 'url');
        return u ? truncate(u, 48) : '';
      }
    },
    {
      legend: 'Ubicación y radio',
      tooltip: 'Define el centro geográfico y el radio de búsqueda alrededor de ese punto.',
      fields: [
        {
          name: 'latlng', type: 'latlng', label: 'Coordenadas (lat, lng)',
          placeholder: 'Ej: -17.76, -63.18 — vacío = centro del usuario',
          tooltip: 'Centro de búsqueda: latitud y longitud separadas por coma. Si se deja vacío, se usa el centro de la ciudad del usuario.'
        },
        {
          name: 'dist', type: 'number', label: 'Radio de búsqueda (km)', step: '0.1', min: '0', def: 1,
          tooltip: 'Radio en kilómetros alrededor del centro. Solo se incluyen inmuebles dentro de este radio.'
        }
      ],
      summary: function (form) {
        var lat = getVal(form, 'lat');
        var lng = getVal(form, 'lng');
        var dist = getVal(form, 'dist');
        var parts = [];
        var latN = parseFloat(lat), lngN = parseFloat(lng);
        if (!isNaN(latN) && !isNaN(lngN)) parts.push(latN.toFixed(2) + ', ' + lngN.toFixed(2));
        if (dist !== '') parts.push(dist + 'Km');
        return parts.join(' - ');
      }
    },
    {
      legend: 'Precio y antigüedad',
      tooltip: 'Filtra por rango de precio y por qué tan reciente es la publicación.',
      fields: [
        { name: 'pMin', type: 'number', label: 'Precio mínimo (USD)', min: '0', def: 1, tooltip: 'Excluye inmuebles con precio menor a este valor (USD).' },
        { name: 'pMax', type: 'number', label: 'Precio máximo (USD)', min: '0', def: 100000000, tooltip: 'Excluye inmuebles con precio mayor a este valor (USD).' },
        { name: 'antiguedad', type: 'number', label: 'Antigüedad máxima (meses)', min: '0', def: 3, tooltip: 'Excluye publicaciones con más antigüedad que este número de meses.' }
      ],
      summary: function (form) {
        var pMin = getVal(form, 'pMin');
        var pMax = getVal(form, 'pMax');
        var ant = getVal(form, 'antiguedad');
        var parts = [];
        if (pMin !== '' || pMax !== '') parts.push('$' + (pMin || '0') + ' - $' + (pMax || '∞'));
        if (ant !== '') parts.push(ant + ' meses');
        return parts.join(', ');
      }
    },
    {
      legend: 'Características',
      tooltip: 'Filtra por tipo y características físicas mínimas del inmueble.',
      fields: [
        {
          name: 'tipo', type: 'select', label: 'Tipo de inmueble', def: '',
          tooltip: 'Solo muestra inmuebles de este tipo. Con ACM encendido, además define el tipo del inmueble a evaluar.',
          options: [
            { value: '', label: 'Todos' },
            { value: 'casa', label: 'Casa' },
            { value: 'depto', label: 'Departamento' },
            { value: 'terreno', label: 'Terreno' },
            { value: 'quinta', label: 'Quinta' },
            { value: 'oficina', label: 'Oficina' },
            { value: 'local_comercial', label: 'Local comercial' },
            { value: 'galpon', label: 'Galpón' },
            { value: 'edificio', label: 'Edificio' }
          ]
        },
        {
          name: 'activos', type: 'select', label: 'Estado del inmueble', def: '1',
          tooltip: 'Filtra por estado del inmueble: todos, solo activos o solo inactivos.',
          options: [
            { value: '2', label: 'Todos' },
            { value: '1', label: 'Solo activos' },
            { value: '0', label: 'Solo inactivos' }
          ]
        },
        { name: 'hab', type: 'number', label: 'Dormitorios (mín.)', min: '0', tooltip: 'Solo muestra inmuebles con al menos esta cantidad de dormitorios.' },
        { name: 'banos', type: 'number', label: 'Baños (mín.)', min: '0', tooltip: 'Solo muestra inmuebles con al menos esta cantidad de baños.' },
        { name: 'amb', type: 'number', label: 'Ambientes (mín.)', min: '0', tooltip: 'Solo muestra inmuebles con al menos esta cantidad de ambientes.' },
        { name: 'anoc', type: 'number', label: 'Año de construcción (mín.)', min: '0', tooltip: 'Solo muestra inmuebles construidos en o después de este año.' }
      ],
      summary: function (form) {
        var parts = [];
        var tipo = getVal(form, 'tipo');
        if (tipo !== '') parts.push(tipo);
        var activos = getVal(form, 'activos');
        var labelMap = { '': 'Todos', '1': 'Activos', '0': 'Inactivos' };
        if (labelMap.hasOwnProperty(activos)) parts.push(labelMap[activos]);
        var map = [['hab', 'dorm'], ['banos', 'baños'], ['amb', 'amb'], ['anoc', 'año≥']];
        map.forEach(function (pair) {
          var v = getVal(form, pair[0]);
          if (v !== '') parts.push('≥' + v + ' ' + pair[1]);
        });
        return parts.join(', ');
      }
    },
    {
      legend: 'Superficies (m²)',
      tooltip: 'Filtra por superficie de construcción y de terreno.',
      fields: [
        { name: 'm2c', type: 'number', label: 'Construcción mín. (m2c)', min: '0', tooltip: 'Superficie de construcción mínima, en m².' },
        { name: 'm2cgt', type: 'number', label: 'Construcción ≥ (m2cgt)', min: '0', tooltip: 'Solo inmuebles con superficie de construcción mayor o igual a este valor.' },
        { name: 'm2clt', type: 'number', label: 'Construcción ≤ (m2clt)', min: '0', tooltip: 'Solo inmuebles con superficie de construcción menor o igual a este valor.' },
        { name: 'm2t', type: 'number', label: 'Terreno mín. (m2t)', min: '0', tooltip: 'Superficie de terreno mínima, en m².' },
        { name: 'm2tgt', type: 'number', label: 'Terreno ≥ (m2tgt)', min: '0', tooltip: 'Solo inmuebles con superficie de terreno mayor o igual a este valor.' },
        { name: 'm2tlt', type: 'number', label: 'Terreno ≤ (m2tlt)', min: '0', tooltip: 'Solo inmuebles con superficie de terreno menor o igual a este valor.' }
      ],
      summary: function (form) {
        var map = [
          ['m2c', 'constr.mín'], ['m2cgt', 'constr.≥'], ['m2clt', 'constr.≤'],
          ['m2t', 'terr.mín'], ['m2tgt', 'terr.≥'], ['m2tlt', 'terr.≤']
        ];
        var parts = [];
        map.forEach(function (pair) {
          var v = getVal(form, pair[0]);
          if (v !== '') parts.push(pair[1] + ' ' + v + 'm²');
        });
        return parts.join(', ');
      }
    },

    {
      legend: 'Índice verde',
      reqCapa: 'verde',
      tooltip: 'Exige un mínimo de verde en la zona del inmueble, según la capa Verde del mapa. En 0 o vacío no filtra.',
      fields: [
        { name: 'copaMin', type: 'slider', label: 'Verde de copas mínimo (%)', min: 0, max: 100,
          tooltip: 'Cobertura de copa arbórea vista por satélite en la zona del inmueble (0-100%). Incluye verde privado de patios e interiores de manzana.' },
        { name: 'gviMin', type: 'slider', label: 'Verde en calle mínimo (0-100)', min: 0, max: 100,
          tooltip: 'Índice de verde a la vista del peatón (Street View) en la zona del inmueble. Solo cuenta lo que se ve desde la calle.' }
      ],
      summary: function (form) {
        var parts = [];
        var copa = getVal(form, 'copaMin');
        var gvi = getVal(form, 'gviMin');
        if (copa !== '') parts.push('copas ≥' + copa + '%');
        if (gvi !== '') parts.push('calle ≥' + gvi);
        return parts.join(', ');
      }
    },

    {
      legend: 'Nivel socioeconómico',
      reqCapa: 'nse',
      tooltip: 'Exige un rango de nivel socioeconómico de la zona del inmueble, según la capa NSE del mapa (Censo 2024). En 0 o vacío no filtra.',
      fields: [
        { name: 'nseMin', type: 'slider', label: 'NSE mínimo (0-100)', min: 0, max: 100,
          tooltip: 'Percentil nacional mínimo del manzano censal donde está el inmueble. 70 = solo el 30% más alto del país.' },
        { name: 'nseMax', type: 'slider', label: 'NSE máximo (0-100)', min: 0, max: 100,
          tooltip: 'Percentil nacional máximo del manzano. Sirve para buscar en zonas humildes: 30 = solo el 30% más bajo.' }
      ],
      summary: function (form) {
        var parts = [];
        var nseMin = getVal(form, 'nseMin');
        var nseMax = getVal(form, 'nseMax');
        if (nseMin !== '' && nseMin !== '0') parts.push('NSE ≥' + nseMin);
        if (nseMax !== '' && nseMax !== '0' && nseMax !== '100') parts.push('NSE ≤' + nseMax);
        return parts.join(', ');
      }
    },

    {
      legend: 'Términos de texto',
      tooltip: 'Filtra según palabras que deben o no aparecer en la descripción del inmueble.',
      fields: [
        { name: 'whiteList', type: 'text', label: 'Debe incluir (separados por coma)', placeholder: 'ej: piscina, parrilla o quincho', preview: 'incluye', tooltip: 'Cada frase separada por coma es obligatoria. Para que baste con una entre varias, escríbelas juntas con "o": garaje o cochera. Si escribes solo un celular (con o sin código de país) o un email —también varios unidos con "o"— busca los inmuebles de ese captador sin importar la zona. También reconoce dominios y nombres de portal (ej: remax, infocasas, tubalcon.com.bo).' },
        { name: 'blackList', type: 'text', label: 'Debe excluir (separados por coma)', placeholder: 'ej: anticrético', def: 'infocasas', preview: 'excluye', tooltip: 'Excluye inmuebles cuya descripción contenga estas palabras (separadas por coma).' }
      ],
      summary: function (form) {
        var parts = [];
        var wl = getVal(form, 'whiteList');
        var bl = getVal(form, 'blackList');
        if (wl !== '') parts.push('+' + truncate(wl, 18));
        if (bl !== '') parts.push('-' + truncate(bl, 18));
        return parts.join(', ');
      }
    },
    {
      // ACM automático (plan opencode/nodelab/PLAN/acm-buscador.md): con el
      // toggle encendido, la búsqueda además pide el informe al servidor y el
      // resultado queda en window.__acmData (botón «Imprimir ACM» al final).
      // El tipo lo toma del filtro «Características» y el precio del rango
      // pMin/pMax: aquí solo van los datos reales del inmueble a evaluar
      // que la búsqueda no conoce (fusión con el viejo «Ajuste manual»).
      legend: '📈 Análisis de mercado (ACM)',
      tooltip: 'Con ACM encendido, la búsqueda además genera un análisis comparativo de mercado: competencia activa, historial de retiradas, datos de la zona y precio estimado, listo para imprimir en PDF.',
      fields: [
        { name: 'acm', type: 'checkbox', label: 'Generar ACM automático', tooltip: 'Además de buscar inmuebles, genera el informe ACM con competencia, historial, zona y estimado de precio.' },
        { name: 'acmM2c', type: 'number', label: 'm² construcción del sujeto', min: '0', tooltip: 'Superficie construida real del inmueble a evaluar. Vacío = punto medio del filtro de superficie.' },
        { name: 'acmM2t', type: 'number', label: 'm² terreno del sujeto', min: '0', tooltip: 'Superficie de terreno real del inmueble a evaluar. Vacío = punto medio del filtro de superficie.' },
        { name: 'acmDorm', type: 'number', label: 'Dormitorios del sujeto', min: '0', tooltip: 'Dormitorios reales del inmueble a evaluar (el filtro de arriba exige un mínimo; este es el dato exacto).' },
        { name: 'acmBanos', type: 'number', label: 'Baños del sujeto', min: '0', tooltip: 'Baños reales del inmueble a evaluar (el filtro de arriba exige un mínimo; este es el dato exacto).' },
        {
          name: 'acmSubtipo', type: 'select', label: 'Subtipo (construido)', tooltip: 'Solo para departamentos/oficinas/locales: ajusta con qué pool de comparables se calcula el USD/m² construido.',
          options: [
            { value: '', label: 'Todos los construidos' },
            { value: 'departamento', label: 'Departamento' },
            { value: 'oficina', label: 'Oficina' },
            { value: 'comercial', label: 'Local / tienda' }
          ]
        }
      ],
      summary: function (form) {
        if (!getChecked(form, 'acm')) return '';
        var parts = ['ACM'];
        var c = getVal(form, 'acmM2c'), t = getVal(form, 'acmM2t');
        if (c !== '' || t !== '') parts.push(c + '/' + t + 'm²');
        return parts.join(' ');
      }
    }
  ];

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------
  function getVal(form, name) {
    var el = form.elements[name];
    return el ? String(el.value).trim() : '';
  }

  function getChecked(form, name) {
    var el = form.elements[name];
    return !!(el && el.checked);
  }

  function truncate(str, max) {
    return str.length > max ? str.slice(0, max) + '…' : str;
  }

  // Misma gramática que el backend (terminosEspeciales.partirTerminos, plan
  // buscarinmuebles-listas-logicas): coma = Y entre items; dentro del item,
  // " o " (con espacios) o "|" separan alternativas — basta una. Un par de
  // paréntesis que envuelva todo el item se tolera y se quita.
  function partirTerminos(str) {
    return String(str || '').split(',')
      .map(function (part) {
        var t = part.trim();
        if (t.length > 2 && t.charAt(0) === '(' && t.charAt(t.length - 1) === ')') t = t.slice(1, -1).trim();
        return t.split(/\s+[oó]\s+|\|/i).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 2; });
      })
      .filter(function (alts) { return alts.length; });
  }

  // ------------------------------------------------------------------
  // Helpers para poblar el <select> de búsquedas guardadas
  // ------------------------------------------------------------------
  function formatPriceForLabel(val) {
    if (val === undefined || val === null || val === '') return '';
    var n = Number(val);
    if (isNaN(n)) return String(val);
    if (n >= 1000000) return Math.round(n / 1000000) + 'MM';
    if (n >= 1000) return Math.round(n / 1000) + 'K';
    return String(n);
  }

  // Slot "vacío" de búsqueda guardada: el JSON de fábrica ya no es '{}' sino
  // {blackList:'infocasas'} (misma regla que el backend, busquedaVacia.js), de
  // modo que una búsqueda recién creada o limpiada excluye ese broker salvo
  // que el usuario lo quite.
  var BLACKLIST_DEFAULT = 'infocasas';
  function esSlotVacio(jsonStr) {
    if (!jsonStr || jsonStr === '{}') return true;
    var obj = null;
    try { obj = JSON.parse(jsonStr); } catch (e) { return true; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return true;
    var keys = Object.keys(obj);
    if (!keys.length) return true;
    return keys.length === 1 && keys[0] === 'blackList' && obj.blackList === BLACKLIST_DEFAULT;
  }

  function buildSlotLabel(param) {
    if (param.nombre && String(param.nombre).trim()) return String(param.nombre).trim();
    var parts = [];
    if (param.lat !== undefined && param.lng !== undefined) {
      var latN = Number(param.lat), lngN = Number(param.lng);
      if (!isNaN(latN) && !isNaN(lngN)) parts.push(latN.toFixed(2) + ',' + lngN.toFixed(2));
    }
    var pMin = formatPriceForLabel(param.pMin);
    var pMax = formatPriceForLabel(param.pMax);
    var priceStr = '';
    if (pMin || pMax) priceStr = (pMin || '') + ' - ' + (pMax || '');
    if (priceStr) parts.push(priceStr);
    return parts.join(' | ');
  }

  function populateSlots(selectEl, usuario) {
    while (selectEl.options.length > 1) selectEl.remove(1);
    var busquedas = usuario && usuario.busquedas;
    if (!Array.isArray(busquedas)) return;
    busquedas.forEach(function (jsonStr, idx) {
      var opt = document.createElement('option');
      opt.value = jsonStr || '{}';
      opt.setAttribute('data-index', idx);
      if (esSlotVacio(jsonStr)) {
        opt.textContent = '--- Vacío ---';
      } else {
        try {
          var param = JSON.parse(jsonStr);
          opt.textContent = buildSlotLabel(param);
        } catch (e) {
          opt.textContent = '--- Vacío ---';
        }
      }
      selectEl.appendChild(opt);
    });
  }

  // Acepta "lat, lng", "lat lng" o "lat;lng"
  // ------------------------------------------------------------------
  // Status indicator helpers
  // ------------------------------------------------------------------
  var _saveTimer = null;

  function showSaveStatus(state, msg) {
    var el = document.getElementById('fndInm-save-status');
    if (!el) return;
    el.className = 'fndinm-save-status';
    if (state === 'saving') {
      el.innerHTML = '<span class="fndinm-spinner"></span>';
    } else if (state === 'success') {
      el.innerHTML = '\u2705 ' + (msg || 'guardado');
      el.classList.add('fndinm-success');
      clearTimeout(el._hideTimer);
      el._hideTimer = setTimeout(function () { el.innerHTML = ''; }, 5000);
    } else if (state === 'error') {
      el.innerHTML = '\u274c ' + (msg || 'Error al actualizar');
      el.classList.add('fndinm-error');
      clearTimeout(el._hideTimer);
      el._hideTimer = setTimeout(function () { el.innerHTML = ''; }, 5000);
    }
  }

  // Al lanzar o concluir una búsqueda las herramientas de dibujo de la #caja
  // (lápiz/pin, solo existen en la página del mapa) quedan apagadas: el click
  // siguiente sobre el mapa no debe empezar una figura por error.
  function desactivarHerramientasMapa() {
    if (window.STT_FIGURAS && typeof window.STT_FIGURAS.desactivar === 'function') {
      window.STT_FIGURAS.desactivar();
    }
  }

  function parseLatLng(str) {
    if (!str) return null;
    var parts = String(str).split(/[,;]+|\s+/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s !== ''; });
    if (parts.length < 2) return null;
    var lat = parseFloat(parts[0]);
    var lng = parseFloat(parts[1]);
    if (isNaN(lat) || isNaN(lng)) return null;
    return { lat: lat, lng: lng };
  }

  // ------------------------------------------------------------------
  // ACM automático: POST /statetty/acm en paralelo a la búsqueda normal.
  // El informe queda en window.__acmData y se imprime con acmPdf.js.
  // ------------------------------------------------------------------
  var ACM_PDF_SCRIPT = 'https://statetty.com/assets/js/acmPdf.js?v=16';

  function acmPanel() { return document.getElementById('fndInm-acm-panel'); }

  function acmPanelMsg(html) {
    var p = acmPanel();
    if (p) { p.style.display = ''; p.innerHTML = html; }
  }

  /** Arma el body del POST /statetty/acm desde los params de la búsqueda. */
  function bodyAcm(params, fig) {
    var filtros = {};
    ['lat', 'lng', 'dist', 'pMin', 'pMax', 'hab', 'banos', 'amb',
     'm2cgt', 'm2clt', 'm2tgt', 'm2tlt', 'whiteList', 'blackList', 'pais']
      .forEach(function (k) {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') filtros[k] = params[k];
      });
    // Tipo del buscador: filtra la búsqueda y a la vez define el sujeto
    // del ACM (va en filtros para que el pool de comparables sea del tipo).
    if (params.tipo) filtros.tipo = params.tipo;
    var body = { filtros: filtros };
    var sujeto = {};
    if (params.tipo) sujeto.tipoInmueble = params.tipo;
    if (params.acmSubtipo) sujeto.subtipo = params.acmSubtipo;
    if (params.acmM2c) sujeto.m2c = params.acmM2c;
    if (params.acmM2t) sujeto.m2t = params.acmM2t;
    if (params.acmDorm) sujeto.dormitorios = params.acmDorm;
    if (params.acmBanos) sujeto.banos = params.acmBanos;
    // El precio supuesto ya no se pide aparte: el servidor infiere la
    // media geométrica del rango pMin/pMax (acm/sujeto.js).
    // El puntero ACM del mapa gana como coordenada del sujeto si está puesto.
    if (window.__acmCoords && window.__acmCoords.lat !== undefined) {
      sujeto.lat = window.__acmCoords.lat;
      sujeto.lng = window.__acmCoords.lng;
    }
    if (Object.keys(sujeto).length) body.sujeto = sujeto;
    if (fig && fig.poligono && fig.poligono.length) body.poligono = fig.poligono;
    if (fig && fig.circunferencia && fig.circunferencia.length) body.circunferencia = fig.circunferencia;
    return body;
  }

  function _fmtUSD(n) {
    return n == null ? '—' : 'USD ' + Math.round(n).toLocaleString('en-US');
  }

  /** Resumen del informe en el panel + botón de impresión. */
  function renderAcmResult(d) {
    var e = d.estimacion || {}, c = d.competencia || {}, h = d.historial || {};
    var partes = [];
    if (e.valor) partes.push('<b>Estimado: ' + _fmtUSD(e.valor) + '</b> (' + (e.confianza || '—') + ')');
    // Precios diversos que antes entregaba el «Ajuste manual»: ahora los
    // calcula el servidor (escenarios sobre el valor estimado).
    var esc = [];
    if (e.rapido) esc.push('rápida ' + _fmtUSD(e.rapido));
    if (e.objetivo) esc.push('objetivo ' + _fmtUSD(e.objetivo));
    if (e.agresivo) esc.push('alto ' + _fmtUSD(e.agresivo));
    if (e.precioCierreEst) esc.push('cierre est. ' + _fmtUSD(e.precioCierreEst));
    if (esc.length) partes.push('Escenarios: ' + esc.join(' · '));
    partes.push('Competencia: ' + (c.n || 0) + ' activos' + (c.mediana ? ', mediana ' + _fmtUSD(c.mediana) : ''));
    partes.push('Historial: ' + (h.n || 0) + ' retirados' + (h.domMedianaDias ? ', mediana ' + h.domMedianaDias + ' días' : ''));
    if (d.ingreso && d.ingreso.alquilerIdeal) partes.push('Alquiler ideal: ' + _fmtUSD(d.ingreso.alquilerIdeal) + '/mes');
    acmPanelMsg(
      '<div class="fndinm-acm-resumen">' + partes.join(' · ') + '</div>' +
      '<div class="fndinm-acm-acciones">' +
      '<button type="button" id="fndInm-acm-print">🖨️ Imprimir ACM</button>' +
      (d.avisos && d.avisos.length ? '<div class="fndinm-note">' + d.avisos.join(' ') + '</div>' : '') +
      '</div>'
    );
    var btn = document.getElementById('fndInm-acm-print');
    if (btn) btn.addEventListener('click', imprimirAcm);
  }

  /** Carga acmPdf.js bajo demanda (mismo patrón que inmueblesPdf/ensureSync). */
  function imprimirAcm() {
    if (!window.__acmData) return;
    if (window.STT_ACM_PDF && typeof window.STT_ACM_PDF.imprimir === 'function') {
      window.STT_ACM_PDF.imprimir(window.__acmData);
      return;
    }
    var s = document.createElement('script');
    s.src = ACM_PDF_SCRIPT;
    s.onload = function () {
      if (window.STT_ACM_PDF) window.STT_ACM_PDF.imprimir(window.__acmData);
      else showSaveStatus('error', 'No se pudo cargar el generador de PDF.');
    };
    s.onerror = function () { showSaveStatus('error', 'No se pudo cargar el generador de PDF.'); };
    document.head.appendChild(s);
  }

  /** Dispara el análisis ACM contra el backend (en paralelo a la búsqueda). */
  function lanzarAcm(params, fig, headers) {
    acmPanelMsg('<div class="fndinm-acm-resumen">📈 Generando análisis de mercado…</div>');
    var base = window.STATETTY_CONFIG ? STATETTY_CONFIG.WS_API_BASE : '';
    fetch(base + 'statetty/acm', {
      method: 'POST', headers: headers, body: JSON.stringify(bodyAcm(params, fig))
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res.ok) {
        var msg = res.error === 'sin_tiempo'
          ? 'El informe ACM requiere cuenta con tiempo activo.'
          : 'No se pudo generar el ACM (' + (res.error || 'error') + ').';
        acmPanelMsg('<div class="fndinm-acm-resumen">⚠️ ' + msg + '</div>');
        return;
      }
      window.__acmData = res;
      renderAcmResult(res);
      // Las referencias USD/m² del servidor quedan disponibles para otros
      // consumidores (p. ej. stats de la búsqueda) vía window.ACM_INFO.
      var pm = res.estimacion && res.estimacion.pm2Ref;
      if (pm) window.ACM_INFO = { promM2T: pm.terreno, promM2C: pm.construccion, promM2D: pm.construido };
    }).catch(function () {
      acmPanelMsg('<div class="fndinm-acm-resumen">⚠️ Error de conexión generando el ACM.</div>');
    });
  }

  // ------------------------------------------------------------------
  // Estilos (mínimos, heredan tipografía/color de la página, igual que
  // el resto de #toolbox)
  // ------------------------------------------------------------------
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css =
      // Reset propio de box-sizing: fndInm.js no debe asumir que la página
      // host trae un "*{box-sizing:border-box}" global (el mapa sí lo
      // tiene vía mapa.css; el resto de las páginas, no necesariamente).
      // Sin esto, fieldsets/inputs pueden medirse distinto según la
      // página en la que se monte.
      '#' + SECTION_ID + ',#' + SECTION_ID + ' *,#' + SECTION_ID + ' *::before,' +
      '#' + SECTION_ID + ' *::after{box-sizing:border-box;}' +
      // Color de texto propio: legend/label/summary/note NO son controles
      // de formulario, así que SÍ heredan el "color" del body de la
      // página. En el mapa, #toolbox ya fija un color oscuro; en el
      // resto de las páginas el body puede ser blanco (hero/navbar), y
      // el texto quedaba blanco sobre el fondo blanco del dropdown
      // (invisible). Los inputs/selects/botones no se ven afectados por
      // esto porque los navegadores no les heredan color por defecto.
      '#' + SECTION_ID + '{color:#2b3a42;}' +
      '#' + SECTION_ID + ' .fndinm-slots{display:flex;gap:6px;align-items:center;' +
      'margin-bottom:10px;flex-wrap:wrap;}' +
      '#' + SECTION_ID + ' .fndinm-slots select{flex:1;min-width:120px;}' +
      '#' + SECTION_ID + ' fieldset{border:1px solid rgba(0,0,0,.12);border-radius:8px;' +
      'margin:0 0 8px;padding:6px 10px;}' +
      // Estado de uso de cada fieldset: borde verde cuando sus campos
      // aportan valores a la búsqueda; en modo solo-URL, borde rojo en
      // todos los demás (sus valores no se toman en cuenta) con un leve
      // tinte para que se note aun con el fieldset cerrado.
      '#' + SECTION_ID + ' fieldset.fndinm-estado-usado{border-color:#2e9e4f;' +
      'background:rgba(46,158,79,.05);}' +
      '#' + SECTION_ID + ' fieldset.fndinm-estado-ignorado{border-color:#d64545;' +
      'background:rgba(214,69,69,.05);}' +
      '#' + SECTION_ID + ' legend{display:flex;align-items:center;gap:6px;width:100%;' +
      'font-size:.82rem;font-weight:600;padding:4px 4px;opacity:.85;cursor:pointer;' +
      'user-select:none;box-sizing:border-box;}' +
      '#' + SECTION_ID + ' .fndinm-legend-title{white-space:nowrap;flex:0 0 auto;}' +
      '#' + SECTION_ID + ' .fndinm-legend-summary{flex:1 1 auto;min-width:0;font-weight:400;' +
      'opacity:.7;font-size:.78rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '#' + SECTION_ID + ' .fndinm-legend-info{flex:0 0 auto;display:inline-flex;' +
      'align-items:center;justify-content:center;width:16px;height:16px;font-size:.72rem;' +
      'line-height:1;opacity:.5;cursor:help;}' +
      '#' + SECTION_ID + ' .fndinm-legend-info:hover,' +
      '#' + SECTION_ID + ' .fndinm-legend-info:active{opacity:.9;}' +
      '#' + SECTION_ID + ' .fndinm-legend-caret{flex:0 0 auto;font-size:.7rem;margin-left:2px;' +
      'transition:transform .15s ease;opacity:.6;}' +
      '#' + SECTION_ID + ' fieldset.fndinm-fieldset-open .fndinm-legend-caret{transform:rotate(90deg);}' +
      '#' + SECTION_ID + ' .fndinm-fieldset-body{display:none;padding-top:6px;}' +
      '#' + SECTION_ID + ' fieldset.fndinm-fieldset-open .fndinm-fieldset-body{display:block;}' +
      // Un fieldset cuya capa no cubre la zona del filtro se oculta entero.
      '#' + SECTION_ID + ' fieldset.fndinm-oculto{display:none;}' +
      '#' + SECTION_ID + ' .fndinm-row{display:flex;flex-direction:column;gap:2px;margin-bottom:8px;}' +
      '#' + SECTION_ID + ' .fndinm-row:last-child{margin-bottom:0;}' +
      '#' + SECTION_ID + ' .fndinm-row label{font-size:.8rem;opacity:.8;}' +
      '#' + SECTION_ID + ' .fndinm-row input[type="text"],' +
      '#' + SECTION_ID + ' .fndinm-row input[type="number"],' +
      '#' + SECTION_ID + ' .fndinm-row select,' +
      // El <select> de "Búsquedas guardadas" (.fndinm-slots) vive FUERA de
      // cualquier .fndinm-row, así que antes quedaba afuera de este
      // selector y no recibía padding/borde/radius: se veía con el estilo
      // nativo "pelado" del navegador. Se agrega explícitamente acá.
      '#' + SECTION_ID + ' .fndinm-slots select{padding:5px 6px;border:1px solid rgba(0,0,0,.2);' +
      'border-radius:6px;font-size:.85rem;width:100%;box-sizing:border-box;}' +
      '#' + SECTION_ID + ' .fndinm-row-inline{flex-direction:row;align-items:center;gap:6px;}' +
      '#' + SECTION_ID + ' .fndinm-note{font-size:.72rem;opacity:.65;margin-top:2px;}' +
      '#' + SECTION_ID + ' .fndinm-latlng-wrapper{display:flex;flex-direction:row;align-items:center;gap:4px;}' +
      '#' + SECTION_ID + ' .fndinm-latlng-wrapper input{flex:1;}' +
      '#' + SECTION_ID + ' .fndinm-slider-wrap{display:flex;flex-direction:row;align-items:center;gap:8px;}' +
      '#' + SECTION_ID + ' .fndinm-slider-range{flex:1;min-width:0;accent-color:#4a9c4a;}' +
      '#' + SECTION_ID + ' .fndinm-slider-wrap input[type="number"]{width:64px;flex:0 0 auto;padding:5px 6px;border:1px solid rgba(0,0,0,.2);border-radius:6px;font-size:.85rem;box-sizing:border-box;}' +
      '#' + SECTION_ID + ' .fndinm-latlng-search{cursor:pointer;font-size:1rem;padding:0 4px;user-select:none;}' +
      '#' + SECTION_ID + ' .fndinm-latlng-search:hover{opacity:.7;}' +
      '#' + SECTION_ID + ' .fndinm-actions{display:flex;gap:8px;margin-top:4px;}' +
      // Antes los botones no tenían NINGÚN estilo propio (ni fondo, ni
      // borde, ni color, ni padding) más que "flex:1": dependían por
      // completo de que la página host ya tuviera un estilo global para
      // <button>, cosa que solo pasa en la página del mapa. Se agrega acá
      // un estilo base autocontenido para que se vean bien en cualquier
      // página, con var(--blue)/var(--blue-dark) como mejora progresiva
      // si la página los define (igual que hace menuUser.js) y un color
      // de respaldo fijo si no.
      '#' + SECTION_ID + ' .fndinm-actions button{flex:1;padding:9px 10px;' +
      'border:1px solid rgba(0,0,0,.15);border-radius:6px;font-size:.85rem;' +
      'cursor:pointer;background:#f4f6f7;color:inherit;' +
      'transition:background .15s ease,border-color .15s ease;}' +
      '#' + SECTION_ID + ' .fndinm-actions button:hover{background:rgba(0,0,0,.08);}' +
      '#' + SECTION_ID + ' #fndInm-btn-buscar{background:var(--blue,#17baef);' +
      'border-color:var(--blue,#17baef);color:#fff;}' +
      '#' + SECTION_ID + ' #fndInm-btn-buscar:hover{background:var(--blue-dark,#0f95bd);' +
      'border-color:var(--blue-dark,#0f95bd);}' +
      // Copiar/Pegar: acciones secundarias arriba de Buscar/Limpiar, más
      // chicas y discretas para no competir con el CTA principal.
      '#' + SECTION_ID + ' .fndinm-share button{font-size:.78rem;padding:6px 8px;' +
      'background:#fff;}' +
      // Espacio invisible después de los botones Buscar/Limpiar: cuando el
      // formulario desplegado llena todo el alto de #toolbox (que ahora
      // ocupa 100vh, ver index.html), los botones quedaban pegados al
      // borde inferior real del panel al scrollear hasta el final. Este
      // div vacío se agrega en buildForm() justo después de "actions" y
      // viaja con el contenido (no depende del padding del contenedor).
      '#' + SECTION_ID + ' .fndinm-bottom-spacer{height:28px;flex-shrink:0;}' +
      // Variante standalone (dentro del dropdown de menuUser.js): título
      // propio no interactivo + límite de alto con scroll, porque acá no
      // hay un acordeón exterior que la contenga (a diferencia de #toolbox).
      '#' + SECTION_ID + '.fndinm-standalone{max-height:min(65vh,520px);' +
      'overflow-y:auto;overflow-x:hidden;padding-bottom:8px;margin-bottom:8px;' +
      'border-bottom:1px solid rgba(0,0,0,.1);}' +
      // Header propio y clickeable de la variante standalone: acá NO hay
      // acordeón externo (el de mapa.js no existe fuera del mapa), así
      // que fndInm.js tiene que resolver su propio colapsar/expandir para
      // no ocupar todo el dropdown con el formulario siempre abierto.
      // Empieza cerrado (ver buildSection): solo el header es visible
      // hasta que el usuario lo toca.
      '#' + SECTION_ID + ' .fndinm-standalone-header{display:flex;align-items:center;' +
      'justify-content:space-between;gap:6px;cursor:pointer;user-select:none;' +
      'padding:2px 2px 8px;}' +
      '#' + SECTION_ID + ' .fndinm-standalone-title{font-weight:700;font-size:.85rem;opacity:.85;}' +
      '#' + SECTION_ID + ' .fndinm-standalone-caret{font-size:.7rem;opacity:.6;' +
      'transition:transform .15s ease;}' +
      '#' + SECTION_ID + '.fndinm-standalone-open .fndinm-standalone-caret{transform:rotate(90deg);}' +
      '#' + SECTION_ID + ' .fndinm-standalone-body{display:none;}' +
      '#' + SECTION_ID + '.fndinm-standalone-open .fndinm-standalone-body{display:block;}' +
      '#' + SECTION_ID + ' #fndInm-acm-pointer{font-size:.8rem;margin-bottom:4px;display:flex;align-items:center;gap:6px;}' +
      '#' + SECTION_ID + ' #fndInm-acm-usar-btn{padding:2px 8px;border:1px solid rgba(0,0,0,.15);border-radius:4px;cursor:pointer;background:#f4f6f7;font-size:.78rem;}' +
      '#' + SECTION_ID + ' #fndInm-acm-usar-btn:hover{background:rgba(0,0,0,.08);}' +
      // Panel del informe ACM automático: resumen de una línea + botón de
      // impresión. El bloque «Ajuste manual» es el viejo #acm-container de
      // acm.js absorbido dentro de esta sección (decisión D3 del plan).
      '#' + SECTION_ID + ' #fndInm-acm-panel{margin-top:8px;padding:8px 10px;' +
      'border:1px solid rgba(23,186,239,.45);border-radius:8px;background:rgba(23,186,239,.06);}' +
      '#' + SECTION_ID + ' .fndinm-acm-resumen{font-size:.8rem;line-height:1.4;}' +
      '#' + SECTION_ID + ' .fndinm-acm-acciones{margin-top:6px;}' +
      '#' + SECTION_ID + ' #fndInm-acm-print{padding:6px 10px;border:1px solid rgba(0,0,0,.15);' +
      'border-radius:6px;font-size:.82rem;cursor:pointer;background:#fff;color:inherit;}' +
      '#' + SECTION_ID + ' #fndInm-acm-print:hover{background:rgba(0,0,0,.08);}' +
      '#' + SECTION_ID + ' #fndInm-save-status{margin-left:auto;font-size:.78rem;display:flex;align-items:center;gap:4px;flex-shrink:0;}' +
      '#' + SECTION_ID + ' .fndinm-spinner{width:14px;height:14px;border:2px solid #ddd;border-top-color:#17baef;border-radius:50%;animation:fndinm-spin .6s linear infinite;display:inline-block;}' +
      '@keyframes fndinm-spin{to{transform:rotate(360deg)}}' +
      '@keyframes fndinm-search-spin{to{transform:rotate(360deg)}}' +
      '#' + SECTION_ID + ' .fndinm-save-status.fndinm-success{color:#28a745;}' +
      '#' + SECTION_ID + ' .fndinm-save-status.fndinm-error{color:#dc3545;}' +
      // Tema Tippy.js propio, para que los tooltips combinen con el toolbox
      // (los popups de Tippy se insertan en document.body, por eso van
      // fuera del prefijo "#SECTION_ID").
      '.tippy-box[data-theme~="' + TIPPY_THEME + '"]{background-color:#25282c;color:#fff;' +
      'font-size:.72rem;line-height:1.35;border-radius:6px;' +
      'box-shadow:0 2px 8px rgba(0,0,0,.25);}' +
      '.tippy-box[data-theme~="' + TIPPY_THEME + '"] .tippy-content{padding:6px 9px;}' +
      '.tippy-box[data-theme~="' + TIPPY_THEME + '"] .tippy-arrow{color:#25282c;}';
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ------------------------------------------------------------------
  // Construcción de un campo individual
  // ------------------------------------------------------------------
  function buildField(field) {
    var row = document.createElement('div');
    row.className = 'fndinm-row' + (field.type === 'checkbox' ? ' fndinm-row-inline' : '');

    var inputId = 'fndInm-' + field.name;

    // ---- Campo especial: lat/lng combinados en un solo input ----
    if (field.type === 'latlng') {
      var combined = document.createElement('input');
      combined.type = 'text';
      combined.id = inputId;
      if (field.placeholder) combined.placeholder = field.placeholder;
      if (field.tooltip) combined.setAttribute('data-tippy-content', field.tooltip);

      var hiddenLat = document.createElement('input');
      hiddenLat.type = 'hidden';
      hiddenLat.id = 'fndInm-lat';
      hiddenLat.name = 'lat';

      var hiddenLng = document.createElement('input');
      hiddenLng.type = 'hidden';
      hiddenLng.id = 'fndInm-lng';
      hiddenLng.name = 'lng';

      // Overrides externos: window.STT_FND_INM_DEFAULTS = { lat: -17.76, lng: -63.18 }
      var overrides = window.STT_FND_INM_DEFAULTS || {};
      var defLat = Object.prototype.hasOwnProperty.call(overrides, 'lat') ? overrides.lat : undefined;
      var defLng = Object.prototype.hasOwnProperty.call(overrides, 'lng') ? overrides.lng : undefined;
      if (defLat !== undefined && defLng !== undefined && defLat !== '' && defLng !== '') {
        combined.value = defLat + ', ' + defLng;
        hiddenLat.value = defLat;
        hiddenLng.value = defLng;
      }

      // El input visible es la fuente de verdad "para presentar/recibir";
      // los ocultos son los que efectivamente se envían.
      combined.addEventListener('input', function () {
        var parsed = parseLatLng(combined.value);
        hiddenLat.value = parsed ? parsed.lat : '';
        hiddenLng.value = parsed ? parsed.lng : '';
      });

      var llLabel = document.createElement('label');
      llLabel.setAttribute('for', inputId);
      llLabel.textContent = field.label;

      // --- Indicador de coordenadas del pointer ACM ---
      var acmPointerDiv = document.createElement('div');
      acmPointerDiv.id = 'fndInm-acm-pointer';
      acmPointerDiv.style.display = 'none';

      var acmIcon = document.createTextNode('\ud83d\udccd ACM: ');
      acmPointerDiv.appendChild(acmIcon);

      var acmCoordSpan = document.createElement('span');
      acmCoordSpan.id = 'fndInm-acm-coord-text';
      acmPointerDiv.appendChild(acmCoordSpan);

      var acmUsarBtn = document.createElement('button');
      acmUsarBtn.id = 'fndInm-acm-usar-btn';
      acmUsarBtn.type = 'button';
      acmUsarBtn.textContent = 'Usar';
      acmUsarBtn.addEventListener('click', function () {
        if (window.__acmCoords) {
          combined.value = window.__acmCoords.lat + ', ' + window.__acmCoords.lng;
          combined.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
      acmPointerDiv.appendChild(acmUsarBtn);

      if (window.__acmCoords && window.__acmCoords.lat !== undefined && window.__acmCoords.lng !== undefined) {
        acmCoordSpan.textContent = window.__acmCoords.lat + ', ' + window.__acmCoords.lng;
        acmPointerDiv.style.display = '';
      }

      row.appendChild(acmPointerDiv);
      var combinedWrapper = document.createElement('div');
      combinedWrapper.className = 'fndinm-latlng-wrapper';

      var searchBtn = document.createElement('span');
      searchBtn.className = 'fndinm-latlng-search';
      searchBtn.textContent = '\ud83d\udd0d';
      searchBtn.setAttribute('data-tippy-content', 'Mover puntero ACM a estas coordenadas');
      searchBtn.addEventListener('click', function () {
        var parsed = parseLatLng(combined.value);
        if (!parsed) return;
        window.__acmCoords = { lat: parsed.lat, lng: parsed.lng };
        if (window.__acmMarker && window.map) {
          window.__acmMarker.setLatLng([parsed.lat, parsed.lng]);
          window.map.panTo([parsed.lat, parsed.lng]);
        } else if (window.map) {
          window.map.fire('click', { latlng: L.latLng(parsed.lat, parsed.lng) });
          window.map.panTo([parsed.lat, parsed.lng]);
        }
        if (window.STT_FND_INM && typeof window.STT_FND_INM.refreshACMPointer === 'function') {
          window.STT_FND_INM.refreshACMPointer();
        }
      });

      combinedWrapper.appendChild(combined);
      combinedWrapper.appendChild(searchBtn);

      row.appendChild(llLabel);
      row.appendChild(combinedWrapper);
      row.appendChild(hiddenLat);
      row.appendChild(hiddenLng);

      if (field.note) {
        var llNote = document.createElement('div');
        llNote.className = 'fndinm-note';
        llNote.textContent = field.note;
        row.appendChild(llNote);
      }

      return row;
    }

    // ---- Deslizante + input numérico exacto (índices 0-100) ----
    // El <input type="range"> es solo la herramienta visual: el elemento con
    // name (el que getParams, aplicarFiltros y el autosave leen/escriben) es
    // el input numérico. Se mantienen sincronizados en ambos sentidos.
    if (field.type === 'slider') {
      var slWrap = document.createElement('div');
      slWrap.className = 'fndinm-slider-wrap';

      var range = document.createElement('input');
      range.type = 'range';
      range.className = 'fndinm-slider-range';
      range.min = field.min !== undefined ? field.min : 0;
      range.max = field.max !== undefined ? field.max : 100;
      range.step = field.step || 1;
      range.value = range.min;
      range.setAttribute('data-for', field.name);
      if (field.tooltip) range.setAttribute('data-tippy-content', field.tooltip);

      var numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.id = inputId;
      numInput.name = field.name;
      numInput.min = range.min;
      numInput.max = range.max;
      numInput.step = range.step;
      numInput.placeholder = 'mín. ' + range.min;
      if (field.tooltip) numInput.setAttribute('data-tippy-content', field.tooltip);

      range.addEventListener('input', function () {
        numInput.value = range.value;
        numInput.dispatchEvent(new Event('input', { bubbles: true }));
      });
      numInput.addEventListener('input', function () {
        var v = parseFloat(numInput.value);
        range.value = (numInput.value === '' || isNaN(v))
          ? range.min
          : Math.min(Math.max(v, Number(range.min)), Number(range.max));
      });

      var overridesSl = window.STT_FND_INM_DEFAULTS || {};
      if (Object.prototype.hasOwnProperty.call(overridesSl, field.name)) {
        numInput.value = overridesSl[field.name];
        range.value = numInput.value === '' ? range.min : numInput.value;
      }

      var slLabel = document.createElement('label');
      slLabel.setAttribute('for', inputId);
      slLabel.textContent = field.label;

      slWrap.appendChild(range);
      slWrap.appendChild(numInput);
      row.appendChild(slLabel);
      row.appendChild(slWrap);
      return row;
    }

    var input;

    if (field.type === 'select') {
      input = document.createElement('select');
      input.id = inputId;
      input.name = field.name;
      (field.options || []).forEach(function (opt) {
        var o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        input.appendChild(o);
      });
      if (field.def !== undefined) { input.value = field.def; input.dataset.def = field.def; }
    } else if (field.type === 'checkbox') {
      input = document.createElement('input');
      input.type = 'checkbox';
      input.id = inputId;
      input.name = field.name;
      input.checked = !!field.def;
    } else {
      input = document.createElement('input');
      input.type = field.type === 'number' ? 'number' : 'text';
      input.id = inputId;
      input.name = field.name;
      if (field.placeholder) input.placeholder = field.placeholder;
      if (field.step) input.step = field.step;
      if (field.min !== undefined) input.min = field.min;
      if (field.def !== undefined) input.value = field.def;
    }

    if (field.tooltip) input.setAttribute('data-tippy-content', field.tooltip);

    // window.STT_FND_INM_DEFAULTS permite sobreescribir el valor inicial
    var overrides2 = window.STT_FND_INM_DEFAULTS || {};
    if (Object.prototype.hasOwnProperty.call(overrides2, field.name)) {
      if (field.type === 'checkbox') input.checked = !!overrides2[field.name];
      else input.value = overrides2[field.name];
    }

    var label = document.createElement('label');
    label.setAttribute('for', inputId);
    label.textContent = field.label;

    if (field.type === 'checkbox') {
      row.appendChild(input);
      row.appendChild(label);
    } else {
      row.appendChild(label);
      row.appendChild(input);
    }

    if (field.note) {
      var note = document.createElement('div');
      note.className = 'fndinm-note';
      note.textContent = field.note;
      row.appendChild(note);
    }

    // Línea de interpretación en vivo (plan listas-logicas): muestra lo que
    // el buscador entendió — cada item obligatorio separado por "+" y los
    // grupos entre paréntesis con sus alternativas unidas por "o".
    if (field.preview) {
      var prev = document.createElement('div');
      prev.className = 'fndinm-note fndinm-preview';
      var renderPrev = function () {
        var items = partirTerminos(input.value);
        if (!items.length) { prev.style.display = 'none'; prev.textContent = ''; return; }
        prev.style.display = '';
        prev.textContent = (field.preview === 'excluye' ? 'Excluye: ' : 'Debe contener: ') +
          items.map(function (alts) {
            return alts.length > 1 ? '( ' + alts.join(' o ') + ' )' : alts[0];
          }).join('  +  ');
      };
      input.addEventListener('input', renderPrev);
      input.addEventListener('fndinm:refresh', renderPrev);
      renderPrev();
      row.appendChild(prev);
    }

    return row;
  }

  // ------------------------------------------------------------------
  // Construcción del <select> de slots (vacío por ahora)
  // ------------------------------------------------------------------
  function buildSlotsControl(usuario) {
    var wrap = document.createElement('div');
    wrap.className = 'fndinm-slots';

    var select = document.createElement('select');
    select.id = SLOTS_SELECT_ID;
    select.name = 'slots';
    select.setAttribute('data-tippy-content', 'Búsquedas guardadas: elegí una para precargar todos los campos del formulario.');

    var placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Búsquedas guardadas…';
    select.appendChild(placeholder);

    populateSlots(select, usuario);

    select.addEventListener('change', function () {
      var jsonStr = this.value;
      if (!jsonStr) return;
      var form = document.getElementById(FORM_ID);
      if (!form) return;
      var param;
      try { param = JSON.parse(jsonStr); } catch (e) { return; }
      if (!param || typeof param !== 'object') return;
      // Un slot vacío ( '{}' o solo con el defecto) se comporta como la
      // búsqueda de fábrica: blackList=infocasas.
      var vacio = esSlotVacio(jsonStr);
      if (vacio) param = { blackList: BLACKLIST_DEFAULT };

      var combined = document.getElementById('fndInm-latlng');
      if (combined && param.lat !== undefined && param.lng !== undefined) {
        var latN = Number(param.lat), lngN = Number(param.lng);
        if (!isNaN(latN) && !isNaN(lngN)) {
          combined.value = latN + ', ' + lngN;
          combined.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }

      var nombreEl = form.elements['nombre'];
      if (nombreEl) nombreEl.value = param.nombre !== undefined && param.nombre !== null ? param.nombre : '';

      // Si el título del PDF está vacío y hay nombre de búsqueda, pre-cargarlo ahí.
      var pdfTitle = document.getElementById('pdf-title');
      var nombreText = nombreEl ? String(nombreEl.value || '').trim() : '';
      if (pdfTitle && nombreText && !String(pdfTitle.value || '').trim()) {
        pdfTitle.value = nombreText;
      }

      GROUPS.forEach(function (group) {
        group.fields.forEach(function (field) {
          if (field.type === 'latlng') return;
          var el = form.elements[field.name];
          if (!el) return;
          var val = param[field.name];
          if (val === undefined || val === null) {
            if (field.type === 'checkbox') {
              el.checked = false;
            } else if (el.tagName === 'SELECT' && el.dataset.def !== undefined) {
              el.value = el.dataset.def;
            } else {
              el.value = '';
            }
          } else {
            if (field.type === 'checkbox') {
              el.checked = !!val;
            } else if (el.tagName === 'SELECT') {
              var matched = false;
              for (var i = 0; i < el.options.length; i++) {
                if (String(el.options[i].value) === String(val)) {
                  el.value = val;
                  matched = true;
                  break;
                }
              }
              if (!matched && el.dataset.def !== undefined) {
                el.value = el.dataset.def;
              }
            } else {
              el.value = val;
            }
          }
        });
      });

      if (form._fieldsetRefs) {
        refreshLegends(form, form._fieldsetRefs);
        refreshEstados(form, form._fieldsetRefs);
      }
      // Los campos se rellenaron sin eventos: refrescar las líneas de
      // interpretación de whiteList/blackList.
      ['whiteList', 'blackList'].forEach(function (n) {
        var el = form.elements[n];
        if (el) el.dispatchEvent(new Event('fndinm:refresh'));
      });

      // Slot vacío = búsqueda nueva abierta: el blackList de fábrica se
      // persiste en el slot vía auto-save (updtUsrBusqueda), igual que si
      // el usuario lo hubiera escrito a mano.
      if (vacio) {
        var blEl = form.elements['blackList'];
        if (blEl) blEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });

    wrap.appendChild(select);
    return wrap;
  }

  // ------------------------------------------------------------------
  // Tooltips (Tippy.js si está cargado; si no, fallback a title nativo)
  // ------------------------------------------------------------------
  // Tippy.js es una dependencia GLOBAL de la app (se carga una sola vez,
  // en el <head> de cada página, junto con jQuery/etc. — no es exclusiva
  // de fndInm.js). Por eso este script no intenta cargarla por su cuenta:
  // solo la usa si ya está disponible en window.tippy, y si no, avisa por
  // consola y cae al title nativo del navegador (así no rompe nada si
  // alguna página todavía no la incluye).
  function initTooltips(rootEl) {
    var targets = rootEl.querySelectorAll('[data-tippy-content]');
    if (!targets.length) return;

    if (window.tippy) {
      window.tippy(targets, {
        theme: TIPPY_THEME,
        placement: 'top',
        maxWidth: 220,
        delay: [150, 0],
        touch: true, // en mobile: se muestra con un tap, se oculta al tocar afuera
        appendTo: function () { return document.body; }
      });
    } else {
      console.warn(
        '[fndInm] Tippy.js no está cargado; los tooltips usarán el título ' +
        'nativo del navegador como respaldo. Asegurate de incluir Tippy.js ' +
        '(CSS + @popperjs/core + tippy.js) en el <head> de la página.'
      );
      targets.forEach(function (el) {
        el.title = el.getAttribute('data-tippy-content');
      });
    }
  }

  // ------------------------------------------------------------------
  // Leyendas dinámicas + acordeón de fieldsets (uno abierto a la vez)
  // ------------------------------------------------------------------
  function refreshLegends(form, fieldsetRefs) {
    fieldsetRefs.forEach(function (ref) {
      var summarySpan = ref.el.querySelector('.fndinm-legend-summary');
      if (!summarySpan) return;
      var text = '';
      if (typeof ref.group.summary === 'function') {
        try { text = ref.group.summary(form) || ''; } catch (e) { text = ''; }
      }
      summarySpan.textContent = text ? ' | ' + text : '';
    });
  }

  // Un campo "aporta" a la búsqueda si getParams() lo tomaría: texto o
  // número con valor, checkbox tildado, select con una opción elegida.
  function campoAportaValor(form, field) {
    if (field.type === 'latlng') {
      var combinado = document.getElementById('fndInm-latlng');
      return !!(combinado && String(combinado.value).trim() !== '');
    }
    var el = form.elements[field.name];
    if (!el) return false;
    if (field.type === 'checkbox') return !!el.checked;
    return String(el.value).trim() !== '';
  }

  // Pinta el estado de cada fieldset: verde si sus campos se usarán en la
  // búsqueda, rojo si el modo solo-URL los deja fuera. Sin URL, los
  // fieldsets sin valores quedan sin marca.
  // Los rangos de los campos 'slider' no llevan name: los escritos
  // programáticos (aplicarFiltros, restaurar slot, reset) tocan solo el
  // input numérico, así que el deslizante se resincroniza acá, que corre
  // después de cada llenado y de cada input/change del form.
  function syncSliders(form) {
    if (!form) return;
    var ranges = form.querySelectorAll('input.fndinm-slider-range');
    Array.prototype.forEach.call(ranges, function (r) {
      var num = form.elements[r.getAttribute('data-for')];
      if (!num) return;
      var v = parseFloat(num.value);
      r.value = (num.value === '' || isNaN(v))
        ? r.min
        : Math.min(Math.max(v, Number(r.min)), Number(r.max));
    });
  }

  // ── cobertura de filtros por ciudad (regla del dueño 2026-12-05) ──────────
  // Los fieldsets con reqCapa (índice verde, NSE) solo se ofrecen donde su
  // capa tiene datos. Punto de referencia: figuras dibujadas > campo lat/lng
  // > centro del mapa — un filtro geolocalizado en ciudad con cobertura
  // mantiene sus fieldsets aunque la vista esté en otra. Fuera de cobertura
  // el fieldset se oculta entero, salvo que ya tenga valores (un filtro
  // armado conserva su control). Si el endpoint no responde, todo visible.
  var API_CAPAS_DISP = 'statetty/capas/disponibles';
  var covFiltros = null;      // {capa: bool} última respuesta recibida
  var covPunto = null;        // {lat,lng} del último punto consultado
  var covPet = 0;             // serial de peticiones
  var covPend = false;
  var covDebounce = null;
  var covConectado = false;

  function puntoCoberturaFiltros() {
    var figApi = (window.STT_CAPAS_CACHE && window.STT_CAPAS_CACHE.fig) || null;
    if (figApi) {
      var fig = figApi.actuales();
      if (figApi.hay(fig)) {
        var bb = figApi.bbox(fig);
        return { lat: (bb.minLat + bb.maxLat) / 2, lng: (bb.minLng + bb.maxLng) / 2 };
      }
    }
    var ll = document.getElementById('fndInm-latlng');
    var p = ll && parseLatLng(ll.value);
    if (p) return p;
    return window.map ? window.map.getCenter() : null;
  }

  function pedirCoberturaFiltros(forzar) {
    if (covPend) return;
    var p = puntoCoberturaFiltros();
    if (!p) return;
    // Escala ciudad: solo se repide si el punto de referencia se movió >0,3°.
    if (!forzar && covPunto &&
        Math.abs(p.lat - covPunto.lat) < 0.3 &&
        Math.abs(p.lng - covPunto.lng) < 0.3) return;
    covPunto = { lat: p.lat, lng: p.lng };
    var miPet = ++covPet;
    var celda = Math.round(p.lat * 5) / 5 + ',' + Math.round(p.lng * 5) / 5;
    var pedir = function () {
      var base = window.STATETTY_CONFIG ? STATETTY_CONFIG.WS_API_BASE : '';
      return fetch(base + API_CAPAS_DISP + '?lat=' + p.lat + '&lng=' + p.lng)
        .then(function (r) { return r.ok ? r.json() : null; });
    };
    var CC = window.STT_CAPAS_CACHE;
    covPend = true;
    (CC ? CC.consulta('capas-disponibles', celda, pedir, { ttlMs: 10 * 60e3 }) : pedir())
      .then(function (d) {
        if (miPet !== covPet) return;
        if (d && d.capas) {
          covFiltros = d.capas;
          var form = document.getElementById(FORM_ID);
          if (form && form._fieldsetRefs) refreshEstados(form, form._fieldsetRefs);
        }
      })
      .catch(function () { /* sin cobertura: todo visible, como antes */ })
      .then(function () { covPend = false; });
  }

  function programarCoberturaFiltros(forzar, ms) {
    clearTimeout(covDebounce);
    covDebounce = setTimeout(function () { pedirCoberturaFiltros(!!forzar); }, ms || 600);
  }

  // Se engancha una sola vez: espera al mapa y repide cobertura al moverlo
  // y al cambiar las figuras (la zona del filtro puede saltar de ciudad).
  function conectarCoberturaFiltros() {
    if (covConectado) return;
    covConectado = true;
    var intentos = 0;
    var iv = setInterval(function () {
      intentos++;
      if (!window.map) { if (intentos > 80) clearInterval(iv); return; }
      clearInterval(iv);
      window.map.on('moveend', function () { programarCoberturaFiltros(false, 600); });
      document.addEventListener('stt:figuras-cambio', function () {
        programarCoberturaFiltros(true, 300);
      });
      pedirCoberturaFiltros(true);
    }, 250);
  }

  function refreshEstados(form, fieldsetRefs) {
    if (!form || !fieldsetRefs) return;
    syncSliders(form);
    var urlEl = form.elements['url'];
    var hayUrl = !!(urlEl && String(urlEl.value).trim() !== '');
    fieldsetRefs.forEach(function (ref) {
      var usado = (ref.group.fields || []).some(function (f) { return campoAportaValor(form, f); });
      // Un fieldset cuya capa no cubre la zona del filtro se oculta entero —
      // salvo que ya tenga valores (un filtro armado conserva su control).
      var oculto = !!(ref.group.reqCapa && covFiltros &&
                      covFiltros[ref.group.reqCapa] === false && !usado);
      ref.el.classList.toggle('fndinm-oculto', oculto);
      if (oculto) ref.el.classList.remove('fndinm-fieldset-open');
      ref.el.classList.remove('fndinm-estado-usado', 'fndinm-estado-ignorado');
      if (hayUrl) {
        var esUrl = (ref.group.fields || []).some(function (f) { return f.name === 'url'; });
        ref.el.classList.add(esUrl ? 'fndinm-estado-usado' : 'fndinm-estado-ignorado');
        return;
      }
      if (usado) ref.el.classList.add('fndinm-estado-usado');
    });
  }

  function attachFieldsetAccordion(form, fieldsetRefs) {
    form.addEventListener('click', function (e) {
      var legend = e.target.closest ? e.target.closest('legend') : null;
      if (!legend) return;
      e.preventDefault();
      var fieldset = legend.parentNode;
      var wasOpen = fieldset.classList.contains('fndinm-fieldset-open');
      fieldsetRefs.forEach(function (ref) {
        ref.el.classList.remove('fndinm-fieldset-open');
      });
      if (!wasOpen) fieldset.classList.add('fndinm-fieldset-open');
    });
  }

  // ------------------------------------------------------------------
  // Filtros -> formulario
  // ------------------------------------------------------------------
  /**
   * Escribe los filtros que devuelve el servidor sobre el formulario.
   * NO despacha eventos: si los despachara, el auto-save guardaría el filtro en el
   * slot activo antes de que el usuario acepte lo que le propose el normalizador.
   * @returns {number} cantidad de campos llenados
   */
  function aplicarFiltros(filtros) {
    var form = document.getElementById(FORM_ID);
    if (!form) return 0;
    var aplicados = [];
    Object.keys(filtros || {}).forEach(function (name) {
      var el = form.elements[name];
      var v = filtros[name];
      if (!el || v === null || v === undefined || v === '') return;
      if (el.type === 'checkbox') el.checked = v === true || v === 1 || v === 'true';
      else el.value = v;
      aplicados.push(name);
    });
    if (!aplicados.length) return 0;

    // El input combinado lat/lng es la fuente visible: se sincroniza sin evento.
    var combinado = document.getElementById('fndInm-latlng');
    if (combinado && aplicados.indexOf('lat') !== -1) {
      var lng = form.elements['lng'];
      combinado.value = lng && lng.value !== '' ? form.elements['lat'].value + ', ' + lng.value : '';
      aplicados.push('latlng');
    }

    if (form._fieldsetRefs) {
      form._fieldsetRefs.forEach(function (ref) {
        var campos = ref.group.fields || [];
        for (var i = 0; i < campos.length; i++) {
          if (aplicados.indexOf(campos[i].name) !== -1) {
            ref.el.classList.add('fndinm-fieldset-open');
            break;
          }
        }
      });
      refreshLegends(form, form._fieldsetRefs);
      refreshEstados(form, form._fieldsetRefs);
    }
    return aplicados.length;
  }

  /**
   * Vacía el formulario y escribe los filtros encima. Es lo que usa la #caja
   * de /maps/find/ cuando su búsqueda devuelve resultados: el formulario queda
   * representando exactamente esa búsqueda.
   *
   * Se vacía a '' campo por campo y NO con form.reset(): el reset restauraría
   * los defaults del formulario (antiguedad: 3, pMin: 1, pMax: 100000000,
   * dist: 1, activos: '1') y esos valores filtrarían de más la próxima
   * búsqueda hecha desde el propio form.
   *
   * Como aplicarFiltros, NO despacha eventos: el llenado no dispara el
   * auto-save; recién una edición manual del usuario guarda en el slot.
   * @returns {number} cantidad de campos llenados
   */
  function aplicarResultado(filtros) {
    var form = document.getElementById(FORM_ID);
    if (!form) return 0;
    // Sin claves no hay nada que colocar (búsqueda solo con polígono/círculo):
    // tampoco se vacía, para no destruir el trabajo del usuario.
    if (!Object.keys(filtros || {}).length) return 0;

    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.id === 'fndInm-userID') return;   // identidad, no es un filtro
      if (el.tagName === 'BUTTON') return;     // etiquetas de Buscar/Limpiar
      if (el.type === 'checkbox') { el.checked = false; return; }
      el.value = '';
    });

    // Al placeholder: si quedara seleccionado un slot guardado, la próxima
    // edición manual lo sobreescribiría vía auto-save.
    var sel = document.getElementById(SLOTS_SELECT_ID);
    if (sel) sel.selectedIndex = 0;

    var n = aplicarFiltros(filtros);

    // Sin lat en el resultado, el input combinado debe quedar vacío (si no
    // seguiría mostrando las coordenadas del vaciado, ", ").
    var combinado = document.getElementById('fndInm-latlng');
    if (combinado && (!form.elements['lat'] || form.elements['lat'].value === '')) {
      combinado.value = '';
    }
    if (form._fieldsetRefs) {
      refreshLegends(form, form._fieldsetRefs);
      refreshEstados(form, form._fieldsetRefs);
    }
    return n;
  }

  // ------------------------------------------------------------------
  // Compartir la búsqueda como JSON (Copiar / Pegar)
  // ------------------------------------------------------------------
  // Claves que identifican al usuario o a la sesión: nunca viajan en el JSON
  // compartido. Copiar las quita del objeto; Pegar las descarta aunque vengan
  // escritas en el texto — un JSON ajeno NO debe poder pisar la identidad del
  // usuario que lo recibe (ej. el userID oculto del form).
  var CAMPOS_PRIVADOS = ['userID', 'publicKey', 'bearer', 'searchTs'];

  // JSON completo de la búsqueda tal como la ejecuta el botón Buscar: los
  // filtros del formulario + las figuras dibujadas en el mapa, que en el
  // submit mandan por encima de la geografía lat/lng/dist.
  function jsonDeBusqueda() {
    var params = getParams();
    CAMPOS_PRIVADOS.forEach(function (k) { delete params[k]; });
    var fig = (typeof window.STT_MAP_FIGURAS === 'function') ? window.STT_MAP_FIGURAS() : null;
    if (fig) {
      if (Array.isArray(fig.poligono) && fig.poligono.length) params.poligono = fig.poligono;
      if (Array.isArray(fig.circunferencia) && fig.circunferencia.length) params.circunferencia = fig.circunferencia;
    }
    return params;
  }

  // Extrae el objeto de búsqueda de un texto (portapapeles). Tolera texto
  // alrededor del JSON: el caso típico es el mensaje de WhatsApp copiado
  // entero ("mirá esta búsqueda: {…}, avisame qué te parece").
  // Devuelve { params } o { error: 'vacio' | 'json' }.
  function parsearJsonCompartido(texto) {
    var s = String(texto || '').trim();
    if (!s) return { error: 'vacio' };
    var obj = null;
    try { obj = JSON.parse(s); }
    catch (e) {
      var i = s.indexOf('{'), j = s.lastIndexOf('}');
      if (i > -1 && j > i) {
        try { obj = JSON.parse(s.slice(i, j + 1)); } catch (e2) { return { error: 'json' }; }
      } else return { error: 'json' };
    }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { error: 'json' };
    CAMPOS_PRIVADOS.forEach(function (k) { delete obj[k]; });
    return { params: obj };
  }

  // Cuántas claves del JSON tienen un campo del formulario donde caer con
  // valor. Las figuras no son campos: cuentan aparte (se restauran en el mapa).
  function camposAplicables(params) {
    var form = document.getElementById(FORM_ID);
    if (!form) return 0;
    var n = 0;
    Object.keys(params || {}).forEach(function (name) {
      if (name === 'poligono' || name === 'circunferencia') return;
      var v = params[name];
      if (v === null || v === undefined || v === '') return;
      var el = form.elements[name];
      if (el && el.tagName !== 'BUTTON' && el.type !== 'submit') n++;
    });
    return n;
  }

  // Cuántas figuras del JSON son restaurables (mismo filtro que aplica
  // STT_FIGURAS.cargar al dibujarlas: polígonos con ≥3 puntos válidos,
  // círculos con centro válido y radio ≥ RADIO_MIN).
  function figurasRestaurables(params) {
    var min = (window.STT_FIGURAS && window.STT_FIGURAS.RADIO_MIN) || 20;
    var n = 0;
    (Array.isArray(params.poligono) ? params.poligono : []).forEach(function (p) {
      var pts = (p && Array.isArray(p.puntos) ? p.puntos : []).filter(function (q) {
        return q && isFinite(Number(q.lat)) && isFinite(Number(q.lng));
      });
      if (pts.length >= 3) n++;
    });
    (Array.isArray(params.circunferencia) ? params.circunferencia : []).forEach(function (c) {
      if (c && isFinite(Number(c.lat)) && isFinite(Number(c.lng)) &&
          isFinite(Number(c.radio)) && Number(c.radio) >= min) n++;
    });
    return n;
  }

  // Portapapeles: navigator.clipboard exige contexto seguro (HTTPS). Si no
  // está disponible o el permiso es denegado, se cae a execCommand/prompt.
  function copiarAlPortapapeles(texto) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = texto;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, fallback);
    }
    return Promise.resolve(fallback());
  }

  function leerDelPortapapeles() {
    function manual() {
      var t = window.prompt('Pega aquí el JSON de la búsqueda compartida:');
      return t || '';
    }
    if (navigator.clipboard && navigator.clipboard.readText) {
      return navigator.clipboard.readText().catch(manual);
    }
    return Promise.resolve(manual());
  }

  // Persiste lo pegado en la lista de búsquedas guardadas. El slot elegido se
  // SOBREESCRIBE por completo (replace:true — el endpoint fusiona por defecto
  // y una mezcla dejaría vivas claves viejas que el JSON no trae). Sin slot
  // elegido se usa el primero vacío; si no hay ninguno, lo pegado queda solo
  // en el formulario sin persistir.
  function guardarPegadoEnSlot(params, idxSel, msg) {
    var sel = document.getElementById(SLOTS_SELECT_ID);
    var idx = (typeof idxSel === 'number' && !isNaN(idxSel)) ? idxSel : -1;
    var targetOpt = null;
    if (sel) {
      for (var i = 0; i < sel.options.length; i++) {
        var o = sel.options[i];
        var di = o.getAttribute('data-index');
        if (di === null) continue;   // placeholder
        var diN = parseInt(di, 10);
        if (diN === idx) { targetOpt = o; break; }
        // sin slot elegido: cae al primero vacío
        if (idx < 0 && esSlotVacio(o.value)) { idx = diN; targetOpt = o; break; }
      }
    }
    var pk = window.STT && window.STT.getKey && window.STT.getKey();
    if (idx < 0 || !pk || !targetOpt) { showSaveStatus('success', msg); return; }
    showSaveStatus('saving');
    var base = window.STATETTY_CONFIG ? STATETTY_CONFIG.WS_API_BASE : '';
    var body = { i: idx, data: params, replace: true };
    var headers = { 'Content-Type': 'application/json' };
    if (isJwtToken(pk)) { headers['Authorization'] = 'Bearer ' + pk; }
    else { body.publicKey = pk; }
    fetch(base + 'statetty/updtUsrBusqueda', {
      method: 'POST', headers: headers, body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res.ok) { showSaveStatus('error', 'Cargada, pero no se pudo guardar en tu lista'); return; }
      var json = JSON.stringify(params);
      targetOpt.value = json;
      targetOpt.textContent = buildSlotLabel(params);
      sel.selectedIndex = Array.prototype.indexOf.call(sel.options, targetOpt);
      var usuario = window.STT && window.STT.getUsuario && window.STT.getUsuario();
      if (usuario && Array.isArray(usuario.busquedas) && idx >= 0 && idx < usuario.busquedas.length) {
        usuario.busquedas[idx] = json;
      }
      showSaveStatus('success', msg);
    }).catch(function () {
      showSaveStatus('error', 'Cargada, pero no se pudo guardar en tu lista');
    });
  }

  // Click de «Pegar búsqueda»: valida el texto y solo si contiene al menos un
  // dato aplicable toca el formulario y las figuras. Un texto inválido, vacío
  // o sin campos del form no destruye lo que el usuario ya tenía cargado.
  // Pegar una búsqueda sin figuras también limpia las que estén dibujadas:
  // lo pegado define por completo el área de la búsqueda.
  function pegarBusqueda() {
    leerDelPortapapeles().then(function (texto) {
      var r = parsearJsonCompartido(texto);
      if (r.error === 'vacio') { showSaveStatus('error', 'No se encontró texto para pegar.'); return; }
      if (r.error) { showSaveStatus('error', 'El texto pegado no es un JSON válido.'); return; }
      var params = r.params;
      var puedeFig = window.STT_FIGURAS && typeof window.STT_FIGURAS.cargar === 'function';
      var nCampos = camposAplicables(params);
      var nFigPrev = figurasRestaurables(params);
      if (!nCampos && !(puedeFig && nFigPrev)) {
        showSaveStatus('error', 'El JSON no contiene ningún dato de búsqueda aplicable.');
        return;
      }
      // El slot elegido se captura ANTES de aplicarResultado, que lo resetea al
      // placeholder (así la carga programada no pisa una guardada por accidente:
      // acá el reemplazo es a propósito y va con replace:true).
      var sel = document.getElementById(SLOTS_SELECT_ID);
      var optSel = sel && sel.options && sel.options[sel.selectedIndex];
      var idxSel = optSel ? parseInt(optSel.getAttribute('data-index'), 10) : NaN;
      var figs = { poligono: params.poligono, circunferencia: params.circunferencia };
      delete params.poligono;
      delete params.circunferencia;
      var nFig = puedeFig ? window.STT_FIGURAS.cargar(figs) : 0;
      aplicarResultado(params);
      var msg = 'Búsqueda cargada';
      if (nFig) msg += ' con ' + nFig + ' figura' + (nFig > 1 ? 's' : '') + ' en el mapa';
      // Un JSON de solo figuras no toca los slots: guardan filtros, no área.
      if (Object.keys(params).length) guardarPegadoEnSlot(params, idxSel, msg);
      else showSaveStatus('success', msg);
    });
  }

  // ------------------------------------------------------------------
  // Construcción del formulario completo
  // ------------------------------------------------------------------
  function buildForm(usuario) {
    var form = document.createElement('form');
    form.id = FORM_ID;
    form.setAttribute('autocomplete', 'off');

    // userID: no se pide en el form, se resuelve solo con el usuario logueado
    var userIdInput = document.createElement('input');
    userIdInput.type = 'hidden';
    userIdInput.id = 'fndInm-userID';
    userIdInput.name = 'userID';
    userIdInput.value = (usuario && (usuario._id || usuario.userID)) || '';
    form.appendChild(userIdInput);

    var nombreRow = document.createElement('div');
    nombreRow.className = 'fndinm-row';

    var nombreLabel = document.createElement('label');
    nombreLabel.setAttribute('for', 'fndInm-nombre');
    nombreLabel.textContent = 'Nombre de la búsqueda';

    var nombreInput = document.createElement('input');
    nombreInput.type = 'text';
    nombreInput.id = 'fndInm-nombre';
    nombreInput.name = 'nombre';
    nombreInput.placeholder = 'Ej: Casas en Santa Cruz';
    nombreInput.setAttribute('data-tippy-content', 'Un nombre para identificar esta búsqueda. Si se deja vacío, se genera automáticamente desde los filtros.');

    nombreRow.appendChild(nombreLabel);
    nombreRow.appendChild(nombreInput);
    form.appendChild(nombreRow);

    var fieldsetRefs = [];

    GROUPS.forEach(function (group) {
      var fieldset = document.createElement('fieldset');
      var legend = document.createElement('legend');

      var titleSpan = document.createElement('span');
      titleSpan.className = 'fndinm-legend-title';
      titleSpan.textContent = group.legend;

      var summarySpan = document.createElement('span');
      summarySpan.className = 'fndinm-legend-summary';

      var caretSpan = document.createElement('span');
      caretSpan.className = 'fndinm-legend-caret';
      caretSpan.textContent = '▸';

      legend.appendChild(titleSpan);
      legend.appendChild(summarySpan);

      // Ícono de info aparte: tiene su propio tooltip explicando el grupo
      // completo, y frena la propagación del click para no disparar el
      // toggle del acordeón (que también escucha clicks sobre el legend).
      if (group.tooltip) {
        var infoSpan = document.createElement('span');
        infoSpan.className = 'fndinm-legend-info';
        infoSpan.textContent = 'ⓘ';
        infoSpan.setAttribute('data-tippy-content', group.tooltip);
        infoSpan.setAttribute('aria-label', group.tooltip);
        infoSpan.addEventListener('click', function (e) { e.stopPropagation(); });
        legend.appendChild(infoSpan);
      }

      legend.appendChild(caretSpan);
      fieldset.appendChild(legend);

      var bodyDiv = document.createElement('div');
      bodyDiv.className = 'fndinm-fieldset-body';
      group.fields.forEach(function (field) {
        bodyDiv.appendChild(buildField(field));
      });
      fieldset.appendChild(bodyDiv);

      form.appendChild(fieldset);
      fieldsetRefs.push({ group: group, el: fieldset });
    });

    attachFieldsetAccordion(form, fieldsetRefs);

    // Recalcular leyendas y estado de uso ante cualquier cambio
    form.addEventListener('input', function (e) {
      refreshLegends(form, fieldsetRefs);
      refreshEstados(form, fieldsetRefs);
      // Cambiar el lat/lng del filtro puede saltar de ciudad: repide cobertura.
      if (e.target && e.target.id === 'fndInm-latlng') programarCoberturaFiltros(true, 800);
    });
    form.addEventListener('change', function () {
      refreshLegends(form, fieldsetRefs);
      refreshEstados(form, fieldsetRefs);
    });

    // --- Auto-save debounced por campo editado ---
    var _pendingData = null;

    function enqueueSave(fieldData) {
      if (!_pendingData) _pendingData = {};
      Object.assign(_pendingData, fieldData);
      clearTimeout(_saveTimer);
      _saveTimer = setTimeout(function () {
        if (!_pendingData) return;
        var pk = window.STT && window.STT.getKey && window.STT.getKey();
        if (!pk) return;
        var sel = document.getElementById('fndInm-slots-select');
        var opt = sel && sel.options[sel.selectedIndex];
        // Sin slot elegido (placeholder «Búsquedas guardadas…») la búsqueda
        // en curso es la del slot 0 — igual que en el bot, donde nuevaBusqueda
        // unshiftea y busClrSlt/iniciarb trabajan sobre busquedas[0]. Antes el
        // placeholder caía en parseInt(null)=NaN y el save salía con i:null
        // (parametros_invalidos): ninguna edición sin slot elegido persistía.
        var idx = opt ? parseInt(opt.getAttribute('data-index'), 10) : 0;
        if (isNaN(idx)) idx = 0;
        var savedData = _pendingData;
        _pendingData = null;
        showSaveStatus('saving');
        var base = window.STATETTY_CONFIG ? STATETTY_CONFIG.WS_API_BASE : '';
        var body = { i: idx, data: savedData };
        var headers = { 'Content-Type': 'application/json' };
        if (isJwtToken(pk)) { headers['Authorization'] = 'Bearer ' + pk; }
        else { body.publicKey = pk; }
        fetch(base + 'statetty/updtUsrBusqueda', {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(body)
        }).then(function (r) { return r.json(); }).then(function (res) {
          showSaveStatus(res.ok ? 'success' : 'error', res.ok ? 'Guardado' : 'Error');
          if (res.ok) {
            var usuario = window.STT && window.STT.getUsuario && window.STT.getUsuario();
            if (usuario && Array.isArray(usuario.busquedas) && idx >= 0 && idx < usuario.busquedas.length) {
              try {
                var current = JSON.parse(usuario.busquedas[idx]);
                Object.assign(current, savedData);
                usuario.busquedas[idx] = JSON.stringify(current);
              } catch (_) {}
            }
            var sel_ = document.getElementById('fndInm-slots-select');
            if (sel_) {
              for (var i_ = 0; i_ < sel_.options.length; i_++) {
                var opt_ = sel_.options[i_];
                if (parseInt(opt_.getAttribute('data-index'), 10) === idx) {
                  try {
                    var param_ = JSON.parse(opt_.value);
                    Object.assign(param_, savedData);
                    opt_.value = JSON.stringify(param_);
                    opt_.textContent = buildSlotLabel(param_);
                  } catch (_) {}
                  break;
                }
              }
            }
          }
        }).catch(function () {
          showSaveStatus('error', 'Error al actualizar');
        });
      }, 1500);
    }

    // Adjuntar listeners de auto-save a cada campo del form
    function attachSaveListeners(root) {
      var els = root.querySelectorAll('input, select, textarea');
      Array.prototype.forEach.call(els, function (el) {
        if (el.type === 'hidden' || el.type === 'button' || el.type === 'submit' || el.type === 'reset' || el.id === 'fndInm-slots-select') return;
        if (el.type === 'range') return; // deslizante espejo: el autosave va por el input numérico
        if (el.id === 'fndInm-latlng') {
          el.addEventListener('input', function () {
            var parsed = parseLatLng(el.value);
            if (parsed) enqueueSave({ lat: parsed.lat, lng: parsed.lng });
          });
        } else if (el.type === 'checkbox') {
          var chk = {};
          chk[el.name] = el.checked;
          el.addEventListener('change', function () { chk[el.name] = el.checked; enqueueSave(chk); });
        } else {
          el.addEventListener('input', function () {
            var o = {}; o[el.name] = el.value === '' ? null : el.value; enqueueSave(o);
          });
          el.addEventListener('change', function () {
            var o = {}; o[el.name] = el.value === '' ? null : el.value; enqueueSave(o);
          });
        }
      });
    }
    attachSaveListeners(form);

    // «Abrir una nueva búsqueda»: el form arranca en estado de fábrica y
    // blackList ya muestra infocasas por `def`, pero ese valor solo se veía —
    // ningún evento lo mandaba a la API. Si la búsqueda actual (slot 0, como
    // en el bot) está vacía, se despacha `input` para que el auto-save la
    // persista como una edición manual. Con slot 0 ocupado no se toca nada:
    // la búsqueda guardada manda sobre el defecto del form.
    var slot0 = usuario && Array.isArray(usuario.busquedas) ? usuario.busquedas[0] : '{}';
    if (esSlotVacio(slot0)) {
      var blInit = form.elements['blackList'];
      if (blInit) {
        blInit.value = BLACKLIST_DEFAULT;
        blInit.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }

    form.addEventListener('reset', function () {
      // Esperar a que el navegador aplique el reset nativo antes de
      // resincronizar el input combinado lat/lng y las leyendas.
      setTimeout(function () {
        var combined = document.getElementById('fndInm-latlng');
        if (combined) combined.dispatchEvent(new Event('input', { bubbles: true }));
        ['whiteList', 'blackList'].forEach(function (n) {
          var el = form.elements[n];
          if (el) el.dispatchEvent(new Event('fndinm:refresh'));
        });
        refreshLegends(form, fieldsetRefs);
        refreshEstados(form, fieldsetRefs);
      }, 0);
    });

    // Estado inicial de las leyendas y de uso (según defaults/overrides)
    refreshLegends(form, fieldsetRefs);
    refreshEstados(form, fieldsetRefs);
    form._fieldsetRefs = fieldsetRefs;
    // Cobertura por ciudad de los fieldsets con reqCapa (verde, NSE):
    // espera al mapa, consulta una vez y repide al mover vista/figuras.
    conectarCoberturaFiltros();

    // Fila secundaria, justo encima de Buscar/Limpiar: compartir la búsqueda
    // como JSON entre usuarios (ej. por WhatsApp) o que soporte le pase una
    // búsqueda armada a alguien que recién empieza.
    var shareActions = document.createElement('div');
    shareActions.className = 'fndinm-actions fndinm-share';

    var btnCopiar = document.createElement('button');
    btnCopiar.type = 'button';
    btnCopiar.id = 'fndInm-btn-copiar';
    btnCopiar.textContent = '📋 Copiar búsqueda';
    btnCopiar.setAttribute('data-tippy-content', 'Copia al portapapeles el JSON completo de esta búsqueda, incluidas las figuras dibujadas en el mapa, para compartirla o guardarla.');
    btnCopiar.addEventListener('click', function () {
      var json;
      try { json = JSON.stringify(jsonDeBusqueda()); }
      catch (e) { showSaveStatus('error', 'No se pudo armar el JSON de la búsqueda.'); return; }
      copiarAlPortapapeles(json).then(function (ok) {
        showSaveStatus(ok ? 'success' : 'error',
          ok ? 'Búsqueda copiada al portapapeles' : 'No se pudo copiar al portapapeles.');
      });
    });

    var btnPegar = document.createElement('button');
    btnPegar.type = 'button';
    btnPegar.id = 'fndInm-btn-pegar';
    btnPegar.textContent = '📥 Pegar búsqueda';
    btnPegar.setAttribute('data-tippy-content', 'Pega el JSON de una búsqueda compartida y carga sus valores en este formulario (reemplaza también el área dibujada en el mapa).');
    btnPegar.addEventListener('click', pegarBusqueda);

    shareActions.appendChild(btnCopiar);
    shareActions.appendChild(btnPegar);
    form.appendChild(shareActions);

    var actions = document.createElement('div');
    actions.className = 'fndinm-actions';

    var linkActions = document.createElement('div');
    linkActions.className = 'fndinm-actions';
    var btnLink = document.createElement('button');
    btnLink.type = 'button';
    btnLink.id = 'fndInm-btn-link';
    btnLink.textContent = 'Link de búsqueda';
    var linkResult = document.createElement('div');
    linkResult.setAttribute('aria-live', 'polite');
    btnLink.addEventListener('click', function () {
      var token = window.STT && window.STT.getKey && window.STT.getKey();
      if (!token) { showSaveStatus('error', 'Debes iniciar sesión para crear el enlace.'); return; }
      var filtros = jsonDeBusqueda();
      var base = window.STATETTY_CONFIG ? STATETTY_CONFIG.WS_API_BASE : '';
      btnLink.disabled = true;
      linkResult.textContent = 'Preparando enlace…';
      fetch(base + 'statetty/linkBusqueda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ filtros: filtros })
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res.ok || !res.urlCorta) throw new Error('No se pudo crear el enlace.');
        linkResult.textContent = '';
        var enlace = document.createElement('a');
        enlace.href = res.urlCorta;
        enlace.textContent = res.urlCorta;
        enlace.target = '_blank';
        enlace.rel = 'noopener';
        linkResult.appendChild(enlace);
        copiarAlPortapapeles(res.urlCorta).then(function (ok) {
          if (ok) linkResult.appendChild(document.createTextNode(' · Copiado'));
        });
      }).catch(function () {
        linkResult.textContent = 'No se pudo crear el enlace. Intenta de nuevo.';
      }).finally(function () { btnLink.disabled = false; });
    });
    linkActions.appendChild(btnLink);
    form.appendChild(linkActions);
    form.appendChild(linkResult);

    var btnBuscar = document.createElement('button');
    btnBuscar.type = 'submit';
    btnBuscar.id = 'fndInm-btn-buscar';
    btnBuscar.textContent = '🔎 Buscar';
    btnBuscar.setAttribute('data-tippy-content', 'Ejecuta la búsqueda de inmuebles con los filtros configurados arriba.');

    var btnReset = document.createElement('button');
    btnReset.type = 'button';
    btnReset.id = 'fndInm-btn-reset';
    btnReset.textContent = '↺ Limpiar';
    btnReset.setAttribute('data-tippy-content', 'Restablece todos los filtros a sus valores por defecto.');
    btnReset.addEventListener('click', function () {
      if (confirm('¿Seguro deseas vaciar este filtro? No se podrá recuperar lo borrado.')) {
        form.reset();
        // La búsqueda limpiada no queda del todo vacía: su blackList arranca
        // con el defecto (infocasas), igual que un slot nuevo del backend. El
        // input se despacha para que el auto-save lo escriba en el slot.
        var blReset = form.elements['blackList'];
        if (blReset) {
          blReset.value = BLACKLIST_DEFAULT;
          blReset.dispatchEvent(new Event('input', { bubbles: true }));
        }
        var combined = document.getElementById('fndInm-latlng');
        if (combined) combined.dispatchEvent(new Event('input', { bubbles: true }));
        refreshLegends(form, fieldsetRefs);
        refreshEstados(form, fieldsetRefs);
      }
    });

    actions.appendChild(btnBuscar);
    actions.appendChild(btnReset);
    form.appendChild(actions);

    // Panel del informe ACM: vacío/oculto hasta que una búsqueda con el
    // toggle ACM encendido devuelva datos (window.__acmData).
    var acmPanelDiv = document.createElement('div');
    acmPanelDiv.id = 'fndInm-acm-panel';
    acmPanelDiv.style.display = 'none';
    form.appendChild(acmPanelDiv);

    var bottomSpacer = document.createElement('div');
    bottomSpacer.className = 'fndinm-bottom-spacer';
    bottomSpacer.setAttribute('aria-hidden', 'true');
    form.appendChild(bottomSpacer);

    function buildSearchOverlay() {
      var overlay = document.createElement('div');
      overlay.id = 'fndInm-search-overlay';
      overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.6);z-index:99999;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:16px;cursor:wait;';
      var spinner = document.createElement('div');
      spinner.style.cssText = 'width:48px;height:48px;border:4px solid rgba(255,255,255,0.3);border-top-color:#17baef;border-radius:50%;animation:fndinm-search-spin .8s linear infinite;';
      var msg = document.createElement('div');
      msg.style.cssText = 'color:#fff;font-size:1.1rem;font-family:sans-serif;text-align:center;';
      msg.textContent = 'Realizando búsqueda, un momento por favor';

      var slowBox = document.createElement('div');
      slowBox.style.cssText = 'display:none;color:#fff;font-family:sans-serif;text-align:center;max-width:320px;';
      var slowMsg = document.createElement('div');
      slowMsg.style.cssText = 'margin-bottom:14px;font-size:1.05rem;';
      slowMsg.textContent = 'Eso está tomando más tiempo de lo normal, ¿deseas seguir esperando o cancelar la búsqueda?';
      var slowActions = document.createElement('div');
      slowActions.style.cssText = 'display:flex;gap:10px;justify-content:center;';
      var btnWait = document.createElement('button');
      btnWait.type = 'button';
      btnWait.textContent = 'Seguir esperando';
      btnWait.style.cssText = 'padding:8px 14px;border-radius:6px;border:none;background:#17baef;color:#fff;cursor:pointer;font-size:.95rem;';
      var btnCancel = document.createElement('button');
      btnCancel.type = 'button';
      btnCancel.textContent = 'Cancelar búsqueda';
      btnCancel.style.cssText = 'padding:8px 14px;border-radius:6px;border:1px solid #fff;background:transparent;color:#fff;cursor:pointer;font-size:.95rem;';
      slowActions.appendChild(btnWait);
      slowActions.appendChild(btnCancel);
      slowBox.appendChild(slowMsg);
      slowBox.appendChild(slowActions);

      overlay.appendChild(spinner);
      overlay.appendChild(msg);
      overlay.appendChild(slowBox);

      overlay._spinner = spinner;
      overlay._msg = msg;
      overlay._slowBox = slowBox;
      overlay._btnWait = btnWait;
      overlay._btnCancel = btnCancel;
      return overlay;
    }

    // Sigue indagando cada 4s mientras no se cancele; sin límite de intentos.
    function pollSearchReady(base, pk, searchTs, overlay, controller, isCancelled, onDone) {
      var creds = authCredentials();
      var firstCred = pk || creds.legacy || creds.bearer;
      var MAPA_URL = 'https://statetty.com/';
      function check() {
        if (isCancelled()) return;
        var url = base + 'statetty/buscarInmueble/status?searchTs=' + searchTs;
        var opts = { signal: controller.signal };
        if (creds.bearer) {
          url += '&bearer=1';
          opts.headers = { 'Authorization': 'Bearer ' + creds.bearer };
        } else {
          url += '&publicKey=' + encodeURIComponent(firstCred || '');
        }
        fetch(url, opts)
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (isCancelled()) return;
            if (res.ready) {
              if (onDone) onDone();
              // Página del mapa (/maps/find): mapa.js expone recargarMapa (init) y
              // repinta con los resultados nuevos sin recargar. El overlay se mantiene
              // tapando el mapa viejo hasta que el repintado termina; si falla, se
              // cae a la navegación de siempre. El resto de páginas no tiene el hook.
              if (typeof window.recargarMapa === 'function') {
                window.recargarMapa().then(function () { overlay.remove(); }, function () {
                  overlay.remove();
                  window.location.href = MAPA_URL;
                });
                return;
              }
              overlay.remove();
              window.location.href = MAPA_URL;
            } else {
              setTimeout(check, 4000);
            }
          }).catch(function () {
            if (isCancelled()) return;
            setTimeout(check, 4000);
          });
      }
      setTimeout(check, 4000);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      desactivarHerramientasMapa();
      var params = getParams();
      // Búsqueda solo por URL: si el campo URL tiene valor es lo ÚNICO que se
      // envía — ningún otro filtro se valida (el backend ignora hasta
      // activo/inactivo, antigüedad, precio y geografía). Se conserva
      // `nombre` porque es la etiqueta de la búsqueda, no un filtro.
      var busquedaSoloUrl = !!params.url;
      if (busquedaSoloUrl) {
        var nombreUrl = params.nombre;
        params = { url: params.url };
        if (nombreUrl) params.nombre = nombreUrl;
      }
      // Superficie dibujada en el mapa (plan figuras-sobrescriben-geografia, D3): si hay
      // figuras mandan ellas; las coords/radio del form no se envían ni se guardan.
      var fig = (typeof window.STT_MAP_FIGURAS === 'function') ? window.STT_MAP_FIGURAS() : null;
      var hayFiguras = !!(fig && ((fig.poligono && fig.poligono.length) ||
                                  (fig.circunferencia && fig.circunferencia.length)));
      if (hayFiguras && !busquedaSoloUrl) {
        params.poligono = fig.poligono;
        params.circunferencia = fig.circunferencia;
        delete params.lat;
        delete params.lng;
        delete params.dist;
      }
      var pk = window.STT && window.STT.getKey && window.STT.getKey();
      if (!pk) {
        showSaveStatus('error', 'Debes iniciar sesión para buscar.');
        return;
      }

      var overlay = buildSearchOverlay();
      document.body.appendChild(overlay);

      var controller = new AbortController();
      var cancelled = false;
      var slowTimer = null;

      function isCancelled() { return cancelled; }

      function showSlowPrompt() {
        overlay._spinner.style.display = 'none';
        overlay._msg.style.display = 'none';
        overlay._slowBox.style.display = 'block';
      }
      function hideSlowPrompt() {
        overlay._spinner.style.display = '';
        overlay._msg.style.display = '';
        overlay._slowBox.style.display = 'none';
      }
      function armSlowTimer() {
        clearTimeout(slowTimer);
        slowTimer = setTimeout(showSlowPrompt, 30000);
      }
      function cancelSearch() {
        cancelled = true;
        clearTimeout(slowTimer);
        controller.abort();
        overlay.remove();
        desactivarHerramientasMapa();
      }

      overlay._btnCancel.addEventListener('click', cancelSearch);
      overlay._btnWait.addEventListener('click', function () {
        hideSlowPrompt();
        armSlowTimer();
      });

      armSlowTimer();

      var creds = authCredentials();
      if (creds.bearer) {
        params.bearer = creds.bearer;
        delete params.publicKey;
      } else if (creds.legacy) {
        params.publicKey = creds.legacy;
      }
      var searchTs = Date.now();
      params.searchTs = searchTs;

      var base = window.STATETTY_CONFIG ? STATETTY_CONFIG.WS_API_BASE : '';
      var headers = { 'Content-Type': 'application/json' };
      if (creds.bearer) headers['Authorization'] = 'Bearer ' + creds.bearer;
      fetch(base + 'statetty/buscarInmueble', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(params),
        signal: controller.signal
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (cancelled) return;
        if (!res.ok || !res.searchTs) {
          clearTimeout(slowTimer);
          overlay.remove();
          desactivarHerramientasMapa();
          // superficie_invalida (D5): el servidor explica por qué se descartó la figura.
          // sin_tiempo: la cuenta perdió su tiempo activo con la página abierta.
          var msg = (res.avisos && res.avisos[0]) || 'Error al iniciar la búsqueda.';
          if (res.error === 'sin_tiempo') msg = 'Tu cuenta no tiene tiempo activo. Adquiere más tiempo para buscar con datos completos.';
          showSaveStatus('error', msg);
          return;
        }
        // ACM automático: en paralelo al polling de la búsqueda normal.
        if (params.acm) lanzarAcm(params, fig, headers);
        pollSearchReady(base, pk, res.searchTs, overlay, controller, isCancelled, function () { clearTimeout(slowTimer); });
      }).catch(function () {
        if (cancelled) return;
        clearTimeout(slowTimer);
        overlay.remove();
        desactivarHerramientasMapa();
        showSaveStatus('error', 'Error de conexión. Verifica tu conexión e intenta de nuevo.');
      });
    });

    return form;
  }

  // ------------------------------------------------------------------
  // Lectura del formulario -> objeto de parámetros para buscarInmuebles
  // ------------------------------------------------------------------
  function getParams() {
    var form = document.getElementById(FORM_ID);
    if (!form) return {};

    var params = {};
    var numberFields = ['dist', 'antiguedad', 'pMin', 'pMax', 'hab', 'banos', 'amb',
      'm2c', 'm2t', 'm2clt', 'm2cgt', 'm2tlt', 'm2tgt', 'anoc', 'copaMin', 'gviMin',
      'nseMin', 'nseMax', 'acmM2c', 'acmM2t', 'acmDorm', 'acmBanos'];
    // lat/lng siguen siendo dos campos independientes a nivel de datos;
    // solo la presentación/edición está unificada en un input "latlng".
    var textFields = ['nombre', 'lat', 'lng', 'userID', 'agenciaID', 'agenteID', 'inmuebleID',
      'whiteList', 'blackList', 'ciudad', 'url', 'tipo', 'acmSubtipo'];
    var boolFields = ['acm'];

    textFields.forEach(function (name) {
      var el = form.elements[name];
      if (el && el.value !== '') params[name] = el.value.trim();
    });

    numberFields.forEach(function (name) {
      var el = form.elements[name];
      if (el && el.value !== '') {
        var n = parseFloat(el.value);
        if (!isNaN(n)) params[name] = n;
      }
    });

    boolFields.forEach(function (name) {
      var el = form.elements[name];
      if (el) params[name] = !!el.checked;
    });

    var activosEl = form.elements['activos'];
    if (activosEl && activosEl.value !== '') params.activos = parseInt(activosEl.value, 10);

    return params;
  }

  // ------------------------------------------------------------------
  // Construcción de la sección completa
  // ------------------------------------------------------------------
  // variant 'toolbox': se monta dentro de #toolbox (página del mapa) y se
  //   envuelve en el mismo acordeón ".section > .section-header +
  //   .section-body" que usa mapa.js, para heredar su toggle (delegado
  //   en document, ver cabecera del archivo).
  // variant 'standalone': se monta dentro del dropdown del menú de
  //   usuario (resto de páginas), donde no existe el acordeón de
  //   mapa.js. No lleva .section-header propio (ya está dentro de un
  //   dropdown que el propio menuUser.js abre/cierra); solo un título
  //   no interactivo arriba del selector de slots y el formulario.
  // El viejo bloque «📈 ACM» del toolbox (calculadora manual) ya no existe
  // en mapaToolbox.html: sus campos del sujeto (m², dorm, baños, subtipo)
  // se fusionaron en el fieldset ACM del formulario y los precios diversos
  // los entrega el endpoint en estimacion.escenarios.
  function buildSection(usuario, opts) {
    var variant = (opts && opts.variant === 'standalone') ? 'standalone' : 'toolbox';

    var section = document.createElement('div');
    section.id = SECTION_ID;

    if (variant === 'toolbox') {
      section.className = 'section';

      var header = document.createElement('div');
      header.className = 'section-header';
      header.style.display = 'flex';
      header.style.alignItems = 'center';
      header.style.gap = '6px';
      var headerTitle = document.createTextNode('🔎 Buscar Inmuebles');
      var saveStatus = document.createElement('span');
      saveStatus.id = 'fndInm-save-status';
      header.appendChild(headerTitle);
      header.appendChild(saveStatus);

      var body = document.createElement('div');
      body.className = 'section-body';
      body.appendChild(buildSlotsControl(usuario));
      body.appendChild(buildForm(usuario));

      section.appendChild(header);
      section.appendChild(body);
    } else {
      section.className = 'fndinm-standalone';

      var header = document.createElement('div');
      header.className = 'fndinm-standalone-header';
      header.setAttribute('role', 'button');
      header.setAttribute('tabindex', '0');
      header.setAttribute('aria-expanded', 'false');
      header.setAttribute('aria-controls', SECTION_ID + '-standalone-body');

      var title = document.createElement('span');
      title.className = 'fndinm-standalone-title';
      title.textContent = '🔎 Buscar Inmuebles';

      var saveStatus = document.createElement('span');
      saveStatus.id = 'fndInm-save-status';

      var caret = document.createElement('span');
      caret.className = 'fndinm-standalone-caret';
      caret.textContent = '▸';

      header.appendChild(title);
      header.appendChild(saveStatus);
      header.appendChild(caret);

      var body = document.createElement('div');
      body.className = 'fndinm-standalone-body';
      body.id = SECTION_ID + '-standalone-body';
      body.appendChild(buildSlotsControl(usuario));
      body.appendChild(buildForm(usuario));

      // Colapsado por defecto: en modo standalone no hay acordeón externo
      // (el de mapa.js no existe fuera del mapa) que lo mantenga cerrado
      // hasta que el usuario lo pida, así que fndInm.js resuelve esto
      // por su cuenta con un simple toggle de clase.
      function toggle() {
        var isOpen = section.classList.toggle('fndinm-standalone-open');
        header.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }
      header.addEventListener('click', toggle);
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
  // mount(containerEl, usuario, opts)
  //   - containerEl: nodo donde insertar la sección. Lo decide quien
  //     llama (menuUser.js); fndInm.js no asume dónde vive.
  //   - opts.variant: 'toolbox' (default) | 'standalone' (ver arriba).
  function mount(containerEl, usuario, opts) {
    if (document.getElementById(SECTION_ID)) return false; // ya montada
    if (!containerEl) containerEl = document.getElementById('toolbox');
    if (!containerEl) return false;

    injectStyles();
    var section = buildSection(usuario, opts);
    containerEl.appendChild(section);
    initTooltips(section);
    iniciarBusquedaDesdeUrl();
    return true;
  }

  // El formulario se monta después de resolver la sesión. La búsqueda se
  // ejecuta una sola vez, usando el mismo submit que el botón Buscar.
  function iniciarBusquedaDesdeUrl() {
    if (window.location.pathname !== '/' || window.__sttBusquedaUrlIniciada) return;
    var raw = new URLSearchParams(window.location.search).get('buscar');
    if (!raw) return;
    var parsed = parsearJsonCompartido(raw);
    if (parsed.error || !parsed.params) {
      showSaveStatus('error', 'El enlace de búsqueda no es válido.');
      return;
    }
    var params = parsed.params;
    var figs = { poligono: params.poligono, circunferencia: params.circunferencia };
    delete params.poligono;
    delete params.circunferencia;
    if (!camposAplicables(params) && !figurasRestaurables(figs)) {
      showSaveStatus('error', 'El enlace no contiene filtros de búsqueda.');
      return;
    }
    if (figurasRestaurables(figs) && (!window.map || !window.STT_FIGURAS)) {
      // El mapa puede terminar de cargar después del menú.
      setTimeout(iniciarBusquedaDesdeUrl, 250);
      return;
    }
    if (typeof window.STT_FIGURAS !== 'undefined' && window.map) window.STT_FIGURAS.cargar(figs);
    aplicarResultado(params);
    window.__sttBusquedaUrlIniciada = true;
    var form = document.getElementById(FORM_ID);
    if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  window.STT_FND_INM = window.STT_FND_INM || {};
  window.STT_FND_INM.mount = mount;
  window.STT_FND_INM.getParams = getParams;
  // La #caja de /maps/find/ vacía el formulario y lo llena con los filtros de
  // su resultado (mapa.js → initCajaFind.buscar). Ver aplicarResultado().
  window.STT_FND_INM.aplicarResultado = aplicarResultado;
  window.STT_FND_INM.refreshACMPointer = function () {
    var el = document.getElementById('fndInm-acm-coord-text');
    var div = document.getElementById('fndInm-acm-pointer');
    if (!el || !div) return;
    if (window.__acmCoords && window.__acmCoords.lat !== undefined && window.__acmCoords.lng !== undefined) {
      el.textContent = window.__acmCoords.lat + ', ' + window.__acmCoords.lng;
      div.style.display = '';
    } else {
      div.style.display = 'none';
    }
  };
  // window.STT_FND_INM.onSearch se define desde afuera cuando se conecte el AJAX real.
})();
