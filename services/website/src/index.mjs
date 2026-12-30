import { DurableObject } from 'cloudflare:workers';
import { claveIp, falla, recibirConsulta } from './consulta.mjs';

export { Limite } from './limite.mjs';

/** Procesa el formulario acá porque el plan gratis da 10 ms de CPU al Worker y no alcanzan para un plano en PDF. */
export class Formulario extends DurableObject {
  fetch(request) {
    return recibirConsulta(request, this.env, this.ctx);
  }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/enviar.php') {
      if (request.method !== 'POST') return recibirConsulta(request, env);
      const id = env.FORMULARIO.idFromName(claveIp(request.headers.get('CF-Connecting-IP') ?? ''));
      try {
        return await env.FORMULARIO.get(id).fetch(request);
      } catch (e) {
        return falla(e);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
