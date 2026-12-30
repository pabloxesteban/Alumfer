// Formulario de contacto. Reemplaza a apps/website/enviar.php: mismos campos,
// validaciones y respuestas. Los correos salen por Resend.
import { Buffer } from 'node:buffer';
import * as correo from './correos.mjs';
import { enBuenosAires, esc, esEmail, nl2br, recortar } from './texto.mjs';

const AVISO_A = 'alumfercarpinteria@gmail.com';
const REMITENTE = 'Alumfer <info@alumfer.com.ar>';
const TIPO_PLANO = 'Plano desde el sitio web';
const MAX_PLANO = 8 * 1024 * 1024;
const MAX_CUERPO = MAX_PLANO + 1024 * 1024;
const MAX_TEXTO = 50_000; // de sobra para la consulta con el link del plano

const HORA = 3600 * 1000;
const DIA = 24 * HORA;
// Resend gratis permite 100 correos por día: con 20 confirmaciones y 20 copias a info@
// quedan 60 avisos al Gmail del taller.
const PLANOS_POR_IP = [6, HORA];
const CONSULTAS_POR_IP = [10, DIA];
const CONFIRMACIONES_POR_EMAIL = [3, DIA];
const CONFIRMACIONES_TOTALES = [20, DIA];
const COPIAS_TOTALES = [20, DIA];
const ESPERA_COPIA = 8000;

function responder(success, message = '') {
  return Response.json({ success, message }, {
    status: success ? 200 : 422,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache, must-revalidate' },
  });
}

/** Sin datos personales: solo sirve para encontrar la falla en el panel de Cloudflare. */
const registrar = (evento, datos) => console.error(JSON.stringify({ evento, ...datos }));

const SIN_COPIA = 'Recibimos tu plano. La copia por email puede no llegarte: si te falta, pedínosla por WhatsApp.';
const NO_SE_PUDO = 'No se pudo enviar la consulta. Por favor escribinos por WhatsApp.';

export function falla(e) {
  registrar('formulario_fallo', { error: e.name });
  return responder(false, NO_SE_PUDO);
}

export async function recibirConsulta(request, env, ctx) {
  if (request.method !== 'POST') return responder(false, 'Método no permitido.');

  const form = await leerFormulario(request);
  if (!form) return responder(false, 'El plano no se pudo adjuntar.');
  const campo = (nombre) => {
    const valor = form.get(nombre);
    const texto = typeof valor === 'string' ? recortar(valor) : '';
    return texto.length > MAX_TEXTO ? `${texto.slice(0, MAX_TEXTO)}\n[Texto recortado por ser muy largo]` : texto;
  };

  const trampa = form.get('botcheck');
  if (trampa && trampa !== '0') return responder(true); // bot: simulamos éxito sin enviar

  const datos = {
    nombre: campo('Nombre'),
    telefono: campo('Teléfono'),
    email: campo('Email'),
    tipo: campo('Tipo') || 'Otros', // el formulario de la home no lo manda
    localidad: campo('Localidad'),
    consulta: campo('Consulta'),
    ts: Date.now(),
  };
  if (!datos.nombre || !datos.telefono || !datos.email || !datos.consulta) return responder(false, 'Faltan datos obligatorios.');
  if (!esEmail(datos.email)) return responder(false, 'El email no es válido.');

  const ip = claveIp(request.headers.get('CF-Connecting-IP') ?? '');
  const archivo = datos.tipo === TIPO_PLANO ? form.get('Plano') : null;
  let plano = null;
  if (archivo instanceof File && archivo.name !== '') {
    if (archivo.size === 0 || archivo.size > MAX_PLANO) return responder(false, 'El plano no se pudo adjuntar.');
    const bytes = Buffer.from(await archivo.arrayBuffer());
    if (bytes.toString('latin1', 0, 5) !== '%PDF-') return responder(false, 'El archivo del plano no es válido.');
    if (!(await permitido(env, `plano:${ip}`, PLANOS_POR_IP))) {
      return responder(false, 'Recibimos varios planos seguidos. Esperá un rato o escribinos por WhatsApp.');
    }
    plano = bytes.toString('base64');
  }
  if (!(await permitido(env, `consulta:${ip}`, CONSULTAS_POR_IP))) {
    return responder(false, 'Recibimos varias consultas seguidas. Esperá un rato o escribinos por WhatsApp.');
  }

  const f = enBuenosAires(datos.ts);
  datos.numero = `${f.anio.slice(2)}${f.mes}${f.dia}-${f.hh}${f.mm}`;
  const adjunto = plano && { filename: `plano-alumfer-${f.anio}-${f.mes}-${f.dia}.pdf`, content: plano };

  // El aviso al taller define el resultado.
  const copia = env.COPIA_A && await permitido(env, 'copias', COPIAS_TOTALES) ? env.COPIA_A : '';
  if (!(await enviarAviso(env, avisoAlTaller(datos, copia), adjunto, datos.numero))) {
    return responder(false, NO_SE_PUDO);
  }
  const confirmar = async () => {
    if (await hayCupoParaConfirmar(env, datos.email)) {
      return await enviar(env, confirmacionAlCliente(datos, Boolean(adjunto)), adjunto, datos.numero, 'confirmacion') === 200;
    }
    registrar('confirmacion_omitida', { numero: datos.numero });
    return false;
  };
  const confirmacion = confirmar();
  ctx.waitUntil(confirmacion);
  if (!adjunto) return responder(true);
  // El diseñador le promete la copia al cliente: se espera un poco para avisarle si no salió.
  const vencida = new Promise((listo) => setTimeout(listo, ESPERA_COPIA, false));
  return responder(true, await Promise.race([confirmacion, vencida]) ? '' : SIN_COPIA);
}

/** Devuelve null si el cuerpo supera el máximo, aunque el pedido no declare su tamaño. */
async function leerFormulario(request) {
  let total = 0;
  const contador = new TransformStream({
    transform(parte, control) {
      total += parte.byteLength;
      if (total > MAX_CUERPO) control.error(new Error('cuerpo demasiado grande'));
      else control.enqueue(parte);
    },
  });
  try {
    const cuerpo = request.body?.pipeThrough(contador);
    return await new Response(cuerpo, { headers: { 'Content-Type': request.headers.get('Content-Type') ?? '' } }).formData();
  } catch {
    return total > MAX_CUERPO ? null : new FormData();
  }
}

/** Con IPv6 una conexión puede recibir hasta un bloque /56: se cuenta el bloque, no la dirección. */
export function claveIp(ip) {
  if (!ip.includes(':')) return ip;
  const [inicio, fin] = ip.toLowerCase().split('::');
  const a = inicio ? inicio.split(':') : [];
  const b = fin ? fin.split(':') : [];
  const grupos = fin === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return [...grupos.slice(0, 3), (grupos[3] ?? '').padStart(4, '0').slice(0, 2)].map((g) => g.replace(/^0+(?=.)/, '')).join(':');
}

/** Si el contador falla, deja pasar: es peor perder una consulta. */
async function permitido(env, clave, [maximo, ventana]) {
  try {
    return await env.LIMITE.get(env.LIMITE.idFromName(clave)).permitir(maximo, ventana);
  } catch {
    registrar('limite_no_disponible', {});
    return true;
  }
}

/** Resend rechaza los asuntos con saltos de línea. */
const asunto = (s) => s.replace(/[\x00-\x1f\x7f]+/g, ' ').slice(0, 250);

const primerNombre = (nombre) => nombre.split(' ').find(Boolean);

function whatsappDe(telefono) {
  let d = telefono.replace(/\D+/g, '');
  if (d === '') return correo.WA_LINK;
  d = d.replace(/^0/, '').replace(/^(\d{2,4})15/, '$1'); // saca el 0 inicial y el 15 de celular
  return `https://wa.me/${d.startsWith('54') ? d : `549${d}`}`;
}

export function avisoAlTaller(d, copia) {
  const f = enBuenosAires(d.ts);
  const whatsapp = whatsappDe(d.telefono);
  const link = (href, color, texto, extra = '') => `<a href="${esc(href)}"${extra} style="color:${color};">${esc(texto)}</a>`;
  const filas = [
    ['Nombre', esc(d.nombre)],
    ['Teléfono', `${link(`tel:+${d.telefono.replace(/\D+/g, '')}`, correo.BLUE, d.telefono)} &nbsp;·&nbsp; ${link(whatsapp, correo.WA, 'WhatsApp', ' target="_blank"')}`],
    ['Email', link(`mailto:${d.email}`, correo.BLUE, d.email)],
    ['Tipo de trabajo', esc(d.tipo)],
  ];
  if (d.localidad) filas.push(['Localidad de la obra', esc(d.localidad)]);

  const contenido = correo.eyebrow(`Nueva consulta web · N° ${d.numero}`)
    + correo.h1(`Consulta de ${d.nombre}`)
    + correo.p(`Recibida el <strong style="color:${correo.HEADING};">${f.dia}/${f.mes}/${f.anio} · ${f.hh}:${f.mm} hs</strong> desde alumfer.com.ar.`)
    + correo.spacer(6)
    + `<div class="alf-data">${correo.dataTable(filas)}</div>`
    + correo.spacer(22)
    + correo.sectionTitle('Detalle de la consulta')
    + `<div class="alf-quote">${correo.quoteBox(nl2br(esc(d.consulta)))}</div>`
    + correo.spacer(26)
    + correo.button('Responder por WhatsApp', whatsapp, 'whatsapp')
    + correo.button('Responder por email', `mailto:${d.email}`, 'ghost');

  return {
    from: REMITENTE,
    to: [AVISO_A],
    ...(copia ? { bcc: [copia] } : {}),
    reply_to: d.email,
    subject: asunto(`[${d.tipo}] ${d.nombre}${d.localidad ? ` · ${d.localidad}` : ''} — alumfer.com.ar`),
    html: correo.shell(`Nueva consulta de ${d.nombre} — ${d.tipo}`, contenido, d.ts),
  };
}

export function confirmacionAlCliente(d, conPlano) {
  return {
    from: REMITENTE,
    to: [d.email],
    reply_to: `Alumfer <${AVISO_A}>`,
    subject: asunto(`${primerNombre(d.nombre)}, ${conPlano ? 'acá está tu plano' : 'recibimos tu consulta'} (N° ${d.numero})`),
    html: conPlano ? htmlDelPlano(d) : correo.cliente(d),
  };
}

function htmlDelPlano(d) {
  const resumen = [['N° de consulta', esc(d.numero)]];
  if (d.localidad) resumen.push(['Localidad', esc(d.localidad)]);
  const contenido = correo.eyebrow(`Tu plano de Alumfer · N° ${d.numero}`)
    + correo.h1(`¡Acá está tu plano, ${d.nombre}!`)
    + correo.p('Te adjuntamos el PDF con tu plano técnico (cotas y planilla) y la vista ilustrativa en color. '
      + `Ya lo tenemos para preparar tu presupuesto: te respondemos <strong style="color:${correo.HEADING};">en menos de 24 horas</strong>.`)
    + correo.p('Las medidas son las que cargaste vos: en la visita las verificamos sin cargo.', `font-size:13px;color:${correo.CONCRETE};`)
    + correo.spacer(6)
    + `<div class="alf-data">${correo.dataTable(resumen)}</div>`
    + correo.spacer(10)
    + `<div class="alf-quote">${correo.quoteBox(nl2br(esc(d.consulta)))}</div>`
    + correo.spacer(20)
    + correo.p(`<strong style="color:${correo.HEADING};">Alumfer</strong> — fabricantes de aberturas de aluminio a medida en Adrogué.`, `font-size:13px;color:${correo.CONCRETE};margin-bottom:0;`);
  return correo.shell('Tu plano en PDF — te respondemos en menos de 24 hs', contenido, d.ts);
}

async function enviarAviso(env, mensaje, adjunto, numero) {
  const estado = await enviar(env, mensaje, adjunto, numero, 'aviso');
  if (estado === 200) return true;
  // Un email que Resend no acepta como respuesta no puede hacer perder la consulta.
  if (estado === 400 || estado === 422) {
    const { reply_to, ...sinRespuesta } = mensaje;
    return (await enviar(env, sinRespuesta, adjunto, numero, 'aviso_sin_respuesta')) === 200;
  }
  return false;
}

const hayCupoParaConfirmar = async (env, email) =>
  await permitido(env, `email:${email.toLowerCase()}`, CONFIRMACIONES_POR_EMAIL)
  && await permitido(env, 'confirmaciones', CONFIRMACIONES_TOTALES);

/** Manda un correo y devuelve el estado HTTP (0 si no hubo respuesta). Reintenta las fallas pasajeras. */
async function enviar(env, mensaje, adjunto, numero, evento) {
  // El PDF ya está en base64: se pega en el JSON sin volver a recorrerlo.
  let body = JSON.stringify(mensaje);
  if (adjunto) body = `${body.slice(0, -1)},"attachments":[{"filename":"${adjunto.filename}","content":"${adjunto.content}"}]}`;
  const pedido = {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'alumfer-web',
      'Idempotency-Key': crypto.randomUUID(), // el reintento no duplica el correo
    },
    body,
  };
  let estado = 0;
  let error = '';
  for (let intento = 0; intento < 3; intento++) {
    if (intento) await new Promise((listo) => setTimeout(listo, intento * 1000));
    try {
      const r = await fetch(env.RESEND_URL ?? 'https://api.resend.com/emails', { ...pedido, signal: AbortSignal.timeout(15000) });
      estado = r.ok ? 200 : r.status;
      error = r.ok ? '' : (await r.json().catch(() => ({}))).name ?? '';
    } catch (e) {
      estado = 0;
      error = e.name;
    }
    // 409: el intento anterior sigue en curso en Resend.
    if (estado !== 0 && estado !== 409 && estado !== 429 && estado < 500) break;
  }
  if (estado !== 200) registrar(`${evento}_fallo`, { numero, estado, error });
  return estado;
}
