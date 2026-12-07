# Publicar el sitio

El sitio se publica en **Netlify conectado a GitHub**: cada vez que cambia un archivo del repositorio, Netlify vuelve a generar el sitio, lo revisa y lo publica solo, en uno o dos minutos. Es gratis.

Dirección prevista: <https://felipemarti.netlify.app>. Si ese nombre está ocupado, elige otro: la dirección se actualiza sola en todo el sitio (enlaces para buscadores, mapa del sitio e imagen para redes).

## 1. GitHub

1. Crea una cuenta gratis en <https://github.com/signup>.
2. Crea un repositorio en <https://github.com/new>:
   - **Repository name:** `portafolio`
   - **Public**
   - Sin README, sin .gitignore y sin licencia: el repositorio tiene que quedar vacío.
   - **Create repository**
3. Sube los archivos de esta carpeta, de una de estas dos formas:
   - **Con Claude:** conecta GitHub en Claude (**Configuración → Conectores → GitHub**) y pídele que suba el proyecto al repositorio.
   - **A mano:** en el repositorio vacío elige **uploading an existing file**, arrastra todo el contenido de esta carpeta excepto `dist` y confirma con **Commit changes**.

## 2. Netlify

1. Entra a <https://app.netlify.com/signup> y crea la cuenta con **GitHub**.
2. **Add new project → Import an existing project → GitHub**. Autoriza a Netlify y elige el repositorio `portafolio`.
3. No cambies la configuración de compilación: Netlify la lee de `netlify.toml` (genera el sitio, lo revisa y publica la carpeta `dist`). Si la pantalla te deja elegir el nombre del proyecto, escribe `felipemarti`.
4. **Deploy**. Cuando termine, el sitio queda en línea.
5. Si el proyecto quedó con un nombre al azar, cámbialo en **Project configuration → General → Project details → Manage project name and cover image** (escribe `felipemarti` y guarda). Después ve a **Deploys → Trigger deploy → Deploy project** para que el sitio se vuelva a generar con la nueva dirección.

## 3. Formulario de contacto

El formulario usa **Netlify Forms**: los mensajes quedan guardados en Netlify y te llegan por email.

1. En el proyecto, ve a **Forms** y elige **Enable form detection**.
2. Publica otra vez: **Deploys → Trigger deploy → Deploy project**. La detección funciona desde la publicación siguiente. Al terminar, en **Forms** aparece el formulario `contacto`.
3. Avisos por email: **Project configuration → Notifications → Emails and webhooks → Form submission notifications → Add notification → Email notification**, con tu email. Netlify te manda un correo para confirmar: ábrelo y confirma.
4. Envíate un mensaje de prueba desde el sitio publicado.

Si algún día prefieres otro servicio (Web3Forms, Formspree o un webhook de n8n), está explicado en [FORMULARIO.md](FORMULARIO.md).

## 4. Después de publicar

1. **Revisa el sitio** en el celular y en la computadora, en español y en inglés.
2. **Vista previa en redes:** pega la dirección en un mensaje de WhatsApp o LinkedIn y verifica que aparezca la imagen. Si cambiaste algo y no se actualiza, usa el inspector de LinkedIn: <https://www.linkedin.com/post-inspector/>.
3. **Google Search Console** (para que Google encuentre el sitio):
   1. Entra a <https://search.google.com/search-console> y agrega tu sitio como **Prefijo de la URL**.
   2. Elige verificar con **etiqueta HTML**, copia solo el valor de `content="..."` y pégalo en `site.config.json` → `seo.googleSiteVerification`.
   3. Cuando se publique el cambio, verifica y envía el sitemap: `sitemap.xml`.
4. **Enlaza el sitio** desde Upwork (portafolio y perfil), Workana, LinkedIn y tu firma de email. Para clientes de habla inglesa usa la versión en inglés (`/en/`).

## Hacer cambios después

Edita los archivos de `content/` o `site.config.json` en GitHub (ícono del lápiz → **Commit changes**) o pídele a Claude que lo haga. Netlify publica el cambio solo.

Si la revisión automática encuentra un error (un enlace roto o un JSON mal escrito), la publicación se detiene y el sitio anterior sigue en línea. El detalle aparece en **Deploys**, en la publicación fallida.

## Dominio propio (opcional)

Cuando compres un dominio (por ejemplo `felipemarti.com`), agrégalo en Netlify en **Domain management → Add a domain** y sigue los pasos para apuntarlo. Netlify activa HTTPS solo, y el sitio toma la nueva dirección en la publicación siguiente: no hace falta cambiar nada en los archivos.

## Sin GitHub: arrastrar la carpeta

1. Genera el sitio en tu computadora con `node scripts/build.mjs`. La dirección sale de `siteUrl` en `site.config.json`.
2. Con la sesión de Netlify iniciada, arrastra la carpeta `dist` a <https://app.netlify.com/drop>.
3. Para actualizarlo: en el proyecto, **Deploys**, arrastra la carpeta `dist` nueva.

Así cada cambio se vuelve a subir a mano, por eso conviene la opción con GitHub.
