import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { claveIp, recibirConsulta } from '../src/consulta.mjs';

const VALIDA = { Nombre: 'Ana Pérez', 'Teléfono': '011 15 6336-8643', Email: 'ana@correo.com', Localidad: 'Banfield', Consulta: 'Dos <ventanas>\ny una puerta' };
const PLANO = { ...VALIDA, Tipo: 'Plano desde el sitio web' };

let enviados, responderResend, usos, env;
const fetchReal = globalThis.fetch;
const errorReal = console.error;
let registros;

beforeEach(() => {
  enviados = [];
  registros = [];
  usos = new Map();
  responderResend = () => Response.json({ id: 'x' });
  console.error = (linea) => registros.push(linea);
  globalThis.fetch = async (url, pedido) => {
    enviados.push({ url, headers: pedido.headers, ...JSON.parse(pedido.body) });
    return responderResend(enviados.at(-1), enviados.length);
  };
  env = {
    RESEND_API_KEY: 'prueba',
    COPIA_A: 'info@alumfer.com.ar',
    LIMITE: {
      idFromName: (nombre) => nombre,
      get: (clave) => ({
        permitir: async (maximo) => {
          const n = usos.get(clave) ?? 0;
          if (n >= maximo) return false;
          usos.set(clave, n + 1);
          return true;
        },
      }),
    },
  };
});
afterEach(() => { globalThis.fetch = fetchReal; console.error = errorReal; });

async function mandar(campos, { metodo = 'POST', ip = '1.2.3.4' } = {}) {
  const body = new FormData();
  for (const [k, v] of Object.entries(campos)) body.set(k, v);
  const pendientes = [];
  const r = await recibirConsulta(
    new Request('https://alumfer.com.ar/enviar.php', { method: metodo, headers: { 'CF-Connecting-IP': ip }, ...(metodo === 'POST' ? { body } : {}) }),
    env,
    { waitUntil: (p) => pendientes.push(p) },
  );
  await Promise.all(pendientes);
  return { estado: r.status, tipo: r.headers.get('Content-Type'), ...(await r.json()) };
}
const SIN_COPIA = 'Recibimos tu plano. La copia por email puede no llegarte: si te falta, pedínosla por WhatsApp.';
const pdf = (tamano = 100, inicio = '%PDF-') => new File([inicio, new Uint8Array(tamano - inicio.length)], 'plano.pdf', { type: 'application/pdf' });

test('manda el aviso al taller y la confirmación al cliente', async () => {
  assert.deepEqual(await mandar(VALIDA), { estado: 200, tipo: 'application/json; charset=utf-8', success: true, message: '' });
  const [aviso, confirmacion] = enviados;
  assert.equal(enviados.length, 2);
  assert.deepEqual(aviso.to, ['alumfercarpinteria@gmail.com']);
  assert.deepEqual(aviso.bcc, ['info@alumfer.com.ar']);
  assert.equal(aviso.from, 'Alumfer <info@alumfer.com.ar>');
  assert.equal(aviso.reply_to, 'ana@correo.com');
  assert.equal(aviso.subject, '[Otros] Ana Pérez · Banfield — alumfer.com.ar');
  assert.match(aviso.html, /Dos &lt;ventanas&gt;<br \/>\r\ny una puerta/);
  assert.match(aviso.html, /https:\/\/wa\.me\/5491163368643"/);
  assert.deepEqual(confirmacion.to, ['ana@correo.com']);
  assert.equal(confirmacion.bcc, undefined);
  assert.match(confirmacion.subject, /^Ana, recibimos tu consulta \(N° \d{6}-\d{4}\)$/);
});

test('responde igual que el PHP cuando algo falta', async () => {
  const casos = [
    [{}, 'Faltan datos obligatorios.'],
    [{ ...VALIDA, Consulta: '  ' }, 'Faltan datos obligatorios.'],
    [{ ...VALIDA, Email: 'ana' }, 'El email no es válido.'],
    [{ ...PLANO, Plano: pdf(100, 'hola!') }, 'El archivo del plano no es válido.'],
    [{ ...PLANO, Plano: new File([], 'plano.pdf') }, 'El plano no se pudo adjuntar.'],
    [{ ...PLANO, Plano: pdf(8 * 1024 * 1024 + 1) }, 'El plano no se pudo adjuntar.'],
  ];
  for (const [campos, message] of casos) {
    const r = await mandar(campos);
    assert.deepEqual([r.estado, r.success, r.message], [422, false, message]);
  }
  assert.equal((await mandar({}, { metodo: 'GET' })).message, 'Método no permitido.');
  assert.equal(enviados.length, 0);
});

test('a los bots les simula éxito', async () => {
  assert.equal((await mandar({ ...VALIDA, botcheck: 'on' })).success, true);
  assert.equal(enviados.length, 0);
});

test('adjunta el plano en los dos correos', async () => {
  assert.equal((await mandar({ ...PLANO, Plano: pdf(8 * 1024 * 1024) })).success, true);
  assert.equal(enviados.length, 2);
  for (const c of enviados) {
    assert.match(c.attachments[0].filename, /^plano-alumfer-\d{4}-\d\d-\d\d\.pdf$/);
    assert.equal(Buffer.from(c.attachments[0].content, 'base64').length, 8 * 1024 * 1024);
  }
  assert.match(enviados[1].subject, /^Ana, acá está tu plano/);
});

test('solo acepta archivos desde el diseñador', async () => {
  await mandar({ ...VALIDA, Plano: pdf() });
  assert.equal(enviados[0].attachments, undefined);
});

test('acepta 6 planos por hora y 10 consultas por día de la misma IP', async () => {
  for (let i = 0; i < 6; i++) assert.equal((await mandar({ ...PLANO, Email: `p${i}@correo.com`, Plano: pdf() })).success, true);
  assert.match((await mandar({ ...PLANO, Plano: pdf() })).message, /^Recibimos varios planos seguidos/);
  for (let i = 0; i < 4; i++) assert.equal((await mandar(VALIDA)).success, true);
  assert.match((await mandar(VALIDA)).message, /^Recibimos varias consultas seguidas/);
  assert.equal((await mandar(VALIDA, { ip: '5.6.7.8' })).success, true);
});

test('sin cupo para la copia, el plano llega al taller y se le avisa al cliente', async () => {
  usos.set('confirmaciones', 20);
  const r = await mandar({ ...PLANO, Plano: pdf() });
  assert.deepEqual([r.estado, r.success, r.message], [200, true, SIN_COPIA]);
  assert.equal(enviados.length, 1);
  assert.ok(enviados[0].attachments);
  assert.match(registros.join(), /confirmacion_omitida/);
});

test('si falla la copia del plano, se le avisa al cliente', async () => {
  responderResend = (c) => (c.bcc ? Response.json({ id: 'x' }) : Response.json({ name: 'validation_error' }, { status: 422 }));
  const r = await mandar({ ...PLANO, Plano: pdf() });
  assert.deepEqual([r.estado, r.success, r.message], [200, true, SIN_COPIA]);
});

test('no espera a la confirmación, y a la copia del plano solo unos segundos', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  globalThis.fetch = async (_, pedido) => (JSON.parse(pedido.body).bcc ? Response.json({ id: 'x' }) : new Promise(() => {}));
  const pedir = (campos) => {
    const body = new FormData();
    for (const [k, v] of Object.entries(campos)) body.set(k, v);
    return recibirConsulta(new Request('https://x.com/enviar.php', { method: 'POST', body }), env, { waitUntil() {} });
  };
  assert.equal((await (await pedir(VALIDA)).json()).message, '');
  let r;
  pedir({ ...PLANO, Plano: pdf() }).then((x) => { r = x; });
  let segundos = 0;
  for (; !r && segundos < 20; segundos++) {
    await new Promise((listo) => setImmediate(() => setImmediate(listo)));
    t.mock.timers.tick(1000);
  }
  assert.ok(segundos >= 8 && segundos < 20, `respondió a los ${segundos} s`);
  assert.deepEqual(await r.json(), { success: true, message: SIN_COPIA });
});

test('corta un cuerpo enorme aunque no declare el tamaño', async () => {
  let leido = 0;
  const body = new ReadableStream({
    pull(c) {
      leido += 1024 * 1024;
      if (leido > 40 * 1024 * 1024) c.close();
      else c.enqueue(new Uint8Array(1024 * 1024));
    },
  });
  const r = await recibirConsulta(new Request('https://x.com/enviar.php', {
    method: 'POST', body, duplex: 'half', headers: { 'Content-Type': 'multipart/form-data; boundary=x' },
  }), env, {});
  assert.equal((await r.json()).message, 'El plano no se pudo adjuntar.');
  assert.ok(leido < 15 * 1024 * 1024);
});

test('acorta los textos exagerados', async () => {
  await mandar({ ...VALIDA, Consulta: '"'.repeat(1_000_000) });
  assert.ok(enviados[0].html.length < 400_000);
  assert.match(enviados[0].html, /Texto recortado por ser muy largo/);
});

test('espera si Resend todavía procesa el primer intento', async () => {
  responderResend = (_, n) => [Response.error(), Response.json({ name: 'concurrent_idempotent_requests' }, { status: 409 })][n - 1] ?? Response.json({ id: 'x' });
  assert.equal((await mandar(VALIDA)).success, true);
  assert.equal(new Set(enviados.slice(0, 3).map((c) => c.headers['Idempotency-Key'])).size, 1);
});

test('las confirmaciones tienen tope, los avisos siguen', async () => {
  for (let i = 0; i < 4; i++) await mandar(VALIDA);
  assert.equal(enviados.filter((c) => c.to[0] === 'ana@correo.com').length, 3);
  for (let i = 0; i < 25; i++) await mandar({ ...VALIDA, Email: `c${i}@correo.com` }, { ip: `9.9.9.${i}` });
  const avisos = enviados.filter((c) => c.to[0] === 'alumfercarpinteria@gmail.com');
  assert.equal(avisos.length, 29);
  assert.equal(avisos.filter((c) => c.bcc).length, 20);
  assert.equal(enviados.length - avisos.length, 20);
});

test('si el aviso falla, lo dice y no confirma al cliente', async () => {
  responderResend = () => Response.json({ name: 'invalid_api_key' }, { status: 401 });
  const r = await mandar(VALIDA);
  assert.deepEqual([r.estado, r.message], [422, 'No se pudo enviar la consulta. Por favor escribinos por WhatsApp.']);
  assert.equal(enviados.length, 1);
  assert.doesNotMatch(registros.join(), /ana|6336|ventanas/i);
});

test('reintenta una falla pasajera con la misma clave de idempotencia', async () => {
  responderResend = (_, n) => (n === 1 ? new Response('', { status: 500 }) : Response.json({ id: 'x' }));
  assert.equal((await mandar(VALIDA)).success, true);
  assert.equal(enviados[0].headers['Idempotency-Key'], enviados[1].headers['Idempotency-Key']);
});

test('si Resend rechaza el email de respuesta, avisa igual', async () => {
  responderResend = (c) => (c.bcc && c.reply_to ? Response.json({ name: 'validation_error' }, { status: 422 }) : Response.json({ id: 'x' }));
  assert.equal((await mandar(VALIDA)).success, true);
});

test('si falla la confirmación, la consulta igual entra', async () => {
  responderResend = (c) => (c.bcc ? Response.json({ id: 'x' }) : Response.json({ name: 'validation_error' }, { status: 422 }));
  assert.equal((await mandar(VALIDA)).success, true);
});

test('si el contador falla, la consulta igual entra', async () => {
  env.LIMITE.get = () => { throw new Error('caído'); };
  assert.equal((await mandar(VALIDA)).success, true);
});

test('un nombre con saltos de línea no rompe el asunto', async () => {
  await mandar({ ...VALIDA, Nombre: 'Ana\r\nBcc: x@y.com, "S.A."' });
  assert.equal(enviados[0].subject, '[Otros] Ana Bcc: x@y.com, "S.A." · Banfield — alumfer.com.ar');
});

test('agrupa las IPv6 por bloque', () => {
  assert.equal(claveIp('1.2.3.4'), '1.2.3.4');
  assert.equal(claveIp('2800:0810:abcd:12::1'), claveIp('2800:810:abcd:12:9:8:7:6'));
  assert.equal(claveIp('2800:810:abcd:12ff::1'), claveIp('2800:810:abcd:1200::1'));
  assert.notEqual(claveIp('2800:810:abcd:1200::1'), claveIp('2800:810:abcd:1300::1'));
  assert.equal(claveIp('::1'), claveIp('0:0:0:ff::2'));
});
