import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const BASE = 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }';
registerHooks({ resolve: (id, contexto, seguir) => (id === 'cloudflare:workers' ? { url: BASE, shortCircuit: true } : seguir(id, contexto)) });
const { default: worker, Limite } = await import('../src/index.mjs');

function limite() {
  const datos = new Map();
  let alarma;
  const storage = {
    get: async (k) => datos.get(k),
    put: async (k, v) => datos.set(k, v),
    setAlarm: async (t) => { alarma = t; },
    deleteAll: async () => datos.clear(),
  };
  return { limite: new Limite({ storage }), datos, alarma: () => alarma };
}

test('el límite se libera al pasar la ventana y borra lo guardado', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const { limite: l, datos, alarma } = limite();
  assert.deepEqual([await l.permitir(2, 1000), await l.permitir(2, 1000), await l.permitir(2, 1000)], [true, true, false]);
  assert.equal(alarma(), 1_001_000);
  t.mock.timers.setTime(1_001_000);
  assert.equal(await l.permitir(2, 1000), true);
  await l.alarm();
  assert.equal(datos.size, 0);
});

test('solo /enviar.php va al formulario; el resto son archivos', async () => {
  const env = {
    ASSETS: { fetch: async () => new Response('archivo') },
    FORMULARIO: { idFromName: (n) => n, get: () => ({ fetch: async () => new Response('formulario') }) },
  };
  const pedir = async (ruta, method = 'GET') => (await worker.fetch(new Request(`https://x.com${ruta}`, { method }), env)).text();
  assert.equal(await pedir('/enviar.php?a=1', 'POST'), 'formulario');
  assert.match(await pedir('/enviar.php'), /Método no permitido/);
  assert.equal(await pedir('/no-existe'), 'archivo');
});

test('si se cae el formulario, manda a WhatsApp', async (t) => {
  t.mock.method(console, 'error', () => {});
  const env = { FORMULARIO: { idFromName: (n) => n, get: () => ({ fetch: async () => { throw new Error('caído'); } }) } };
  const r = await worker.fetch(new Request('https://x.com/enviar.php', { method: 'POST' }), env);
  assert.equal(r.status, 422);
  assert.equal((await r.json()).message, 'No se pudo enviar la consulta. Por favor escribinos por WhatsApp.');
});
