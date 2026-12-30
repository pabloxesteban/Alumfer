# Sitio en Cloudflare

Publica `apps/website/` en un Worker de Cloudflare y reemplaza `enviar.php`.
alumfer.com.ar sale de acá desde el 30/12/2026. En Neolo no se publica más.

- `build.mjs` arma `dist/`: copia los archivos públicos sin tocarlos y escribe las
  redirecciones y la caché que hoy están en `.htaccess`.
- `src/` atiende solo `/enviar.php`. Las páginas no pasan por el Worker, así que no
  gastan el cupo gratis de 100.000 pedidos por día.
- `extra/` tiene la verificación de Search Console, que en Neolo está solo en el servidor.
- Sin dependencias ni `package.json`.

## Probar en la compu

```bash
node --test services/website/test/*.test.mjs
cd services/website && npx wrangler@4.175.0 dev --port 8790
```

Sin clave de Resend el formulario responde que no se pudo enviar. Para comparar con el
original, servir el `public_html` del respaldo con un Apache local (con
`AllowOverride All`) y correr
`node services/website/comparar.mjs http://localhost:<puerto> http://localhost:8790`.

## Publicar en workers.dev (paso 5)

1. En Resend, agregar el dominio `alumfer.com.ar`. Cargar en la zona de cPanel solo los
   registros nuevos que pide (los de `send` y el DKIM de Resend), sin tocar el SPF ni el MX.
2. Crear una clave con permiso solo de envío y cargarla sin pasarla por el chat:
   `npx wrangler@4.175.0 secret put RESEND_API_KEY`
3. `npx wrangler@4.175.0 deploy`. La dirección workers.dev sale con `noindex`.
4. Probar el formulario con datos propios y el plano desde `/plano/?taller`. Verificar que
   llegan el aviso y la confirmación, y mirar en el panel el uso de CPU
   con un PDF grande.

## Pasar el dominio (pasos 6 y 7)

Al pasar el DNS (paso 6), antes de cambiar los servidores de nombres:

- Copiar en Cloudflare todos los registros de la zona de cPanel (está en `dnszones/` del
  respaldo) más los de Resend, todos en **DNS only**. La importación automática no trae todo.
- Comparar cada uno, preguntándole directo a Cloudflare y a Neolo:
  `dig +short MX alumfer.com.ar @<servidor de Cloudflare>` y `@ns1.lineadns.com`. Revisar A,
  MX, SPF, `default._domainkey`, `_dmarc`, `mail`, `ftp`, `webmail` y los de Resend.
- El cambio de servidores de nombres se hace en el área de clientes de Neolo.

Antes de mover la web:

- `mail` tiene que ser un registro A a la IP de Neolo (DNS only) y el MX apuntar a
  `mail.alumfer.com.ar`. Hoy los dos dependen de `alumfer.com.ar`: moverlo sin esto corta
  el correo.
- SSL/TLS en modo **Full (strict)**. El certificado de Neolo vence el 23/03/2027 y quizá no
  se renueve con el DNS en Cloudflare: también lo usa el correo. Preguntarle a Neolo cómo
  lo renueva, y no contar con la vuelta atrás después de esa fecha sin revisarlo.
- Dejar apagados **RUM** (Speed → Real user monitoring) y **Bot Preference Sync**: el primero
  agrega un script a cada página y el segundo modifica `robots.txt`. Revisar que no se
  bloqueen los bots de IA. Email Address Obfuscation no cambió el HTML del Worker.

Al mover la web:

1. Activar `Always Use HTTPS` y una regla que mande `www` a `https://alumfer.com.ar` con
   301, conservando la ruta y los parámetros. Pasar `www` a **Proxied** y verificarla.
2. Publicar con la ruta `alumfer.com.ar/*` de `wrangler.jsonc`. No actúa hasta el paso 3.
3. Pasar `alumfer.com.ar` a **Proxied**. Las visitas van directo al Worker: si pasaran por
   el proxy hacia Neolo, su firewall podría bloquear las direcciones de Cloudflare.
4. Cuando todo esté verificado, `"workers_dev": false`.

**Vuelta atrás:** volver a la versión anterior del Worker (**Deployments** en el panel).
Mientras exista la cuenta de Neolo también sirve pasar `alumfer.com.ar` y `www` a **DNS
only**, pero ahí queda el sitio del 30/12/2026.

## Publicación automática

Cada merge a `main` publica en Cloudflare (`.github/workflows/deploy.yml`), y
después comprueba que se vea esa versión (`/version.txt`) y que el formulario conteste; no
prueba el envío de correos. Usa el secret `CLOUDFLARE_API_TOKEN` del repo:
un token propio (no la plantilla, que da permisos de más) con **Workers Scripts: Edit** en la
cuenta, y **Workers Routes: Edit** y **Zone: Read** solo en la zona `alumfer.com.ar`.

El permiso de Scripts alcanza a todos los Workers de la cuenta. Si el token se filtra:
revocarlo, cambiar la clave de Resend, volver a publicar desde `main` y revisar los demás
Workers.

La clave de Resend vive en el Worker y no se toca al publicar.

## Diferencias con enviar.php

- Máximo de 10 consultas por día desde la misma conexión.
- Máximo de confirmaciones a clientes: 3 por día al mismo email y 20 en total. Pasado el
  tope, la consulta entra igual pero sin confirmación. En el diseñador, que promete una
  copia del plano, se le avisa al cliente que la copia no salió (`plano.js` muestra el
  mensaje de la respuesta).
- Resend gratis permite 100 correos por día: alcanza para unas 60 consultas. Si se agotan,
  el cliente ve el mensaje de error con WhatsApp y al taller no le llega nada: conviene
  mirar los registros del Worker si un día no entran consultas. Si
  pasa seguido, sumar Turnstile al formulario.
- Al responder el aviso se usa el email del cliente, sin su nombre.

Los errores de envío quedan en los registros del Worker, sin datos de los clientes.

## Correo de info@

Desde el 30/12/2026 lo recibe Cloudflare (**Email Routing**), que lo reenvía al Gmail del
taller. Los tres MX los maneja Cloudflare. Tiene que haber un solo SPF en `alumfer.com.ar`;
al cerrar Neolo, dejarlo en `v=spf1 include:_spf.mx.cloudflare.net ~all`.

Por eso `COPIA_A` va vacía en `wrangler.jsonc`: con info@, cada consulta llegaría dos veces.
