# Alumfer · website and internal tools

Website and internal tools for Alumfer, an aluminum window and door workshop in Adrogué, Buenos Aires.
I have designed and built every version of the site since 2015.

**Quoting app:** https://pabloxesteban.github.io/Alumfer/apps/presupuestos/

## What's in this repo

| Path | What it is |
|---|---|
| `apps/website/` | The public site: 49 static pages (home, 9 services, an about page, 27 neighborhood pages for local search, a guides index and 10 buyer guides). Plain HTML, CSS and JavaScript; PHP for the quote form. |
| `apps/presupuestos/` | Offline quoting app (PWA) for the workshop: pick the window type by tapping its drawing, enter sizes, and send a branded A4 PDF quote by WhatsApp or email. Works without signal on site. |
| `services/image-generation/` | Image-generation service in strict TypeScript, with the OpenAI provider behind a small provider interface. |
| `tools/presupuestos-pruebas/` | End-to-end tests for the quoting app (Playwright). |
| `shared/` | Brand tokens and their documentation. |

## Engineering decisions

**Website**
- No framework and no build step. The 2026 rebuild removed GSAP, ScrollTrigger, Lenis and SplitType, about 140 KB of JavaScript per page.
- LocalBusiness, Service and FAQPage structured data on every page, plus a sitemap and llms.txt.
- Every image is WebP.
- GitHub Actions deploys the site to Cloudflare on every push to `main`, and over FTPS to the previous host as a fallback.

**Quoting app**
- Built for a non-technical user: three steps, large buttons, plain words, rarely used options folded away.
- No framework, no build, no server: JavaScript modules, a service worker for offline use and jsPDF for the document.
- Real prices are entered in the app and stay on the device; the repo only holds reference prices.
- A GitHub Actions check fails if the app changes without bumping the service-worker version, so installed copies always get the update prompt.

**Secrets**
- API keys come from environment variables and repository secrets; `.env.example` lists names only.

---

## Documentación (ES)

### Estructura del monorepo

```
Alumfer/
│
├── apps/
│   ├── website/          ← Sitio web (HTML + CSS + JS + PHP)
│   │   ├── index.html     (home)
│   │   ├── site.css       (sistema visual de todo el sitio)
│   │   ├── pages.css      (páginas internas)
│   │   ├── site.js        (interacciones)
│   │   ├── fonts/         (Archivo + IBM Plex Mono, OFL)
│   │   ├── enviar.php
│   │   ├── docs/          (documentación técnica del sitio)
│   │   └── tools/         (scripts de generación de landings, obsoletos)
│   │
│   └── presupuestos/     ← App de presupuestos (PWA interna, GitHub Pages)
│       ├── index.html
│       ├── estilos.css    (pantalla)
│       ├── impresion.css  (hoja A4 del presupuesto)
│       ├── tokens.css     (copia sincronizada desde shared/)
│       └── js/            (cálculo, precios, almacenamiento, documento)
│
├── services/
│   └── image-generation/ ← Servicio de generación de imágenes (TypeScript)
│
├── tools/
│   ├── presupuestos-pruebas/ (pruebas end-to-end con Playwright)
│   └── resenas/              (reseñas del sitio)
│
└── shared/               ← Design system compartido
    ├── design-system/
    │   ├── tokens.css         (fuente de verdad CSS)
    │   └── brand-tokens.md    (documentación de cada token)
    └── assets/               (logos, iconos, archivos de marca)
```

### Website (`apps/website/`)

Sitio estático (sin framework, sin build step) que convierte visitas en consultas de presupuesto.

```bash
# Dev local sin PHP (todo menos el formulario)
cd apps/website && python3 -m http.server 8000

# Dev local con PHP (incluye enviar.php)
cd apps/website && php -S localhost:8000
```

Deploy automático: cada push a `main` publica el sitio en Cloudflare ([`services/website`](services/website/README.md)) y, de respaldo, por FTP en cPanel.

Ver `apps/website/docs/ARCHITECTURE.md` para la arquitectura del sitio.

### Presupuestos (`apps/presupuestos/`)

App interna: carga de aberturas por medida, precio por m² según línea y
tipología, PDF con membrete, envío por WhatsApp e historial. Los datos viven en
el navegador de la máquina donde se usa.

```bash
cd apps/presupuestos && python3 -m http.server 8080
```

Se usa desde el celular, instalada como app y funcionando sin señal:
<https://pabloxesteban.github.io/Alumfer/apps/presupuestos/> (GitHub Pages,
servido desde `main`). **No va con el sitio**: ese workflow solo publica
`apps/website/`.

Los precios reales se cargan desde la app y viven en el navegador de cada
teléfono, nunca en el repositorio.

Ver [`apps/presupuestos/README.md`](apps/presupuestos/README.md).

### Design System (`shared/`)

Fuente de verdad visual. Todo cambio de color, tipo o espaciado parte de aquí.

Ver [`shared/design-system/README.md`](shared/design-system/README.md) para reglas de sincronización.

### Deploy

El workflow `.github/workflows/deploy.yml` publica `apps/website/` en Cloudflare y en cPanel.
La app de presupuestos se publica por GitHub Pages.

Ver `apps/website/docs/` y `DEPLOY.md` para la configuración de secrets.

### Contacto del negocio

- **WhatsApp / Tel:** (011) 6336-8643
- **Email:** alumfercarpinteria@gmail.com
- **Dirección:** Av. San Martín 734, Adrogué, Buenos Aires
