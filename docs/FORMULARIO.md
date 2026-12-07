# Formulario de contacto

Un sitio estático no puede enviar emails por sí solo: el formulario necesita un servicio que reciba los mensajes. El sitio admite cinco opciones y elige según lo que completes en `site.config.json` → `contactForm`.

| Opción | Costo | Mensajes gratis | Configuración |
|---|---|---|---|
| Web3Forms | Gratis | 250 por mes | Solo una clave que llega por email |
| Formspree | Gratis | 50 por mes | Cuenta y un formulario |
| Webhook de n8n | Según tu plan de n8n | Sin límite propio | Un flujo activo en n8n |
| **Netlify Forms** (la que está configurada) | Gratis | Sin límite en el plan actual | Solo si publicas en Netlify |
| Correo del visitante | Gratis | Sin límite | Solo `person.email` |

Datos consultados en diciembre de 2026; pueden cambiar.

Sin ninguna configuración, el formulario muestra un aviso y deriva a los otros canales de contacto. Si solo completas `person.email`, el botón abre la aplicación de correo del visitante con el mensaje ya escrito.

## Web3Forms

1. Entra a <https://web3forms.com>, escribe tu email y pide la clave (**Create Access Key**). No hace falta crear cuenta.
2. Copia la clave que te llega por email.
3. En `site.config.json`:

```json
"contactForm": {
  "provider": "web3forms",
  "web3formsAccessKey": "PEGA-AQUÍ-TU-CLAVE"
}
```

4. Publica y envíate un mensaje de prueba.

La clave puede estar en el código de la página: solo sirve para enviarte mensajes a ti.

## Formspree

1. Crea una cuenta en <https://formspree.io> y un formulario nuevo.
2. Copia el id del formulario: es la parte final de la dirección `https://formspree.io/f/ESTE-ID`.
3. En `site.config.json`:

```json
"contactForm": {
  "provider": "formspree",
  "formspreeFormId": "ESTE-ID"
}
```

## Webhook de n8n

Con esta opción el formulario alimenta tu propio flujo, y el formulario pasa a ser una demostración de tu trabajo: puedes guardar cada consulta en Google Sheets, avisarte por email y responder automáticamente al cliente.

### El flujo en n8n

1. **Webhook**
   - HTTP Method: `POST`
   - Path: por ejemplo `contacto`
   - Respond: `When Last Node Finishes` (o usa un nodo *Respond to Webhook* al final)
   - En **Options → Allowed Origins (CORS)** escribe la dirección de tu sitio, por ejemplo `https://felipemarti.netlify.app`. Sin esto el navegador bloquea el envío.
2. **IF**: revisa que `email` y `message` no estén vacíos.
3. **Google Sheets → Append row**: guarda la consulta en una hoja "Consultas".
4. **Gmail / Send Email**: te avisa que llegó una consulta nueva.
5. Activa el flujo y copia la **Production URL** del Webhook.

### En el sitio

```json
"contactForm": {
  "provider": "n8n",
  "n8nWebhookUrl": "https://TU-INSTANCIA.app.n8n.cloud/webhook/contacto"
}
```

### Datos que envía el formulario

```json
{
  "name": "Nombre de la persona",
  "email": "persona@empresa.com",
  "company": "Empresa (puede venir vacío)",
  "topic": "Servicio elegido (puede venir vacío)",
  "message": "Texto del mensaje",
  "lang": "es",
  "page": "https://tu-sitio/es/",
  "sentAt": "2026-12-02T15:00:00.000Z"
}
```

Cualquier respuesta 2xx cuenta como enviada. Si respondes un JSON con `"ok": false`, el visitante ve el mensaje de error.

Ten en cuenta que n8n Cloud requiere un plan activo después de la prueba gratuita. Si el flujo se desactiva, el formulario mostrará un error: en ese caso vuelve temporalmente a Web3Forms.

## Netlify Forms

Es la opción configurada, porque el sitio se publica en Netlify:

```json
"contactForm": {
  "provider": "netlify"
}
```

Para activarla, después de la primera publicación:

1. En el proyecto de Netlify, ve a **Forms** y elige **Enable form detection**.
2. Publica otra vez: **Deploys → Trigger deploy → Deploy project**. En **Forms** tiene que aparecer el formulario `contacto`.
3. Avisos por email: **Project configuration → Notifications → Emails and webhooks → Form submission notifications → Add notification → Email notification**. Confirma el correo que te manda Netlify.

Los mensajes también quedan guardados en **Forms**, con filtro de spam incluido.

## Protección contra spam

El formulario incluye un campo trampa invisible: si un robot lo completa, el mensaje no se envía. Web3Forms y Formspree también filtran spam por su cuenta.
