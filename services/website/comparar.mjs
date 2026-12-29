// Compara todas las páginas, archivos y redirecciones entre dos direcciones del sitio.
//   node services/website/comparar.mjs http://localhost:8792 http://localhost:8790
// No apuntarlo a Neolo: son más de 500 pedidos seguidos y su firewall bloquea la IP. Para el
// original, servir el respaldo de cPanel con un Apache local (ver README.md).
import { createHash } from 'node:crypto';
import { archivosPublicos, EXTRA, SITIO } from './build.mjs';

const [original, nuevo] = process.argv.slice(2).map((u) => u.replace(/\/$/, ''));
if (!nuevo) throw new Error('Uso: node comparar.mjs <original> <nuevo>');

const archivos = [...archivosPublicos(SITIO), ...archivosPublicos(EXTRA)];
const rutas = archivos.flatMap((f) => {
  if (!f.endsWith('index.html')) return [`/${f}`];
  const carpeta = `/${f.slice(0, -'index.html'.length)}`;
  return [carpeta, `${carpeta}index.html`, ...(carpeta === '/' ? [] : [carpeta.slice(0, -1), `${carpeta.slice(0, -1)}?utm_source=x`])];
});
rutas.push('/resenas', '/resenas/', '/no-existe', '/no-existe/', '/nosotros/no-existe', '/enviar.php', '/email-template.php', '/.htaccess', '/docs/', '/tools/');

const rutaDe = (u) => u.pathname + u.search;

async function pedir(base, ruta) {
  const r = await fetch(base + ruta, { redirect: 'manual', headers: { 'X-Forwarded-Proto': 'https' } });
  const cuerpo = Buffer.from(await r.arrayBuffer());
  const redirige = r.status >= 300 && r.status < 400;
  return {
    estado: r.status,
    destino: redirige ? rutaDe(new URL(r.headers.get('location'), base)) : '',
    tipo: redirige ? '' : (r.headers.get('content-type') ?? '').split(';')[0],
    cache: redirige ? '' : r.headers.get('cache-control') ?? '',
    contenido: redirige ? '' : createHash('sha256').update(cuerpo).digest('hex').slice(0, 12),
  };
}

const diferencias = {};
const cola = [...rutas];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let ruta; (ruta = cola.shift());) {
    const [a, b] = await Promise.all([pedir(original, ruta), pedir(nuevo, ruta)]);
    for (const k of Object.keys(a)) {
      if (a[k] !== b[k]) (diferencias[`${k}: ${k === 'contenido' ? 'distinto' : `"${a[k]}" → "${b[k]}"`}`] ??= []).push(ruta);
    }
  }
}));

console.log(`${rutas.length} direcciones comparadas`);
for (const [que, donde] of Object.entries(diferencias)) console.log(`${que}\n    ${donde.length}: ${donde.slice(0, 8).join(' ')}`);
