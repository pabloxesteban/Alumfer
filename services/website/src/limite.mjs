import { DurableObject } from 'cloudflare:workers';

/** Cuenta los usos de una clave en una ventana de tiempo y se borra sola al vencer. */
export class Limite extends DurableObject {
  async permitir(maximo, ventanaMs) {
    const ahora = Date.now();
    const usos = ((await this.ctx.storage.get('usos')) ?? []).filter((t) => t > ahora - ventanaMs);
    if (usos.length >= maximo) return false;
    usos.push(ahora);
    await this.ctx.storage.put('usos', usos);
    await this.ctx.storage.setAlarm(ahora + ventanaMs);
    return true;
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
