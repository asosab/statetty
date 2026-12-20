---
layout: final-user
permalink: /landing/
title: Statetty | Qué es, a quién sirve y cómo funciona
description: Un mapa gratis con los inmuebles de las agencias de Bolivia y Perú para quien busca, y las herramientas de trabajo del agente inmobiliario en la misma plataforma.
---
<style>
:root{--tinta:#0e2238;--azul:#1d5fd0;--azul-osc:#164aa6;--fondo:#f6f8fb;--pizarra:#5a6b7d;--linea:#d9e1ea;--verde:#e3efe9;--ambar:#f2a33a;--blanco:#fff}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:5rem}
body{margin:0;padding-top:calc(64px + env(safe-area-inset-top,0px));font:400 1.0625rem/1.65 "Source Sans 3",system-ui,sans-serif;color:var(--tinta);background:var(--fondo)}
h1,h2,h3{font-family:"Bricolage Grotesque","Source Sans 3",sans-serif;line-height:1.12;margin:0 0 .6em;letter-spacing:-.01em}
h1{font-size:clamp(2.2rem,5.5vw,3.8rem);font-weight:700}
h2{font-size:clamp(1.7rem,3.6vw,2.5rem);font-weight:700}
h3{font-size:1.25rem;font-weight:500}
p{margin:0 0 1em;max-width:62ch}
a{color:var(--azul)}
:focus-visible{outline:3px solid var(--ambar);outline-offset:2px}
.wrap{width:min(1120px,100% - 2.5rem);margin-inline:auto}
section{padding:clamp(3rem,7vw,5.5rem) 0}
.btn{display:inline-block;padding:.75rem 1.3rem;border-radius:.5rem;font-weight:600;text-decoration:none;border:2px solid var(--azul);background:var(--azul);color:var(--blanco);font-family:inherit;font-size:inherit;cursor:pointer}
.btn:hover{background:var(--azul-osc);border-color:var(--azul-osc)}
.btn.sec{background:transparent;color:var(--azul)}
.btn.sec:hover{background:var(--azul);color:var(--blanco)}

/* hero */
.hero{padding-top:clamp(2.5rem,6vw,4.5rem)}
.hero .wrap{display:grid;grid-template-columns:1.1fr .9fr;gap:2.5rem;align-items:center}
.hero p.lead{font-size:1.2rem;color:var(--pizarra)}
.acciones{display:flex;flex-wrap:wrap;gap:.8rem;margin-top:1.5rem}
.mapa-demo{background:var(--verde);border:1px solid var(--linea);border-radius:1rem;padding:1rem}
.mapa-demo svg{display:block;width:100%;height:auto}
.mapa-demo figcaption{font-size:.92rem;color:var(--pizarra);margin-top:.6rem}
@media(max-width:860px){.hero .wrap{grid-template-columns:1fr}}

/* audiencias */
.audiencias{display:grid;grid-template-columns:repeat(3,1fr);gap:1.5rem;margin-top:2rem}
.audiencia{background:var(--blanco);border:1px solid var(--linea);border-radius:1rem;padding:1.75rem;display:flex;flex-direction:column}
.audiencia p{color:var(--pizarra)}
.audiencia .btn{margin-top:auto;align-self:flex-start}
@media(max-width:860px){.audiencias{grid-template-columns:1fr}}

/* caminos */
#como-funciona{background:var(--blanco);border-block:1px solid var(--linea)}
.caminos{display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-top:2rem}
.camino{background:var(--fondo);border:1px solid var(--linea);border-radius:1rem;padding:1.75rem}
.camino ol{padding-left:1.2rem;margin:1rem 0 1.5rem}
.camino li{margin-bottom:.6rem;padding-left:.2rem}
.camino li::marker{font-weight:700;color:var(--azul)}
.camino .nota{background:var(--verde);border-radius:.6rem;padding:.9rem 1.1rem;font-size:.98rem;max-width:none}
@media(max-width:860px){.caminos{grid-template-columns:1fr}}

/* numeros */
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:1.5rem;margin:2rem 0 2.5rem}
.stat{border-top:3px solid var(--azul);padding-top:.9rem}
.stat b{display:block;font:700 clamp(1.8rem,4vw,2.6rem) "Bricolage Grotesque",sans-serif;line-height:1}
.stat span{color:var(--pizarra);font-size:.98rem}
.fuentes{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1rem;padding:0;list-style:none}
.fuentes li{background:var(--blanco);border:1px solid var(--linea);border-radius:999px;padding:.35rem .9rem;font-size:.95rem;color:var(--pizarra)}
@media(max-width:860px){.stats{grid-template-columns:repeat(2,1fr);gap:1.2rem}}

/* por que agente */
#por-que-agente{background:var(--blanco);border-block:1px solid var(--linea)}
.razones{display:grid;grid-template-columns:repeat(2,1fr);gap:0;margin-top:2rem;border-top:1px solid var(--linea)}
.razon{padding:1.5rem 1.5rem 1.5rem 0;border-bottom:1px solid var(--linea)}
.razon:nth-child(even){padding-left:1.5rem;padding-right:0;border-left:1px solid var(--linea)}
.razon p{margin:0;color:var(--pizarra)}
@media(max-width:860px){.razones{grid-template-columns:1fr}.razon,.razon:nth-child(even){padding:1.25rem 0;border-left:0}}

/* testimonios */
#testimonios{background:var(--blanco);border-block:1px solid var(--linea)}
.testis{display:grid;grid-template-columns:repeat(3,1fr);gap:1.5rem;margin-top:2rem}
.testi{background:var(--fondo);border:1px solid var(--linea);border-radius:1rem;padding:1.5rem;display:flex;flex-direction:column;gap:1rem}
.testi blockquote{margin:0;font-size:1.02rem;max-width:none}
.testi .res{align-self:flex-start;background:var(--verde);border-radius:.5rem;padding:.3rem .7rem;font-size:.9rem;font-weight:600}
.testi .autor{display:flex;gap:.8rem;align-items:center;margin-top:auto}
.testi .autor img{width:52px;height:52px;border-radius:50%;object-fit:cover}
.testi .autor b{display:block}
.testi .autor a{color:var(--pizarra);font-size:.92rem}
.testi .escucha{font-size:.88rem;color:var(--pizarra);margin:0}
.testi audio{width:100%;height:36px}
@media(max-width:860px){.testis{grid-template-columns:1fr}}

/* prensa */
.prensa-list{list-style:none;padding:0;margin:1.5rem 0 0;display:grid;gap:.6rem}
.prensa-list a{display:flex;align-items:center;gap:.8rem;background:var(--blanco);border:1px solid var(--linea);border-radius:.7rem;padding:.8rem 1.1rem;text-decoration:none;color:var(--tinta);max-width:none}
.prensa-list a:hover{border-color:var(--azul)}
.prensa-list .fn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.prensa-list .ext{background:var(--fondo);border:1px solid var(--linea);border-radius:.4rem;padding:.1rem .5rem;font-size:.8rem;text-transform:uppercase;color:var(--pizarra)}

/* faq */
details{border-bottom:1px solid var(--linea);padding:1rem 0}
summary{cursor:pointer;font:500 1.15rem "Bricolage Grotesque",sans-serif;list-style:none;display:flex;justify-content:space-between;gap:1rem}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";font-size:1.4rem;line-height:1;color:var(--azul)}
details[open] summary::after{content:"\2212"}
details p{margin:.8rem 0 0;color:var(--pizarra)}

/* cierre */
.cierre{background:var(--azul);color:var(--blanco);text-align:center}
.cierre p{margin-inline:auto;color:#dbe7fb}
.cierre .acciones{justify-content:center}
.cierre .btn{background:var(--blanco);color:var(--azul);border-color:var(--blanco)}
.cierre .btn.sec{background:transparent;color:var(--blanco)}
.cierre .btn.sec:hover{background:var(--blanco);color:var(--azul)}

footer{background:var(--tinta);color:#b9c6d4;padding:2.5rem 0;font-size:.95rem}
footer .wrap{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:2rem}
footer a{color:#e8eef5;text-decoration:none;display:block;margin-bottom:.4rem}
footer a:hover{text-decoration:underline}
footer h4{margin:0 0 .6rem;color:var(--blanco);font:500 1rem "Bricolage Grotesque",sans-serif}
.credito{margin:1.5rem 0 0;font-size:.9rem;color:#9fb0c2}
.credito a{color:#e8eef5;display:inline;margin:0}
@media(max-width:860px){footer .wrap{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
</style>
<main>

<section class="hero" id="inicio">
  <div class="wrap">
    <div>
      <h1>El mapa para encontrar tu inmueble. Las herramientas para venderlo.</h1>
      <p class="lead">Statetty junta en un solo mapa los avisos de las principales agencias inmobiliarias de Bolivia y Perú. Si buscas casa, departamento o terreno, lo usas gratis y un agente te acompaña. Si eres agente, lo usas para trabajar más rápido.</p>
      <div class="acciones">
        <a class="btn" href="/" target="_blank" rel="noopener">Buscar inmuebles</a>
        <a class="btn sec" href="#como-funciona">Soy agente inmobiliario</a>
      </div>
    </div>
    <figure class="mapa-demo" style="margin:0">
      <svg viewBox="0 0 400 300" role="img" aria-label="Mapa con diez inmuebles marcados">
        <rect width="400" height="300" fill="#e3efe9"/>
        <path d="M0 210 C90 180 150 240 240 200 S360 150 400 170 V300 H0Z" fill="#cfe1f3"/>
        <g stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"><path d="M0 90H400"/><path d="M120 0V300"/><path d="M270 0V300"/><path d="M0 40L400 150"/></g>
        <g fill="#1d5fd0" stroke="#fff" stroke-width="3">
          <circle cx="60" cy="60" r="9"/><circle cx="170" cy="45" r="9"/><circle cx="330" cy="70" r="9"/>
          <circle cx="90" cy="130" r="9"/><circle cx="215" cy="120" r="9"/><circle cx="350" cy="130" r="9"/>
          <circle cx="150" cy="180" r="9"/><circle cx="300" cy="200" r="9"/><circle cx="70" cy="240" r="9"/>
        </g>
        <circle cx="215" cy="120" r="9" fill="#f2a33a" stroke="#0e2238" stroke-width="3"/>
        <circle cx="215" cy="120" r="18" fill="none" stroke="#f2a33a" stroke-width="3"/>
      </svg>
      <figcaption id="stt-inm-figcap">Inmuebles indexados en Bolivia y Perú, contados a diario.</figcaption>
    </figure>
  </div>
</section>

<section id="para-quien">
  <div class="wrap">
    <h2>A quién le sirve</h2>
    <p>Statetty funciona por los dos lados del trato: quien busca inmueble y quien se dedica a venderlo.</p>
    <div class="audiencias">
      <article class="audiencia">
        <h3>Busco un inmueble</h3>
        <p>Casas, departamentos y terrenos en venta, alquiler o anticrético. Escribes lo que necesitas, miras las opciones más nuevas en el mapa y pulsas contactar: un agente te lo muestra y te acompaña hasta la firma.</p>
        <a class="btn" href="/" target="_blank" rel="noopener">Abrir el mapa</a>
      </article>
      <article class="audiencia">
        <h3>Vendo o alquilo el mío</h3>
        <p>Le cuentas a un agente qué tienes. Lo publica donde lo ven los compradores adecuados, filtra a los interesados, te ayuda con el precio y cuida el papeleo.</p>
        <button type="button" class="btn" data-stt-intent="publicar" data-stt-titulo="Cuéntanos qué tienes" data-stt-msg="Quiero publicar un inmueble.">Hablar con un agente</button>
      </article>
      <article class="audiencia">
        <h3>Soy agente inmobiliario</h3>
        <p>Alertas de los grupos de WhatsApp, análisis comparativo de mercado, reportes para tus clientes y una red de colegas para cocierres. Es la parte de Statetty que funciona por suscripción.</p>
        <a class="btn" href="#como-funciona">Ver cómo trabajo con esto</a>
      </article>
    </div>
  </div>
</section>

<section id="como-funciona">
  <div class="wrap">
    <h2>Cómo funciona</h2>
    <div class="caminos">
      <article class="camino">
        <h3>Si buscas inmueble</h3>
        <ol>
          <li>Escribe lo que necesitas: zona, tipo de inmueble, presupuesto y si es venta, alquiler o anticrético.</li>
          <li>Mira en el mapa los inmuebles más nuevos que coinciden, hasta 10 por búsqueda.</li>
          <li>Pulsa contactar en el que te interesa.</li>
          <li>Un agente de la red te lo muestra y te acompaña hasta el cierre. Si ese no era, sigue buscando contigo.</li>
        </ol>
        <p class="nota">¿Sin tiempo de buscar? Escríbenos por WhatsApp con lo que quieres y un agente hace la búsqueda por ti, incluso entre inmuebles que aún no se publican. No te cuesta nada.</p>
        <div class="acciones">
          <a class="btn" href="/" target="_blank" rel="noopener">Buscar en el mapa</a>
          <button type="button" class="btn sec" data-stt-intent="buscar" data-stt-titulo="Cuéntanos qué buscas" data-stt-msg="Busco un inmueble para comprar o alquilar.">Pedir mi búsqueda</button>
        </div>
      </article>
      <article class="camino">
        <h3>Si eres agente</h3>
        <ol>
          <li>Entra con tu correo: si es tu primera vez, la cuenta se crea al instante. Completas tus datos en «Mis Datos» y ya está.</li>
          <li>Busca en el mapa con filtros de zona, radio y precio. Cada resultado trae datos de mercado y un pin de análisis comparativo.</li>
          <li>Activa el monitor: Statetty sigue más de 100 grupos de WhatsApp y te avisa cuando algo coincide con tu búsqueda o tu captación.</li>
          <li>Genera un reporte PDF o exporta a Google Sheets y se lo mandas a tu cliente.</li>
        </ol>
        <p class="nota">Si te sirve, las alertas también te pueden llegar por Telegram con @StatettyBot. Es opcional: todo lo demás funciona igual desde la web.</p>
        <div class="acciones">
          <a class="btn" href="#" onclick="window.STT&&STT.startLogin&&STT.startLogin();return false">Quiero mi cuenta</a>
          <a class="btn sec" href="https://t.me/statettybot" target="_blank" rel="noopener">Abrir el bot en Telegram</a>
        </div>
      </article>
    </div>
  </div>
</section>

<section id="por-que-agente">
  <div class="wrap">
    <h2>Por qué conviene comprar, vender o alquilar con un agente inmobiliario</h2>
    <p>Un inmueble suele ser la decisión económica más grande de una familia. Un agente pone experiencia y respaldo en cada paso.</p>
    <div class="razones">
      <div class="razon">
        <h3>Transparencia y solidez legal</h3>
        <p>Revisa que la documentación esté en orden, que el vendedor sea quien dice ser y que las condiciones queden claras por escrito antes de firmar.</p>
      </div>
      <div class="razon">
        <h3>Filtra a los interesados</h3>
        <p>Conversa con todos los prospectos y atiende solo a quienes realmente pueden avanzar. Los propietarios reciben visitas útiles y pierden menos tiempo.</p>
      </div>
      <div class="razon">
        <h3>Investiga a compradores e inquilinos</h3>
        <p>Verifica la capacidad de pago y la seriedad de quien quiere el inmueble, para que el propietario decida con información.</p>
      </div>
      <div class="razon">
        <h3>Conoce el precio real de la zona</h3>
        <p>Compara con inmuebles similares para que pagues, o cobres, un valor justo y no te lleves sorpresas después.</p>
      </div>
      <div class="razon">
        <h3>Negocia por ti</h3>
        <p>Cuida tu interés en la conversación de precio, plazos y condiciones, y evita que la relación personal se tense.</p>
      </div>
      <div class="razon">
        <h3>Te acompaña hasta el final</h3>
        <p>Coordina visitas, trámites y firma. Tienes una persona de contacto desde la primera visita hasta la entrega de llaves.</p>
      </div>
    </div>
  </div>
</section>

<section id="testimonios">
  <div class="wrap">
    <h2>Lo que dicen quienes la usan</h2>
    <div class="testis">
      <article class="testi">
        <blockquote>"Statetty me es muy útil en la vida diaria del trabajo inmobiliario. Ahorro tiempo en las búsquedas y en los análisis comparativos de mercado, y también le ahorro tiempo al cliente. Lo recomiendo ampliamente para cualquier agente, ya esté empezando o tenga mucha trayectoria, porque ahorra tiempo y es eficiente en muchos aspectos."</blockquote>
        <span class="res">Tiempo ahorrado en búsquedas y análisis de mercado</span>
        <div class="autor">
          <img src="/assets/images/realtors/juanpablomunoz.jpg" alt="Juan Pablo Muñoz" loading="lazy">
          <div><b>Juan Pablo Muñoz</b><a href="https://remax.bo/agents/juan-mu%C3%B1oz" target="_blank" rel="noopener">RE/MAX Fortaleza ↗</a></div>
        </div>
        <p class="escucha">Escuchalo en sus palabras:</p>
        <audio controls preload="none" aria-label="Testimonio de Juan Pablo Muñoz"><source src="/assets/audio/juan_pablo_munoz.mp3" type="audio/mpeg"></audio>
      </article>
      <article class="testi">
        <blockquote>"Ahora sólo entro a los grupos de WhatsApp para publicar mis peticiones o inmuebles. Cuando alguien escribe algo que me interesa me llega directo como una alarma. ¡Antes pasaba horas buscando entre los cientos de mensajes diarios!"</blockquote>
        <span class="res">Horas de búsqueda manual → cero</span>
        <div class="autor">
          <img src="/assets/images/realtors/siria_useche01.jpg" alt="Siria Useche" loading="lazy">
          <div><b>Siria Useche</b><a href="https://c21.com.bo/v/asesor/5737-siria-ines-useche-antunez" target="_blank" rel="noopener">Century 21 Nexo ↗</a></div>
        </div>
      </article>
      <article class="testi">
        <blockquote>"La herramienta de WhatsApp de Statetty me automatiza la búsqueda de oportunidades. Esto me ha liberado más de 3 horas diarias que ahora destino a cocierres con otros agentes, negociaciones con constructoras y alianzas estratégicas que generan negocios mucho más grandes."</blockquote>
        <span class="res">+3 horas diarias liberadas</span>
        <div class="autor">
          <img src="/assets/images/realtors/Gabriel_Perez_1x1_01.jpg" alt="Gabriel Pérez" loading="lazy">
          <div><b>Gabriel Pérez</b><a href="https://c21.com.bo/asesor/2903_hector-gabriel-perez" target="_blank" rel="noopener">Century 21 Expansión ↗</a></div>
        </div>
        <p class="escucha">Escuchalo en sus palabras:</p>
        <audio controls preload="none" aria-label="Testimonio de Gabriel Pérez"><source src="/assets/audio/gabriel_perez_01.mp3" type="audio/mpeg"></audio>
      </article>
    </div>
  </div>
</section>

<section id="detras">
  <div class="wrap">
    <h2>Lo que hay detrás</h2>
    <div class="stats">
      <div class="stat"><b data-stt-inm-total>+90.000</b><span>inmuebles indexados</span></div>
      <div class="stat"><b>+100</b><span>grupos de WhatsApp monitoreados</span></div>
      <div class="stat"><b>+200</b><span>agentes usándola ahora</span></div>
      <div class="stat"><b data-stt-busq>+60</b><span>búsquedas al día</span></div>
    </div>
    <p>La mayoría de los avisos sale de los sitios oficiales de las agencias y de las publicaciones de los propios agentes, así que el precio, la zona y el contacto se pueden verificar en la fuente.</p>
    <ul class="fuentes" id="stt-fuentes">
      <li>RE/MAX</li>
      <li>Century 21</li>
      <li>Keller Williams</li>
      <li>InfoCasas</li>
      <li>Hogaria</li>
      <li>LaEncontre</li>
      <li>y más</li>
    </ul>
  </div>
</section>

<section id="faq" style="background:var(--blanco);border-block:1px solid var(--linea)">
  <div class="wrap">
    <h2>Preguntas frecuentes</h2>
    <details><summary>¿Tengo que pagar o crear una cuenta para buscar?</summary><p>No. Abre el mapa y busca: es gratis y no pide registro. La cuenta solo la necesitan los agentes.</p></details>
    <details><summary>¿Quién me atiende si contacto por un inmueble?</summary><p>Un agente inmobiliario de la red Statetty en tu ciudad. Te muestra el inmueble y, si no resulta, sigue la búsqueda contigo.</p></details>
    <details><summary>¿Qué es el anticrético?</summary><p>Es una modalidad boliviana en la que entregas una suma de dinero al propietario y usas el inmueble durante un plazo. Al terminar, te devuelve ese monto. Puedes buscarlo en el mapa igual que una venta o un alquiler.</p></details>
    <details><summary>¿En qué países funciona?</summary><p id="stt-faq-paises">Bolivia y Perú, con las mayores concentraciones en Santa Cruz de la Sierra y Lima.</p></details>
    <details><summary>¿Cuánto le cuesta Statetty a un agente?</summary><p>Un plan individual: el precio por día baja mientras más días compres — <a href="#" id="stt-faq-planes">conoce los planes</a>. Si te registras en la <a href="/newsletter/" target="_blank" rel="noopener">lista de correo</a> te enteras de las ofertas de temporada, de los planes especiales que salen de vez en cuando y hasta de los pases gratuitos. Hay que estar sintonizado.</p></details>
    <details><summary>¿De dónde vienen los inmuebles?</summary><p>De los sitios de agencias inmobiliarias reconocidas y de las publicaciones de los propios agentes. Cada aviso enlaza con su fuente original.</p></details>
  </div>
</section>

<section id="prensa">
  <div class="wrap">
    <h2>Recursos para prensa</h2>
    <p>Descarga imágenes, documentos y materiales oficiales de Statetty.</p>
    {% assign prensa_files = site.static_files | where_exp: "f", "f.path contains '/assets/docs/'" %}
    {% assign has_files = false %}
    {% for f in prensa_files %}
      {% unless f.name == "index.html" %}{% assign has_files = true %}{% endunless %}
    {% endfor %}
    {% if has_files %}
    <ul class="prensa-list">
      {% for f in prensa_files %}
        {% unless f.name == "index.html" %}
          {% assign ext = f.extname | downcase | remove: "." %}
          <li><a href="{{ f.path }}" target="_blank" rel="noopener"><span class="fn">{{ f.name }}</span><span class="ext">{{ ext }}</span><span>↓</span></a></li>
        {% endunless %}
      {% endfor %}
    </ul>
    {% else %}
    <p>No hay archivos en esta carpeta todavía. Próximamente disponibles.</p>
    {% endif %}
  </div>
</section>

<section class="cierre" id="contacto">
  <div class="wrap">
    <h2>Elige tu entrada</h2>
    <p>El mapa es gratis para quien busca. Las herramientas son para quien vende.</p>
    <div class="acciones">
      <a class="btn" href="/" target="_blank" rel="noopener">Buscar inmuebles</a>
      <a class="btn sec" href="#" onclick="window.STT&&STT.startLogin&&STT.startLogin();return false">Soy agente</a>
    </div>
  </div>
</section>

<script>
(function(){
  // /landing/#planes (link de campaña, anchors heredados de /ai/): abre la
  // caja de planes. Sin sesión, open() invita a loguearse primero (la
  // cuenta se crea sola con el correo) y muestra «Adquirir tiempo» al volver.
  // Buddy carga con defer y auth sube como módulo async: disparamos en
  // buddy:ready (momento canónico) con poll de respaldo por si llegamos tarde.
  if(location.hash==='#planes'){
    var abiertoPlanes=false;
    var intentaPlanes=function(){
      if(abiertoPlanes)return;
      if(!(window.STTCheckout&&STTCheckout.open&&window.STT&&STT.startLogin&&window.Buddy&&Buddy.auth&&Buddy.auth.enabled))return;
      abiertoPlanes=true;STTCheckout.open();
    };
    window.addEventListener('buddy:ready',intentaPlanes);
    var intentosPlanes=0,ivPlanes=setInterval(function(){
      intentaPlanes();
      if(abiertoPlanes||++intentosPlanes>80)clearInterval(ivPlanes);
    },500);
    intentaPlanes();
  }
  // FAQ precio: con sesión abre la caja de planes (checkout); sin sesión el
  // link invita a loguearse (el magic link crea la cuenta si es la primera vez).
  var lp=document.getElementById('stt-faq-planes');
  if(lp){
    var sesion=function(){return !!(window.STT&&STT.getUsuario&&STT.getUsuario());};
    var pintar=function(){lp.textContent=sesion()?'conoce los planes':'loguéate para conocer los planes, sin costo';};
    lp.addEventListener('click',function(e){
      e.preventDefault();
      if(sesion()&&window.STTCheckout&&STTCheckout.open){STTCheckout.open();}
      else if(window.STT&&STT.startLogin){STT.startLogin();}
    });
    pintar();
    Promise.resolve(window.STT&&STT.ready).then(pintar).catch(pintar);
    document.addEventListener('statetty:auth-ready',pintar);
  }
  var base=(window.STATETTY_CONFIG&&STATETTY_CONFIG.WS_API_BASE)||'https://api.statetty.com/api/';
  function miles(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
  fetch(base+'statetty/inmstats').then(function(r){return r.json();}).then(function(d){
    if(!d||!d.ok)return;
    var n=d.indexados||d.total||0;
    var bq=d.busquedas&&d.busquedas.pico;
    if(bq>0)document.querySelectorAll('[data-stt-busq]').forEach(function(e){e.textContent='+'+miles(bq);});
    if(n>0){
      document.querySelectorAll('[data-stt-inm-total]').forEach(function(e){e.textContent='+'+miles(Math.floor(n/1000)*1000);});
      var fc=document.getElementById('stt-inm-figcap');
      if(fc)fc.textContent='Más de '+miles(Math.floor(n/1000)*1000)+' inmuebles indexados en Bolivia y Perú.';
    }
    var fp=document.getElementById('stt-faq-paises');
    if(fp&&d.paises){
      var BO=d.paises.BO,PE=d.paises.PE;
      if(BO&&PE){
        var cBO=(BO.ciudades&&BO.ciudades[0])?BO.ciudades[0].nombre:'Santa Cruz de la Sierra';
        var cPE=(PE.ciudades&&PE.ciudades[0])?PE.ciudades[0].nombre:'Lima';
        fp.textContent='Bolivia y Perú. Al día de hoy el mapa cubre '+miles(BO.total)+' inmuebles activos en Bolivia —con '+cBO+' a la cabeza— y '+miles(PE.total)+' en Perú, donde '+cPE+' ya reúne la mayor oferta de todo el mapa.';
      }
    }
    var ul=document.getElementById('stt-fuentes');
    if(ul&&d.fuentes&&d.fuentes.length){
      ul.innerHTML='';
      var vistos={},top=[];
      d.fuentes.forEach(function(f){
        if(vistos[f.nombre]||top.length>=8)return;
        vistos[f.nombre]=1;top.push(f);
      });
      top.forEach(function(f){
        var li=document.createElement('li');
        li.textContent=f.nombre;
        li.title=miles(f.total)+' inmuebles';
        ul.appendChild(li);
      });
      if(d.fuentes.length>top.length){var mas=document.createElement('li');mas.textContent='y más';ul.appendChild(mas);}
    }
  }).catch(function(){});
})();
</script>

</main>
