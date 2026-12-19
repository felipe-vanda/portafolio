# Portafolio de Felipe Marti

Sitio profesional bilingüe (español e inglés) para ofrecer servicios de automatización empresarial con n8n, Google Sheets, webhooks y APIs REST. Está pensado para enlazarlo desde tus perfiles de Upwork y Workana y para enviarlo a empresas.

## Inicio (rediseño «Capítulos»)

La página de inicio, en español y en inglés, se genera desde `design/capitulos-es.dc.html` y `design/capitulos-en.dc.html`, el diseño hecho en Claude. Al generar el sitio, `scripts/lib/capitulos.mjs` la deja dibujada en HTML (se ve sin JavaScript y la leen los buscadores) y `src/js/capitulos-runtime.js` le suma la interacción: simulador, pestañas de clientes, notas, preguntas y menú.

- Las imágenes del inicio están en `src/img/home/`. Si el diseño suma una imagen nueva, agrégala ahí y en `BLOBS` dentro de `scripts/lib/capitulos.mjs`.
- El título, la descripción y la imagen para redes de cada idioma están en `COPY`, en el mismo archivo.
- El botón «Descargar CV» usa `src/static/cv/Felipe-Marti-CV-ES.pdf` y `Felipe-Marti-CV-EN.pdf`. Para actualizar el CV, reemplaza esos archivos con el mismo nombre.
- Las páginas de los casos de estudio usan las plantillas de `scripts/templates/` con la estética «Capítulos» (`src/css/capitulos.css`, que se suma a `main.css`). El color sale del campo `chapter` de cada proyecto: `ops`, `crm` o `mkt`.
- Los totales de «En números» se calculan solos: sistemas (proyectos publicados + clientes), workflows que funcionan (`workflowsLive`) y pruebas automáticas aprobadas (`testsPassed`). El estado `tested` es para un proyecto con sus reglas probadas pero sin recorrido completo.
- La descripción de abajo corresponde al inicio anterior.

## Qué incluye

- **Portada con movimiento**: el titular se escribe solo mientras tarjetas de trabajo (pedidos, mensajes, facturas, notas) flotan en profundidad y se ordenan en un tablero que avanza solo: llega, se valida, se registra y se avisa. Sin JavaScript se ve el tablero quieto.
- **Historia al bajar**: el tablero queda fijo y la cámara hace zoom en cada parte mientras pasan cinco capítulos con números grandes que cuentan (24/7, 4 controles, 0 copias a mano, 2 avisos, reportes en vivo) y una tarjeta de ejemplo en cada uno. Termina con la simulación interactiva: el visitante elige un caso (pedido válido, sin stock, datos incompletos) y ve cómo responde el sistema.
- **Comparación** entre hacer cada tarea a mano y automatizada, fila por fila.
- **Servicios como selector**: eliges un servicio y aparece su mini flujo encendiéndose, con ejemplos y herramientas.
- **Recorrido conectado**: un cable lateral se va cargando a medida que bajas y enciende una lámpara en cada sección; debajo de la portada pasa una cinta con ejemplos de flujos.
- **Proyectos**, **proceso de trabajo**, **sobre mí** y **contacto**.
- **Caso de estudio completo** del sistema de pedidos e inventario: contexto, objetivos, dos diagramas interactivos (botón "Ejecutar flujo" y una ficha con qué hace cada paso y qué datos pasan por ahí), módulos, ejemplos de datos JSON, decisiones técnicas y espacio para videos.
- **Proyecto 02, gestión automatizada de leads** (en desarrollo, para la empresa ficticia NEXORA Real Estate): arquitectura interactiva de cinco workflows, simulación del recorrido de cada consulta hasta el CRM, simulador de puntaje Hot, Warm y Cold, pipeline de CRM que se mueve solo, secuencia de seguimiento con detección de respuesta, tecnologías, beneficios esperados, estado de cada función y espacios para capturas, documentación y video. Toda visualización con datos de ejemplo está rotulada como simulación.
- **Oscuro por defecto**, con modo claro desde el botón del encabezado (se recuerda la elección). La portada y la historia quedan siempre oscuras, como un escenario.
- **Transiciones entre páginas**: en navegadores compatibles, la miniatura del proyecto se convierte en la cabecera del caso de estudio.
- **Diagramas generados desde JSON**: se dibujan en horizontal en computadora y en vertical en el celular, con una versión en texto para lectores de pantalla.
- **Formulario de contacto** con cinco opciones de envío: Web3Forms, Formspree, un webhook de n8n, Netlify Forms o el correo del visitante.
- **SEO básico**: título y descripción por página, URL canónica, `hreflang` entre idiomas, `sitemap.xml`, `robots.txt`, imagen para redes sociales y datos estructurados.
- **Sin dependencias**: un script de Node.js genera HTML, CSS y JavaScript estáticos. No hay que instalar nada con npm.
- **Accesible y liviano**: navegación con teclado (también en los diagramas), foco visible, respeta "reducir movimiento" y funciona sin JavaScript. La página de inicio transfiere unos 180 KB, fuentes incluidas.

## Datos del sitio

Están en `site.config.json`. Ya tienen tu email, Upwork y LinkedIn, la dirección `https://felipemarti.netlify.app/` y el formulario con Netlify Forms. Lo que quede vacío simplemente no se muestra.

| Campo | Para qué sirve |
|---|---|
| `person.email` | Tu email de contacto. Se muestra en Contacto y es el respaldo del formulario. |
| `links.upwork`, `links.workana`, `links.linkedin`, `links.github` | URLs completas de tus perfiles (`https://...`). |
| `links.whatsappNumber` | Opcional. Número con código de país, por ejemplo `+54 9 11 1234-5678`. |
| `contactForm.provider` | Servicio que recibe los mensajes del formulario: `netlify` (Netlify Forms). Otras opciones en [docs/FORMULARIO.md](docs/FORMULARIO.md). |
| `siteUrl` | Dirección pública del sitio. En Netlify se completa sola con la dirección del proyecto; este valor se usa al generar el sitio en tu computadora. |
| `person.photo` | Opcional. Nombre de una foto que pongas en `src/img/` (por ejemplo `felipe.jpg`). |
| `availableForWork` | `true` muestra "Disponible para nuevos proyectos". |

Después revisa los textos marcados en la sección [Qué revisar del contenido](#qué-revisar-del-contenido).

## Publicar

El sitio se publica gratis en Netlify conectado a GitHub. La guía paso a paso está en [docs/PUBLICAR.md](docs/PUBLICAR.md). Resumen:

1. Crea un repositorio vacío `portafolio` en GitHub y sube estos archivos (sin `dist`).
2. En Netlify: **Add new project → Import an existing project → GitHub** y elige el repositorio. La configuración se lee sola de `netlify.toml`.
3. Activa el formulario en **Forms → Enable form detection** y publica otra vez.

Desde ese momento, cada cambio que se guarde en GitHub se publica solo en uno o dos minutos.

## Ver el sitio en tu computadora

Necesitas [Node.js](https://nodejs.org) 18 o superior. En una terminal, dentro de esta carpeta:

```bash
node scripts/dev.mjs
```

Abre <http://localhost:4321>. Cada vez que guardes un archivo, el sitio se regenera y el navegador se recarga solo.

> Los archivos de `dist/` no se pueden abrir con doble clic: los enlaces entre páginas necesitan un servidor. Usa el comando de arriba.

## Comandos

| Comando | Qué hace |
|---|---|
| `node scripts/build.mjs` | Genera el sitio en `dist/` y avisa qué datos faltan completar. |
| `node scripts/dev.mjs` | Vista previa local con recarga automática. |
| `node scripts/check.mjs` | Revisa el sitio generado: HTML bien cerrado, enlaces y anclas, ids, textos alternativos y datos estructurados. |

Si tienes npm, también funcionan `npm run build`, `npm run dev`, `npm run check` y `npm test`.

## Editar el contenido

Todo el texto está en archivos JSON, separado del diseño. La guía [docs/CONTENIDO.md](docs/CONTENIDO.md) explica cómo:

- cambiar textos de cualquier sección,
- agregar un proyecto nuevo (copiando `content/projects/_plantilla.json`),
- dibujar un diagrama de automatización,
- sumar videos de YouTube, Vimeo o Loom,
- agregar un servicio o un tercer idioma.

Si un archivo tiene un error, el generador te dice cuál y qué falta, por ejemplo: `content/projects/x.json › diagrams.principal: la conexión llega a "nada", que no existe.`

## Estructura

```text
site.config.json          Datos personales, enlaces y formulario
content/
  home.json               Textos del inicio y casos de la simulación
  services.json           Catálogo de servicios
  projects/*.json         Un archivo por caso de estudio, con sus diagramas
  projects/_plantilla.json  Modelo para proyectos nuevos (se ignora al generar)
  i18n/es.json, en.json   Textos de la interfaz: menú, botones, formulario
src/
  css/main.css            Estilos
  js/main.js              Interacciones (menú, simulación, formulario, videos)
  fonts/                  Fira Sans, con su licencia OFL
  img/                    Imágenes para redes sociales y foto opcional
  static/                 Archivos que se copian tal cual (íconos, _headers)
scripts/
  build.mjs, dev.mjs, check.mjs
  lib/                    Motor de diagramas, plantillas, íconos, SEO
  templates/              Estructura HTML de cada página
docs/                     Guías de publicación, contenido, formulario y diseño
dist/                     Sitio generado: lo que se publica
netlify.toml              Configuración para Netlify (cómo generar y qué carpeta publicar)
```

## Qué revisar del contenido

El sitio no incluye clientes, testimonios, años de experiencia ni resultados económicos. Antes de publicar, confirma estos puntos:

1. **Estado de los casos de estudio.** El E-commerce Operations Automation System figura como "Completado" y el Proyecto 02 como "En desarrollo". Cuando lo termines, cambia `"status": "in-progress"` por `"completed"` en `content/projects/gestion-leads.json`.
2. **Avance del Proyecto 02.** En `content/projects/gestion-leads.json`, la sección `roadmap` tiene dos funciones del Workflow 1 en desarrollo y el resto planificadas. Actualiza cada `status` a medida que avances, y agrega capturas, documentación y el video cuando los tengas (ver [docs/CONTENIDO.md](docs/CONTENIDO.md#actualizar-el-avance-de-un-proyecto)).
3. **Detalles técnicos del caso.** Los módulos, los nodos mencionados (Webhook, IF, Code, Google Sheets con Get Row, Update y Append, Email) y la descripción de logística y dashboard describen la arquitectura del proyecto. Ajústalos para que coincidan exactamente con tu implementación.
4. **Ejemplos de datos.** `SKU-204`, `Ana Pérez`, `PED-1042` y los prospectos del Proyecto 02 (Martín R., Lucía P. y los demás) son datos ilustrativos y así están rotulados en la página.
5. **Sobre mí.** El segundo párrafo menciona tu experiencia en mantenimiento técnico de instalaciones. Si prefieres no incluirlo, edítalo en `content/home.json` (`about.paragraphs`).
6. **Idiomas.** Figura inglés intermedio-avanzado. Actualízalo si cambia tu nivel.
7. **Videos.** Aparecen como "en preparación" hasta que agregues el id de cada video.
