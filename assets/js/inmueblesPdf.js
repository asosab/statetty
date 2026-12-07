// ---------------------------------------------
// inmueblesPdf.js - Generador de brochure PDF con selección de columnas
// ---------------------------------------------

// Cache de imágenes del propio API (reemplaza al proxy Netlify, que cobraba
// y cerró): el servidor descarga la remota una vez y la sirve como local.
function proxify(url) {
  if (!url) return url;
  var base = (window.STATETTY_CONFIG && STATETTY_CONFIG.WS_API_BASE) || 'https://api.statetty.com/api/';
  return base + 'imagenes/imagen/remota?url=' + encodeURIComponent(url);
}


/** --------------------------------------------------------------------------------------------- initPDFFormPersistence
 * Persiste campos PDF en localStorage
 */
  function initPDFFormPersistence(){ try {
    const map=[
      {id:"pdf-title",key:"pdf_title"},
      {id:"pdf-agent",key:"pdf_agent"},
      {id:"pdf-agency",key:"pdf_agency"},
      {id:"pdf-cellphone",key:"pdf_cellphone"}
    ];

    map.forEach(f=>{
      const el=document.getElementById(f.id);
      if(!el)return;

      const saved=localStorage.getItem(f.key);
      if(saved!==null)el.value=saved;

      el.addEventListener("input",function(){
        localStorage.setItem(f.key,this.value||"");
      });
    });

    // Tras aplicar lo persistido, si agente/agencia/celular siguen vacíos,
    // se completan con los datos del usuario en sesión (user.js)
    fillPDFAgentFieldsFromUser(getUsuarioActual());

  } catch (e) {console.log('initPDFFormPersistence error',e);} }

/** --------------------------------------------------------------------------------------- getUsuarioActual
 * Devuelve el usuario en sesión expuesto por user.js, si ya está disponible
 */
  function getUsuarioActual(){
    try{
      return (window.STT && typeof window.STT.getUsuario==="function") ? window.STT.getUsuario() : null;
    }catch(e){return null;}
  }

/** --------------------------------------------------------------------------------- fillPDFAgentFieldsFromUser
 * Rellena pdf-agent, pdf-agency y pdf-cellphone con datos del usuario en sesión
 * (según el modelo tgUserModel.js), SOLO si el campo está vacío
 * (no pisa lo persistido en localStorage ni lo escrito a mano).
 */
  function fillPDFAgentFieldsFromUser(usuario){ try {
    if(!usuario)return;

    const nombreCompleto=[usuario.first_name,usuario.last_name].filter(Boolean).join(" ").trim();
    var titulo = usuario.nombre || "";

    const campos=[
      {id:"pdf-title",    valor: titulo},
      {id:"pdf-agent",    valor: nombreCompleto || usuario.username || ""},
      {id:"pdf-agency",   valor: usuario.agencia || ""},
      {id:"pdf-cellphone",valor: usuario.waphone || ""}
    ];

    campos.forEach(f=>{
      const el=document.getElementById(f.id);
      if(!el)return;
      if(el.value && el.value.trim()!=="")return; // ya tiene valor, no se toca
      if(!f.valor)return;

      el.value=f.valor;
      localStorage.setItem("pdf_"+f.id.replace("pdf-",""),f.valor);
    });

  } catch (e) {console.log('fillPDFAgentFieldsFromUser error',e);} }

// Si user.js aún no había resuelto el fetch cuando se pintó el selector de columnas,
// se completan los campos en cuanto llegue el evento (respetando lo ya escrito/persistido)
document.addEventListener("statetty:key-ready",function(e){
  const usuario=e && e.detail ? e.detail.usuario : null;
  if(usuario) fillPDFAgentFieldsFromUser(usuario);
});

/** --------------------------------------------------------------------------------------------------- drawFooterAgente
 * Dibuja pie de página con datos desde inputs PDF
 * @param {Object} doc
 */
  function drawFooterAgente(doc){ try {
    const na=$("#pdf-agent").val()||"",ag=$("#pdf-agency").val()||"",an=$("#pdf-cellphone").val()||"";
    const txt=pdfSafe([na,ag,an].filter(Boolean).join(" · ")); if(!txt)return;
    const w=doc.internal.pageSize.getWidth(),h=doc.internal.pageSize.getHeight();
    doc.setFont("helvetica","normal"); doc.setFontSize(9);
    doc.text(txt,w-10,h-5,{align:"right"});
  } catch (e) {console.log('drawFooterAgente error',e);} }

async function urlToBase64(url) {
  const resp = await fetch(proxify(url));
  const blob = await resp.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function cropToSquare(base64, w, h) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = function () {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = side;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, sx, sy, side, side, 0, 0, side, side);

      resolve(canvas.toDataURL("image/jpeg"));
    };
    img.src = base64;
  });
}

/**
 * Mantiene limpio el cache de fotos en localStorage
 * - Conserva solo las últimas N entradas
 * - Borra las más antiguas para evitar QuotaExceededError
 */
function limpiarFotoCache(max = 50) {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("fotoCache_")) {
      keys.push({ key: k, time: localStorage.getItem(k + "_ts") || 0 });
    }
  }

  // ordenar por timestamp ascendente (antiguos primero)
  keys.sort((a, b) => parseInt(a.time) - parseInt(b.time));

  if (keys.length > max) {
    const toDelete = keys.slice(0, keys.length - max);
    toDelete.forEach(obj => {
      localStorage.removeItem(obj.key);
      localStorage.removeItem(obj.key + "_ts");
    });
    console.log(`🧹 Cache fotos limpiado, eliminadas ${toDelete.length} entradas antiguas`);
  }
}


function loadScript(url) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${url}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = url;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Error al cargar ${url}`));
    document.head.appendChild(script);
  });
}

function showLoader() {
  if (document.getElementById("pdf-loader")) return;
  const loader = document.createElement("div");
  loader.id = "pdf-loader";
  loader.innerHTML = `
    <div style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); 
                display:flex; justify-content:center; align-items:center; z-index:9999; font-size:18px; color:#333;">
      ⏳ Generando PDF, por favor espere...
    </div>
  `;
  document.body.appendChild(loader);
}

function hideLoader() {
  const loader = document.getElementById("pdf-loader");
  if (loader) loader.remove();
}

// ---------------------------------------------
// Campos disponibles para selección
// ---------------------------------------------
const camposDisponibles = [
  { key: "foto",            label: "Foto",            index: 1 },
  { key: "Titulo",          label: "Título",          index: 2 },
  { key: "nombre",          label: "Nombre",          index: 3 },
  { key: "precio",          label: "Precio",          index: 4 },
  { key: "dir",             label: "Dirección",       index: 5 },
  { key: "m2construccion",  label: "m² construc.",    index: 6 },
  { key: "m2terreno",       label: "m² terreno",      index: 7 },
  { key: "precioM2C",       label: "USD/m² constr.",  index: 8 },
  { key: "precioM2T",       label: "USD/m² terr.",    index: 9 },
  { key: "ambientes",       label: "Ambientes",       index: 10 },
  { key: "dormitorios",     label: "Dormitorios",     index: 11 },
  { key: "baños",           label: "Baños",           index: 12 },
  { key: "broker",          label: "Agencia",         index: 13 },
  { key: "agentName",       label: "Agente",          index: 14 },  
  { key: "agentPhone",      label: "Teléfono",        index: 15 },
  { key: "URL",             label: "URL",             index: 16 },
  { key: "lat",             label: "Latitud",         index: 17 },
  { key: "lng",             label: "Longitud",        index: 18 },
  { key: "des",             label: "Descripción",     index: 19 },
  { key: "fechaIngreso",    label: "Fecha ingreso",   index: 20 },
  { key: "tiempoOfertado",  label: "Meses ofertado",  index: 21 },
  { key: "tipoInmueble",    label: "Tipo inmueble",   index: 22 },
  { key: "tipoNegocio",     label: "Tipo negocio",    index: 23 },
  { key: "anoc",            label: "Año de construc.",index: 24 },
];

/** ----------------------------------------------------------------------------------------------- nombreArchivoSeguro
 * Sanitiza una etiqueta para usarla como nombre de archivo: sin acentos, espacios y caracteres
 * inadecuados → "_", máx 80 chars. Devuelve "" si queda vacío (el caller decide el fallback).
 */
function nombreArchivoSeguro(nombre) {
  return (nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

/** ----------------------------------------------------------------------------------------------- pdfSafe
 * Texto seguro para jsPDF (fuentes WinAnsi): quita emojis y símbolos que el
 * PDF dibuja como «þ». Conserva ASCII, Latin-1 (acentos, ñ, ¿) y puntuación
 * CP1252 común; colapsa los espacios dobles que deja el strip.
 */
function pdfSafe(v) {
  return (v == null ? '' : String(v))
    .replace(/\t/g, ' ')
    .replace(/[^\x0A\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, '')
    .replace(/[^\S\n]{2,}/g, ' ')   // colapsa espacios, preserva \n (saltos de línea)
    .trim();
}

/** ----------------------------------------------------------------------------------------------- tsvEnLineas
 * Construye el texto TSV (CRLF) con TODAS las columnas de cada inmueble (unión de claves reales, sin depender
 * de la selección de columnas del PDF), ordenado por precio ascendente. Devuelve null si no hay datos.
 */
function tsvEnLineas(inmuebles) {
  if (!Array.isArray(inmuebles) || inmuebles.length === 0) return null;

  var ordenados = inmuebles.slice().sort(function (a, b) {
    return (parseInt(a.precio) || 0) - (parseInt(b.precio) || 0);
  });

  var claves = [];
  ordenados.forEach(function (row) {
    Object.keys(row).forEach(function (k) {
      if (claves.indexOf(k) === -1) claves.push(k);
    });
  });

  var limpiar = function (v) {
    if (v === null || v === undefined) return '';
    return String(v)
      .replace(/[\t\r\n]+/g, ' ')
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  var lineas = [claves.join('\t')];
  ordenados.forEach(function (row) {
    lineas.push(claves.map(function (k) { return limpiar(row[k]); }).join('\t'));
  });

  return lineas.join('\r\n');
}

/** ----------------------------------------------------------------------------------------------- copiarTSV
 * Copia los datos del TSV al portapapeles. Devuelve una Promise que resuelve con true si se copió.
 */
function copiarTSV(inmuebles) {
  var tsv = tsvEnLineas(inmuebles);
  if (tsv === null) {
    console.log("[Statetty] [warn] copiarTSV: no hay datos para exportar");
    return Promise.resolve(false);
  }
  return navigator.clipboard.writeText(tsv).then(function () { return true; });
}

/** ----------------------------------------------------------------------------------------------- descargarTSV
 * Exporta un .tsv con TODAS las columnas de cada inmueble (no depende de la selección de columnas del PDF),
 * ordenado por precio ascendente. El caller decide qué datos pasar según el check "Mostrar todos".
 * nombreArchivo (opcional): etiqueta base del archivo (se sanitiza en modo seguro).
 */
function descargarTSV(inmuebles, nombreArchivo) {
  try {
    var tsv = tsvEnLineas(inmuebles);
    if (tsv === null) {
      console.log("[Statetty] [warn] descargarTSV: no hay datos para exportar");
      return;
    }

    var blob = new Blob(['\uFEFF' + tsv], { type: 'text/tab-separated-values;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = (nombreArchivoSeguro(nombreArchivo) || 'inmuebles') + '.tsv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (e) {
    console.log("[Statetty] [error] descargarTSV:", e);
  }
}

/** ------------------------------------------------------------------------------------------- initPDFACMImageToggle
 * Muestra u oculta el input de imagen ACM según el checkbox
 */
  function initPDFACMImageToggle() {
    try {

      $(document).on("change","#pdf-include-acm",function(){
        if($(this).prop("checked")){$("#pdf-acm-img-wrap").show();}
        else{$("#pdf-acm-img-wrap").hide();}
      });

    } catch (e) {console.log("Error initPDFACMImageToggle:", e);}
  }

/** -------------------------------------------------------------------------------------------- syncPDFACMVisibility
 * Muestra u oculta opciones PDF del ACM según exista estimado
 */
  function syncPDFACMVisibility() {
    try {

      const txt=$("#acm-estimado").text().trim();
      if(txt && txt!=="Estimado: -"){$("#pdf-acm-option").show();}
      else{$("#pdf-acm-option").hide();$("#pdf-include-acm").prop("checked",false);$("#pdf-acm-img-wrap").hide();}

    } catch (e) {console.log("Error syncPDFACMVisibility:", e);}
  }


function renderColumnSelector() {
  if (document.getElementById("column-selector")) return;

  const container = document.createElement("div");
  container.id = "column-selector";
  container.style.marginTop = "10px";
  const totalInmuebles = Array.isArray(locations) ? locations.length : 0;

  container.innerHTML = `
    <div style="margin-bottom:8px;">
      <b>Mostrar en PDF:</b><br>
      <label><input type="checkbox" id="pdf-show-all">Mostrar todos (${totalInmuebles})</label>
      <br>

      <div style="display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;margin-top:6px;">
        <div>Título:</div><input type="text" id="pdf-title" value="">
        <div>Agente:</div><input type="text" id="pdf-agent" value="">
        <div>Agencia:</div><input type="text" id="pdf-agency" value="">
        <div>Celular:</div><input type="text" id="pdf-cellphone" value="">
      </div>

      <div id="pdf-acm-option" style="display:none;">
        <label><input type="checkbox" id="pdf-include-acm"> Incluir resultado del ACM</label>

        <div id="pdf-acm-img-wrap" style="display:none;margin-top:4px;">
          Link imagen para inmueble ACM:
          <input type="text" id="pdf-acm-img" style="max-width:40ch;">
        </div>
      </div>
    </div>

    <b>Selecciona campos a incluir:</b><br>
  `;

  const grid = document.createElement("div");
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(3, 1fr)";
  grid.style.gap = "6px 12px";

  camposDisponibles.forEach(campo => {
    const id = "chk-" + campo.key;
    let saved = localStorage.getItem("col_" + campo.key);
    if (saved !== null) saved = saved === "true";

    const isChecked = saved !== null
      ? saved
      : (window.columnasConfig && campo.key in window.columnasConfig
          ? window.columnasConfig[campo.key]
          : true);

    const label = document.createElement("label");
    label.innerHTML = `
      <input type="checkbox" id="${id}" data-key="${campo.key}" ${isChecked ? "checked" : ""}>
      ${campo.label}
    `;
    grid.appendChild(label);

    setTimeout(() => {
      const chk = document.getElementById(id);
      chk.addEventListener("change", function () {
        localStorage.setItem("col_" + campo.key, this.checked);
      });
    }, 0);
  });

  container.appendChild(grid);
  const box = document.getElementById("sel-box");
  if (box) box.appendChild(container);
}

function formatCurrency(value, currency = "USD") {
  if (value === null || value === undefined || value === "" || isNaN(value)) {
    return "-";
  }
  const number = Number(value);
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(number);
}

// ✅ Generar mapa en cliente con Leaflet + html2canvas
async function generarMapaInmuebles(inmuebles, vertical = false) {
  return new Promise(resolve => {
    if (!inmuebles || inmuebles.length === 0) return resolve(null);
    const coords = inmuebles.filter(s => s.lat && s.lng);
    if (coords.length === 0) return resolve(null);

    const mapDiv = document.createElement("div");
    mapDiv.style.width = vertical ? "400px" : "800px";
    mapDiv.style.height = vertical ? "350px" : "400px";
    mapDiv.style.position = "absolute";
    mapDiv.style.left = "-9999px";
    mapDiv.style.transform = "none"; // 🔹 Evita transformaciones 3D
    mapDiv.style.perspective = "none"; // 🔹 Quita cualquier perspectiva
    mapDiv.style.webkitTransform = "none";
    mapDiv.style.webkitPerspective = "none";
    document.body.appendChild(mapDiv);

    const map = L.map(mapDiv, { zoomControl: !vertical, preferCanvas: true });
    const tileLayer = L.tileLayer("https://api.statetty.com/api/tiles/osm/{z}/{x}/{y}.png", {
      attribution: "&copy; Statetty",
      crossOrigin: true
    }).addTo(map);

    const group = [];
    // Círculos sin texto: html2canvas no centra flex/line-height y el número
    // cae al borde inferior. Los números se dibujan en el canvas capturado
    // (ver terminar()), centrados con textBaseline:'middle'.
    const etiquetas = [];
    coords.forEach((s, i) => {
      const icon = L.divIcon({
        className: "custom-pin",
        html: `<div style="background:#ff5722; border:2px solid #fff; border-radius:50%; width:26px; height:26px;
                box-sizing:border-box; box-shadow:0 1px 3px rgba(0,0,0,.4);"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 26]
      });
      group.push(L.marker([s.lat, s.lng], { icon }).addTo(map));
      // iconAnchor [13,26] → el centro del círculo queda 13 px arriba del punto
      etiquetas.push({ lat: s.lat, lng: s.lng, txt: String(i + 1), dy: -13 });
    });

    const bounds = L.featureGroup(group).getBounds();
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16, minZoom: 12 });

    // El "load" del tileLayer dispara por tanda: fitBounds cambia la vista y
    // pide una segunda tanda de tiles después. Hay que esperar a que la vista
    // termine de asentarse (moveend) y recién ahí a que carguen los tiles de
    // ESA vista, verificando que cada <img> esté completa. Sin esto la
    // captura salía con el mapa en blanco o a medio cargar (el reintento
    // funcionaba porque el navegador ya tenía los tiles en caché).
    let capturado = false;
    const limite = Date.now() + 15000;

    function tilesListos() {
      const imgs = mapDiv.querySelectorAll(".leaflet-tile");
      for (let i = 0; i < imgs.length; i++) {
        if (!imgs[i].complete || !imgs[i].naturalWidth) return false;
      }
      return imgs.length > 0;
    }

    function terminar() {
      if (capturado) return;
      capturado = true;
      setTimeout(() => {
        etiquetas.forEach(e => {
          const p = map.latLngToContainerPoint([e.lat, e.lng]);
          e.x = p.x; e.y = p.y + e.dy;
        });
        html2canvas(mapDiv, { useCORS: true, backgroundColor: "#fff", removeContainer: true })
          .then(canvas => {
            const s = canvas.width / mapDiv.offsetWidth;
            // Canvas nuevo: el contexto de html2canvas trae un transform
            // residual (compensa left:-9999px) y el texto salía fuera del
            // lienzo — círculos sin números.
            const out = document.createElement("canvas");
            out.width = canvas.width; out.height = canvas.height;
            const c2d = out.getContext("2d");
            c2d.drawImage(canvas, 0, 0);
            c2d.textAlign = "center"; c2d.textBaseline = "middle";
            c2d.font = "bold " + Math.round(14 * s) + "px sans-serif";
            c2d.fillStyle = "#fff";
            etiquetas.forEach(e => c2d.fillText(e.txt, e.x * s, e.y * s));
            const imgData = out.toDataURL("image/png");
            document.body.removeChild(mapDiv);
            resolve({ data: imgData, type: "image/png" });
          })
          .catch(() => {
            document.body.removeChild(mapDiv);
            resolve(null);
          });
      }, 300);
    }

    // Reintenta tiles que fallaron (OSM a veces devuelve 404/timeout suelto).
    tileLayer.on("tileerror", (e) => {
      const tile = e.tile;
      setTimeout(() => { try { tile.src = tile.src; } catch (_) {} }, 800);
    });

    map.once("moveend", () => {
      tileLayer.once("load", () => {
        const iv = setInterval(() => {
          if (tilesListos() || Date.now() > limite) {
            clearInterval(iv);
            terminar();
          }
        }, 200);
      });
    });
    // Respaldo: si moveend/load nunca llegan, capturar igual a los 15 s.
    setTimeout(() => { if (!capturado) terminar(); }, 15000);
  });
}

// ---------------------------------------------
// Generar PDF (modo = "landscape" | "mobile")
// ---------------------------------------------
async function generarBrochurePDF(inmuebles, modo = "landscape", seleccionados = [], nombreArchivo = "") {

  if (!inmuebles || inmuebles.length === 0) {alert("No hay inmuebles para generar el PDF.");return;}

  // insertar inmueble generado desde ACM si corresponde
  if (typeof insertarInmuebleACM === "function") { inmuebles = insertarInmuebleACM(inmuebles);}

  try {

    const selectedSet = new Set((seleccionados || []).map(s => s.id || s.uid || s.URL));

    showLoader();
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js");
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF(modo === "mobile" ? "p" : "l", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    const titulo=pdfSafe($("#pdf-title").val()||"Análisis comparativo de mercado");
    doc.text(titulo, pageWidth/2, 15, {align:"center"});

    //console.table(inmuebles);

    const fechaHoy = new Date().toLocaleDateString("es-ES",{year:"numeric",month:"long",day:"numeric"});
    doc.setFont("helvetica","normal");
    doc.setFontSize(11);
    doc.text(fechaHoy,15,22);

    inmuebles.sort((a,b)=>(parseFloat(a.precio)||0)-(parseFloat(b.precio)||0));

    for (let s of inmuebles) {
      if (s.foto) {
        try {
          const cacheKey = "fotoCache_" + s.foto;
          window.__fotoCache = window.__fotoCache || {};
          let cached = localStorage.getItem(cacheKey) || window.__fotoCache[cacheKey];

          if (cached) {
            s.fotoBase64Cropped = cached;
          } else {
            const base64 = await urlToBase64(s.foto);

            const dims = await new Promise(resolve=>{
              const img=new Image();
              img.onload=()=>resolve({w:img.width,h:img.height});
              img.onerror=()=>resolve({w:null,h:null});
              img.src=base64;
            });

            if (dims.w && dims.h) {
              s.fotoBase64Cropped = await cropToSquare(base64,dims.w,dims.h);
              try {
                localStorage.setItem(cacheKey,s.fotoBase64Cropped);
                localStorage.setItem(cacheKey+"_ts",Date.now().toString());
                limpiarFotoCache(50);
              } catch(e) {
                window.__fotoCache[cacheKey]=s.fotoBase64Cropped;
              }
            }
          }

        } catch(e) {
          console.error("Error precargando foto",e);
          s.fotoBase64Cropped=null;
        }
      }
    }

    const mapaImg = await generarMapaInmuebles(inmuebles, modo==="mobile");

    let seleccionadas = camposDisponibles.filter(c=>{
      const chk=document.getElementById("chk-"+c.key);
      return chk && chk.checked;
    });

    if (seleccionadas.length===0) {
      alert("Debes seleccionar al menos un campo.");
      hideLoader();
      return;
    }

    seleccionadas.sort((a,b)=>a.index-b.index);

    function drawImageFromRaw(raw,cell,doc){
      const base64 = raw.fotoBase64Cropped;
      if(!base64) return;
      const side=30;
      const x=cell.x+(cell.width-side)/2;
      const y=cell.y+(cell.height-side)/2;
      doc.addImage(base64,"JPEG",x,y,side,side);
    }

    if (modo==="landscape") {

      const camposLimitados = seleccionadas.slice(0,7);
      const headers=["#",...camposLimitados.map(c=>c.label)];

      const rows = inmuebles.map((s,i)=>{

        const isSelected = selectedSet.has(s.id || s.uid || s.URL);

        const fila=[`${i+1}`];

        camposLimitados.forEach(campo=>{
          if(campo.key==="des") fila.push(pdfSafe(s.des)||"-");
          else if(campo.key==="foto") fila.push(s.fotoBase64Cropped ? {content:"",...s} : "-");
          else fila.push(
            ["precio","precio_m2","precioDelM2","precioM2","precioM2C","precioM2T"].includes(campo.key)
            ? formatCurrency(s[campo.key])
            : (pdfSafe(s[campo.key])||"-")
          );
        });

        fila.__selected = isSelected;
        fila.__acm = s.__acm===true;
        return fila;

      });

      if(mapaImg){
        doc.addImage(mapaImg.data,"PNG",15,28,260,160);
        doc.addPage();
      }

      const chunkSize=5;

      for(let i=0;i<rows.length;i+=chunkSize){

        const chunk=rows.slice(i,i+chunkSize);

        doc.autoTable({

          head:[headers],
          body:chunk,
          startY:10,
          margin:{bottom:15},
          styles:{fontSize:9,cellPadding:3,valign:"top"},
          columnStyles:{0:{cellWidth:12},1:{cellWidth:30}},
          headStyles:{fillColor:[76,175,80],textColor:255,halign:"center"},
          theme:"grid",

          didParseCell:function(data){

            if(data.row.raw && data.row.raw.__selected){
              data.cell.styles.lineColor=[0,180,0];
              data.cell.styles.lineWidth=0.6;
            }

            if(data.row.raw && data.row.raw.__acm){
              data.cell.styles.lineColor=[0,102,255];
              data.cell.styles.lineWidth=0.8;
              data.cell.styles.fillColor=[235,243,255]; // fondo azul suave
            }

            if(data.cell.raw && data.cell.raw.fotoBase64Cropped){
              data.cell.styles.minCellHeight=32;
            }

          },

          didDrawCell:function(data){
            if(data.cell.raw && data.cell.raw.fotoBase64Cropped){
              drawImageFromRaw(data.cell.raw,data.cell,doc);
            }
          },
          didDrawPage:function(data){drawFooterAgente(doc);}
        });

        if(i+chunkSize<rows.length) doc.addPage();

      }

    }

    if(modo==="mobile"){

      const inmueblesLimitados=inmuebles.slice(0,5);
      const headers=["Campo",...inmueblesLimitados.map((s,i)=>`#${i+1}`)];

      const rows = seleccionadas.map(campo=>{

        const fila=[campo.label];

        inmueblesLimitados.forEach(s=>{
          if(campo.key==="des") fila.push(pdfSafe(s.des)||"-");
          else if(campo.key==="foto") fila.push(s.fotoBase64Cropped ? {content:"",...s} : "-");
          else fila.push(
            ["precio","precio_m2","precioDelM2","precioM2","precioM2C","precioM2T"].includes(campo.key)
            ? formatCurrency(s[campo.key])
            : (pdfSafe(s[campo.key])||"-")
          );
        });

        return fila;

      });

      const colAnchoFoto=30;
      const tableWidth=doc.internal.pageSize.getWidth()-10;
      let anchoCampo=tableWidth-(inmueblesLimitados.length*colAnchoFoto);
      anchoCampo=anchoCampo*0.75;

      if(mapaImg) doc.addImage(mapaImg.data,"PNG",14,30,190,80);

      doc.autoTable({

        head:[headers],
        body:rows,
        startY:mapaImg?115:30,
        styles:{fontSize:9,cellPadding:3,valign:"top"},
        headStyles:{fillColor:[76,175,80],textColor:255,halign:"center"},
        theme:"grid",

        columnStyles:Object.assign(
          {0:{cellWidth:anchoCampo}},
          Object.fromEntries(inmueblesLimitados.map((_,i)=>[i+1,{cellWidth:colAnchoFoto}]))
        ),

        didParseCell:function(data){

          if(data.row.raw && data.row.raw.__selected){
            data.cell.styles.lineColor=[0,180,0];
            data.cell.styles.lineWidth=0.6;
          }

          if(data.row.raw && data.row.raw.__acm){
            data.cell.styles.lineColor=[0,102,255];
            data.cell.styles.lineWidth=0.8;
            data.cell.styles.fillColor=[235,243,255]; // fondo azul suave
          }

          if(data.cell.raw && data.cell.raw.fotoBase64Cropped){
            data.cell.styles.minCellHeight=32;
          }

        },

        didDrawCell:function(data){
          if(data.cell.raw && data.cell.raw.fotoBase64Cropped){
            drawImageFromRaw(data.cell.raw,data.cell,doc);
          }
        },
        didDrawPage:function(data){drawFooterAgente(doc);}
      });

    }

    doc.save((nombreArchivoSeguro(nombreArchivo) || 'brochure-inmuebles') + ".pdf");

  } catch(err) {

    alert("Hubo un error al generar el PDF: "+(err && err.message ? err.message : err));

  } finally {

    hideLoader();

  }

}


/** --------------------------------------------------------------------------------------------- insertarInmuebleACM
 * Crea e inserta el inmueble generado desde ACM para el PDF
 */
  function insertarInmuebleACM(inmuebles) {try {
    if (!$("#pdf-include-acm").prop("checked")) return inmuebles;
    const estimadoTxt = $("#acm-estimado").text().trim();
    if (!estimadoTxt) return inmuebles;

    // extraer número limpio
    const precio = parseFloat(estimadoTxt.replace(/[^\d.,]/g,"").replace(/\./g,"").replace(",","."));
    if (!precio || isNaN(precio)) return inmuebles;

    // evitar duplicado si ya existe
    if (inmuebles.some(i => i && i.__acm)) return inmuebles;

    // validar imagen
    let img = ($("#pdf-acm-img").val() || "").trim();
    const imgValida = /^https?:\/\/.+\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(img);

    const foto = imgValida
      ? img
      : "https://statetty.com/assets/images/ui/tuinmueble.jpg";

    const m2c = parseFloat($("#acm-m2c").val()) || null;
    const m2t = parseFloat($("#acm-m2t").val()) || null;

    const precioM2C = (precio && m2c) ? precio / m2c : null;
    const precioM2T = (precio && m2t) ? precio / m2t : null;

    const tipo = $("#acm-tipo").val() || null;

    // datos de agente: se toman de los inputs del PDF, que ya se precargan
    // desde localStorage y/o desde el usuario en sesión (ver fillPDFAgentFieldsFromUser)
    const na=$("#pdf-agent").val()||null;
    const ag=$("#pdf-agency").val()||null;
    const an=$("#pdf-cellphone").val()||null;

    const dorm=parseInt($("#acm-dorm").val())||null;
    const banio=parseInt($("#acm-banio").val())||null;

    const inmuebleACM = {

      __acm: true, // marca interna para evitar duplicados

      precio: precio,
      m2construccion: m2c,
      m2terreno: m2t,

      precioM2C: precioM2C,
      precioM2T: precioM2T,

      tipoInmueble: tipo,
      tipoNegocio: (precio >= 10000 ? "Venta" : "Alquiler"),

      Titulo: `Inmueble analizado por USD${formatNumber(precio)},00`,
      foto: foto,
      nombre: "Inmueble analizado",

      agentName: na,
      agentPhone: an,
      broker:     ag,

      lat: (window.__acmCoords&&window.__acmCoords.lat)||null,
      lng: (window.__acmCoords&&window.__acmCoords.lng)||null,      

      dormitorios: dorm,
      baños: banio,

      des: "Inmueble estimado mediante Análisis Comparativo de Mercado (ACM).",

      uid: "ACM_" + Date.now(),
      fechaIngreso: new Date().toISOString(),
      tiempoOfertado: 0

    };

    const nuevaLista = [...inmuebles, inmuebleACM];

    // ordenar por precio ascendente
    nuevaLista.sort((a,b)=>(parseFloat(a.precio)||0)-(parseFloat(b.precio)||0));

    return nuevaLista;

  } catch (e) {console.log("Error insertarInmuebleACM:", e);return inmuebles;}}


$(document).ready(function(){
  initPDFACMImageToggle();
  syncPDFACMVisibility()
});