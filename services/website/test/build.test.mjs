import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { archivosPublicos, armar, EXTRA, redirecciones, SITIO } from '../build.mjs';

const destino = mkdtempSync(join(tmpdir(), 'alumfer-'));
after(() => rmSync(destino, { recursive: true, force: true }));
const archivos = armar(destino);
const enGit = execFileSync('git', ['ls-files', '-z'], { cwd: SITIO, encoding: 'utf8' }).split('\0').filter(Boolean);

test('publica todo lo de apps/website/ menos lo privado', () => {
  const fuera = enGit.filter((f) => !archivos.includes(f));
  assert.deepEqual(fuera.filter((f) => !/^(docs|tools)\//.test(f)).sort(), [
    '.htaccess', 'email-template.php', 'enviar.php', 'preview-email-admin.html',
    'preview-email-cliente.html', 'preview-hero.html', 'preview-vidrios.html',
  ]);
});

test('no publica archivos sueltos que no están en git', () => {
  const suelto = join(EXTRA, 'suelto.txt');
  writeFileSync(suelto, 'x');
  try {
    assert.ok(!archivosPublicos(EXTRA).includes('suelto.txt'));
  } finally {
    rmSync(suelto);
  }
});

test('los archivos salen sin cambios', () => {
  for (const f of archivosPublicos(SITIO)) assert.ok(readFileSync(join(SITIO, f)).equals(readFileSync(join(destino, f))), f);
});

test('conserva la verificación de Search Console', () => {
  assert.ok(archivos.includes('google19e5376b9511e58e.html'));
});

test('las direcciones quedan como en Apache', () => {
  const reglas = redirecciones(['index.html', 'gracias.html', 'guias/index.html', 'guias/dvh/index.html']).split('\n');
  for (const r of [
    '/index.html / 301', '/gracias.html /gracias 200',
    '/guias /guias/ 301', '/guias/index.html /guias/ 301', '/guias/dvh /guias/dvh/ 301',
    '/resenas /resena/ 301',
  ]) assert.ok(reglas.includes(r), r);
});
