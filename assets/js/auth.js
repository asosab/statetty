(function(){
  // ─────────────────────────────────────────────────────────────────────────
  // assets/js/auth.js — Autenticación unificada Statetty vía Buddy (email JWT).
  //
  // Reemplaza al legacy user.js (publicKey de Telegram) manteniendo la MISMA
  // interfaz expuesta en window.STT para no romper mapa.js, menuUser.js,
  // inmueblesPdf.js, fndInm.js, registro/ y contacto.html.
  //
  // Flujo:
  //   1. Espera a que Buddy esté listo (window.Buddy.readyPromise / buddy:ready).
  //   2. Si Buddy tiene accessToken → GET statetty/auth/me con Bearer JWT.
  //   3. La respuesta trae { buddy, tg, linked } → expone usuario combinado.
  //   4. Sin sesión previa: canjea el ticket web `?k=` (emitido por Buddy) por una.
  //
  // API pública (compat):
  //   window.STT.getKey()          → JWT Buddy
  //   window.STT.getToken()        → JWT Buddy (alias explícito)
  //   window.STT.getUsuario()      → usuario combinado (buddy+tg)
  //   window.STT.getBuddy()        → datos BuddyUser
  //   window.STT.getTg()           → datos tgUser
  //   window.STT.linked            → bool (si hay vínculo tg↔buddy)
  //   window.STT.ready             → Promise (se resuelve al terminar el flujo)
  //   window.STT.login(email)      → inicia magic link Buddy
  //   window.STT.startLogin()      → abre el form de login de Buddy
  //   window.STT.logout()          → cierra sesión
  //   evento 'statetty:key-ready' (detail {key, usuario, error}) — compat
  //   evento 'statetty:auth-ready' (detail {token, buddy, tg, linked, error})
  // ─────────────────────────────────────────────────────────────────────────

  var COOKIE_NAME='stt_pk',COOKIE_DOMAIN='.statetty.com',COOKIE_PATH='/';

  function readCookie(name){
    var m=document.cookie.match(new RegExp('(^| )'+name+'=([^;]+)'));
    return m?decodeURIComponent(m[2]):null;
  }
  function clearCookie(name){
    document.cookie=name+'=; Max-Age=0; Path='+COOKIE_PATH+'; Domain='+COOKIE_DOMAIN;
  }
  function getApiBase(){return (window.STATETTY_CONFIG&&STATETTY_CONFIG.WS_API_BASE)||'https://api.statetty.com/api/';}

  // Elimina del URL (query string) los parámetros que ya no deben propagarse a
  // otras páginas ni quedar expuestos a ser copiados: `k` (ticket de acceso web
  // emitido por Buddy, de un solo uso) y `auth` (hash del magic link, también
  // de un solo uso). Se hace en su lugar (history.replaceState, sin recargar).
  function stripLegacyParams(){
    try{
      var url=new URL(window.location.href);
      var changed=false;
      ['k','auth'].forEach(function(param){
        if(url.searchParams.has(param)){url.searchParams.delete(param);changed=true;}
      });
      if(changed) window.history.replaceState({},document.title,url.href);
    }catch(e){}
  }

  window.STT=window.STT||{};
  window.STT.usuario=null;
  window.STT.buddy=null;
  window.STT.tg=null;
  window.STT.linked=false;
  window.STT.token=null;
  // getToken/getKey devuelven el accessToken VIVO de Buddy (state o
  // sessionStorage, ambos actualizados en cada refresh), no la foto
  // window.STT.token tomada al cargar: esa caduca a la hora y dejaba
  // 401 en todos los endpoints `authenticate` con la pestaña abierta.
  window.STT.getKey=function(){return window.STT.getToken()||window.publicKey||null;};
  window.STT.getToken=function(){return getBuddyAccessToken()||window.STT.token||null;};
  // Token vigente para llamadas autenticadas: si el JWT está vencido o por
  // vencer, fuerza Buddy.auth.checkSession() (refresca vía refreshToken) y
  // re-lee. Devuelve Promise<string|null>.
  window.STT.getTokenFresco=async function(skewMs){
    skewMs=skewMs||15000;
    var t=window.STT.getToken();
    var exp=_jwtExp(t);
    if(t&&exp&&exp>Date.now()+skewMs) return t;
    var a=buddyAuth();
    if(a&&typeof a.checkSession==='function'){
      try{ await a.checkSession(); }catch(e){}
      t=window.STT.getToken();
      if(t) return t;
    }
    return window.STT.token||null;
  };
  window.STT.getUsuario=function(){return window.STT.usuario;};
  window.STT.getBuddy=function(){return window.STT.buddy;};
  window.STT.getTg=function(){return window.STT.tg;};
  window.STT.ready=window.STT.ready||new Promise(function(resolve){window.STT._resolveReady=resolve;});

  function dispatch(detail, name){
    try{document.dispatchEvent(new CustomEvent(name||'statetty:key-ready',{detail:detail||{}}));}
    catch(e){}
  }

  // exp del JWT en ms (0 si no se puede leer). Solo para decidir refresh.
  function _jwtExp(token){
    try{
      var part=String(token||'').split('.')[1];
      if(!part) return 0;
      var b64=part.replace(/-/g,'+').replace(/_/g,'/');
      while(b64.length%4) b64+='=';
      var p=JSON.parse(atob(b64));
      return p&&p.exp?p.exp*1000:0;
    }catch(e){return 0;}
  }

  // ── helpers de Buddy ───────────────────────────────────────────────────────

  function buddyAuth(){
    return (window.Buddy&&window.Buddy.auth)||null;
  }
  function getBuddyAccessToken(){
    var a=buddyAuth();
    if(a&&typeof a.getAccessToken==='function'){
      var t=a.getAccessToken();
      if(t) return t;
    }
    try{return sessionStorage.getItem('buddy_access_token')||null;}catch(e){return null;}
  }
  function waitBuddyReady(timeoutMs){
    timeoutMs=timeoutMs||5000;
    return new Promise(function(resolve){
      if(!window.Buddy){return resolve(false);} // página sin buddy.js → fallback legacy
      if(window.Buddy&&window.Buddy.ready){return resolve(true);}
      if(window.Buddy&&window.Buddy.readyPromise){
        window.Buddy.readyPromise.then(function(){resolve(true);}).catch(function(){resolve(false);});
      }else{
        var timer=null;
        var onReady=function(){cancel();resolve(true);};
        var onTimeout=function(){cancel();resolve(false);};
        function cancel(){
          window.removeEventListener('buddy:ready',onReady);
          if(timer)clearTimeout(timer);
        }
        window.addEventListener('buddy:ready',onReady);
        timer=setTimeout(onTimeout,timeoutMs);
      }
    });
  }

  // Espera a que Buddy esté listo y a que su checkSession (incluido el refresh
  // de tokens) termine de asentarse. Motivo: en una carga fresca (pestaña nueva
  // tras cerrar la anterior) el accessToken vive en sessionStorage (se limpia)
  // y Buddy lo recupera vía refreshToken (localStorage) de forma asíncrona. Si
  // auth.js leyera el token antes de que ese refresh concluya, concluiría "sin
  // sesión" y mostraría el globo de login aunque la cuenta siga autenticada.
  function waitBuddySession(timeoutMs){
    timeoutMs=timeoutMs||8000;
    return waitBuddyReady(timeoutMs).then(function(buddyReady){
      if(!buddyReady) return false;
      var auth=buddyAuth();
      var state=(auth&&typeof auth.getState==='function')?auth.getState():null;
      // Si Buddy está aún verificando (p.ej. token vencido en sessionStorage,
      // refrescando via refreshToken), esperar a que termine antes de decidir sesión.
      if(state&&state.checking===true){
        return new Promise(function(resolve){
          var done=false;
          var timer=null;
          function settle(){ if(done) return; done=true; if(timer)clearTimeout(timer); window.removeEventListener('buddy:auth-ready',onSettled); resolve(true); }
          function onSettled(){ settle(); }
          window.addEventListener('buddy:auth-ready',onSettled);
          if(auth&&typeof auth.checkSession==='function'){ try{ auth.checkSession().catch(function(){}); }catch(e){} }
          timer=setTimeout(settle,timeoutMs);
        });
      }
      // Ya hay accessToken accesible y no está verificando: no hay ventana de carrera, salimos.
      if(auth&&typeof auth.getAccessToken==='function'&&auth.getAccessToken()) return true;
      return new Promise(function(resolve){
        var done=false;
        var timer=null;
        function settle(){ if(done) return; done=true; if(timer)clearTimeout(timer); window.removeEventListener('buddy:auth-ready',onSettled); resolve(true); }
        function onSettled(){ settle(); }
        window.addEventListener('buddy:auth-ready',onSettled);
        // Aseguramos que checkSession esté corriendo (el módulo auth de Buddy ya
        // lo inicia en su init(); si no llegó todavía, lo lanzamos y esperamos
        // el evento buddy:auth-ready que se emite al finalizar el flujo).
        if(auth&&typeof auth.checkSession==='function'){ try{ auth.checkSession().catch(function(){}); }catch(e){} }
        timer=setTimeout(settle,timeoutMs);
      });
    });
  }

  function getBuddyUser(){    var a=buddyAuth();
    if(a&&typeof a.getUser==='function') return a.getUser()||null;
    return null;
  }
  function getBuddyAuthenticated(){
    var a=buddyAuth();
    if(a&&typeof a.isAuthenticated==='function') return a.isAuthenticated();
    return false;
  }

  // ── consulta a statetty/auth/me ────────────────────────────────────────────

  async function fetchAuthMe(token){
    var base=getApiBase();
    async function once(t){
      var res=await fetch(base+'statetty/auth/me',{
        method:'GET',
        cache:'no-store',
        headers:{'Authorization':'Bearer '+t}
      });
      var data=null;
      try{data=await res.json();}catch(e){}
      return {status:res.status,data:data};
    }
    var r;
    try{r=await once(token);}
    catch(e){
      // Falla de red transitoria: un reintento antes de declarar "sin sesión".
      await new Promise(function(rs){setTimeout(rs,800);});
      r=await once(token);
    }
    if(r.status===401||r.status===403){
      // El JWT pudo vencer justo en este momento: pedir a Buddy un token
      // fresco (refresca vía refreshToken) y reintentar una sola vez.
      try{
        var t2=await window.STT.getTokenFresco(60000);
        if(t2&&t2!==token) r=await once(t2);
      }catch(e){}
    }
    return r.data||{ok:false,error:'HTTP '+r.status};
  }

  // ── construcción del usuario combinado ─────────────────────────────────────

  function buildUsuario(authMe){
    var buddy=authMe&&authMe.buddy?authMe.buddy:null;
    var tg=authMe&&authMe.tg?authMe.tg:null;
    if(!buddy&&!tg) return null;

    var u={};
    // De tg (preferido como fuente del perfil Statetty)
    if(tg){
      u._id=tg._id||null;
      u.id=tg.id||null;
      u.email=tg.email||(buddy&&buddy.email)||'';
      u.first_name=tg.first_name||(buddy&&buddy.firstName)||(buddy&&buddy.name)||'';
      u.last_name=tg.last_name||(buddy&&buddy.lastName)||'';
      u.name=((u.first_name+' '+u.last_name).trim())||(buddy&&buddy.name)||'';
      u.agencia=tg.agencia||'';
      u.ciudad=tg.ciudad||'';
      u.pais=tg.pais||'';
      u.waphone=tg.waphone||'';
      u.role=tg.role||'user';
      u.isAdmin=tg.isAdmin||false;
      u.confianza=tg.confianza!=null?tg.confianza:1;
      u.hasTime=tg.hasTime||false;
      u.dias=tg.dias||0;
      u.cutoffDate=tg.cutoffDate||null;
      u.usrIconURL=tg.usrIconURL||'';
      u.activo=tg.activo;
      u.emailVerificado=tg.emailVerificado;
      u.sexo=tg.sexo||'';
      u.birthday=tg.birthday||'';
      u.nivel_experiencia=tg.nivel_experiencia||'';
      u.nivel_tecnologia=tg.nivel_tecnologia||'';
      u.intereses=tg.intereses||'';
      u.expectativas=tg.expectativas||'';
      u.referidoPor=tg.referidoPor||'';
      // Datos de trabajo que consumen mapa.js/fndInm.js u otros scripts:
      u.busquedas=tg.busquedas||null;
      u.seleccionados=tg.seleccionados||null;
      u.dfotos=tg.dfotos||null;
      u.codigosUsados=tg.codigosUsados||null;
      u.geoAccesos=tg.geoAccesos||null;
    }
    // Campos Buddy siempre presentes
    if(buddy){
      u.buddyId=buddy.id||null;
      u.buddyEmail=buddy.email||u.email||null;
      u.buddyName=buddy.name||null;
      if(!u.email) u.email=buddy.email||'';
      if(!u.first_name&&buddy.firstName) u.first_name=buddy.firstName;
      if(!u.last_name&&buddy.lastName) u.last_name=buddy.lastName;
      u.fotoUrl=buddy.fotoUrl||null;
      u.verificado=buddy.verificado||false;
    }
    u.linked=!!authMe.linked;
    return u;
  }

  // ── flujo de sesión ────────────────────────────────────────────────────────

  async function initAuth(){
    // Capturar el ticket web de Buddy (`?k=`, de un solo uso) ANTES de limpiarlo
    // del URL: si NO hay sesión Buddy, se canjea por una. Con sesión ya abierta
    // el ticket se descarta: nada suplanta una sesión autenticada.
    var webTicket=null;
    try{ webTicket=new URL(window.location.href).searchParams.get('k'); }catch(e){}
    stripLegacyParams();
    var token=null;
    var buddyUser=getBuddyUser();

    // 1) Ruta principal: JWT Buddy
    token=getBuddyAccessToken();

    // 1b) Ticket web de Buddy (?k=) → sesión Buddy (JWT).
    //     El ticket lo emitió el bot de Telegram para este buddyUser; el backend
    //     lo valida (un solo uso, TTL corto) y emite tokens sin pedir verificación
    //     de correo. Si el ticket no sirve (vencido, ya usado, o el usuario no
    //     tiene cuenta Buddy), se cae al flujo normal (sin sesión / login por correo).
    if(!token && webTicket){
      var a=buddyAuth();
      if(a && typeof a.loginWithTelegramKey==='function'){
        try{
          console.log('[Statetty] [info] initAuth: canjeando ticket web de Buddy por sesión');
          await a.loginWithTelegramKey(webTicket);
        }catch(e){
          console.log('[Statetty] [warn] initAuth: loginWithTelegramKey:', e.message);
        }
      }
      token=getBuddyAccessToken();
      buddyUser=getBuddyUser();
    }

    if(token){
      try{
        var authMe=await fetchAuthMe(token);
        if(authMe&&authMe.ok){
          window.STT.token=token;
          window.publicKey=token;
          window.STT.buddy=authMe.buddy||buddyUser||null;
          window.STT.tg=authMe.tg||null;
          window.STT.linked=authMe.linked===true;
          window.STT.usuario=buildUsuario(authMe);
          dispatch({key:token,usuario:window.STT.usuario,error:null},'statetty:key-ready');
          dispatch({token:token,buddy:window.STT.buddy,tg:window.STT.tg,linked:window.STT.linked,error:null},'statetty:auth-ready');
          if(window.STT.buddy&&!window.STT.linked){
            _maybeBackfill(token);
          }
          return;
        }else{
          console.log('[Statetty] [K] auth/me:',authMe&&authMe.error||'respuesta inválida');
        }
      }catch(e){
        console.log('[Statetty] [K] fetchAuthMe:',e.message);
      }
    }

    // 2) Sin sesión
    window.STT.usuario=null;window.STT.token=null;window.STT.buddy=null;window.STT.tg=null;window.STT.linked=false;
    dispatch({key:null,usuario:null,error:null},'statetty:key-ready');
    dispatch({token:null,buddy:null,tg:null,linked:false,error:null},'statetty:auth-ready');
  }

  // ── login / logout (delegan en Buddy) ──────────────────────────────────────

  window.STT.login=function(email){
    var a=buddyAuth();
    if(a&&typeof a.requestLogin==='function') return a.requestLogin(email);
    return Promise.reject(new Error('Buddy auth no disponible'));
  };
  window.STT.startLogin=function(){
    var a=buddyAuth();
    if(a&&typeof a.startAuthenticationPrompt==='function'){
      // startAuthenticationPrompt devuelve un booleano (true: form mostrado), no
      // una Promise. Envolvemos con Promise.resolve para poder encadenar sin
      // lanzar "....then is not a function" y así re-verificar la sesión tras
      // mostrar el form (requeryAfterLogin).
      return Promise.resolve(a.startAuthenticationPrompt()).then(function(){
        // Buddy mostró el form; re-verificar la sesión tras el login y mostrar
        // vinculación si aplica.
        return requeryAfterLogin();
      });
    }
    return Promise.resolve(false);
  };
  window.STT.logout=function(){
    var a=buddyAuth();
    if(a&&typeof a.logout==='function') return a.logout();
    return Promise.resolve(false);
  };

  // ── vinculo obligatorio (buddy logueado sin tgUser) ───────────────────────

  /** Según estado actual, retorna si el usuario requiere vincular con tgUser. */
  window.STT.needsLink=function(){
    return (!!window.STT.buddy)&&(!window.STT.tg)&&(!window.STT.linked);
  };
  /** check-tg-exists: verifica si existe tgUser por email/whatsapp del buddy. */
  window.STT.checkTgExists=async function(whatsapp){
    var base=getApiBase();var t=window.STT.getToken();
    if(!t) return {needsLink:true};
    var res=await fetch(base+'statetty/auth/check-tg-exists',{
      method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},
      body:JSON.stringify({whatsapp:whatsapp||null})
    });
    return await res.json();
  };
  /** create-tg: crea tgUser de respaldo y vincula (usuario nuevo). */
  window.STT.createTg=async function(datos){
    var base=getApiBase();var t=window.STT.getToken();
    if(!t) return {ok:false,error:'sin_sesion'};
    var res=await fetch(base+'statetty/auth/create-tg',{
      method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},
      body:JSON.stringify(datos||{})
    });
    var data=await res.json();
    if(data&&data.ok){
      window.STT.tg=data.tg||null;
      window.STT.linked=data.linked===true;
      window.STT.usuario=buildUsuario({linked:data.linked,buddy:window.STT.buddy,tg:data.tg});
    }
    return data;
  };
  /** link: vincula con tgUser existente (email/whatsapp verificado). */
  window.STT.link=async function(whatsapp){
    var base=getApiBase();var t=window.STT.getToken();
    if(!t) return {ok:false,error:'sin_sesion'};
    var res=await fetch(base+'statetty/auth/link',{
      method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},
      body:JSON.stringify({whatsapp:whatsapp||null})
    });
    var data=await res.json();
    if(data&&data.ok){
      window.STT.tg=data.tg||null;
      window.STT.linked=data.linked===true;
      window.STT.usuario=buildUsuario({linked:data.linked,buddy:window.STT.buddy,tg:data.tg});
    }
    return data;
  };
  /** tg-invite: deep-link t.me/<bot>?start=web_<ticket> para conectar Telegram. */
  window.STT.tgInvite=async function(){
    var base=getApiBase();var t=window.STT.getToken();
    if(!t) return {ok:false,error:'sin_sesion'};
    var res=await fetch(base+'statetty/auth/tg-invite',{
      method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},
      body:'{}'
    });
    return await res.json();
  };

  // ── Unificación de cuenta (sin preguntas: el correo verificado decide) ────
  // Después del login Buddy, si no hay tgUser vinculado se decide por email:
  //   - existe tgUser con ese correo → link silencioso (check/link solo por email).
  //   - no existe → create-tg con los datos del buddy → bienvenida + invitación
  //     opcional a Telegram (deep-link /start web_<token>).
  // El teléfono nunca se pide ni se usa para cruzar cuentas.

  var STT_LINK_CSS_ID='stt-link-css';
  function injectLinkStyles(){
    if(document.getElementById(STT_LINK_CSS_ID)) return;
    var css=document.createElement('style');css.id=STT_LINK_CSS_ID;
    css.textContent='#stt-link-overlay{position:fixed;inset:0;z-index:2147483000;background:rgba(7,52,63,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Lato,Arial,sans-serif;}'+
      '#stt-link-box{background:#fff;border-radius:14px;max-width:460px;width:100%;padding:26px 26px 20px;box-shadow:0 18px 50px rgba(0,0,0,.28);color:#1f2d33;}'+
      '#stt-link-box h3{margin:0 0 6px;font-size:20px;color:#074f66;}'+
      '#stt-link-box p{margin:6px 0 14px;font-size:14px;line-height:1.5;color:#43555d;}'+
      '#stt-link-actions{display:flex;flex-direction:column;gap:10px;}'+
      '#stt-link-actions button{font:600 15px/1 Lato,Arial,sans-serif;padding:13px 14px;border-radius:9px;border:1px solid #17baef;cursor:pointer;}'+
      '#stt-link-actions .stt-link-new{background:#17baef;color:#fff;}'+
      '#stt-link-actions .stt-link-note{background:#fff;color:#074f66;border-color:#9fd8ec;}'+
      '#stt-link-close{position:absolute;right:12px;top:12px;background:none;border:none;font-size:22px;color:#7b8f99;cursor:pointer;}'+
      '#stt-link-extra{margin-top:14px;display:none;}'+
      '#stt-link-extra label{display:block;font-size:13px;font-weight:700;color:#43555d;margin-bottom:6px;}'+
      '#stt-link-extra input{width:100%;padding:11px 12px;border:1px solid #c4d4da;border-radius:8px;font:15px Lato,Arial,sans-serif;box-sizing:border-box;}'+
      '#stt-link-extra button{width:100%;margin-top:14px;font:600 15px/1 Lato,Arial,sans-serif;padding:13px 14px;border-radius:9px;border:1px solid #17baef;background:#17baef;color:#fff;cursor:pointer;}'+
      '#stt-link-status{margin-top:12px;font-size:13px;color:#43555d;display:none;}';
    document.head.appendChild(css);
  }

  function _linkBox(html){
    injectLinkStyles();
    var ov=document.createElement('div');ov.id='stt-link-overlay';
    ov.innerHTML='<div id="stt-link-box" style="position:relative;">'+html+'</div>';
    var cur=document.getElementById('stt-link-overlay');if(cur)cur.remove();
    document.body.appendChild(ov);
    return ov;
  }
  function _dismissLink(){
    var ov=document.getElementById('stt-link-overlay');if(ov)ov.remove();
  }
  window.__sttDismissLink=_dismissLink;

  function _setLinkStatus(ov,msg){
    var el=ov.querySelector('#stt-link-status');
    if(el){el.textContent=msg||'';el.style.display=msg?'block':'none';}
  }

  // Re-emite el estado completo (igual que initAuth) tras un create/link en
  // caliente. menuUser.js se monta en `statetty:key-ready`: solo auth-ready
  // dejaba el header sin el menú hasta recargar.
  function _emitAuthState(){
    dispatch({key:window.STT.getToken(),usuario:window.STT.usuario,error:null},'statetty:key-ready');
    dispatch({token:window.STT.getToken(),buddy:window.STT.buddy,tg:window.STT.tg,linked:window.STT.linked,error:null},'statetty:auth-ready');
  }

  // Bienvenida tras crear la cuenta (alta nueva). Incluye la invitación
  // opcional a conectar Telegram: abre el deep-link /start web_<token> que el
  // backend emite en statetty/auth/tg-invite.
  function _welcomeNew(ov,nombre){
    var t=String(nombre||'').trim();
    ov.innerHTML=
      '<div id="stt-link-box" style="position:relative;">'+
        '<button id="stt-link-close" type="button" aria-label="Cerrar">&times;</button>'+
        '<h3>¡Bienvenido a Statetty'+(t?' · '+t:'')+'!</h3>'+
        '<p>Tu cuenta quedó creada con tu correo. Ya podés buscar inmuebles, guardarlos y contactar a los captadores.</p>'+
        '<p style="font-size:13px;color:#5b7079;">Si también usás Telegram, conectalo y te llegan avisos de oportunidades en tiempo real.</p>'+
        '<div id="stt-link-actions">'+
          '<button type="button" class="stt-link-note" id="stt-link-tg">Conectar Telegram</button>'+
          '<button type="button" class="stt-link-new" id="stt-link-continue">Comenzar</button>'+
        '</div>'+
        '<div id="stt-link-status"></div>'+
      '</div>';
    var close=function(){_dismissLink();};
    ov.querySelector('#stt-link-close').addEventListener('click',close);
    ov.querySelector('#stt-link-continue').addEventListener('click',close);
    ov.querySelector('#stt-link-tg').addEventListener('click',function(){
      var st=ov.querySelector('#stt-link-status');
      window.STT.tgInvite().then(function(r){
        if(r&&r.ok&&r.url){
          window.open(r.url,'_blank');
          if(st){st.textContent='Se abrió Telegram: tocá "Iniciar" para terminar la conexión.';st.style.display='block';}
        }else if(st){st.textContent='No pudimos generar el enlace ahora. Podés hacerlo después desde tu cuenta.';st.style.display='block';}
      }).catch(function(){if(st){st.textContent='No pudimos generar el enlace ahora.';st.style.display='block';}});
    });
    ov.addEventListener('click',function(e){if(e.target===ov)close();});
  }

  // Flujo de cuenta sin preguntas: el correo verificado decide. Si ya existe
  // tgUser con ese email se vincula en silencio; si no existe se crea la
  // cuenta. Solo aparece UI para la bienvenida del alta nueva o para un error.
  async function _autoLinkFlow(){
    var exists=null;
    try{ exists=await window.STT.checkTgExists(); }catch(e){}
    var res=null;
    if(exists&&exists.exists){ res=await window.STT.link(); }
    else{ res=await window.STT.createTg({}); }
    if(res&&res.ok){
      _emitAuthState();
      if(!(exists&&exists.exists)){
        var ov=_linkBox('');_welcomeNew(ov,(res.tg&&res.tg.first_name)||'');
      }
      return;
    }
    if(res&&res.error==='ya_linkeado'){ _dismissLink(); await initAuth(); return; }
    var msg=(res&&(res.msg||res.error))||'error inesperado';
    var ovErr=_linkBox(
      '<button id="stt-link-close" type="button" aria-label="Cerrar">&times;</button>'+
      '<h3>No pudimos terminar tu cuenta</h3>'+
      '<p>Ocurrió un problema ('+String(msg).replace(/[<>&"]/g,'')+'). Probá de nuevo.</p>'+
      '<div id="stt-link-actions">'+
        '<button type="button" class="stt-link-new" id="stt-link-retry">Reintentar</button>'+
      '</div>'
    );
    ovErr.querySelector('#stt-link-close').addEventListener('click',_dismissLink);
    ovErr.querySelector('#stt-link-retry').addEventListener('click',function(){_dismissLink();setTimeout(_autoLinkFlow,300);});
  }

  /** Decide la cuenta por email, sin preguntar. Returns true si lanzó el flujo. */
  window.STT.ensureLink=function(){
    if(!window.STT.needsLink()) return false;
    _autoLinkFlow();
    return true;
  };

  // Re-procesa la sesión tras un login Buddy en runtime (mismo flujo de initAuth).
  function requeryAfterLogin(){
    return initAuth().then(function(){
      if(window.STT.getToken()&&window.STT.needsLink&&window.STT.needsLink()&&window.STT.ensureLink){
        setTimeout(function(){window.STT.ensureLink();},250);
      }
      return true;
    });
  }

  // Backfill automático statetty.com: buddy sin tg vinculado → intentar completar
  // datos/vincular con un tgUser o agente del mismo email vía backend.
  async function _maybeBackfill(token){
    if(!token) return;
    try{
      var base=getApiBase();
      var res=await fetch(base+'statetty/auth/backfill-buddy',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
        body:'{}'
      });
      var data=await res.json();
      if(!data||!data.ok) return;
      if(data.linked&&data.tg&&data.tg._id){
        window.STT.linked=true;
        window.STT.tg=data.tg||null;
        window.STT.buddy=data.buddy||window.STT.buddy||null;
        window.STT.usuario=buildUsuario({linked:true,buddy:window.STT.buddy,tg:window.STT.tg});
        if(window.__sttDismissLink)window.__sttDismissLink();
        dispatch({key:token,usuario:window.STT.usuario,error:null},'statetty:key-ready');
        dispatch({token:token,buddy:window.STT.buddy,tg:window.STT.tg,linked:true,error:null},'statetty:auth-ready');
      }else if(data.backfilled&&data.buddy){
        window.STT.buddy=data.buddy||window.STT.buddy||null;
        window.STT.usuario=buildUsuario({linked:false,buddy:window.STT.buddy,tg:window.STT.tg});
      }
    }catch(e){
      console.log('[Statetty] [K] _maybeBackfill:',e.message);
    }
  }

  function ready(fn){
    if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',fn);}
    else{fn();}
  }

  ready(function(){
    waitBuddySession().then(function(buddyReady){
      // Esperamos a que el checkSession de Buddy se asiente (incluido el refresh
      // de tokens) para no leer el accessToken antes de que termine. En una carga
      // fresca el accessToken está en sessionStorage (se limpia al cerrar la
      // pestaña) y Buddy lo recupera vía refreshToken (localStorage) de forma
      // asíncrona; si leyéramos el token antes, concluiríamos "sin sesión" y
      // mostraríamos el globo de login aunque la cuenta siga autenticada.
      if(buddyReady){
        // Buddy ya corrió su flujo (auth-ready emitido). Solo replicamos el estado.
        var auth=buddyAuth();
        if(auth&&typeof auth.getAccessToken==='function'){
          auth.getAccessToken(); // asegura restauración de tokens (checkSession ya corrió en Buddy)
        }
      }
      initAuth().finally(function(){
        if(window.STT._resolveReady)window.STT._resolveReady();
        // Fase 1.4: si hay sesión Buddy sin tgUser vinculado, mostrar la pantalla
        // de vinculación. Se hace tras resolver ready para no bloquear la página,
        // y solo si el usuario está logueado (needsLink exige buddy presente).
        if(window.STT.getToken()&&window.STT.needsLink&&window.STT.needsLink()&&window.STT.ensureLink){
          // Pequeño delay para que el DOM del header esté listo.
          setTimeout(function(){window.STT.ensureLink();},250);
        }
      });

      // Re-procesar si Buddy cambia de modo de auth (login/logout desde la UI
      // propia de Buddy) o autentica por magic link (verifyHash). Se escuchan
      // tanto buddy:auth-state-changed como buddy:auth-verified porque en la
      // ruta de verificación por hash buddy:auth-ready (solo emitido por
      // checkSession) nunca se dispara; sin estos listeners auth.js no
      // re-consultaba la sesión y hacía falta recargar la página.
      ['buddy:auth-mode-changed','buddy:auth-ready','buddy:auth-state-changed','buddy:auth-verified'].forEach(function(evt){
        window.addEventListener(evt,function(){
          // Solo releva si ya hay token nuevo y no lo reflejamos aún.
          requeryAfterLogin();
        });
      });
    });
  });
})();