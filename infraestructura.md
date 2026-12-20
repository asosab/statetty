# Infraestructura de Statetty

## 1. Resumen de arquitectura

```
statetty.com (frontend estático)
  ┌─────────────────────────────────────┐
  │  GitHub + GitHub Actions            │
  │  → Jekyll build → GitHub Pages      │
  │  → Dominio: statetty.com (CNAME)    │
  │  → DNS: Cloudflare (proxy gris)     │
  └──────┬──────────────┬───────────────┘
         │              │
         │ fetch HTTPS  │ /inmueble/:_id
         ▼              ▼
api.statetty.com    statetty.com/inmueble/:_id
(backend API)       (página de detalle)
  ┌──────────────────────┐  ┌──────────────────────────────┐
  │ Cloudflare Tunnel    │  │ Cloudflare Route Worker      │
  │ (cloudflared)        │  │ (solo enruta, sin caché)     │
  │ → Proxy naranja      │  │ → mismo tunnel               │
  │ → HTTPS → tunnel     │  │ → localhost:3030             │
  └─────────┬────────────┘  └──────────────┬───────────────┘
            ▼                              ▼
       localhost:3030 (HTTP)           nodelab
  ┌──────────────────────────┐  ┌──────────────────────────────┐
  │ Node.js + Express        │  │ → ¿HTML cacheado?            │
  │ → MongoDB local          │  │     sí  → sirve estático     │
  │ → VPS Contabo (Ubuntu)  │  │     no  → renderiza EJS      │
  └──────────────────────────┘  │          → cachea en disco   │
                                │          → entrega HTML      │
                                └──────────────────────────────┘
```

| Componente       | Alojamiento              | Tecnología              | URL                          |
| ---------------- | ------------------------ | ----------------------- | ---------------------------- |
| Sitio web        | GitHub Pages             | Jekyll (Ruby) + HTML/JS | https://statetty.com         |
| Ruta `/inmueble/`| Contabo VPS (via tunnel) | nodelab (Express + EJS, caché en disco) | `statetty.com/inmueble/:_id` |
| API              | Contabo VPS (Ubuntu)    | Node.js + Express       | https://api.statetty.com     |
| Base de datos    | Contabo VPS (local)     | MongoDB                 | mongodb://localhost:3030     |
| Proxy/Túnel      | Cloudflare               | cloudflared tunnel      | HTTPS → localhost:3030       |
| DNS              | Cloudflare (nameservers) | Cloudflare DNS          | statetty.com + api.statetty.com |

---

## 2. Frontend — statetty.com (GitHub Pages + Jekyll)

### 2.1 Stack

| Capa          | Tecnología                                  |
| ------------- | ------------------------------------------- |
| Generador     | Jekyll 4.3 (Ruby 3.2)                       |
| Lenguajes     | HTML5, CSS3, JavaScript (vanilla), SCSS     |
| Templating    | Liquid                                      |
| CSS           | Bootstrap 5 + temas propios sobre SCSS      |
| Mapas         | Leaflet + OpenStreetMap tiles               |
| PDF           | jsPDF + jsPDF-AutoTable + html2canvas       |
| Service Worker| sw.js (caché de imágenes, stale-while-revalidate) |
| Analytics     | Google Analytics (G-PM2Q0F233Y) + Metricool |
| SEO           | Open Graph, Twitter Cards, oEmbed, schema.org, sitemap.xml, opensearch.xml |

### 2.2 CI/CD

GitHub Actions (`.github/workflows/jekyll.yml`):
- Trigger: push a `main`
- Build: `bundle exec jekyll build` sobre Ubuntu
- Deploy: `actions/upload-pages-artifact` + `actions/deploy-pages`
- Environment: `github-pages`

### 2.3 Archivos raíz

| Archivo/Directorio   | Propósito                                              |
| -------------------- | ------------------------------------------------------ |
| `_config.yml`        | Configuración global de Jekyll                         |
| `_config.yml.asb`    | Backup de configuración alternativa                    |
| `Gemfile`            | Dependencias Ruby (Jekyll, plugins)                    |
| `Gemfile.lock`       | Lock de dependencias                                   |
| `CNAME`              | Contiene `statetty.com` — dominio personalizado        |
| `index.md`           | Mapa de inmuebles (layout: map)                        |
| `landing.md`         | Página de marketing `/landing/` (layout: final-user)   |
| `ai.md`              | Landing legacy `/ai/` — se absorbe en `/landing/`      |
| `404.html`           | Página de error 404                                    |
| `robots.txt`         | Reglas para crawlers                                   |
| `sitemap.xml`        | Sitemap dinámico generado por Jekyll                   |
| `feed.xml`           | RSS/Atom feed para el blog                             |
| `opensearch.xml`     | OpenSearch para buscador integrado                     |
| `info.json`          | oEmbed JSON                                            |
| `info.xml`           | oEmbed XML                                             |
| `resume.json`        | Structured data tipo resume                            |
| `sw.js`              | Service Worker — caché de imágenes                     |
| `LICENSE`            | Licencia del proyecto                                  |
| `README.md`          | Readme del repositorio                                 |
| `AGENTS.md`          | Instrucciones para opencode AI                         |
| `PLAN.md`            | Plan de trabajo activo                                 |
| `CHANGELOG.md`       | Registro de cambios                                   |
| `opencode.jsonc`     | Configuración de opencode AI                           |
| `arquitectura.md`    | Documento de arquitectura del sitio                    |
| `infraestructura.md` | Este documento                                         |
| `Statetty_Pitch_Deck.md` | Pitch deck en markdown                            |

### 2.4 Páginas HTML/Markdown principales

| Archivo                          | Layout           | Propósito                          |
| -------------------------------- | ---------------- | ---------------------------------- |
| `index.md`                       | map              | Mapa de inmuebles                  |
| `landing.md`                     | final-user       | Página de marketing `/landing/`    |
| `ai.md`                          | landing          | Landing legacy (se absorbe en `/landing/`) |
| `como-funciona.md`               | final-user       | Legacy (se absorbe en `/landing/`) |
| `comoimg.md`                     | page             | "¿Cómo me imagino?"                |
| `frm.md`                         | page             | Formulario de contacto             |
| `numeros.md`                     | page             | Estadísticas y números             |
| `registro/index.html`            | default          | Registro de usuarios               |
| `politica_de_privacidad.html`    | default          | Política de privacidad             |
| `terminos_y_condiciones.html`    | default          | Términos y condiciones             |
| `descargo_de_responsabilidad.html` | default        | Descargo de responsabilidad        |
| `test.html`                      | —                | Página de prueba                   |
| `test_de_accesibilidad.html`     | —                | Test de accesibilidad              |

### 2.5 `_layouts/` — Plantillas

| Archivo         | Propósito                                  |
| --------------- | ------------------------------------------ |
| `default.html`  | Layout base con header/footer completo    |
| `defaultp.html` | Variante de default                        |
| `landing.html`  | Layout legacy de `/ai/` (secciones)        |
| `final-user.html` | Páginas de usuario final (`/landing/`, etc.) |
| `page.html`     | Páginas de contenido genérico              |
| `blog.html`     | Índice del blog                            |
| `map.html`      | Mapas Leaflet                              |
| `iframe.html`   | Páginas embebidas en iframe                |
| `grafica.html`  | Páginas con gráficas                       |

### 2.6 `_includes/` — Fragmentos reutilizables (33 archivos)

| Archivo               | Propósito                                  |
| --------------------- | ------------------------------------------ |
| `head.html`           | `<head>` con meta tags, CSS, JS            |
| `seo.html`            | Open Graph, Twitter Cards, schema.org      |
| `analytics.html`      | Google Analytics + Metricool               |
| `favicon.html`        | Favicons                                   |
| `temporada.html`      | Logo/favicon de temporada (`assets/js/temporada.js` → API `statetty/temporada`) |
| `header.html`         | Barra de navegación principal              |
| `headerb.html`        | Variante de navegación                     |
| `headerp.html`        | Variante de navegación (sin uso — `defaultp` usa `header.html`) |
| `headG.html`          | Head para gráficas                         |
| `headMaps.html`       | Head para mapas                            |
| `inicio.html`         | Hero section con CTA                       |
| `about.html`          | Sección "¿Qué es Statetty?"               |
| `beneficios.html`     | 6 beneficios clave                         |
| `tarifas.html`        | Tabla de precios con gráfica               |
| `testimonios.html`    | Casos de éxito                             |
| `faq.html`            | Preguntas frecuentes                       |
| `contacto.html`       | Formulario + información de contacto       |
| `frmcontacto.html`    | Formulario de contacto embebido            |
| `footer.html`         | Pie de página con legal y redes            |
| `social_links.html`   | Iconos de redes sociales                   |
| `social-compartir.html` | Botones para compartir                   |
| `blog.html`           | Lista de posts recientes                   |
| `post-url-pretty.html`| URLs amigables para posts                  |
| `tag-list.html`       | Lista de etiquetas                         |
| `barchart.html`       | Gráfica de barras (tarifas)                |
| `funciones.html`      | Lista de funciones del bot                 |
| `problema.html`       | Sección "El problema"                      |
| `recursos.html`       | Recursos y enlaces útiles                  |
| `prensa.html`         | Kit de prensa                              |
| `pronuntiation.html`  | Pronunciación de "Statetty"               |
| `scriptSend.html`     | Script de envío de formulario              |
| `fbButtonCode.html`   | Botón de Facebook                          |
| `disqus.html`         | Comentarios Disqus                         |

### 2.7 `assets/` — Recursos estáticos

```
assets/
├── js/
│   ├── main.js                   # Animación header, smooth scroll
│   ├── config.js                 # Config global (STATETTY_CONFIG.WS_API_BASE)
│   ├── user.js                   # Persistencia cross-subdominio de publicKey (?k=)
│   ├── datos.js                  # Datos auxiliares
│   ├── mapa.js                   # Mapa Leaflet (inmuebles) ~946 ln
│   ├── mapatmp.js                # Variante experimental de mapa
│   ├── mapaInmo.js               # Mapa de agencias inmobiliarias ~300 ln
│   ├── mapa_link_directo.js      # Manejo de enlaces directos al mapa
│   ├── acm.js                    # ACM (Análisis Comparativo de Mercado) ~487 ln
│   ├── inmueblesPdf.js           # Generador de brochure PDF ~693 ln
│   ├── ubigeo/
│   │   ├── BO.js                 # Ubigeo Bolivia
│   │   ├── PE.js                 # Ubigeo Perú
│   │   └── paises.js             # Países
│   └── vendor/                   # Librerías third-party
│       ├── bootstrap.js
│       ├── c3.min.js / c3ext.js
│       ├── chosen.jquery.min.js
│       ├── d3.v3.min.js / d3.v4.min.js / d3.tip.v0.6.3.js
│       ├── heatmap.min.js / leaflet-heatmap.js
│       ├── jquery-1.9.1.min.js / jquery-3.2.1.min.js
│       ├── lazysizes.min.js
│       ├── emailoctopus.js
│       ├── html5shiv.min.js / respond.min.js
│       ├── modernizr-2.7.1.custom.min.js
│       └── url.min.js
├── css/
│   ├── main.css                  # Estilos principales compilados
│   ├── bootstrap.min.css
│   ├── c3.min.css
│   ├── chosen.min.css
│   ├── statettyAccesibilidad.css
│   ├── syntax.css                # Highlighting syntax
│   └── theme-*.css               # 4 temas de color
├── scss/                         # Fuentes SCSS
│   ├── theme-*.scss
│   └── theme/
│       ├── _base.scss
│       ├── _mixins.scss
│       └── _responsive.scss
├── plugins/
│   ├── bootstrap/                # Bootstrap 5 (32 CSS + 12 JS)
│   ├── gumshoe/                  # Scroll spy
│   └── prism/                    # Syntax highlighting
├── fontawesome/                  # Font Awesome Free (iconos)
├── fonts/                        # Tipografías (Font Awesome)
├── images/                       # Imágenes del sitio
│   ├── favicon/                  # Favicon principal
│   ├── favicon_casa_azul/        # Favicon alternativo
│   ├── favicon_pin_rojo/         # Favicon alternativo
│   ├── pointers/                 # Marcadores para mapas
│   ├── realtors/                 # Logos de agencias colaboradoras
│   ├── bieni/ c21/ Capital/ elfaro/ infoCasas/ laencontre/
│   ├── nexoi/ remax/ sce/ ultracasas/ uno/
│   └── ui/                       # UI elements
├── docs/                         # Documentos descargables
│   ├── statetty_pitch_Deck.pdf
│   ├── statetty-kit-prensa.pdf
│   └── statetty_logo_*.png
└── audio/
    ├── gabriel_perez_01.mp3      # Testimonio
    └── statetty.mp3              # Pronunciación
```

### 2.8 Secciones del sitio (subdirectorios con `index.html`)

| Directorio              | Propósito                                        |
| ----------------------- | ------------------------------------------------ |
| `maps/find/`            | Mapa de resultados de búsqueda de inmuebles      |
| `maps/findb/`           | Mapa de resultados (variante B)                  |
| `maps/inmobiliarias/`   | Mapa de agencias inmobiliarias                   |
| `inmueble/`             | Página de propiedad individual + registro        |
| `inmueble/registro/`    | Formulario de registro de inmueble               |
| `registro/`             | Registro de usuarios                             |
| `blog/`                 | Índice del blog                                  |
| `tags/`                 | Página de etiquetas                              |
| `graficas/`             | Contenido de gráficas                            |
| `wa/`                   | Redirección a WhatsApp                           |
| `docs/`                 | Documentación                                    |

### 2.9 `_posts/` — Blog

| Archivo                                                     | Fecha       |
| ----------------------------------------------------------- | ----------- |
| `2026-06-12-monitoreo-whatsapp-para-agentes-inmobiliarios.md` | 2026-06-12 |
| `2026-06-15-un-gigante-se-mueve-remax-real-brokerage-bolivia.md` | 2026-06-15 |
| `2026-06-22-que-es-el-acm-y-como-te-ayuda-a-vender-mas.md` | 2026-06-22 |
| `2026-06-29-top-10-presencia-digital.md`                   | 2026-06-29 |
| `2026-07-06-la-tierra-no-se-devalua.md`                    | 2026-07-06 |
| `2026-07-13-tokenizacion.md`                               | 2026-07-13 |

### 2.10 Archivos de datos

| Archivo                         | Propósito                         |
| ------------------------------- | --------------------------------- |
| `data/mijp-paises-porcent.json` | Datos de países (MIJP)            |
| `data/mijp-edades-porcent.json` | Datos de edades (MIJP)            |

---

## 3. Backend — api.statetty.com (Contabo VPS + Node.js + MongoDB)

### 3.1 Especificaciones del servidor

| Recurso          | Detalle                           |
| ---------------- | --------------------------------- |
| Proveedor        | Contabo                           |
| Sistema          | Ubuntu (última versión LTS)       |
| API              | Node.js + Express                 |
| Puerto           | 3030 (localhost, HTTP)            |
| Base de datos    | MongoDB local                     |
| Túnel            | Cloudflare Tunnel (cloudflared)   |
| Dominio          | api.statetty.com                  |

### 3.2 Stack del backend

| Componente     | Tecnología                    |
| -------------- | ----------------------------- |
| Runtime        | Node.js                       |
| Framework      | Express                       |
| Base de datos  | MongoDB                       |
| Driver MongoDB | mongoose o mongodb-driver     |
| Túnel SSL      | cloudflared (Cloudflare Tunnel) |

### 3.3 Endpoints de la API

Base URL: `https://api.statetty.com/api/statetty`

| Endpoint            | Método | Propósito                            |
| ------------------- | ------ | ------------------------------------ |
| `/buscarMapa`       | POST   | Búsqueda de inmuebles para el mapa: por texto/superficie, o `{"ultima":true}` para la última búsqueda guardada del usuario |
| `/inmueble`         | GET    | Detalle de un inmueble               |
| `/inmobiliarias`    | GET    | Datos de agencias inmobiliarias      |
| `/getuser`          | GET    | Verifica publicKey, devuelve datos del agente y vigencia |
| `/registro`         | POST   | Registro de usuarios                 |
| `/contacto`         | POST   | Formulario de contacto               |
| (y otros según módulo) |     |                                      |

### 3.4 Configuración de Cloudflare Tunnel

Archivo: `/root/.cloudflared/config.yml`

```yaml
tunnel: statetty-api
credentials-file: /root/.cloudflared/<UUID>.json

ingress:
  - hostname: api.statetty.com
    service: http://localhost:3030
  - service: http_status:404
```

Servicio: `cloudflared` (systemd, inicio automático)

### 3.5 CORS

`api.statetty.com` debe responder con los siguientes headers para que el frontend (`statetty.com`) pueda leer respuestas autenticadas vía cookie `stt_pk`:

```
Access-Control-Allow-Origin: https://statetty.com
Access-Control-Allow-Credentials: true
```

Esto aplica a todos los endpoints que consume el frontend (`getuser`, `/buscarMapa`, `/inmueble`, `/registro`, etc.) cuando incluyen `credentials:'include'` en el fetch.

---

## 4. DNS y Cloudflare

### 4.1 Nameservers

El dominio `statetty.com` usa nameservers de Cloudflare (migrados desde Namecheap).

### 4.2 Registros DNS

| Tipo  | Nombre  | Valor                               | Proxy     |
| ----- | ------- | ----------------------------------- | --------- |
| A     | `@`     | `185.199.108.153`                   | Gris (DNS only) |
| A     | `@`     | `185.199.109.153`                   | Gris (DNS only) |
| A     | `@`     | `185.199.110.153`                   | Gris (DNS only) |
| A     | `@`     | `185.199.111.153`                   | Gris (DNS only) |
| CNAME | `www`   | `asosab.github.io`                  | Gris (DNS only) |
| CNAME | `api`   | `statetty-api.trycloudflare.com`    | Naranja (Proxied) |

- Los registros de GitHub Pages (`@`, `www`) están en **DNS only** (gris) para que Cloudflare no intercepte el tráfico estático.
- El registro `api` está en **Proxied** (naranja) para que Cloudflare enrute el tráfico al tunnel.

### 4.3 Route Worker (ruta `/inmueble/*`)

Configurado en el dashboard de Cloudflare (no en DNS ni en el repo):

- **Patrón**: `statetty.com/inmueble/*`
- **Acción**: enrutar al tunnel `statetty-api` → `localhost:3030` → nodelab
- **Caché de edge**: no (Cloudflare solo enruta; nodelab gestiona su propio caché en disco)
- **Propósito**: visibilizar páginas renderizadas por `inmueble.ejs` bajo `statetty.com/inmueble/:_id` sin cambiar el host visible

### 4.4 Flujo de red

```
Usuario
  │
  ├── https://statetty.com ───────────────────────────────────┐
  │                                                            │
  │   DNS → Cloudflare (gris, pasa directo)                    │
  │   → GitHub Pages (185.199.108.153)                         │
  │   → Sirve HTML/JS/CSS estático                             │
  │                                                            │
  ├── https://statetty.com/inmueble/:_id ──────────────────────┤
  │                                                            │
  │   DNS → Cloudflare (naranja, intercepta)                   │
  │   → Route Worker (solo enruta, sin caché)                  │
  │   → mismo tunnel                                           │
  │   → localhost:3030                                         │
  │   → nodelab                                                │
  │      ├── ¿HTML cacheado? → sirve estático                  │
  │      └── cache miss → renderiza EJS → cachea → entrega    │
  │                                                            │
  ├── fetch a https://api.statetty.com/api/statetty/...        │
  │                                                            │
  │   DNS → Cloudflare (naranja, intercepta)                   │
  │   → Cloudflare Tunnel (cloudflared)                        │
  │   → localhost:3030 (HTTP)                                  │
  │   → API Node.js                                            │
  │   → MongoDB                                                │
  └────────────────────────────────────────────────────────────┘
```

---

## 5. Archivos de documentación y desarrollo

| Archivo/Directorio              | Propósito                                        |
| ------------------------------- | ------------------------------------------------ |
| `opencode/`                     | Archivos de trabajo de opencode AI               |
| `opencode/documentación/configuracion-api-statetty.md` | Configuración del tunnel |
| `opencode/informe-contraste.md` | Informe de contraste de accesibilidad           |
| `opencode/plan-cambios.md`      | Plan de cambios del sitio                        |
| `opencode/plancss.md`           | Plan de reorganización CSS                       |
| `opencode/statettyAccesibilidad.css` | CSS de accesibilidad                         |
| `opencode/tmp/`                 | Archivos temporales de planeación                |
| `opencode.jsonc`                | Configuración de opencode AI                     |
| `AGENTS.md`                     | Instrucciones para opencode AI                   |
| `PLAN.md`                       | Plan de trabajo activo                           |
| `CHANGELOG.md`                  | Registro de cambios del proyecto                 |
| `arquitectura.md`               | Arquitectura del sitio web                       |
| `infraestructura.md`            | Este documento                                   |

---

## 6. Archivos temporales / huérfanos (no críticos)

| Archivo                     | Estado                        |
| --------------------------- | ----------------------------- |
| `como-funciona.md`          | Legacy — absorbida por `/landing/` (borrado pendiente) |
| `ai.md`                     | Legacy — absorbida por `/landing/` (borrado pendiente) |
| `tmp.txt`                   | Temporal — sin uso           |
| `_config.yml.asb`           | Backup de configuración       |
| `inmueble/index_old.html`   | Versión anterior              |
| `inmueble/registro/index_old.html` | Versión anterior        |
| `test.html`                 | Página de prueba              |
| `test_de_accesibilidad.html` | Test de accesibilidad        |

---

## 7. Resumen de servicios externos

| Servicio                    | Uso                                            |
| --------------------------- | ---------------------------------------------- |
| GitHub + GitHub Pages       | Repositorio, CI/CD, hosting del frontend       |
| Cloudflare                  | DNS, túnel HTTPS para la API                   |
| Contabo                     | VPS para API Node.js + MongoDB                 |
| Namecheap                   | Registro del dominio statetty.com              |
| Telegram                    | Bot @statettybot (producto principal)          |
| OpenStreetMap               | Tiles para Leaflet                             |
| jsDelivr CDN                | jsPDF, jsPDF-AutoTable, html2canvas            |
| Google Analytics            | Tracking (G-PM2Q0F233Y)                        |
| Metricool                   | Tracking adicional                             |
| Google Fonts                | Lato + Montserrat                              |
| Google Forms                | Formulario de registro (iframe)                |
| Disqus                      | Comentarios del blog                           |
| Ekvilibro Lab (Netlify)     | Proxy de imágenes para PDF                     |

---

## 8. Cookie compartida entre subdominios (`stt_pk`)

Cookie utilizada para persistir la `publicKey` (parámetro `?k=`) entre `statetty.com` y `api.statetty.com`, aprovechando que ambos comparten el dominio raíz `.statetty.com`.

| Atributo       | Valor                        |
| -------------- | ---------------------------- |
| Nombre         | `stt_pk`                     |
| Domain         | `.statetty.com`              |
| Path           | `/`                          |
| Secure         | `true` (solo HTTPS)          |
| SameSite       | `Lax`                        |
| HttpOnly       | `false` (legible/escribible por JS en frontend) |
| Max-Age        | Según vigencia del plan      |

**Flujo:**
1. `user.js` detecta `?k=` en la URL, valida contra `GET /api/statetty/getuser?publicKey=<key>`, si es válida escribe la cookie.
2. En visitas posteriores sin `?k=`, `user.js` lee `stt_pk` de la cookie y revalida contra `getuser`.
3. `api.statetty.com` consume la cookie como medio de autenticación/identificación del agente.
4. El middleware `resolvePublicKey` en nodelab lee la cookie o `req.query.k` para resolver la identidad del agente.

**Escritura:** `user.js` (frontend, todas las páginas de `statetty.com`)
**Lectura:** `user.js` (frontend) + `resolvePublicKey` (nodelab, server-side)
