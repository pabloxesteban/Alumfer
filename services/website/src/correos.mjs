// Plantillas de los correos del formulario. Es la versión en JavaScript de
// apps/website/email-template.php: mismos textos, colores y HTML.
import { esc, nl2br, recortar, enBuenosAires, ESPACIOS } from './texto.mjs';

const SITE = 'https://alumfer.com.ar';
const WA_NUMBER = '5491163368643';
export const WA_LINK = 'https://wa.me/5491163368643?text=Hola%2C%20quiero%20pedir%20un%20presupuesto';
const EMAIL = 'alumfercarpinteria@gmail.com';
const IG = 'https://www.instagram.com/alumfercarpinteria/';

export const CONCRETE = '#B0A99A';
const CONC_LIGHT = '#E8E4DC';
const CONC_FAINT = '#F5F4F1';
export const BLUE = '#1B6CC8';
const TEXT = '#5A5A55';
export const HEADING = '#1A1C1E';
export const WA = '#128C7E';
const FONT = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_HEAD = "'Montserrat', 'Helvetica Neue', Helvetica, Arial, sans-serif";

export const eyebrow = (texto) =>
  `<p style="margin:0 0 10px;font-family:${FONT};font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${BLUE};">${esc(texto)}</p>`;

export const h1 = (texto) =>
  `<h1 style="margin:0 0 16px;font-family:${FONT};font-size:26px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:${HEADING};">${esc(texto)}</h1>`;

/** Párrafo: recibe HTML ya seguro. */
export const p = (html, extra = '') =>
  `<p style="margin:0 0 18px;font-family:${FONT};font-size:15px;line-height:1.7;color:${TEXT};${extra}">${html}</p>`;

export const sectionTitle = (texto) =>
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 14px;"><tr>'
  + `<td width="3" style="background:${BLUE};width:3px;font-size:0;line-height:0;">&nbsp;</td>`
  + `<td style="padding-left:12px;font-family:${FONT};font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${HEADING};">`
  + `${esc(texto)}</td></tr></table>`;

export function button(texto, url, variante) {
  const [bg, fg, bd] = variante === 'whatsapp' ? [WA, '#ffffff', WA] : ['#ffffff', HEADING, '#D8D5CD'];
  return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 6px 10px 0;display:inline-block;vertical-align:top;"><tr>'
    + `<td align="center" bgcolor="${bg}" style="border-radius:8px;border:1px solid ${bd};">`
    + `<a href="${esc(url)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:${FONT};`
    + `font-size:14px;font-weight:600;line-height:1;color:${fg};text-decoration:none;border-radius:8px;">`
    + `${esc(texto)}</a></td></tr></table>`;
}

/** Filas [etiqueta, valor]; el valor es HTML ya seguro. */
export function dataTable(filas) {
  const cuerpo = filas.map(([etiqueta, valor], i) => {
    const bg = i % 2 === 0 ? '#FBFAF8' : '#ffffff';
    const borde = i < filas.length - 1 ? `border-bottom:1px solid ${CONC_LIGHT};` : '';
    return `<tr><td style="background:${bg};padding:13px 18px;${borde}">`
      + `<p style="margin:0 0 3px;font-family:${FONT};font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${CONCRETE};">${esc(etiqueta)}</p>`
      + `<div style="font-family:${FONT};font-size:15px;line-height:1.55;color:${HEADING};">${valor}</div></td></tr>`;
  }).join('');
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
    + `style="border:1px solid ${CONC_LIGHT};border-radius:12px;overflow:hidden;">${cuerpo}</table>`;
}

export const quoteBox = (html) =>
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
  + `style="background:${CONC_FAINT};border-left:3px solid ${BLUE};border-radius:8px;">`
  + `<tr><td style="padding:16px 20px;font-family:${FONT};font-size:15px;line-height:1.7;color:${TEXT};">${html}</td></tr></table>`;

export const spacer = (alto) =>
  `<div style="line-height:${alto}px;height:${alto}px;font-size:0;">&nbsp;</div>`;

/** Encabezado, cuerpo y pie comunes. */
export function shell(preheader, content, ts) {
  const year = enBuenosAires(ts).anio;
  const font = FONT;
  const pre = esc(preheader);
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "https://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html lang="es" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>Alumfer</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
  <style>
    html,body{margin:0!important;padding:0!important;width:100%!important;}
    *{-ms-text-size-adjust:100%;-webkit-text-size-adjust:100%;}
    table,td{mso-table-lspace:0pt;mso-table-rspace:0pt;border-collapse:collapse;}
    img{-ms-interpolation-mode:bicubic;border:0;outline:none;text-decoration:none;}
    a{text-decoration:none;}
    @media only screen and (max-width:620px){
      .alf-container{width:100%!important;}
      .alf-pad{padding-left:24px!important;padding-right:24px!important;}
      .alf-h1{font-size:23px!important;}
      .alf-stack{display:block!important;width:100%!important;}
    }
    @media (prefers-color-scheme: dark){
      .alf-bg{background:#15171a!important;}
      .alf-card{background:#1f2326!important;}
      .alf-card h1,.alf-card h2{color:#ffffff!important;}
      .alf-card p,.alf-card div,.alf-card td{color:#cfcdc7!important;}
      .alf-quote{background:#26292d!important;}
      .alf-data td{background:#1f2326!important;}
      .alf-muted{color:#8a8a85!important;}
    }
  </style>
</head>
<body class="alf-bg" style="margin:0;padding:0;background:#F5F4F1;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F5F4F1;opacity:0;">${pre}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="alf-bg" style="background:#F5F4F1;">
    <tr><td align="center" style="padding:28px 12px;">

      <!-- Contenedor 600px -->
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="alf-container" style="width:600px;max-width:600px;">

        <!-- ░░ HEADER ░░ -->
        <tr>
          <td bgcolor="#1A1C1E" style="background:#1A1C1E;border-radius:16px 16px 0 0;padding:26px 36px;" class="alf-pad">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
              <td style="vertical-align:middle;">
                <img src="https://alumfer.com.ar/email/alumfer-logo-blanco.png" width="216" height="39" alt="ALUMFER" style="display:block;width:216px;height:39px;border:0;outline:none;font-family:${font};font-size:16px;font-weight:700;letter-spacing:0.16em;color:#ffffff;">
              </td>
              <td align="right" style="vertical-align:middle;font-family:${font};font-size:11px;font-weight:500;letter-spacing:0.06em;text-transform:uppercase;color:rgba(255,255,255,0.55);">
                Aberturas a medida
              </td>
            </tr></table>
          </td>
        </tr>

        <!-- ░░ BANDA AZUL DE IDENTIDAD ░░ -->
        <tr><td style="background:#1B6CC8;height:4px;line-height:4px;font-size:0;">&nbsp;</td></tr>

        <!-- ░░ CUERPO ░░ -->
        <tr>
          <td class="alf-card alf-pad" style="background:#ffffff;padding:38px 36px 32px;">
            ${content}
          </td>
        </tr>

        <!-- ░░ FOOTER ░░ -->
        <tr>
          <td class="alf-pad" style="background:#1A1C1E;border-radius:0 0 16px 16px;padding:30px 36px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr><td style="padding-bottom:16px;">
                <div style="font-family:${font};font-size:16px;font-weight:700;letter-spacing:0.16em;color:#ffffff;">ALUMFER</div>
                <div style="font-family:${font};font-size:12px;line-height:1.7;color:rgba(255,255,255,0.55);padding-top:8px;">
                  Fabricantes de aberturas de aluminio a medida en Adrogué, Buenos Aires.
                </div>
              </td></tr>
              <tr><td style="border-top:1px solid rgba(255,255,255,0.10);padding-top:16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
                  <td class="alf-stack" style="vertical-align:top;font-family:${font};font-size:12px;line-height:1.9;color:rgba(255,255,255,0.65);">
                    <a href="https://wa.me/5491163368643" target="_blank" style="color:#4A9DE8;">WhatsApp · (011) 6336-8643</a><br>
                    <a href="mailto:alumfercarpinteria@gmail.com" style="color:rgba(255,255,255,0.65);">alumfercarpinteria@gmail.com</a><br>
                    <span class="alf-muted" style="color:rgba(255,255,255,0.45);">Av. San Martín 734, Adrogué</span>
                  </td>
                  <td class="alf-stack" align="right" style="vertical-align:top;font-family:${font};font-size:12px;line-height:1.9;">
                    <a href="https://alumfer.com.ar" target="_blank" style="color:#4A9DE8;">alumfer.com.ar</a><br>
                    <a href="https://www.instagram.com/alumfercarpinteria/" target="_blank" style="color:rgba(255,255,255,0.65);">Instagram</a> &nbsp;·&nbsp;
                    <a href="https://www.facebook.com/alumfercarpinteria/" target="_blank" style="color:rgba(255,255,255,0.65);">Facebook</a>
                  </td>
                </tr></table>
              </td></tr>
              <tr><td style="padding-top:18px;font-family:${font};font-size:11px;line-height:1.6;color:rgba(255,255,255,0.35);">
                © ${year} Alumfer. Todos los derechos reservados.<br>
                Recibiste este correo porque te contactaste con Alumfer a través de alumfer.com.ar.
              </td></tr>
            </table>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Cómo se nombra el trabajo en el texto de la confirmación. */
const SUJETOS = {
  ventanas: 'tus ventanas',
  puertas: 'tus puertas',
  mosquiteros: 'tus mosquiteros',
  policarbonato: 'tu techo de policarbonato',
};

const PASOS = [
  ['paso-hecho',       'Hoy',                        'green', 'Recibimos tu consulta',        'Llegó bien a nuestro equipo.'],
  ['paso-presupuesto', 'En menos de 24 hs hábiles',  'blue',  'Te pasamos el presupuesto',    'Por teléfono o por email. Sin cargo.'],
  ['paso-medicion',    'Sin cargo',                  'muted', 'Visita técnica y medición',    'Vamos a tu obra y medimos exacto.'],
  ['paso-fabricacion', '1 a 3 semanas',              'muted', 'Fabricación en nuestro taller', 'A tu medida, sin intermediarios.'],
  ['paso-colocacion',  'Instalación en seco',        'muted', 'Colocación',                   'Sin romper paredes ni revoques.'],
];

/** Confirmación al cliente. Todos los datos llegan crudos. */
export function cliente(d) {
  const h = esc;
  const nombre = h(recortar(d.nombre).split(ESPACIOS)[0]);
  const tipoRaw = recortar(d.tipo);
  const tipoClave = tipoRaw.toLowerCase();
  const tipo = tipoRaw === '' || tipoClave === 'otros' ? 'A definir' : h(tipoRaw);
  const sujeto = Object.hasOwn(SUJETOS, tipoClave) ? SUJETOS[tipoClave] : 'tu proyecto';
  const localidad = recortar(d.localidad) !== '' ? h(d.localidad) : 'A confirmar';
  const mensaje = nl2br(h(d.consulta));
  const numero = h(d.numero);
  const year = enBuenosAires(d.ts).anio;

  const mailto = h(`mailto:${EMAIL}?subject=${encodeURIComponent(`Consulta N° ${d.numero} — fotos y medidas`)}`);
  const wa = h(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(`Hola, les escribo por la consulta N° ${d.numero}.`)}`);
  const google = h('https://www.google.com/search?q=Alumfer+carpinter%C3%ADa+aluminio+Adrog%C3%BCe');

  const site = SITE;
  const img = `${SITE}/email/`;
  const fh = FONT_HEAD;
  const fb = FONT;
  const pre = h('Te contamos cómo sigue, paso a paso, hasta la colocación.');

  const ink = '#16202B';
  const text = '#4B5563';
  const muted = '#6B7A8C';
  const outer = '#EAF0F7';
  const tint = '#F3F7FC';
  const blue = BLUE;
  const navy = '#0E4A94';
  const colores = { green: '#178C44', blue, muted };

  // Cada paso tiene un tramo de línea de alto fijo para que llegue al ícono siguiente.
  const tramo = 37;
  const timeline = PASOS.map(([nodo, cuando, color, titulo, detalle], i) => {
    const ultimo = i === PASOS.length - 1;
    const linea = i === 0 ? 'border-left:2px solid #1EA952;' : 'border-left:2px dashed #BCD3EC;';
    return '<tr>'
      + '<td width="48" valign="top" style="width:48px;">'
      + `<img src="${img}${nodo}.png" width="48" height="48" alt="" style="display:block;width:48px;height:48px;border:0;">`
      + (ultimo ? ''
        : '<table role="presentation" width="48" cellpadding="0" cellspacing="0" border="0"><tr>'
          + `<td width="23" style="width:23px;height:${tramo}px;font-size:0;line-height:0;">&nbsp;</td>`
          + `<td class="${i === 0 ? '' : 'alf-tl'}" width="25" style="width:25px;height:${tramo}px;${linea}font-size:0;line-height:0;">&nbsp;</td>`
          + '</tr></table>')
      + '</td>'
      + `<td valign="top" style="padding:3px 0 ${ultimo ? 0 : 22}px 14px;">`
      + `<div style="font-family:${fb};font-size:11px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;line-height:14px;color:${colores[color]};" class="${color === 'muted' ? 'alf-label' : ''}">${cuando}</div>`
      + `<div class="alf-ink" style="font-family:${fh};font-size:16px;font-weight:700;line-height:22px;color:${ink};padding-top:3px;">${titulo}</div>`
      + `<div class="alf-txt" style="font-family:${fb};font-size:14px;line-height:20px;color:${text};padding-top:1px;">${detalle}</div>`
      + '</td></tr>';
  }).join('');

  const acceso = (href, icono, flecha, titulo, sub, bg, bd, cls, blank) =>
    `<a href="${href}"${blank ? ' target="_blank"' : ''} style="display:block;text-decoration:none;">`
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
    + `<td class="${cls}" bgcolor="${bg}" style="background:${bg};border:1px solid ${bd};border-radius:18px;padding:16px;">`
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
    + `<td width="44" valign="middle" style="width:44px;"><img src="${img}${icono}.png" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0;"></td>`
    + '<td valign="middle" style="padding:0 10px 0 14px;">'
    + `<div class="alf-ink" style="font-family:${fh};font-size:15px;font-weight:700;line-height:1.3;color:${ink};">${titulo}</div>`
    + `<div class="alf-txt" style="font-family:${fb};font-size:13px;line-height:1.4;color:${text};padding-top:2px;">${sub}</div>`
    + '</td>'
    + `<td width="20" valign="middle" style="width:20px;"><img src="${img}${flecha}.png" width="20" height="20" alt="" style="display:block;width:20px;height:20px;border:0;"></td>`
    + '</tr></table></td></tr></table></a>';
  const accFotos = acceso(mailto, 'accion-fotos', 'flecha-azul', 'Mandanos fotos o medidas', 'Te abre un email listo para adjuntarlas', '#FFFFFF', '#CFE0F3', 'alf-acc', false);
  const accWa = acceso(wa, 'accion-whatsapp', 'flecha-verde', 'Seguimos por WhatsApp', '(011) 6336-8643', '#F2FBF5', '#C9EBD5', 'alf-acc alf-acc-wa', true);

  const chip = (label, value) =>
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-block;vertical-align:top;margin:0 8px 8px 0;"><tr>'
    + `<td class="alf-chip" bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:999px;padding:7px 14px;white-space:nowrap;font-family:${fb};font-size:13px;line-height:1.2;color:${muted};">`
    + `${label} <strong class="alf-ink" style="color:${ink};font-weight:600;">${value}</strong></td></tr></table>`;

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html lang="es" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no, address=no, email=no, date=no">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>Recibimos tu consulta — Alumfer</title>
  <!--[if !mso]><!-->
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <!--<![endif]-->
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <style>td,div,p,a,h1{font-family:Arial,sans-serif!important;}</style>
  <![endif]-->
  <style>
    html,body{margin:0!important;padding:0!important;width:100%!important;}
    *{-ms-text-size-adjust:100%;-webkit-text-size-adjust:100%;}
    table,td{mso-table-lspace:0pt;mso-table-rspace:0pt;}
    img{-ms-interpolation-mode:bicubic;border:0;outline:none;text-decoration:none;}
    a{text-decoration:none;}
    @media only screen and (max-width:620px){
      .alf-container{width:100%!important;}
      .alf-pad{padding-left:22px!important;padding-right:22px!important;}
      .alf-h1{font-size:30px!important;}
      .alf-deco,.alf-pill{display:none!important;}
    }
    @media (prefers-color-scheme: dark){
      .alf-outer{background:#0F1418!important;}
      .alf-paper{background:#1A2027!important;}
      .alf-acc{background:#232B34!important;border-color:#2F3A46!important;}
      .alf-acc-wa{background:#1D2B23!important;border-color:#264232!important;}
      .alf-review{background:#2A2618!important;}
      .alf-sum{background:#232B34!important;}
      .alf-chip{background:#1A2027!important;}
      .alf-foot{background:#151A20!important;}
      .alf-tl{border-left-color:#3A4A5C!important;}
      .alf-ink{color:#F1F4F8!important;}
      .alf-txt{color:#C3CBD5!important;}
      .alf-label{color:#8F9BAA!important;}
      .alf-link{color:#6FB2F0!important;}
    }
  </style>
</head>
<body class="alf-outer" style="margin:0;padding:0;background:${outer};">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${outer};opacity:0;">${pre}&nbsp;&#8199;&#65279;&#847;&nbsp;&#8199;&#65279;&#847;&nbsp;&#8199;&#65279;&#847;&nbsp;&#8199;&#65279;&#847;&nbsp;&#8199;&#65279;&#847;&nbsp;&#8199;&#65279;&#847;</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="alf-outer" bgcolor="${outer}" style="background:${outer};">
    <tr><td align="center" style="padding:28px 12px 36px;">

      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="alf-container" style="width:600px;max-width:600px;">

        <!-- Hero azul (bgcolor de respaldo para clientes sin degradé) -->
        <tr>
          <td class="alf-pad" bgcolor="${blue}" style="background:${blue};background-image:linear-gradient(135deg,${blue} 0%,${navy} 100%);border-radius:24px 24px 0 0;padding:28px 40px 40px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
              <td valign="middle">
                <a href="${site}" target="_blank" style="text-decoration:none;">
                  <img src="${img}alumfer-logo-blanco.png" width="190" height="34" alt="ALUMFER" style="display:block;width:190px;height:34px;border:0;font-family:${fh};font-size:18px;font-weight:700;letter-spacing:0.18em;color:#FFFFFF;">
                </a>
              </td>
              <td class="alf-pill" align="right" valign="middle">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                  <td style="background:rgba(255,255,255,0.14);border-radius:999px;padding:7px 14px;font-family:${fb};font-size:12px;font-weight:600;line-height:1;color:#FFFFFF;white-space:nowrap;">N°&nbsp;${numero}</td>
                </tr></table>
              </td>
            </tr></table>

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:40px;"><tr>
              <td valign="bottom">
                <h1 class="alf-h1" style="margin:0;font-family:${fh};font-size:36px;line-height:1.12;font-weight:700;letter-spacing:-0.025em;color:#FFFFFF;">${nombre}, recibimos tu&nbsp;consulta.</h1>
                <p style="margin:14px 0 0;font-family:${fb};font-size:17px;line-height:1.55;color:#D6E8F7;">
                  Te contamos cómo sigue, paso a paso, hasta la colocación de ${sujeto}.
                </p>
              </td>
              <td class="alf-deco" width="120" align="right" valign="bottom" style="width:120px;padding-left:12px;">
                <img src="${img}hero-marca.png" width="120" height="84" alt="" style="display:block;width:120px;height:84px;border:0;">
              </td>
            </tr></table>
          </td>
        </tr>

        <!-- Cuerpo -->
        <tr>
          <td class="alf-paper alf-pad" bgcolor="#FFFFFF" style="background:#FFFFFF;padding:36px 40px 36px;">

            <!-- Línea de tiempo -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${timeline}</table>

            <!-- Accesos -->
            <p class="alf-ink" style="margin:40px 0 0;font-family:${fh};font-size:22px;line-height:1.3;font-weight:700;color:${ink};">¿Lo querés más rápido?</p>
            <p class="alf-txt" style="margin:6px 0 16px;font-family:${fb};font-size:15px;line-height:1.6;color:${text};">
              Con fotos del lugar o medidas aproximadas adelantamos el presupuesto.
            </p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr><td style="padding-bottom:10px;">${accFotos}</td></tr>
              <tr><td>${accWa}</td></tr>
            </table>

            <!-- Reseña real de Google -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;"><tr>
              <td class="alf-review" bgcolor="#FFF6DD" style="background:#FFF6DD;border-radius:18px;padding:20px 22px;">
                <div style="font-family:${fb};font-size:15px;line-height:1;color:#F5A800;letter-spacing:2px;">★★★★★</div>
                <p class="alf-ink" style="margin:10px 0 0;font-family:${fh};font-size:18px;line-height:1.4;font-weight:700;color:${ink};">“Precio, tiempo de entrega y calidad, 10&nbsp;puntos.”</p>
                <p class="alf-txt" style="margin:6px 0 0;font-family:${fb};font-size:13px;line-height:1.5;color:${text};">
                  Marcelo V., mosquiteros a medida &nbsp;·&nbsp; <a href="${google}" target="_blank" class="alf-link" style="color:${blue};font-weight:600;text-decoration:none;">4,6 en Google, 31&nbsp;reseñas</a>
                </p>
              </td>
            </tr></table>

            <!-- Resumen de la consulta -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;"><tr>
              <td class="alf-sum" bgcolor="${tint}" style="background:${tint};border-radius:18px;padding:20px 22px 18px;">
                <div class="alf-label" style="font-family:${fb};font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:${muted};padding-bottom:12px;">Tu consulta</div>
                <div>${chip('Trabajo', tipo)}${chip('Obra en', localidad)}</div>
                <div class="alf-txt" style="font-family:${fb};font-size:14px;color:${text};line-height:1.6;padding-top:6px;">${mensaje}</div>
              </td>
            </tr></table>

          </td>
        </tr>

        <!-- Pie -->
        <tr>
          <td class="alf-foot alf-pad" bgcolor="#F6F9FC" style="background:#F6F9FC;border-radius:0 0 24px 24px;padding:22px 40px 24px;">
            <p class="alf-txt" style="margin:0;font-family:${fb};font-size:13px;line-height:1.7;color:${text};">
              <strong class="alf-ink" style="color:${ink};font-weight:600;">Alumfer</strong> · Av. San Martín 734, Adrogué<br>
              <a href="https://wa.me/${WA_NUMBER}" target="_blank" class="alf-txt" style="color:${text};text-decoration:none;">(011) 6336-8643</a> &nbsp;·&nbsp;
              <a href="${site}" target="_blank" class="alf-link" style="color:${blue};font-weight:600;text-decoration:none;">alumfer.com.ar</a> &nbsp;·&nbsp;
              <a href="${esc(IG)}" target="_blank" class="alf-link" style="color:${blue};font-weight:600;text-decoration:none;">Instagram</a>
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:16px 24px 0;font-family:${fb};font-size:11px;line-height:1.6;color:${muted};" class="alf-label">
            Recibiste este email porque dejaste una consulta en alumfer.com.ar. © ${year} Alumfer.
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
