import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { SITIO } from '../build.mjs';
import { avisoAlTaller } from '../src/consulta.mjs';
import { cliente } from '../src/correos.mjs';
import { enBuenosAires, esc, esEmail, nl2br, recortar } from '../src/texto.mjs';

test('la confirmación es igual a la que armó el PHP', () => {
  // La muestra es anterior al último cambio del link de Google en email-template.php.
  const php = readFileSync(join(SITIO, 'preview-email-cliente.html'), 'utf8')
    .replace('https://www.google.com/maps?cid=16060343783917623943', 'https://www.google.com/search?q=Alumfer+carpinter%C3%ADa+aluminio+Adrog%C3%BCe');
  const js = cliente({
    nombre: 'María González',
    tipo: 'Ventanas',
    localidad: 'Banfield',
    consulta: 'Hola, quiero presupuestar 3 ventanas corredizas de 1,50 x 1,20 para una obra nueva en Banfield.\nLínea Módena, vidrio DVH. Gracias!',
    numero: '261002-1435',
    ts: Date.UTC(2026, 9, 2, 17, 35),
  });
  assert.equal(js.trimEnd(), php.trimEnd());
});

test('el aviso al taller es igual al que armó el PHP', () => {
  const php = readFileSync(join(SITIO, 'preview-email-admin.html'), 'utf8');
  const { html } = avisoAlTaller({
    nombre: 'María González',
    telefono: '11 4567-8900',
    email: 'maria@gmail.com',
    tipo: 'Ventanas',
    localidad: 'Banfield',
    consulta: 'Hola, quiero presupuestar 3 ventanas corredizas de 1,50 x 1,20 para una obra nueva en Banfield.\nLínea Módena, vidrio DVH. Gracias!',
    numero: '261002-2036',
    ts: Date.UTC(2026, 9, 2, 23, 36),
  });
  assert.equal(html.trimEnd(), php.trimEnd());
});

test('las funciones de texto se comportan como las de PHP', () => {
  assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#039;&amp;');
  assert.equal(nl2br('a\r\nb\nc'), 'a<br />\r\nb<br />\nc');
  assert.equal(recortar(' \t a\u00a0\n'), 'a\u00a0');
  assert.equal(recortar(' \n '), '');
});

test('recortar no se cuelga con miles de espacios', () => {
  const s = `a${' '.repeat(1_000_000)}b`;
  const inicio = performance.now();
  assert.equal(recortar(s), s);
  assert.ok(performance.now() - inicio < 100);
});

test('la fecha es la de Buenos Aires', () => {
  assert.deepEqual(enBuenosAires(Date.UTC(2027, 0, 1, 2, 5)), { anio: '2026', mes: '12', dia: '31', hh: '23', mm: '05' });
});

test('valida emails', () => {
  for (const ok of ['a@b.com', 'ana.perez+obra@correo.com.ar', "o'neil@x-y.org"]) assert.ok(esEmail(ok), ok);
  for (const no of ['a', 'a@b', 'a@@b.com', '.a@b.com', 'a..b@c.com', 'a@-b.com', 'a@b.com\nBcc: x@y.com', 'a b@c.com', 'añ@b.com']) assert.ok(!esEmail(no), no);
});
