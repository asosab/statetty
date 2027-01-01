---
layout: default
title: "Manual de usuario"
short: "Manual de usuario · Statetty"
description: "Manual de uso de Statetty, paso a paso: buscar inmuebles con filtros o dibujando la zona en el mapa, explorar capas de ruido, clima y equipamientos, comparar resultados, estimar valores con ACM, generar PDF, publicar tus captaciones, recibir alertas por WhatsApp y consultar el radar semanal de la demanda. Web y bot de Telegram."
permalink: /manual/
---

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet">
<style>
  :root{
    --navy:#14213D;
    --navy-2:#20325A;
    --blueprint:#5B8AA6;
    --blueprint-light:#E4EEF2;
    --paper:#F3F0E6;
    --card:#FFFFFF;
    --gold:#A9791F;
    --ink:#1E2230;
    --ink-soft:#5C6270;
    --line:rgba(20,33,61,.14);
    --radius:3px;
  }
  *{box-sizing:border-box;}
  html{scroll-behavior:smooth; scroll-padding-top:24px;}
  body{
    margin:0;
    background:var(--paper);
    color:var(--ink);
    font-family:'Inter',sans-serif;
    font-size:16px;
    line-height:1.6;
  }
  h1,h2,h3{
    font-family:'Fraunces',serif;
    color:var(--navy);
    line-height:1.15;
    margin:0 0 .5em;
  }
  code, .cmd{
    font-family:'IBM Plex Mono',monospace;
    font-size:.85em;
    background:var(--blueprint-light);
    color:var(--navy-2);
    padding:.1em .45em;
    border-radius:2px;
  }
  a{color:var(--navy-2);}
  a.cmd{text-decoration:none;}
  a.cmd:hover{background:var(--gold); color:#fff;}
  p{max-width:66ch;}
  ul,ol{padding-left:1.2em; max-width:64ch;}
  li{margin-bottom:.35em;}

  /* ---------- layout shell ---------- */
  .shell{display:flex; min-height:100vh;}
  nav.toc{
    width:290px; flex:0 0 290px;
    background:var(--navy);
    color:#EDEBE1;
    position:sticky; top:0; height:100vh; overflow-y:auto;
    padding:28px 22px 40px;
  }
  nav.toc .brand{
    font-family:'Fraunces',serif; font-size:1.4rem; color:#fff;
    display:flex; align-items:center; gap:.5em; margin-bottom:2px;
  }
  nav.toc .brand small{
    display:block; font-family:'Inter',sans-serif; font-size:.66rem;
    letter-spacing:.03em; color:#A9B4C9; font-weight:500; margin-top:2px;
  }
  nav.toc .toc-hint{
    font-size:.78rem; color:#8D9AB6; margin:14px 0 0; line-height:1.5;
  }
  nav.toc .group-label{
    font-size:.72rem; color:#8D9AB6; font-weight:600;
    margin:22px 0 6px; padding:0 10px;
  }
  nav.toc .group-label:first-of-type{margin-top:20px;}
  nav.toc ol{list-style:none; padding:0; margin:0; counter-reset:sec;}
  nav.toc ol li.item{margin-bottom:1px;}
  nav.toc ol a{
    counter-increment:sec;
    display:block; color:#C7CEDD; text-decoration:none;
    font-size:.89rem; padding:7px 10px; border-radius:2px;
    border-left:2px solid transparent;
  }
  nav.toc ol a::before{
    content:counter(sec,decimal-leading-zero) '  ';
    color:#6F7EA0; font-family:'IBM Plex Mono',monospace; font-size:.78em;
  }
  nav.toc ol a:hover{background:rgba(255,255,255,.06); color:#fff;}
  nav.toc ol a.active{border-left-color:var(--gold); color:#fff; background:rgba(255,255,255,.06);}

  main{flex:1; min-width:0;}

  /* ---------- hero ---------- */
  .hero{
    background:linear-gradient(180deg,var(--navy) 0%,var(--navy-2) 100%);
    color:#fff; padding:64px 56px 56px; position:relative; overflow:hidden;
  }
  .hero::after{
    content:''; position:absolute; inset:0;
    background-image:
      repeating-linear-gradient(0deg, rgba(255,255,255,.05) 0 1px, transparent 1px 64px),
      repeating-linear-gradient(90deg, rgba(255,255,255,.05) 0 1px, transparent 1px 64px);
    pointer-events:none;
  }
  .hero-inner{position:relative; max-width:720px;}
  .hero h1{color:#fff; font-size:clamp(2rem,4vw,2.7rem); font-weight:500;}
  .hero p{color:#CBD3E3; max-width:56ch; font-size:1.05rem;}
  .eyebrow{
    color:var(--gold); font-family:'IBM Plex Mono',monospace; font-size:.78rem;
    margin-bottom:14px; display:inline-block;
  }

  /* ---------- finder (buscador) ---------- */
  .finder{position:relative; flex:1 1 260px; min-width:220px; max-width:460px;}
  .finder input[type="search"]{
    width:100%; font:inherit; font-size:.92rem; color:var(--ink);
    background:#fff; border:1px solid var(--line); border-radius:20px;
    padding:9px 16px 9px 36px; outline:none;
  }
  .finder input[type="search"]:focus{border-color:var(--navy);}
  .finder input[type="search"]::-webkit-search-cancel-button{display:none;}
  .finder::before{
    content:'🔎'; position:absolute; left:13px; top:50%; transform:translateY(-50%);
    font-size:.85rem; pointer-events:none;
  }
  .search-results{
    list-style:none; margin:0; padding:6px; position:absolute; left:0; right:0; top:calc(100% + 6px);
    background:#fff; border:1px solid var(--line); border-radius:8px;
    box-shadow:0 10px 24px rgba(20,33,61,.14); max-height:340px; overflow-y:auto; z-index:10;
  }
  .search-results[hidden]{display:none;}
  .search-results li{margin:0;}
  .search-results a{
    display:flex; flex-direction:column; gap:1px; text-decoration:none;
    padding:9px 12px; border-radius:5px; color:var(--ink);
  }
  .search-results a small{color:var(--ink-soft); font-size:.76rem;}
  .search-results a:hover, .search-results a.is-active{background:var(--blueprint-light);}
  .search-empty{padding:10px 12px; color:var(--ink-soft); font-size:.88rem;}

  /* ---------- platform switch ---------- */
  .switch-bar{
    position:sticky; top:0; z-index:5;
    background:var(--paper); border-bottom:1px solid var(--line);
    padding:14px 56px; display:flex; align-items:center; gap:16px; flex-wrap:wrap;
  }
  .switch-bar span.lbl{font-size:.88rem; color:var(--ink-soft); white-space:nowrap;}
  .switch{display:inline-flex; border:1px solid var(--line); border-radius:20px; overflow:hidden; background:#fff;}
  .switch button{
    border:none; background:transparent; padding:8px 18px; font:inherit; font-size:.88rem;
    color:var(--ink-soft); cursor:pointer; font-weight:600;
  }
  .switch button.on{background:var(--navy); color:#fff;}

  /* ---------- sections ---------- */
  section{padding:52px 56px; border-bottom:1px solid var(--line); scroll-margin-top:20px;}
  section:last-of-type{border-bottom:none;}
  section h2{font-size:1.65rem; font-weight:500;}
  .kicker{
    font-family:'IBM Plex Mono',monospace; font-size:.72rem; letter-spacing:.02em;
    color:var(--blueprint); margin-bottom:8px; display:block;
  }
  .lede{color:var(--ink-soft); font-size:1.02rem; margin-bottom:20px;}

  .badge{
    display:inline-flex; align-items:center; gap:5px; font-size:.72rem; font-weight:600;
    padding:3px 9px; border-radius:20px; margin-left:8px; vertical-align:2px;
  }
  .badge-web{background:var(--blueprint-light); color:var(--navy-2);}
  .badge-tg{background:#EAF2E4; color:#3E6B2C;}
  .badge-both{background:#F3E9D2; color:var(--gold);}

  .plat{display:none;}
  .plat.show{display:block;}

  .card{
    background:var(--card); border:1px solid var(--line); border-radius:var(--radius);
    padding:20px 22px; margin-bottom:14px;
  }
  .card h4{margin:0 0 6px; font-family:'Inter',sans-serif; font-size:.98rem; font-weight:700; color:var(--navy);}
  .card p{margin:0; font-size:.93rem; color:var(--ink-soft); max-width:none;}

  .grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:14px; margin-top:18px;}

  .shots{display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:14px; margin:16px 0 6px;}
  .shots figure{margin:0; background:#fff; border:1px solid var(--line); border-radius:var(--radius); overflow:hidden;}
  .shots figure img{display:block; width:100%; height:auto;}
  .shots figcaption{padding:8px 12px; font-size:.78rem; color:var(--ink-soft); font-family:'IBM Plex Mono',monospace;}

  .video{position:relative; padding-top:56.25%; margin:16px 0 6px; border:1px solid var(--line); border-radius:var(--radius); overflow:hidden; background:#000;}
  .video iframe{position:absolute; inset:0; width:100%; height:100%; border:0;}

  .steps{counter-reset:step; list-style:none; padding:0; margin:20px 0;}
  .steps > li{
    counter-increment:step; position:relative; padding:2px 0 20px 42px; margin:0;
    border-left:1px solid var(--line); margin-left:14px;
  }
  .steps > li:last-child{border-left-color:transparent; padding-bottom:0;}
  .steps > li::before{
    content:counter(step); position:absolute; left:-15px; top:0;
    width:29px; height:29px; border-radius:50%;
    background:var(--navy); color:#fff; font-family:'IBM Plex Mono',monospace; font-size:.8rem;
    display:flex; align-items:center; justify-content:center;
  }
  .steps h4{margin:0 0 4px; font-size:1rem; color:var(--navy);}
  .steps p{margin:0; color:var(--ink-soft); font-size:.93rem;}

  /* ---------- requirements block ---------- */
  .reqs{
    display:flex; align-items:center; gap:10px; flex-wrap:wrap;
    background:var(--blueprint-light); border:1px solid var(--line);
    border-radius:var(--radius); padding:12px 16px; margin-bottom:26px;
  }
  .reqs .reqs-label{
    font-family:'IBM Plex Mono',monospace; font-size:.7rem; color:var(--navy-2);
    font-weight:600; margin-right:2px;
  }
  .req-chip{
    display:inline-flex; align-items:center; gap:5px;
    background:#fff; border:1px solid var(--blueprint); color:var(--navy-2);
    text-decoration:none; font-size:.83rem; font-weight:600;
    padding:5px 11px; border-radius:16px;
  }
  .req-chip::after{content:'→'; color:var(--blueprint); font-weight:400;}
  .req-chip:hover{background:var(--navy); color:#fff; border-color:var(--navy);}
  .req-chip:hover::after{color:#fff;}
  .reqs .req-none{font-size:.85rem; color:var(--navy-2); font-style:italic;}

  table.matrix{width:100%; border-collapse:collapse; margin-top:16px; font-size:.9rem;}
  table.matrix th, table.matrix td{
    text-align:left; padding:10px 14px; border-bottom:1px solid var(--line);
  }
  table.matrix th{color:var(--navy); font-family:'IBM Plex Mono',monospace; font-size:.72rem; letter-spacing:.02em; text-transform:none;}
  table.matrix td.yes{color:#3E6B2C; font-weight:700;}
  table.matrix td.no{color:#B4491C;}
  /* diagrama de flujo (sección admin) */
  .flow{margin:14px 0; display:flex; flex-direction:column; gap:6px;}
  .fp{background:#f4fafd; border:1px solid #d9ecf5; border-radius:10px; padding:10px 12px; font-size:.92rem;}
  .fp small{color:#7b8f99;}
  .fa{color:#17baef; text-align:center; font-size:.9rem;}
  .fa em{color:#7b8f99; font-size:.78rem; font-style:normal;}
  .fb{border:1px dashed #c4d4da; border-radius:10px; padding:8px 10px; background:#fffdf4;}
  .fb-h{font-weight:700; color:#074f66; font-size:.82rem; margin-bottom:4px;}
  .fb-c{font-size:.85rem; margin:5px 0 5px 10px; padding-left:8px; border-left:3px solid #17baef;}
  .fb-c span,.fb-c b{color:#074f66;}
  .fb-c small{color:#7b8f99;}
  [data-adm][hidden]{display:none !important;}

  .note{
    border-left:3px solid var(--gold); background:#FBF6EA; padding:12px 16px;
    font-size:.9rem; color:#7A5A17; margin:18px 0; max-width:64ch; border-radius:0 3px 3px 0;
  }

  details{
    background:#fff; border:1px solid var(--line); border-radius:var(--radius);
    padding:14px 18px; margin-bottom:10px;
  }
  details summary{cursor:pointer; font-weight:600; color:var(--navy); font-size:.96rem;}
  details p{margin:10px 0 0; color:var(--ink-soft); font-size:.92rem;}

  footer{padding:36px 56px; color:var(--ink-soft); font-size:.85rem;}

  .mobile-toggle{display:none;}

  @media (max-width:900px){
    .shell{display:block;}
    nav.toc{
      position:sticky; top:0; width:100%; height:auto; max-height:none;
      display:none; z-index:20;
    }
    nav.toc.open{display:block;}
    .mobile-toggle{
      display:flex; position:sticky; top:0; z-index:21; width:100%;
      background:var(--navy); color:#fff; border:none; padding:14px 20px;
      font:inherit; font-weight:600; align-items:center; justify-content:space-between;
    }
    .hero, .switch-bar, section, footer{padding-left:24px; padding-right:24px;}
    .switch-bar{position:static;}
  }
  /* ---------- integracion con el header fijo del sitio (64px) ---------- */
  body{padding-top:64px;}
  .shell{min-height:calc(100vh - 64px);}
  nav.toc{top:64px; height:calc(100vh - 64px);}
  .switch-bar{top:64px;}
  html{scroll-padding-top:130px;}
  .footer a{color:inherit;}
  .footer li{margin-bottom:0;}
  @media (max-width:900px){
    .mobile-toggle, nav.toc{top:64px;}
  }
  @media (prefers-reduced-motion:reduce){ html{scroll-behavior:auto;} }
</style>

<div class="shell">
  <button class="mobile-toggle" id="navBtn">Índice del manual <span>☰</span></button>

  <nav class="toc" id="tocNav">
    <div class="brand">Statetty <small>MANUAL DE USUARIO</small></div>
    <p class="toc-hint">Busca por lo que quieres lograr. Cada sección indica qué necesitas tener listo
    antes de empezar.</p>

    <p class="group-label">Empezar aquí</p>
    <ol>
      <li class="item"><a href="#que-es">Qué es Statetty</a></li>
      <li class="item"><a href="#sin-cuenta">Explorar sin crear una cuenta</a></li>
      <li class="item"><a href="#crear-cuenta">Crear mi cuenta</a></li>
      <li class="item"><a href="#iniciar-sesion">Iniciar sesión y vincular Web + Telegram</a></li>
    </ol>

    <p class="group-label">Lo que quieres lograr</p>
    <ol>
      <li class="item"><a href="#buscar-inmuebles">Buscar inmuebles según mis filtros</a></li>
      <li class="item"><a href="#dibujar-zona">Buscar dibujando la zona en el mapa</a></li>
      <li class="item"><a href="#ver-resultados">Ver y comparar resultados en el mapa</a></li>
      <li class="item"><a href="#capas-equipamientos">Explorar capas y equipamientos de la zona</a></li>
      <li class="item"><a href="#estimar-valor">Estimar el valor de un inmueble (ACM)</a></li>
      <li class="item"><a href="#generar-pdf">Generar un PDF para compartir</a></li>
      <li class="item"><a href="#publicar-inmuebles">Publicar mis propios inmuebles</a></li>
      <li class="item"><a href="#recibir-alertas">Recibir alertas por WhatsApp</a></li>
      <li class="item"><a href="#encontrar-compradores">Encontrar compradores para mis captaciones</a></li>
      <li class="item"><a href="#ver-radar">Ver el radar de demanda de la semana</a></li>
      <li class="item"><a href="#buscar-agentes">Buscar y contactar agentes</a></li>
    </ol>

    <p class="group-label">Mi cuenta</p>
    <ol>
      <li class="item"><a href="#actualizar-datos">Actualizar mis datos</a></li>
      <li class="item"><a href="#mas-tiempo">Adquirir más tiempo de uso</a></li>
      <li class="item"><a href="#codigo-regalo">Canjear un código de regalo</a></li>
      <li class="item"><a href="#confianza">Nivel de confianza</a></li>
      <li class="item" data-adm hidden><a href="#codigos-admin">Códigos de regalo: admin</a></li>
    </ol>

    <p class="group-label">Ayuda</p>
    <ol>
      <li class="item"><a href="#asistentes">Hablar con el asistente</a></li>
      <li class="item"><a href="#soporte">Preguntas frecuentes</a></li>
    </ol>
  </nav>

  <main>
    <header class="hero">
      <div class="hero-inner">
        <span class="eyebrow">MANUAL DE USUARIO</span>
        <h1>Cómo lograr lo que buscas en Statetty</h1>
        <p>Este manual está organizado por objetivo: encuentra tu meta en el índice (buscar inmuebles,
        estimar un valor, encontrar compradores para tus captaciones) y ve directo a esa sección.
        Cada una te dice qué necesitas tener listo antes de empezar, con un enlace directo para
        conseguirlo.</p>
      </div>
    </header>

    <div class="switch-bar">
      <div class="finder">
        <input type="search" id="manualSearch" placeholder="¿Qué quieres lograr? Ej: vender, ACM, alertas…" autocomplete="off" aria-label="Buscar en el manual">
        <ul class="search-results" id="searchResults" hidden></ul>
      </div>
      <span class="lbl">Estoy usando:</span>
      <div class="switch" id="platSwitch">
        <button data-p="web" class="on">🌐 Sitio web</button>
        <button data-p="tg">🤖 Bot de Telegram</button>
        <button data-p="both">Ver ambos</button>
      </div>
    </div>

    <!-- ============ QUÉ ES ============ -->
    <section id="que-es">
      <span class="kicker">EMPEZAR AQUÍ</span>
      <h2>Qué es Statetty</h2>
      <p class="lede">Un mismo servicio, dos puertas de entrada. Puedes usar Statetty desde tu navegador o
      desde Telegram, y en ambos casos tienes acceso a la misma base de inmuebles, tus búsquedas guardadas
      y tus datos de cuenta.</p>
      <div class="grid">
        <div class="card">
          <h4>🌐 statetty.com</h4>
          <p>Ideal para explorar el mapa de resultados, comparar inmuebles, generar PDF de brochure y
          publicar tus propios inmuebles.</p>
        </div>
        <div class="card">
          <h4>🤖 Bot de Telegram</h4>
          <p>Ideal para configurar búsquedas rápidas, recibir alertas de WhatsApp y consultar agentes desde
          el celular, con comandos y botones.</p>
        </div>
      </div>
    </section>

    <!-- ============ SIN CUENTA ============ -->
    <section id="sin-cuenta">
      <span class="kicker">EMPEZAR AQUÍ</span>
      <h2>Explorar sin crear una cuenta <span class="badge badge-web">Web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span><span class="req-none">Ninguno: puedes empezar aquí mismo</span></div>
      <p class="lede">No necesitas una cuenta para hacer lo siguiente en el sitio web:</p>
      <div class="grid">
        <div class="card"><h4>Buscar desde la portada</h4><p>La home <a class="cmd" href="https://statetty.com/" target="_blank" rel="noopener">statetty.com</a> ya es el mapa:
        escribe lo que buscas o <a href="#dibujar-zona">dibuja la zona</a> y mira los resultados
        públicos, sin pedirte nada. Si la caja de búsqueda te tapa el mapa —pasa en pantallas
        chicas—, la ✕ de su esquina la pliega en un icono 🔍 que se suma a la fila de abajo a la
        izquierda; un toque sobre ese icono la devuelve.</p>
        <p>También acepta el enlace de una publicación: pega el URL del inmueble en la misma caja
        y, si ya está en la base de datos, lo ves marcado en el mapa al instante. Si no existe te
        lo dice, y usuarios con permiso disparan la actualización de esa publicación. Vale también
        el enlace de un aviso de Facebook: Hogaria agrega publicaciones de grupos de compraventa y
        las que llevan teléfono del captador aparecen en el mapa con su pin verde.</p>
        <figure><img src="/assets/images/manual/url-mapa.jpg" alt="Caja de búsqueda del mapa con un URL pegado y el inmueble encontrado marcado con un pin" loading="lazy"><figcaption>El URL pegado en la caja del mapa: el inmueble aparece marcado al instante</figcaption></figure>
        <figure><img src="/assets/images/posts/2026-12-18-hogaria-pin.jpg" alt="Pin verde de Hogaria en el mapa con la ficha del inmueble y los botones ver en Hogaria y Contactar" loading="lazy"><figcaption>Un aviso de Hogaria (origen Facebook) encontrado por su enlace: pin de la marca y contacto del captador</figcaption></figure></div>
        <div class="card"><h4>Ver una ficha de inmueble</h4><p>Cada inmueble tiene una página pública en
        <a class="cmd" href="https://statetty.com/inmueble/:id" target="_blank" rel="noopener">statetty.com/inmueble/:id</a> con toda su información.</p></div>
        <div class="card"><h4>Enviar una consulta</h4><p>Completa nombre, correo, teléfono y tu mensaje;
        te redirige directo al WhatsApp del agente.</p></div>
        <div class="card"><h4>Ver inmuebles similares</h4><p>Hasta 4 sugerencias relacionadas con la ficha
        que estás viendo.</p></div>
        <div class="card"><h4>Abrir un mapa compartido</h4><p>Si alguien te envía un enlace al mapa de
        statetty.com, verás los resultados públicos y un aviso para iniciar sesión y verlos completos.</p></div>
        <div class="card"><h4>Enlaces cortos y WhatsApp</h4><p>Los enlaces tipo <a class="cmd" href="https://statetty.com/i/:codigo" target="_blank" rel="noopener">statetty.com/i/:codigo</a> y
        <a class="cmd" href="https://statetty.com/wa/:id" target="_blank" rel="noopener">statetty.com/wa/:id</a> te redirigen sin pedirte nada.</p></div>
        <div class="card"><h4>Suscribirte al newsletter</h4><p>Cada artículo del <a class="cmd" href="https://statetty.com/blog/" target="_blank" rel="noopener">blog</a>
        lleva el botón "Suscríbete al newsletter": deja tu correo y te llegan las publicaciones
        nuevas.</p></div>
        <div class="card"><h4>WhatsApp Direct (extensión)</h4><p>En computadora, la extensión gratuita de
        <a class="cmd" href="https://statetty.com/ext/" target="_blank" rel="noopener">statetty.com/ext</a> abre los chats de WhatsApp dentro de tu WhatsApp Web
        ya cargado, en vez de recargar la pestaña cada vez.</p></div>
        <div class="card"><h4>Ver el radar de la semana</h4><p>La página
        <a class="cmd" href="https://statetty.com/radar/" target="_blank" rel="noopener">statetty.com/radar</a>
        resume lo que la gente pide en los grupos de WhatsApp de inmuebles: tipo de propiedad, zona y
        presupuesto. Se actualiza cada lunes.</p></div>
      </div>
    </section>

    <!-- ============ CREAR CUENTA ============ -->
    <section id="crear-cuenta">
      <span class="kicker">EMPEZAR AQUÍ</span>
      <h2>Crear mi cuenta</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span><span class="req-none">Ninguno: puedes empezar aquí mismo</span></div>
      <p class="lede">El registro es distinto según por dónde entres, pero ambos alimentan la misma cuenta:
      si ya te registraste en un canal, el otro puede vincularse a ella.</p>

      <div class="plat plat-web show">
        <ol class="steps">
          <li><h4>Abre "Mis datos"</h4><p>Desde el menú de usuario en statetty.com, entra a
          <a class="cmd" href="https://statetty.com/registro" target="_blank" rel="noopener">statetty.com/registro</a>. Si ya tienes datos (por ejemplo, de Telegram), aparecen precargados.</p></li>
          <li><h4>Completa los campos obligatorios</h4><p>Correo, nombres, apellidos, WhatsApp en formato
          internacional, fecha de nacimiento, país (Bolivia, Perú o Venezuela) y ciudad (Santa Cruz, Lima o Caracas).</p></li>
          <li><h4>Agrega datos opcionales</h4><p>Sexo, agencia, nivel de experiencia, nivel de tecnología,
          foto de perfil, intereses, expectativas y un código de referencia, si tienes uno.</p></li>
          <li><h4>Envía el registro</h4><p>Con el botón <strong>Enviar registro</strong>. Según tu caso, esto
          actualiza tu cuenta, crea un pre-registro o avisa al bot de Telegram para completar la
          vinculación.</p></li>
        </ol>
      </div>

      <div class="plat plat-tg">
        <p class="lede" style="margin-top:0">El bot no te deja usar ninguna función hasta completar este
        registro obligatorio, uno por uno:</p>
        <ol class="steps">
          <li><h4>Acepta los términos legales</h4><p>Es el primer mensaje que verás al escribirle al bot.</p></li>
          <li><h4>Escribe tu WhatsApp</h4><p>En formato internacional (ej. +591...). Si ya te habías
          pre-registrado en la web, esto vincula ambas cuentas automáticamente.</p></li>
          <li><h4>Escribe tu nombre y apellido</h4><p>Uno por mensaje, cuando el bot te lo pida.</p></li>
          <li><h4>Elige tu país</h4><p>Con los botones 🇧🇴 Bolivia, 🇵🇪 Perú o 🇻🇪 Venezuela.</p></li>
          <li><h4>Elige tu ciudad</h4><p>Santa Cruz, Lima o Caracas, según el país elegido.</p></li>
          <li><h4>Verifica tu correo</h4><p>Escribe tu correo y luego el código que te llega; puedes pedir
          que te lo reenvíen si no llega.</p></li>
        </ol>
        <div class="note">Mientras no completes estos seis pasos, el bot solo te va a pedir el siguiente
        dato pendiente, sin mostrarte el menú principal.</div>
      </div>
    </section>

    <!-- ============ INICIAR SESIÓN ============ -->
    <section id="iniciar-sesion">
      <span class="kicker">EMPEZAR AQUÍ</span>
      <h2>Iniciar sesión y vincular mis cuentas <span class="badge badge-web">Web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Tener una cuenta creada</a>
      </div>
      <p class="lede">En la web, Statetty acepta dos formas de identificarte, y usa la que ya tengas
      disponible:</p>
      <div class="grid">
        <div class="card"><h4>Enlace mágico por correo</h4><p>Escribe tu correo en "Ingresar" y recibirás un
        enlace de un solo uso para entrar sin contraseña.</p></div>
        <div class="card"><h4>Sesión de Telegram</h4><p>Si ya usaste el bot, la web puede reconocerte
        automáticamente con la llave que te dio Telegram.</p></div>
      </div>
      <p>Si usas ambos canales, el sitio te preguntará <em>"¿Ya usaste Statetty desde Telegram?"</em> para
      vincular las dos cuentas en una sola, y así tus búsquedas y tus datos quedan sincronizados.</p>
      <p>La sesión queda abierta en ese navegador hasta que la cierres tú (o la cierre un administrador):
      no se cae sola aunque entres también desde otro equipo. Desde el menú de usuario,
      <strong>Mis sesiones</strong> lista los dispositivos donde la tienes abierta, con su último uso, y te
      permite cerrarlas una por una o todas menos la actual.</p>
      <p>Para cerrar sesión, usa la opción del menú de usuario; esto invalida tu llave de acceso en ese
      dispositivo.</p>
    </section>

    <!-- ============ BUSCAR INMUEBLES ============ -->
    <section id="buscar-inmuebles">
      <span class="kicker">OBJETIVO</span>
      <h2>Buscar inmuebles según mis filtros</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Tener una cuenta creada</a>
        <a class="req-chip" href="#iniciar-sesion">Sesión iniciada</a>
      </div>
      <p class="lede">Configura los filtros de tu búsqueda y luego lánzala; el sistema revisa periódicamente
      las fuentes y te trae los inmuebles que calzan.</p>

      <div class="plat plat-web show">
        <p>Abre <strong>Buscar inmuebles</strong> desde el menú de usuario. Los filtros están organizados en
        un acordeón de grupos, y se guardan automáticamente mientras los editas:</p>
        <div class="grid">
          <div class="card"><h4>📍 Ubicación y radio</h4><p>Coordenadas del centro de tu búsqueda (o tu
          ubicación, si la dejas vacía) y el radio en kilómetros.</p></div>
          <div class="card"><h4>💲 Precio y antigüedad</h4><p>Precio mínimo y máximo en USD, y antigüedad
          máxima de la publicación en meses.</p></div>
          <div class="card"><h4>🏡 Características</h4><p>Solo activos o inactivos, dormitorios, baños,
          ambientes y año de construcción mínimos.</p></div>
          <div class="card"><h4>📐 Superficies</h4><p>Metros cuadrados mínimos, o mayores/menores a un
          valor, tanto de terreno como de construcción.</p></div>
          <div class="card"><h4>🌳 Índice verde</h4><p>Exige un mínimo de verde en la zona: cobertura
          de copas vista por satélite y verde a la vista del peatón, como en la capa Verde.</p></div>
          <div class="card"><h4>🏘️ Nivel socioeconómico</h4><p>Exige un rango de nivel socioeconómico
          del manzano del inmueble (0-100, percentil nacional del Censo 2024), como en la capa NSE.</p></div>
          <div class="card"><h4>📝 Términos de texto</h4><p>Palabras que el inmueble debe incluir, y
          palabras que debe excluir, separadas por coma. Si basta con que aparezca una entre varias,
          júntalas con "o" dentro de la misma frase: parrilla o quincho —debajo del campo verás cómo
          quedó interpretada tu lista. La exclusión trae "infocasas" por defecto;
          bórrala si quieres verlos. También reconoce el celular o el email del captador y el nombre o
          dominio del portal (tubalcon, remax): con solo un celular o un email la búsqueda trae los
          avisos de ese captador en todo el país, ignorando la zona.</p></div>
          <div class="card"><h4>🔗 Búsqueda por URL</h4><p>Pega la URL de un inmueble y ese campo manda
          solo: el resto del formulario se ignora y lo busca tal cual, esté activo o inactivo. Si tu
          cuenta está activa también encola su actualización con lo último del sitio de origen.
          Acepta también el enlace de un aviso de Facebook agregado por Hogaria.</p>
          <figure><img src="/assets/images/manual/url-formulario.jpg" alt="Grupo Búsqueda por URL del buscador con el campo URL del inmueble completado" loading="lazy"><figcaption>El campo "Búsqueda por URL" del formulario Buscar inmuebles</figcaption></figure></div>
        </div>
        <p>Si <a href="#dibujar-zona">dibujaste una zona en el mapa</a>, el área dibujada manda sobre la
        ubicación y el radio del filtro.</p>
        <p>Los filtros de <strong>Índice verde</strong> y <strong>Nivel socioeconómico</strong> solo se ofrecen
        cuando la zona de tu búsqueda tiene datos de esas capas: si tu zona dibujada o tus coordenadas caen
        en una ciudad con índice verde o censo cargado, aparecen aunque estés mirando otra parte del mapa;
        si no, ni se muestran.</p>
        <p>Cuando termines, pulsa <strong>🔎 Buscar</strong>. Verás una barra de progreso mientras se procesa
        y luego te lleva directo al mapa de resultados. El botón <strong>↺ Limpiar</strong> borra todo lo
        configurado (te pide confirmación) y deja "infocasas" en Debe excluir, que es el valor por defecto.</p>
        <p>Para compartir los filtros actuales, pulsa <strong>Link de búsqueda</strong>, encima de Buscar.
        El enlace corto aparece en el formulario y se intenta copiar al portapapeles. Si esos filtros ya
        tienen un enlace, se reutiliza. Al abrirlo, la búsqueda se inicia con tu cuenta de Statetty si
        tienes tiempo activo.</p>
        <p>Encima de esos dos botones hay otros dos para compartir la búsqueda: <strong>📋 Copiar
        búsqueda</strong> lleva al portapapeles un JSON con todos tus filtros y el área que hayas dibujado
        en el mapa, listo para mandarlo por WhatsApp o donde quieras; <strong>📥 Pegar búsqueda</strong>
        carga en tu formulario un JSON que te hayan compartido (lo valida antes: si el texto no es un JSON
        con datos aplicables, te avisa y no toca lo que tenías). Lo pegado también queda guardado en tu
        lista de búsquedas: si tenías una elegida en el selector, la reemplaza por completo; si no, ocupa
        el primer espacio vacío. Y si el JSON trae solo el área dibujada, tus filtros quedan como estaban.
        Sirve para pasarte una búsqueda entre
        colegas o para que soporte te mande una ya armada.</p>
      </div>

      <div class="plat plat-tg">
        <p>Desde el menú <strong>Inmuebles</strong> puedes ajustar cada filtro escribiendo el valor cuando el
        bot te lo pide, o eligiendo un botón:</p>
        <div class="grid">
          <div class="card"><h4>Nombre y lista</h4><p>Dale un nombre a tu búsqueda y consulta el número de
          resultados que tiene guardados.</p></div>
          <div class="card"><h4>Distancia y antigüedad</h4><p>Radio del área de búsqueda y antigüedad
          máxima en meses.</p></div>
          <div class="card"><h4>Estado, tipo y negocio</h4><p>Activos, inactivos o todos; casa, departamento,
          terreno u otro; venta, alquiler o anticrético.</p></div>
          <div class="card"><h4>Monto y m²</h4><p>Monto mínimo y máximo, y un submenú <code>/m2</code> para
          fijar metros de terreno o construcción, mayor o menor a un valor.</p></div>
          <div class="card"><h4>Listas de palabras</h4><p>Una lista de inclusión y otra de exclusión para
          filtrar por texto. En la de inclusión, varias alternativas juntas con "o" bastan con una:
          parrilla o quincho.</p></div>
          <div class="card"><h4>Ubicación</h4><p>Comparte tu ubicación de Telegram, pega coordenadas o un
          enlace de Google Maps.</p></div>
        </div>
        <p>Para lanzar la búsqueda, usa el botón correspondiente o simplemente escríbele al bot algo como
        <em>"ponte a buscar"</em> o <em>"búscalo"</em>. La búsqueda corre en segundo plano y el bot te
        responde con el mapa, los enlaces y una hoja de cálculo con los resultados.</p>
        <p>También puedes mandarle el enlace de una publicación tal cual: si el bot reconoce el URL de
        un inmueble, lo encola, le hace el webscraping de actualización y te avisa con un reporte —una
        sola actualización a la vez y sin repetir la misma publicación dentro de 5 minutos. Con cuenta
        activa basta; sin cuenta, si el inmueble ya estaba cargado te lo muestra igual.</p>
        <figure><img src="/assets/images/manual/url-telegram.jpg" alt="Chat de Telegram con el URL enviado, el aviso de posición en la cola y el reporte de actualización" loading="lazy"><figcaption>El URL enviado al bot: la cola lo procesa y reporta al terminar</figcaption></figure>
        <p>El botón con el ícono de advertencia vacía el primer espacio de búsqueda si quieres empezar de
        cero.</p>
      </div>
    </section>

    <!-- ============ DIBUJAR ZONA ============ -->
    <section id="dibujar-zona">
      <span class="kicker">OBJETIVO</span>
      <h2>Buscar dibujando la zona en el mapa <span class="badge badge-web">Web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span><span class="req-none">Ninguno en la
      portada: con sesión y tiempo activo se combina con todos tus filtros</span></div>
      <p class="lede">Junto a la caja de búsqueda de la home hay tres botones para delimitar el área con
      el ratón (o el dedo, en el celular). La zona que dibujes manda sobre la ubicación y el radio del
      filtro.</p>
      <div class="grid">
        <div class="card"><h4>✏️ Lápiz: polígono</h4><p>Activa el lápiz y haz clic punto a punto; desde el
        tercero el área se cierra sola. El mapa sigue navegable mientras dibujas: arrastra y haz zoom
        entre punto y punto. Hasta 10 polígonos por búsqueda.</p></div>
        <div class="card"><h4>📍 Pin: circunferencia</h4><p>Aprieta en el centro y arrastra para darle el
        radio; un círculo menor de 20 m se descarta. También hasta 10.</p></div>
        <div class="card"><h4>↩️ Deshacer</h4><p>Quita el último punto del polígono en curso o la última
        figura cerrada. Una circunferencia se borra entera.</p></div>
        <div class="card"><h4>Caja de datos por figura</h4><p>Cada figura muestra sus m² y sus metros de
        borde mientras la dibujas. Tras buscar, la caja suma cuántos inmuebles contiene, el precio
        ponderado, el máximo y el mínimo, y el tipo de inmueble y de negocio predominantes.</p></div>
      </div>
      <p>Las figuras viajan con tu búsqueda: <a href="#buscar-inmuebles">📋 Copiar búsqueda</a> las
      incluye en el JSON y 📥 Pegar las redibuja en el mapa de quien las reciba. También acotan las
      consultas de <a href="#capas-equipamientos">ruido, clima y equipamientos</a>: con una zona
      dibujada, esas capas solo miran dentro de ella.</p>
    </section>

    <!-- ============ VER RESULTADOS ============ -->
    <section id="ver-resultados">
      <span class="kicker">OBJETIVO</span>
      <h2>Ver y comparar resultados en el mapa <span class="badge badge-web">Principalmente web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#buscar-inmuebles">Haber lanzado una búsqueda</a>
      </div>
      <p class="lede">Los resultados se muestran en el mapa de
      <a class="cmd" href="https://statetty.com/" target="_blank" rel="noopener">statetty.com</a> (la
      portada). Desde tu avatar en el menú de usuario se abre el panel de herramientas, con estas
      secciones:</p>
      <div class="grid">
        <div class="card"><h4>🔍 Buscar inmuebles</h4><p>El formulario de filtros completo
        (<a href="#buscar-inmuebles">ver sección</a>), al alcance de un clic mientras miras el
        mapa.</p></div>
        <div class="card"><h4>📊 Estadísticas y búsqueda</h4><p>Un buscador de texto para filtrar lo visible
        en pantalla, y estadísticas en vivo: total, precio promedio, más barato y más caro.</p></div>
        <div class="card"><h4>✅ Selección</h4><p>Marca inmuebles uno por uno o en bloque: agregar,
        quitar, mantener solo estos, agregar todos u "otros" (todos menos los filtrados).</p></div>
        <div class="card"><h4>🗺️ Marcador y ficha rápida</h4><p>Cada pin lleva un emoji de estado (🟢
        activo, 🟡 activo publicado hace más de un año, 🔴 inactivo). Al abrirlo tienes botones para
        seleccionarlo o quitarlo de la selección, ver sus fotos en pantalla completa, abrir su página
        oficial o su ficha de Statetty, copiarla para WhatsApp y contactar al agente. Los usuarios con
        <a href="#confianza">confianza máxima</a> ven además "Desactivar inmueble", que lo marca como
        inactivo.</p></div>
      </div>
      <p class="plat plat-tg">Desde Telegram no editas los resultados directamente: el bot te entrega el
      enlace al mismo mapa y una hoja de cálculo, y desde ahí abres la vista web para filtrar, comparar o
      seleccionar inmuebles.</p>
    </section>

    <!-- ============ CAPAS Y EQUIPAMIENTOS ============ -->
    <section id="capas-equipamientos">
      <span class="kicker">OBJETIVO</span>
      <h2>Explorar capas y equipamientos de la zona <span class="badge badge-web">Web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span><span class="req-none">Ninguno: funcionan
      también sin cuenta</span></div>
      <p class="lede">En la esquina inferior izquierda del mapa hay dos iconos flotantes. El primero,
      🗂️, abre el panel de <strong>Capas</strong>:</p>
      <div class="grid">
        <div class="card"><h4>Tipo de mapa</h4><p>Calles, satélite o relieve.</p></div>
        <div class="card"><h4>Ruido</h4><p>Una malla que colorea cada zona según su nivel de ruido urbano
        (índice 0–100, con leyenda) y cuenta cuántas rutas de buses la atraviesan.</p></div>
        <div class="card"><h4>Rutas de micros</h4><p>Pinta todas las líneas de transporte que cruzan la
        zona visible. Con sesión y tiempo activo, el panel de herramientas también te deja buscar una
        línea por su nombre o por un punto del recorrido.</p></div>
        <div class="card"><h4>Clima</h4><p>Tres vistas por zona: temperatura actual (Open-Meteo),
        amplitud anual (qué tan parejo es el clima durante el año, NASA POWER) y lluvia de hoy con su
        probabilidad.</p></div>
        <div class="card"><h4>Nivel socioeconómico</h4><p>Colorea cada manzano del Censo 2024 (INE)
        por su decil de ingreso estimado: rojo bajo, verde alto, gris sin ficha censal. Al pasar el
        cursor ves el ingreso estimado, % de educación superior, salud privada e internet, más el
        precio de venta $us/m² de la oferta de la zona. Pídela con el mapa acercado a un barrio.
        Requiere sesión con tiempo activo.</p></div>
        <div class="card"><h4>División administrativa</h4><p>Contornos oficiales de la Guía Urbana
        municipal: los 13 distritos urbanos/rurales más el Distrito Industrial, el perímetro del
        área urbana con sus ampliaciones, el límite jurisdiccional del municipio y los límites
        conciliados con Cotoca y La Guardia. Al pasar el cursor sobre un trazo ves su nombre y la
        norma que lo aprobó.</p></div>
        <div class="card"><h4>Demanda WhatsApp</h4><p>Qué busca la gente según los pedidos que los
        asesores publican en los grupos de WhatsApp, sin nombres ni teléfonos: marcá
        "Requerimientos" y elegí la ventana (7, 30 o 90 días) y el relleno de las celdas
        (intensidad, presupuesto mediano u oportunidad, esto es, demanda contra oferta activa), que
        podés combinar con los puntos de "Qué piden" y con la opacidad por pedidos. Al tocar
        una celda o un punto se abre el detalle de pedidos, precios y características de la
        zona. Requiere sesión con tiempo activo.</p></div>
      </div>
      <p>El panel solo enseña lo que sirve donde estás mirando: si en esa ciudad una capa no tiene
      datos (o pide cuenta activa y no la tienes), ni aparece. Los grupos se pliegan sobre su
      título; toca uno para abrirlo y los demás se cierran solos, para que el menú entero entre
      en la pantalla del celular.</p>
      <p>El segundo icono, 🏙️, abre <strong>Equipamientos</strong>: marca las categorías que quieras ver
      (salud, educación, seguridad, cultura, deporte, esparcimiento, abastecimiento, transporte,
      aparcamientos, guarderías, escuelas, universidades) y aparecen como pines con su emoji.
      Arriba de la lista hay dos atajos: "Seleccionar todos" enciende todas las categorías de una
      vez y "Desmarcar todos" las apaga. Al tocar uno ves su nombre, el tipo de lugar
      y, cuando el dato existe, dirección, barrio y distrito. Los puntos que vienen de Google Maps
      llevan además su ranking: la puntuación ponderada de Statetty junto a la nota y las reseñas.
      Los de la Guía Urbana municipal (más de cinco mil lugares oficiales) no tienen estrellas pero
      sí ficha de ubicación. Solo se ofrecen las categorías que existen en la ciudad que estás
      mirando; si esa ciudad no tiene equipamientos cargados, el icono ni siquiera aparece y vuelve
      a mostrarse solo al mover el mapa a una zona con datos.</p>
      <p>Si tienes <a href="#dibujar-zona">una zona dibujada</a>, todas estas capas consultan solo dentro
      de ella; si no, siguen lo que se ve en pantalla y se actualizan al mover el mapa.</p>
    </section>

    <!-- ============ ESTIMAR VALOR / ACM ============ -->
    <section id="estimar-valor">
      <span class="kicker">OBJETIVO</span>
      <h2>Estimar el valor de un inmueble (ACM) <span class="badge badge-web">Solo web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#iniciar-sesion">Sesión iniciada</a>
        <a class="req-chip" href="#ver-resultados">Estar en el mapa de resultados</a>
      </div>
      <p class="lede">El Análisis Comparativo de Mercado (ACM) estima cuánto vale un inmueble a partir de
      los que se ofrecen y se retiraron de la misma zona. Funciona desde el buscador de inmuebles: enciende
      el grupo <strong>📈 Análisis de mercado (ACM)</strong>, marca la casilla <strong>Generar ACM
      automático</strong> y busca como siempre. Mientras cargan los resultados, el servidor arma el
      estudio.</p>
      <div class="grid">
        <div class="card"><h4>El inmueble a evaluar</h4><p>Se deduce de tu búsqueda: el <strong>tipo de
        inmueble</strong> del filtro Características define el sujeto y acota los comparables; el precio
        pensado sale del rango de precios; dormitorios y baños del sujeto se declaran aparte en el grupo
        ACM si difieren del mínimo del filtro. Con un clic en el mapa fijas el puntero ACM y esas
        coordenadas mandan sobre las del formulario. Con la casilla ACM activa, la búsqueda se acota a
        1,5 km a la redonda del inmueble; si ahí hay menos de 4 comparables se completan con inmuebles
        de zonas de la ciudad con el mismo nivel socioeconómico y valor de tierra.</p></div>
        <div class="card"><h4>Qué trae el informe</h4><p>Competencia activa en la zona, inmuebles retirados
        en los últimos 24 meses con el tiempo que tardaron (en meses y días), datos de la zona (ruido, verde, micros, nivel
        socioeconómico, valor de la tierra), zonas comparables de la ciudad, un valor estimado con
        escenarios de precio (venta rápida, objetivo, posicionamiento alto, cierre estimado) y el
        alquiler ideal si lo pusieras a rentar. Cuando el estudio tuvo que traer comparables de otras
        zonas de la ciudad, esos inmuebles aparecen en un mapa aparte con zoom más amplio, para no
        deformar la escala del mapa de tu zona.</p></div>
        <div class="card"><h4>🖨️ Imprimir ACM</h4><p>Cuando el estudio llega aparece el botón abajo del
        formulario. Genera un PDF vertical de varias páginas, distinto del brochure de inmuebles: veredicto
        en portada, minimapa con la competencia, fotos de los avisos comparables, gráficos de los
        métodos de valoración y una lista de verificación para la visita. Tu nombre y agencia van al pie
        de cada página.</p></div>
      </div>
      <div class="shots">
        <figure><img src="/assets/images/manual/acm-formulario.jpg" alt="Grupo Análisis de mercado (ACM) del buscador con la casilla y los datos del sujeto" loading="lazy"><figcaption>El grupo ACM del buscador: la casilla y los datos del sujeto</figcaption></figure>
        <figure><img src="/assets/images/manual/acm-mapa-resultados.jpg" alt="Mapa de resultados con el círculo de la zona y los comparables marcados" loading="lazy"><figcaption>La zona y sus comparables en el mapa</figcaption></figure>
        <figure><img src="/assets/images/manual/acm-resumen.jpg" alt="Resumen del ACM debajo del formulario con el estimado, los escenarios y el botón Imprimir ACM" loading="lazy"><figcaption>El resumen aparece debajo del formulario al terminar el estudio</figcaption></figure>
        <figure><img src="/assets/images/manual/acm-pdf-portada.jpg" alt="Portada del informe PDF del ACM con el precio de lista recomendado" loading="lazy"><figcaption>Portada del informe PDF</figcaption></figure>
      </div>
      <div class="note">El ACM automático es función de asesor: requiere cuenta con tiempo activo. Los
      precios publicados no son precios de cierre y un retiro no siempre fue una venta; el informe lo
      aclara en su sección de metodología.</div>
    </section>

    <!-- ============ GENERAR PDF ============ -->
    <section id="generar-pdf">
      <span class="kicker">OBJETIVO</span>
      <h2>Generar un PDF para compartir <span class="badge badge-web">Solo web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#ver-resultados">Tener inmuebles seleccionados en el mapa</a>
      </div>
      <p class="lede">Con tus inmuebles seleccionados en el mapa de resultados, arma un brochure listo
      para enviar a un cliente.</p>
      <div class="grid">
        <div class="card"><h4>Elige las columnas</h4><p>Hasta 24 datos disponibles para mostrar (7 vienen
        activos por defecto): precio, m², dormitorios, ubicación y más.</p></div>
        <div class="card"><h4>📄 PDF pantalla</h4><p>Formato horizontal, pensado para verse en computadora
        o proyector.</p></div>
        <div class="card"><h4>📱 PDF móvil</h4><p>Formato vertical, pensado para compartir por WhatsApp
        desde el celular.</p></div>
        <div class="card"><h4>Datos del encabezado</h4><p>Título, agente, agencia y celular se
        autocompletan con tus propios datos de cuenta.</p></div>
      </div>
      <p>Si prefieres los datos en bruto en vez de un PDF, también puedes <strong>descargarlos</strong>
      como archivo de texto (TSV) o <strong>copiarlos</strong> directo al portapapeles.</p>
      <p>El video muestra el recorrido completo: filtras, agregas a la selección, copias los datos
      y los pegas en tu hoja de cálculo, cada valor en su columna.</p>
      <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/7uHexLN8HUs" title="Video: copiar los datos de los inmuebles a una hoja de cálculo" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
      <div class="note">El PDF horizontal muestra como máximo las 7 primeras columnas que marques de las 24
      disponibles, y el PDF vertical (para celular) muestra como máximo los 5 primeros inmuebles.</div>
      <p class="plat plat-tg">Desde Telegram, abre el enlace al mapa que te envía el bot y genera el PDF
      desde ahí; esta herramienta vive en la web.</p>
    </section>

    <!-- ============ PUBLICAR INMUEBLES ============ -->
    <section id="publicar-inmuebles">
      <span class="kicker">OBJETIVO</span>
      <h2>Publicar mis propios inmuebles <span class="badge badge-web">Solo web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Tener una cuenta creada</a>
        <a class="req-chip" href="#iniciar-sesion">Sesión iniciada</a>
      </div>
      <p class="lede">Publica tus captaciones en
      <a class="cmd" href="https://statetty.com/inmueble/registro" target="_blank" rel="noopener">statetty.com/inmueble/registro</a>. Tu formulario se guarda como borrador local durante 30 días
      mientras lo completas.</p>
      <div class="grid">
        <div class="card"><h4>Datos generales</h4><p>Título, precio, tipo, tipo de negocio, descripción y
        dirección.</p></div>
        <div class="card"><h4>Medidas</h4><p>Metros cuadrados de construcción y de terreno, dormitorios,
        baños, ambientes y estacionamientos.</p></div>
        <div class="card"><h4>Ubicación</h4><p>Botón "Encontrar coordenadas" que abre un mapa para fijar la
        posición exacta.</p></div>
        <div class="card"><h4>Fotos</h4><p>Sube imágenes JPEG, PNG o WebP de hasta 1 MB; se optimizan
        automáticamente.</p></div>
        <div class="card"><h4>Datos de contacto</h4><p>Agente, agencia, teléfono y foto del agente que
        aparecerán en la ficha publicada.</p></div>
        <div class="card"><h4>Campos y enlaces extra</h4><p>Puedes agregar más URLs o atributos libres, y
        quitarlos si te equivocas.</p></div>
      </div>
      <p>Desde el panel <strong>Mis inmuebles</strong> ves todos los que publicaste y los editas cuando
      quieras. Cuando tengas al menos uno publicado, ya puedes usar
      <a href="#encontrar-compradores">Encontrar compradores para mis captaciones</a>.</p>
    </section>

    <!-- ============ RECIBIR ALERTAS ============ -->
    <section id="recibir-alertas">
      <span class="kicker">OBJETIVO</span>
      <h2>Recibir alertas por WhatsApp <span class="badge badge-tg">Telegram</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Registro completo en Telegram</a>
        <a class="req-chip" href="#buscar-inmuebles">Tener una búsqueda configurada</a>
      </div>
      <p class="lede">Statetty puede avisarte por WhatsApp apenas aparezca un inmueble que coincide con tu
      búsqueda. Todo se configura desde el menú <strong>WhatsApp</strong> del bot:</p>
      <div class="grid">
        <div class="card"><h4>Ver tus búsquedas guardadas</h4><p>Y también tu búsqueda activa en este
        momento.</p></div>
        <div class="card"><h4>Agregar un grupo</h4><p>El bot te envía su propio contacto para que lo sumes
        al grupo de WhatsApp donde quieres recibir alertas.</p></div>
        <div class="card"><h4>Listar tus grupos</h4><p>Todos los grupos de Statetty en los que ya
        participas.</p></div>
        <div class="card"><h4>Palabras de inclusión y exclusión</h4><p>Define qué debe o no debe mencionar
        un mensaje para avisarte. En la inclusión, "a o b" basta con que aparezca una de las dos.</p></div>
        <div class="card"><h4>Activar o desactivar</h4><p>Prende o apaga el aviso sin borrar tu
        configuración.</p></div>
      </div>
      <p>El botón de limpiar (⚠) borra el primer espacio de configuración si quieres empezar de cero.</p>
    </section>

    <!-- ============ ENCONTRAR COMPRADORES ============ -->
    <section id="encontrar-compradores">
      <span class="kicker">OBJETIVO</span>
      <h2>Encontrar compradores para mis captaciones</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#publicar-inmuebles">Tener al menos un inmueble publicado</a>
        <a class="req-chip" href="#crear-cuenta">WhatsApp vinculado a tu cuenta</a>
      </div>
      <p class="lede">Statetty revisa los mensajes de los grupos de WhatsApp vinculados buscando personas
      que estén pidiendo algo parecido a lo que tú ya publicaste, para que encuentres compradores o
      inquilinos sin salir de la plataforma.</p>

      <div class="plat plat-web show">
        <p>Dentro de <strong>Mis inmuebles</strong>, cada uno de tus inmuebles tiene su propia bandeja de
        mensajes de WhatsApp relacionados. Por cada mensaje puedes marcarlo como:</p>
        <div class="grid">
          <div class="card"><h4>Comunicado</h4><p>Ya le avisaste a esa persona sobre tu inmueble.</p></div>
          <div class="card"><h4>De interés</h4><p>Parece un comprador o inquilino real.</p></div>
          <div class="card"><h4>Quitar</h4><p>No aplica a tu inmueble.</p></div>
        </div>
        <p>También puedes revisar el <strong>historial completo</strong> de mensajes relacionados con ese
        inmueble, y generar su ficha lista para reenviar por WhatsApp con un solo botón.</p>
      </div>

      <div class="plat plat-tg">
        <p>Usa <strong>Buscar entre mensajes</strong> dentro del menú WhatsApp para encontrar hasta 25
        coincidencias entre los mensajes de tus grupos que mencionen algo parecido a lo que ofreces.</p>
      </div>
    </section>

    <!-- ============ RADAR DE DEMANDA ============ -->
    <section id="ver-radar">
      <span class="kicker">OBJETIVO</span>
      <h2>Ver el radar de demanda de la semana</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <span class="req-none">Ninguno para la página del radar</span>
        <a class="req-chip" href="#crear-cuenta">Cuenta registrada: /radar en el bot</a>
        <a class="req-chip" href="#mas-tiempo">Tiempo activo: capa de demanda en el mapa</a>
      </div>
      <p class="lede">Cada lunes Statetty resume lo que los asesores escriben en los grupos de
      WhatsApp de inmuebles: qué busca su cliente, en qué zona y con qué presupuesto. Es demanda
      declarada, no transacciones ni precios de cierre.</p>

      <div class="plat plat-web show">
        <p>La página <a class="cmd" href="https://statetty.com/radar/" target="_blank" rel="noopener">statetty.com/radar</a>
        es pública. Arriba van los números de la semana (pedidos en 7 días, variación contra la semana
        anterior, promedio semanal de 30 días y grupos estudiados) y dos selectores: la
        <strong>semana</strong>, para volver a radares anteriores, y el <strong>tipo de
        negocio</strong>, que filtra el gráfico de presupuestos entre alquiler, venta y anticrético.
        Los gráficos:</p>
        <div class="grid">
          <div class="card"><h4>Qué se busca</h4><p>Cada tipo de inmueble con su reparto entre
          alquiler, venta y anticrético, en porcentaje. El número al final de la barra son los
          pedidos de la semana.</p></div>
          <div class="card"><h4>Qué zonas aceleran o frenan</h4><p>El punto lleno son los pedidos de
          la semana y el hueco, el ritmo que traía la zona en 30 días. Si el lleno queda a la
          derecha, la zona va más rápido que su ritmo.</p></div>
          <div class="card"><h4>Cuánto presupuestan</h4><p>La barra cubre del percentil 25 al 75 de
          cada combinación de tipo y zona (la mitad de los pedidos cae ahí) y la marca oscura es la
          mediana. Aquí manda el selector de negocio.</p></div>
          <div class="card"><h4>Dónde se concentra</h4><p>El mapa de la ciudad con las celdas que
          juntaron 5 o más pedidos en la semana; la intensidad pondera cada zona por su tamaño.</p></div>
          <div class="card"><h4>Cómo viene la demanda</h4><p>Pedidos por semana y por operación,
          para mirar la curva completa y no solo la foto de esta semana.</p></div>
          <div class="card"><h4>Qué piden además del tipo</h4><p>Las características más nombradas
          en los pedidos: condominio, garaje, amoblado, piscina y otras.</p></div>
          <div class="card"><h4>A qué hora se publica</h4><p>Un mapa de calor por día y hora de los
          mensajes de los grupos.</p></div>
          <div class="card"><h4>Perfil de los grupos</h4><p>Cómo se reparten los grupos leídos según
          lo que tratan: venta, alquiler, anticrético o mixto.</p></div>
        </div>
        <p>El botón <strong>Ver la capa completa en el mapa</strong> abre el mapa con la capa
        <a href="#capas-equipamientos">Demanda WhatsApp</a> ya encendida. Esa capa es de suscriptor:
        muestra la demanda por celda con ventanas de 7, 30 o 90 días, relleno por intensidad,
        presupuesto u oportunidad, y tus captaciones marcadas sobre la demanda.</p>
        <p>Cuando el análisis de la semana está publicado, también sale como artículo en el
        <a class="cmd" href="https://statetty.com/blog/" target="_blank" rel="noopener">blog</a>.</p>
      </div>

      <div class="plat plat-tg">
        <p>El comando <code>/radar</code> te devuelve la tarjeta de la semana con los botones
        <strong>Abrir mapa con demanda</strong> y <strong>Leer el análisis</strong>. Si le agregas una
        zona (<code>/radar equipetrol</code>, sin importar mayúsculas ni acentos), te responde con
        los pedidos de esa zona en 7 días, la variación contra la semana anterior, su ritmo de 30
        días, el negocio y el tipo dominantes, y la mediana de presupuesto. Si la zona no junta datos
        suficientes, te lista las que sí tienen actividad.</p>
        <p>Los lunes por la mañana el bot envía la tarjeta del radar nuevo a las cuentas con tiempo
        activo; si algún pedido de la semana encaja con tus captaciones publicadas, el mensaje te
        avisa cuántos.</p>
      </div>

      <div class="note">Los números son pedidos escritos por asesores en los grupos, depurados: un
      aviso repetido entre grupos cuenta una sola vez. Las filas con menos de 5 pedidos no se
      publican y ningún gráfico muestra nombres ni teléfonos.</div>
    </section>

    <!-- ============ BUSCAR AGENTES ============ -->
    <section id="buscar-agentes">
      <span class="kicker">OBJETIVO</span>
      <h2>Buscar y contactar agentes</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Tener una cuenta creada</a>
        <a class="req-chip" href="#mas-tiempo">Tener tiempo de uso activo</a>
      </div>
      <p class="lede">Puedes buscar a cualquier agente registrado por nombre, agencia, ciudad o
      teléfono.</p>

      <div class="plat plat-web show">
        <p>Abre <strong>Buscar agentes</strong> en el menú de usuario: el país ya viene marcado con el
        tuyo y en la caja escribes lo que tengas a mano: un nombre, la inmobiliaria, un celular. Si
        dejas el texto vacío, la búsqueda te muestra los agentes con más captaciones de ese país.</p>
        <p>Si hay varias coincidencias verás la lista; al tocar una se abre su ficha con foto, agencia
        (con su pin en el mapa de Statetty), el código RENAPSI si lo tiene (verde si está vigente,
        rojo si ya venció), licencia y correo, teléfonos con botón directo a WhatsApp, sus
        estadísticas y sus captaciones del mes. El botón "Ver captaciones" trae todos los avisos
        ligados a sus celulares y los checks junto a él vienen marcados, pero no hacen nada por sí
        solos: solo definen qué dispara ese click. Con "Ver en el mapa" marcado, el click corre una
        búsqueda normal del buscador con los celulares del agente ya cargados en "Debe incluir" — sin
        límite de antigüedad ni de zona, trae todo lo del captador — el
        mismo resultado que escribirlo a mano, pines con su ficha completa al tocarlos. Sin ese
        check, los avisos se listan debajo de la ficha. "Incluye las inactivas" suma las retiradas en
        cualquiera de los dos casos. Tocar la foto la abre a pantalla completa. Si solo hay una
        coincidencia, la ficha se abre directo.</p>
        <p>Si buscas un teléfono completo y no aparece ningún agente, con confianza 5 o superior
        verás "Registrar este teléfono". Completa el nombre, apellido y agencia. Marca "Agente libre"
        si trabaja por cuenta propia para usar su nombre como agencia. Puedes añadir sexo, correo,
        licencia, dirección del agente, ciudad y región. El país se detecta a partir del teléfono cuando está activo en
        Statetty. La ciudad y la región se rellenan con los valores base del país y puedes cambiarlas.
        Al escribir la agencia aparecen las opciones de esa ciudad. Si aún no existe, puedes añadir
        su teléfono, correo y dirección para registrarla junto al agente.
        Puedes añadir también la URL del agente y la de la nueva agencia. Ambas aparecen como enlaces en la ficha.
        Si algún dato necesita corregirse, el formulario señala el campo correspondiente.
        Al guardar se abre su ficha.</p>
        <p>Desde la caja del mapa también funciona: escribe "agente" seguido del nombre (por ejemplo
        "agente pérez") y el buscador se abre solo con el resultado cargado. Más simple aún: si
        escribes el nombre y apellido a secas ("siria useche"), el asistente reconoce que es un
        nombre de persona, busca entre los agentes y abre el buscador con el resultado.</p>
        <p>La cuenta de administrador ve además un paginador con hasta 100 resultados y una caja
        debajo de la lista para exportarla: como texto o como archivo que Google Contacts importa
        directo.</p>
      </div>

      <div class="plat plat-tg">
        <p>Escríbele al bot <code>/getagent</code> seguido del nombre o el ID del agente que buscas —
        o simplemente mándale el nombre y apellido a secas ("siria useche"): el bot lo busca entre
        los agentes y responde igual que con el comando.</p>
        <p>Si hay una sola coincidencia, el bot te muestra su ficha completa: foto, datos y forma de
        contacto. Si hay varias, te da una lista de hasta 25 para que elijas.</p>
        <p>También puedes pedirle al bot el mapa de captaciones de un agente específico para ver todos
        los inmuebles que ha subido.</p>
      </div>
    </section>

    <!-- ============ ACTUALIZAR DATOS ============ -->
    <section id="actualizar-datos">
      <span class="kicker">MI CUENTA</span>
      <h2>Actualizar mis datos</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Tener una cuenta creada</a>
      </div>
      <p class="lede">Puedes actualizar tu información desde cualquiera de los dos canales; los cambios se
      reflejan en la misma cuenta.</p>

      <div class="plat plat-web show">
        <p>En <a class="cmd" href="https://statetty.com/registro" target="_blank" rel="noopener">statetty.com/registro</a> tus datos aparecen precargados. Edita lo que necesites y pulsa
        <strong>Enviar registro</strong> para guardar los cambios.</p>
      </div>

      <div class="plat plat-tg">
        <p>Desde <strong>Mis datos</strong> puedes cambiar, uno a la vez: nombre, apellido, WhatsApp,
        agencia, país, ciudad y correo (con nuevo código de verificación).</p>
        <p>Si actualizaste tu registro en la web, usa <code>/actualizarMisDatos</code> para traer esos
        cambios al bot; luego confírmalos con <code>/aceptarActualizacion</code> o descártalos con
        <code>/rechazarActualizacion</code>.</p>
      </div>
    </section>

    <!-- ============ MÁS TIEMPO ============ -->
    <section id="mas-tiempo">
      <span class="kicker">MI CUENTA</span>
      <h2>Adquirir más tiempo de uso</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Tener una cuenta creada</a>
      </div>
      <div class="plat plat-web show">
        <p class="lede" style="margin-top:0">Desde el menú de usuario, <strong>Adquirir tiempo</strong>
        abre el diálogo de pago: eliges el paquete, pagas con el QR que te muestra y después subes la
        imagen del recibo para verificarlo. Los días se cuentan desde que el comprobante queda
        verificado.</p>
      </div>
      <div class="plat plat-tg">
        <p class="lede" style="margin-top:0">El bot ofrece planes de 2, 30, 90 o 180 días. Al elegir uno,
        te muestra el monto y un código QR de pago.</p>
        <p>También puedes pagar directo dentro de Telegram mediante su pasarela de pagos integrada
        (invoice), sin salir del chat.</p>
        <p>Si se te acabó el tiempo, escribe <code>/abonar</code> para ver un plan de pago; esto avisa al
        equipo con tu número de teléfono. Y si necesitas que el equipo identifique tu cuenta puntualmente,
        usa <code>/idaccnt</code> para enviarles tu ID.</p>
      </div>
    </section>

    <section id="codigo-regalo">
      <span class="kicker">MI CUENTA</span>
      <h2>Canjear un código de regalo <span class="badge badge-web">Solo web</span></h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Tener una cuenta creada</a>
      </div>
      <div class="plat plat-web show">
        <p class="lede" style="margin-top:0">Si alguien te pasa un enlace
        <code>statetty.com/i/…</code> o <code>statetty.com/?code=…</code> (también vale escanear su QR),
        al abrirlo aparece una tarjeta sobre el mapa que te cuenta qué regala: cuántos días, entre qué
        fechas sirve y cuántos cupos quedan.</p>
        <p>Si ya tienes sesión iniciada, la tarjeta muestra en qué cuenta estás y te pide confirmar:
        el regalo solo se acredita al pulsar "Activar el regalo". Si no tienes sesión, te pide iniciar
        sesión o registrarte: mantén abierto el enlace del regalo y podrás confirmar
        la activación cuando entres en tu cuenta. Los días se suman al tiempo que ya tengas.</p>
        <p>Algunos códigos valen solo dentro de una zona marcada en el mapa. Esos se canjean desde
        cualquier lugar, pero el regalo funciona únicamente mientras tu equipo esté dentro de la zona
        (permiso de ubicación activo). Si el código está vencido, sin cupos o desactivado, la tarjeta
        te lo dice en vez de canjearlo.</p>
      </div>
      <div class="plat plat-tg">
        <p class="lede" style="margin-top:0">Los códigos de regalo solo se canjean desde la web: abre el
        enlace en el navegador de tu teléfono o de tu computadora.</p>
      </div>
    </section>

    <!-- ============ CONFIANZA ============ -->
    <section id="confianza">
      <span class="kicker">MI CUENTA</span>
      <h2>Nivel de confianza</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Tener una cuenta creada</a>
      </div>
      <p class="lede">Tu cuenta lleva un nivel de confianza: un número que empieza en 1 para todos y
      que el equipo de Statetty sube a mano en las cuentas que conoce. No se compra ni se pide por
      formulario; cuando te lo asignan, aparecen funciones nuevas sin que tengas que hacer nada.</p>
      <div class="grid">
        <div class="card"><h4>Qué habilita hoy</h4><p>Con confianza 10, la caja de información que se
        abre al tocar un pin del mapa suma el botón "Desactivar inmueble". Sirve para dar de baja, con
        su fecha, un aviso que ya comprobaste que no está disponible: le escribiste al captador y te
        dijo que se alquiló o se vendió. El inmueble sale del mapa y de las búsquedas para todos.</p></div>
        <div class="card"><h4>Dos reglas de uso</h4><p>Úsalo solo con la baja comprobada, nunca porque
        el aviso no te convenza; el botón pide confirmación antes de actuar. Y cada desactivación queda
        registrada con la cuenta que la hizo, sin vuelta atrás desde la web.</p></div>
        <div class="card"><h4>Si no ves el botón</h4><p>Tu cuenta sigue en el nivel normal y nada
        cambia: los inmuebles se desactivan solos cuando el rastreador detecta que la página origen
        dejó de existir.</p></div>
      </div>
      <div class="note">El nivel de confianza es un experimento abierto: a medida que madure puede
      habilitar otras acciones en la plataforma.</div>
    </section>

    <!-- ============ ADMIN (oculto hasta verificar sesión admin) ============ -->
    <section id="codigos-admin" data-adm hidden>
      <span class="kicker">ADMINISTRACIÓN</span>
      <h2>Códigos de regalo: administración <span class="badge badge-web">Solo admin</span></h2>
      <div>
        <p class="lede" style="margin-top:0">Desde el Dashboard (<strong>🎁 Códigos de regalo</strong>)
        el administrador crea enlaces <code>statetty.com/i/…</code> que regalan tiempo de uso a quien
        los abre. Cada código nace con su shortlink de 8 caracteres y su QR, puede limitarse por cupo
        de usuarios, por una ventana en que es canjeable y por una geovalla dibujada en el mapa.
        Además puede llevar una <strong>lista de teléfonos invitados</strong>: el admin pega un texto
        cualquiera (la lista de agentes de una agencia, por ejemplo) y el sistema extrae los números;
        solo esos celulares pueden canjear, aunque falte el código de país. Todas las fechas y horas
        del formulario se leen en el <strong>país elegido</strong>: "canjeable 9:00–10:00, Bolivia"
        significa 9:00 de la mañana en La Paz, en cualquier parte del mundo. Por defecto todo código
        es <strong>exclusivo</strong>: quien ya tiene un regalo en uso no puede activar otro hasta que
        se agote (el admin puede permitir solapamiento destildando la opción).</p>

        <p><strong>Qué regala cada código:</strong> una cantidad de días que se suman al corte del
        usuario, o un acceso entre dos fechas fijas (si alguien lo canjea antes de que arranque el
        rango, queda anotado como "programado" y el sistema lo acredita solo al llegar la fecha).
        Si el código tiene geovalla, el regalo no toca el corte general: funciona solo mientras el
        equipo del usuario esté dentro de la zona, y desaparece si el código se desactiva.</p>

        <p>La ficha de cada código muestra quién lo canjeó, los intentos rechazados y sus
        estadísticas; en la ficha de cada usuario del Dashboard aparece la pestaña
        <strong>Códigos</strong> con su historial. Cada canje avisa al administrador por Telegram.</p>

        <div class="flow" aria-label="Diagrama de flujo de los códigos de regalo">
          <div class="fp">🎁 Admin crea el código en el Dashboard<br><small>días | rango fijo · cupo · ventana de canje (hora del país elegido) · geovalla opcional</small></div>
          <div class="fa">↓ <em>se generan: código + <code>/i/{8 al azar}</code> + QR</em></div>
          <div class="fp">Visitante abre <code>statetty.com/?code=…</code> (o el <code>/i/…</code> o el QR)</div>
          <div class="fa">↓ <em>consulta pública; código inexistente → no abre nada</em></div>
          <div class="fp">Infobox sobre el mapa: qué regala, cupos, fechas, zona</div>
          <div class="fb">
            <div class="fb-h">¿Con sesión?</div>
            <div class="fb-c"><span>No</span> → la tarjeta pide login/registro<br><small>el código espera 72 h en el navegador y pide confirmación al entrar</small></div>
            <div class="fb-c"><span>Sí</span> → muestra la cuenta y pide confirmación<br><small>"Usar otra cuenta" cambia de sesión antes de canjear</small></div>
          </div>
          <div class="fa">↓ <em>valida: activo · dentro de la ventana · cupo atómico · no repetido · teléfono invitado si hay lista · exclusividad (un regalo en uso a la vez)</em></div>
          <div class="fb">
            <div class="fb-h">Al acreditar</div>
            <div class="fb-c"><b>días</b> → se suman al corte de tiempo</div>
            <div class="fb-c"><b>rango fijo</b> → acceso solo dentro de [inicio → fin]<br><small>canje anticipado queda "programado", un job lo activa al inicio</small></div>
            <div class="fb-c"><b>con geovalla</b> → acceso vigente solo dentro de la zona<br><small>el GPS del equipo habilita la búsqueda completa</small></div>
            <div class="fb-c"><b>rechazo</b> → mensaje con el motivo<br><small>vencido, agotado, desactivado o ya usado; queda en el histórico</small></div>
          </div>
          <div class="fa">↓</div>
          <div class="fp">Telegram al admin: quién canjeó, celular e IDs<br><small>al usuario, su nuevo tiempo aparece en su cuenta</small></div>
        </div>

        <p style="margin-top:10px"><strong>En vivo:</strong> el administrador puede editar
        cupos, fechas y la geovalla, o desactivar el código en cualquier momento: el canje y el
        acceso geo responden de inmediato. El canje solo existe por web; Telegram solo notifica.</p>
      </div>
    </section>

    <!-- ============ ASISTENTES ============ -->
    <section id="asistentes">
      <span class="kicker">AYUDA</span>
      <h2>Hablar con el asistente</h2>
      <div class="reqs"><span class="reqs-label">REQUISITOS</span>
        <a class="req-chip" href="#crear-cuenta">Registro completo / sesión iniciada</a>
      </div>
      <p class="lede">Cada canal tiene su propio asistente, con objetivos distintos.</p>
      <div class="grid">
        <div class="card">
          <h4>🤖 Igor <span class="badge badge-tg">Telegram</span></h4>
          <p>Escríbele cualquier mensaje empezando con la palabra <strong>"igor"</strong> y te entiende en
          lenguaje natural: puede iniciar una búsqueda de inmuebles por ti, mostrarte tu lista de búsquedas
          guardadas, o avisarte si tu pregunta no tiene que ver con Statetty.</p>
        </div>
        <div class="card">
          <h4>🧑‍💼 Buddy <span class="badge badge-web">Web</span></h4>
          <p>Es el avatar flotante del sitio. Desde su menú puedes editar tu perfil y foto, ver un
          <strong>Top 10</strong>, chatear con el personaje, cambiar el fondo de pantalla, activar o silenciar
          la voz, y jugar su minijuego de arquería (guarda medidas, equipo y puntajes).</p>
        </div>
        <div class="card">
          <h4>💬 Asistente de la portada <span class="badge badge-web">Web</span></h4>
          <p>Si en la caja de búsqueda de la home escribes algo que no es una búsqueda de inmueble (una
          pregunta sobre el servicio, por ejemplo) el asistente te responde en globos dentro de la
          caja, al pie de la pantalla.</p>
        </div>
      </div>
    </section>

    <!-- ============ SOPORTE ============ -->
    <section id="soporte">
      <span class="kicker">AYUDA</span>
      <h2>Preguntas frecuentes</h2>

      <details>
        <summary>¿Cómo pido ayuda o reporto algo que no funciona?</summary>
        <p>Con sesión iniciada, abajo a la derecha hay un botón de cámara 📸. Lo tocas, la página
        se captura sola, escribes tu duda o lo que falló y lo envías: soporte recibe tu mensaje
        con la foto de tu pantalla y te contesta directo a tu WhatsApp. Es la vía más rápida
        para pedir ayuda.</p>
        <div class="video" style="max-width:340px;margin:12px auto;padding-top:0;">
          <div style="position:relative;padding-bottom:177.78%;height:0;">
            <iframe src="https://www.youtube-nocookie.com/embed/oF26SW9kgFA" title="Video: botón de reporte y respuesta de soporte por WhatsApp" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>
          </div>
        </div>
      </details>
      <details>
        <summary>¿Necesito registrarme igual en la web y en Telegram?</summary>
        <p>No. Si ya te registraste en uno de los dos, el otro canal puede reconocerte y vincular tu cuenta
        automáticamente al detectar tu WhatsApp o tu correo. Ver <a href="#crear-cuenta">Crear mi cuenta</a>.</p>
      </details>
      <details>
        <summary>¿Por qué el bot solo me pide un dato a la vez y no me deja usar el menú?</summary>
        <p>Porque tu registro está incompleto. El bot exige aceptar los términos, WhatsApp, nombre,
        apellido, país, ciudad y correo verificado antes de mostrarte el menú principal.</p>
      </details>
      <details>
        <summary>¿Dónde veo el resultado de una búsqueda que lancé desde Telegram?</summary>
        <p>El bot te envía un enlace al mapa de statetty.com, más una hoja de
        cálculo; desde la web puedes seleccionar inmuebles y generar el PDF. Ver
        <a href="#ver-resultados">Ver y comparar resultados en el mapa</a>.</p>
      </details>
      <details>
        <summary>¿Por qué el sitio me pide instalar una extensión al abrir un WhatsApp?</summary>
        <p>En computadora, los chats de Statetty se abren dentro de tu WhatsApp Web ya cargado gracias a
        la extensión gratuita Statetty WhatsApp Direct; sin ella, cada chat abriría una pestaña nueva o
        recargaría la que tienes. Se descarga desde
        <a class="cmd" href="https://statetty.com/ext/" target="_blank" rel="noopener">statetty.com/ext</a>.</p>
      </details>
      <details>
        <summary>¿Cómo cierro sesión en otro dispositivo?</summary>
        <p>Desde el menú de usuario entra a <strong>Mis sesiones</strong>: verás los dispositivos con la
        sesión abierta y su último uso, y puedes cerrar uno por uno o todos menos el actual.</p>
      </details>
      <details>
        <summary>¿Puedo publicar un inmueble desde Telegram?</summary>
        <p>Por ahora, publicar y editar tus propios inmuebles solo está disponible desde el sitio web, en
        <a href="#publicar-inmuebles">Publicar mis propios inmuebles</a>.</p>
      </details>
      <details>
        <summary>¿Cómo encuentro a alguien interesado en lo que ya publiqué?</summary>
        <p>Statetty cruza tus captaciones con los mensajes de WhatsApp de tus grupos. Ver
        <a href="#encontrar-compradores">Encontrar compradores para mis captaciones</a>.</p>
      </details>
      <details>
        <summary>¿De dónde salen los números del radar?</summary>
        <p>De los pedidos que los asesores publican en los grupos de WhatsApp de inmuebles que
        Statetty lee. Un aviso repetido entre grupos cuenta una sola vez y no se publican nombres ni
        teléfonos. Ver <a href="#ver-radar">Ver el radar de demanda de la semana</a>.</p>
      </details>
      <details>
        <summary>¿Qué es el nivel de confianza y cómo se consigue?</summary>
        <p>Es un número interno de tu cuenta, 1 por defecto, que el equipo sube a las cuentas de
        confianza comprobada. Hoy habilita el botón "Desactivar inmueble" en los pines del mapa.
        Ver <a href="#confianza">Nivel de confianza</a>.</p>
      </details>
      <details>
        <summary>¿Qué pasa si se me acaba el tiempo de uso?</summary>
        <p>Puedes adquirir más desde la web (menú de usuario → "Adquirir tiempo", con QR y comprobante) o
        desde el bot de Telegram eligiendo un plan (2, 30, 90 o 180 días), con QR, la pasarela integrada o
        un plan de pago con <code>/abonar</code>.</p>
      </details>

      <table class="matrix">
        <tr><th>Función</th><th>Web</th><th>Telegram</th></tr>
        <tr><td>Buscar inmuebles</td><td class="yes">Sí</td><td class="yes">Sí</td></tr>
        <tr><td>Dibujar la zona de búsqueda</td><td class="yes">Sí</td><td class="no">Radio y coordenadas</td></tr>
        <tr><td>Mapa, selección y PDF</td><td class="yes">Sí</td><td class="no">Solo enlace al mapa</td></tr>
        <tr><td>Desactivar un inmueble (confianza 10)</td><td class="yes">Sí</td><td class="no">No</td></tr>
        <tr><td>Capas: ruido, micros, división administrativa, clima, nivel socioeconómico, demanda WhatsApp, equipamientos</td><td class="yes">Sí</td><td class="no">No</td></tr>
        <tr><td>Estimar valor (ACM)</td><td class="yes">Sí</td><td class="no">No</td></tr>
        <tr><td>Publicar inmuebles propios</td><td class="yes">Sí</td><td class="no">No</td></tr>
        <tr><td>Alertas de WhatsApp por búsqueda</td><td class="no">No</td><td class="yes">Sí</td></tr>
        <tr><td>Encontrar compradores para tus captaciones</td><td class="yes">Sí</td><td class="yes">Sí</td></tr>
        <tr><td>Radar de demanda semanal</td><td class="yes">Sí (/radar/)</td><td class="yes">Sí (/radar)</td></tr>
        <tr><td>Buscar agentes</td><td class="yes">Sí</td><td class="yes">Sí</td></tr>
        <tr><td>Adquirir tiempo de uso</td><td class="yes">Sí</td><td class="yes">Sí</td></tr>
        <tr><td>Canjear códigos de regalo</td><td class="yes">Sí</td><td class="no">Solo desde la web</td></tr>
        <tr><td>Asistente conversacional</td><td class="yes">Buddy</td><td class="yes">Igor</td></tr>
      </table>
    </section>

    <footer>
      Manual de usuario de Statetty · statetty.com
    </footer>
  </main>
</div>

<script>
  // Índice de búsqueda del manual
  var searchIndex = [
    {title:"Qué es Statetty", id:"que-es", kw:"introducción presentación empezar"},
    {title:"Explorar sin crear una cuenta", id:"sin-cuenta", kw:"anónimo visitante sin registro sin login url link enlace facebook hogaria"},
    {title:"Crear mi cuenta", id:"crear-cuenta", kw:"registro registrarme signup cuenta nueva"},
    {title:"Iniciar sesión y vincular Web + Telegram", id:"iniciar-sesion", kw:"login entrar sesión vincular correo magic link"},
    {title:"Buscar inmuebles según mis filtros", id:"buscar-inmuebles", kw:"comprar filtros buscar propiedades búsqueda copiar pegar compartir url alternativas facebook hogaria"},
    {title:"Buscar dibujando la zona en el mapa", id:"dibujar-zona", kw:"polígono circunferencia círculo dibujar área zona lápiz pin radio deshacer"},
    {title:"Ver y comparar resultados en el mapa", id:"ver-resultados", kw:"mapa resultados comparar seleccionar desactivar inmueble"},
    {title:"Explorar capas y equipamientos de la zona", id:"capas-equipamientos", kw:"capas ruido micros rutas clima lluvia temperatura satélite relieve aparcamientos escuelas equipamientos salud farmacias hospitales colegios mercados guía urbana nivel socioeconómico censo ingreso manzano división administrativa distritos área urbana límite municipal cotoca guardia demanda whatsapp requerimientos pedidos presupuesto oportunidad intensidad"},
    {title:"Estimar el valor de un inmueble (ACM)", id:"estimar-valor", kw:"tasación avalúo precio valor mercado acm"},
    {title:"Generar un PDF para compartir", id:"generar-pdf", kw:"brochure pdf compartir exportar tsv descargar copiar datos excel hoja de cálculo video"},
    {title:"Publicar mis propios inmuebles", id:"publicar-inmuebles", kw:"vender publicar captación registrar inmueble subir fotos"},
    {title:"Recibir alertas por WhatsApp", id:"recibir-alertas", kw:"notificaciones avisos alertas grupos whatsapp"},
    {title:"Encontrar compradores para mis captaciones", id:"encontrar-compradores", kw:"leads clientes interesados compradores captaciones"},
    {title:"Ver el radar de demanda de la semana", id:"ver-radar", kw:"radar demanda requerimientos pedidos semana zonas presupuesto mercado qué buscan lunes"},
    {title:"Buscar y contactar agentes", id:"buscar-agentes", kw:"agente broker corredor getagent nombre inmobiliaria agencia teléfono celular ficha contactar"},
    {title:"Actualizar mis datos", id:"actualizar-datos", kw:"perfil datos editar cambiar información"},
    {title:"Adquirir más tiempo de uso", id:"mas-tiempo", kw:"pagar plan suscripción tiempo qr abonar"},
    {title:"Canjear un código de regalo", id:"codigo-regalo", kw:"código regalo promocional canjear cupón qr enlace invitación días gratis geovalla zona"},
    {title:"Nivel de confianza", id:"confianza", kw:"confianza nivel permisos privilegios desactivar inmueble dar de baja cuenta confiable"},
    {title:"Códigos de regalo: administración", id:"codigos-admin", adm:true, kw:"admin dashboard códigos regalo crear cupo geovalla shortlink qr flujo"},
    {title:"Hablar con el asistente", id:"asistentes", kw:"igor buddy asistente chatbot ia"},
    {title:"Preguntas frecuentes", id:"soporte", kw:"faq ayuda dudas soporte reporte reportar botón cámara problema error contactar video whatsapp"}
  ];
  var searchInput = document.getElementById('manualSearch');
  var searchList = document.getElementById('searchResults');
  var activeIdx = -1;

  function norm(s){
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  }
  function renderResults(items){
    searchList.innerHTML = '';
    activeIdx = -1;
    if(items.length === 0){
      var li = document.createElement('li');
      li.className = 'search-empty';
      li.textContent = 'Sin resultados. Prueba con otra palabra.';
      searchList.appendChild(li);
    } else {
      items.slice(0,8).forEach(function(item){
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + item.id;
        a.innerHTML = '<span>' + item.title + '</span>';
        a.addEventListener('click', function(){ closeResults(); searchInput.value = ''; });
        li.appendChild(a);
        searchList.appendChild(li);
      });
    }
    searchList.hidden = false;
  }
  function closeResults(){ searchList.hidden = true; activeIdx = -1; }
  function runSearch(){
    var q = norm(searchInput.value.trim());
    if(q === ''){ closeResults(); return; }
    var matches = searchIndex.filter(function(item){
      if (item.adm && !window.__sttManualAdmin) return false;
      return norm(item.title).indexOf(q) !== -1 || norm(item.kw).indexOf(q) !== -1;
    });
    renderResults(matches);
  }
  searchInput.addEventListener('input', runSearch);
  searchInput.addEventListener('focus', function(){ if(searchInput.value.trim() !== '') runSearch(); });
  searchInput.addEventListener('keydown', function(e){
    var opts = searchList.querySelectorAll('a');
    if(e.key === 'ArrowDown'){
      e.preventDefault();
      if(opts.length){ activeIdx = (activeIdx + 1) % opts.length; }
    } else if(e.key === 'ArrowUp'){
      e.preventDefault();
      if(opts.length){ activeIdx = (activeIdx - 1 + opts.length) % opts.length; }
    } else if(e.key === 'Enter'){
      e.preventDefault();
      var target = opts[activeIdx >= 0 ? activeIdx : 0];
      if(target){ target.click(); }
      return;
    } else if(e.key === 'Escape'){
      closeResults(); searchInput.blur(); return;
    } else { return; }
    opts.forEach(function(o,i){ o.classList.toggle('is-active', i === activeIdx); });
  });
  document.addEventListener('click', function(e){
    if(!e.target.closest('.finder')) closeResults();
  });

  // Menú móvil
  var navBtn = document.getElementById('navBtn');
  var tocNav = document.getElementById('tocNav');
  if(navBtn){
    navBtn.addEventListener('click', function(){ tocNav.classList.toggle('open'); });
    tocNav.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){ tocNav.classList.remove('open'); });
    });
  }

  // Selector de plataforma
  var switchBar = document.getElementById('platSwitch');
  switchBar.addEventListener('click', function(e){
    var btn = e.target.closest('button');
    if(!btn) return;
    switchBar.querySelectorAll('button').forEach(function(b){ b.classList.remove('on'); });
    btn.classList.add('on');
    var p = btn.dataset.p;
    document.querySelectorAll('.plat').forEach(function(el){
      var show = p === 'both' || el.classList.contains('plat-' + p);
      el.classList.toggle('show', show);
    });
  });

  // Resaltar sección activa en el índice
  var links = Array.prototype.slice.call(document.querySelectorAll('nav.toc a'));
  var sections = links.map(function(l){ return document.querySelector(l.getAttribute('href')); });
  var obs = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        var id = '#' + entry.target.id;
        links.forEach(function(l){ l.classList.toggle('active', l.getAttribute('href') === id); });
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  sections.forEach(function(s){ if(s) obs.observe(s); });
</script>

<script>
// Secciones marcadas data-adm: solo se revelan (contenido, índice y buscador)
// cuando la sesión verificada es de un administrador.
(function(){
  function esAdmin(){
    var u=(window.STT&&STT.getUsuario&&STT.getUsuario())||null;
    return !!(u&&(u.isAdmin===true||u.role==='admin'));
  }
  function revelar(){
    if(!esAdmin())return;
    window.__sttManualAdmin=true;
    document.querySelectorAll('[data-adm]').forEach(function(el){el.hidden=false;});
  }
  document.addEventListener('statetty:auth-ready',revelar);
  if(window.STT&&window.STT.ready&&typeof window.STT.ready.then==='function'){
    window.STT.ready.then(revelar).catch(function(){});
  }
  revelar();
})();
</script>
