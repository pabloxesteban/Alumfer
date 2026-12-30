// Arma dist/ con lo que Cloudflare publica: los archivos públicos de
// apps/website/ y extra/ tal cual, más _redirects y _headers.
//   node services/website/build.mjs
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const SITIO = join(AQUI, '../../apps/website');
export const EXTRA = join(AQUI, 'extra');
const DIST = join(AQUI, 'dist');

// Solo se publica lo que está en git y en esta lista: un tipo de archivo nuevo queda afuera hasta sumarlo.
const EXTENSIONES = /\.(html|css|js|png|jpe?g|webp|ico|woff2|txt|xml)$/;
const EXCLUIDOS = /^(docs|tools)\/|(^|\/)\.|^preview-/;

export function archivosPublicos(raiz) {
  return execFileSync('git', ['ls-files', '-z'], { cwd: raiz, encoding: 'utf8' }).split('\0')
    .filter((f) => EXTENSIONES.test(f) && !EXCLUIDOS.test(f))
    .sort();
}

// Cloudflare sirve /gracias.html en /gracias y agrega la barra final con 307. Estas
// reglas dejan las direcciones como en Apache: 301 para carpetas e index.html, y 200
// en las páginas sueltas con su .html.
export function redirecciones(archivos) {
  const reglas = ['/index.html / 301'];
  for (const f of archivos.filter((x) => x.endsWith('.html') && x !== 'index.html')) {
    if (f.endsWith('/index.html')) {
      const carpeta = `/${f.slice(0, -'/index.html'.length)}`;
      reglas.push(`${carpeta} ${carpeta}/ 301`, `${carpeta}/index.html ${carpeta}/ 301`);
    } else {
      reglas.push(`/${f} /${f.slice(0, -'.html'.length)} 200`);
    }
  }
  reglas.push('/resenas /resena/ 301', '/resenas/ /resena/ 301');
  return reglas.join('\n') + '\n';
}

const ESTATICOS = ['css', 'js', 'png', 'jpg', 'jpeg', 'webp', 'ico', 'woff2'];

export const cabeceras = () => [
  '/*\n  ! Cache-Control\n  Cache-Control: no-cache, must-revalidate',
  ...ESTATICOS.map((x) => `/*.${x}\n  ! Cache-Control\n  Cache-Control: public, max-age=604800`),
  'https://:version.:cuenta.workers.dev/*\n  X-Robots-Tag: noindex',
].join('\n\n') + '\n';

export function armar(destino = DIST) {
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(destino, { recursive: true });
  const archivos = [];
  for (const raiz of [SITIO, EXTRA]) {
    for (const f of archivosPublicos(raiz)) {
      cpSync(join(raiz, f), join(destino, f));
      archivos.push(f);
    }
  }
  writeFileSync(join(destino, '_redirects'), redirecciones(archivos));
  writeFileSync(join(destino, '_headers'), cabeceras());
  // Le permite a deploy.yml comprobar que lo publicado es este commit.
  if (process.env.GITHUB_SHA) writeFileSync(join(destino, 'version.txt'), process.env.GITHUB_SHA);
  return archivos;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`dist/ listo: ${armar().length} archivos`);
}
