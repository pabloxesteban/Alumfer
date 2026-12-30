// Funciones de texto que se comportan como sus pares de PHP.

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };

/** Como htmlspecialchars($s, ENT_QUOTES). */
export const esc = (s) => s.replace(/[&<>"']/g, (c) => ENTIDADES[c]);

/** Como nl2br(). */
export const nl2br = (s) => s.replace(/\r\n|\n\r|\n|\r/g, '<br />$&');

/** Como trim(): no toca los espacios duros ni otros Unicode. Sin regex, que se cuelga con miles de espacios. */
export function recortar(s) {
  let inicio = 0;
  let fin = s.length;
  while (inicio < fin && ' \t\n\r\0\v'.includes(s[inicio])) inicio++;
  while (fin > inicio && ' \t\n\r\0\v'.includes(s[fin - 1])) fin--;
  return s.slice(inicio, fin);
}

export const ESPACIOS = /[ \t\n\v\f\r]+/;

/** Fecha y hora de Buenos Aires (UTC-3, sin horario de verano), en texto con ceros. */
export function enBuenosAires(ts) {
  const [fecha, hora] = new Date(ts - 3 * 3600 * 1000).toISOString().split('T');
  const [anio, mes, dia] = fecha.split('-');
  const [hh, mm] = hora.split(':');
  return { anio, mes, dia, hh, mm };
}

/** Email con la forma usuario@dominio.tld, en ASCII, como FILTER_VALIDATE_EMAIL. */
export function esEmail(s) {
  if (s.length > 254) return false;
  const m = /^([A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*)@([A-Za-z0-9.-]+)$/.exec(s);
  if (!m || m[1].length > 64) return false;
  const partes = m[2].split('.');
  return partes.length > 1 && partes.every((x) => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(x));
}
