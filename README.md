# Luis Barber

Sitio web estático de Luis Barber. Incluye galería de cortes, precios, reservas por WhatsApp y una agenda de Google Calendar configurable. El panel privado de clientes está en `admin-gmail/` y no se publica en GitHub Pages.

## Publicar gratis con GitHub Pages

1. El repositorio público [`luisbarber`](https://github.com/luisbarberchop1997-boop/luisbarber) ya está creado. GitHub Free permite publicar con Pages desde repositorios públicos.
2. Abre PowerShell en la carpeta del proyecto y ejecuta estos comandos:

   ```powershell
   git add .
   git commit -m "Preparar sitio de Luis Barber"
   git remote add origin https://github.com/luisbarberchop1997-boop/luisbarber.git
   git push -u origin main
   ```

4. El flujo configura GitHub Pages para publicar con **GitHub Actions**. Si la página no se habilita automáticamente, abre **Settings → Pages** y selecciona **GitHub Actions** como origen.
5. Ve a **Actions** y espera a que termine el flujo **Publicar sitio en GitHub Pages**. Las siguientes actualizaciones en `main` se publican automáticamente.
6. La dirección será `https://luisbarberchop1997-boop.github.io/luisbarber/`.

El primer despliegue puede tardar unos minutos. Si falla, revisa el detalle de la ejecución en **Actions**.

## Revisar antes de publicar

- El contenido publicado y las imágenes del sitio serán visibles para cualquiera en internet. Publica únicamente fotos para las que tengas autorización, especialmente retratos de clientes y menores.
- Las reservas directas se completan en Google Calendar cuando se configura `CALENDAR_BOOKING_URL` en `app.js`. Las solicitudes de WhatsApp requieren confirmación manual de Luis.
- El panel de clientes requiere instalación y autorización en la cuenta de Google de Luis; consulta `admin-gmail/LEEME.md`. No se enlaza desde la web pública.
- El teléfono y los precios se configuran en `app.js`. La galería y las rutas de sus imágenes se configuran en `gallery-data.js`.
- GitHub Pages publica las imágenes web optimizadas de `img/`; las fotos originales de `images/` se mantienen fuera del repositorio y del sitio.
- Las fuentes y PhotoSwipe se cargan desde servicios externos (Google Fonts y jsDelivr), por lo que algunas funciones visuales requieren conexión a internet.
- No se añadió una licencia de código: decide los permisos de reutilización antes de publicar el repositorio.
