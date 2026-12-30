# Despliegue automático

El sitio se publica solo: cada cambio que llega a la rama `main` se sube a Cloudflare con
GitHub Actions (ver `.github/workflows/deploy.yml`).

- En la pestaña **Actions** de GitHub vas a ver el despliegue corriendo. Con la tilde verde,
  el sitio ya está actualizado.
- También podés lanzarlo a mano desde **Actions** → *Publicar el sitio* → **Run workflow**.
- Para deshacer un cambio, revertí el PR en GitHub y mergeá. Si es urgente, en Cloudflare:
  Worker `alumfer` → **Deployments** → volver a la versión anterior.

La clave que usa y sus permisos están en
[`services/website/README.md`](services/website/README.md).
