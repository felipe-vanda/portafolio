# Editar y ampliar el contenido

Todo el texto vive en `content/` y en `site.config.json`. El diseño y la estructura están en `src/` y `scripts/`, así que puedes cambiar contenido sin tocar código.

Después de cada cambio, ejecuta `node scripts/build.mjs` (o deja corriendo `node scripts/dev.mjs`). Si publicas con GitHub Actions, basta con subir el cambio.

## Reglas básicas de los archivos JSON

- Los textos con dos idiomas se escriben así: `{ "es": "Texto", "en": "Text" }`.
- Un texto igual en ambos idiomas puede ir solo: `"n8n"`.
- Las comillas dentro de un texto se escriben `\"` y un salto de línea `\n`.
- No dejes una coma después del último elemento de una lista u objeto.
- En párrafos y listas puedes usar `**negrita**`, `` `código` `` y `[texto](https://enlace.com)`.

Si algo falla, el generador indica el archivo, la posición y qué falta.

## Textos de la página de inicio

`content/home.json`:

| Bloque | Qué controla |
|---|---|
| `seo` | Título y descripción para Google y redes sociales |
| `hero` | Titular (se escribe solo al cargar), texto y botones de la portada |
| `hero.desk` | Las tarjetas de trabajo que flotan y se ordenan en el tablero: columnas (`columns`) y tarjetas (`cards`) |
| `hero.pause`, `hero.play` | Textos del botón que pausa la animación de la portada |
| `story` | La historia al bajar: título, capítulos con su número, tarjetas de ejemplo y el texto de "Pruébalo tú" |
| `demo` | Simulación del final de la historia: diagrama, casos, líneas del registro y textos del botón de pausa (`demo.controls`) |
| `ticker` | Cinta de ejemplos de flujos debajo de la portada: cada elemento de `items` es una lista de pasos |
| `compare` | Tabla "a mano o automatizado": columnas y filas (tarea, a mano, automatizado) |
| `services`, `projects`, `process`, `about`, `contact` | Título y texto de cada sección |
| `process.steps` | Las etapas de "Cómo trabajo" |
| `about.facts` | La ficha de "Sobre mí" (base, modalidad, idiomas, herramientas) |

Los textos de la interfaz (menú, botones, mensajes del formulario, nombres de las rutas) están en `content/i18n/es.json` y `content/i18n/en.json`.

## Servicios

`content/services.json` es una lista. Cada servicio:

```json
{
  "id": "nombre-corto",
  "icon": "flow",
  "title": { "es": "…", "en": "…" },
  "description": { "es": "…", "en": "…" },
  "examples": { "es": ["…", "…"], "en": ["…", "…"] },
  "tools": ["n8n", "Google Sheets"],
  "tone": "signal",
  "flow": [
    { "icon": "file", "label": { "es": "Formulario", "en": "Form" } },
    { "icon": "table", "label": { "es": "Planilla", "en": "Sheet" } },
    { "icon": "mail", "label": { "es": "Aviso", "en": "Alert" } }
  ]
}
```

`tone` es el color de la luz del servicio (`signal`, `run`, `warn` o `info`) y `flow` son los tres pasos del mini flujo que se enciende al elegirlo.

El orden de la lista es el orden en la página. Los títulos también aparecen como opciones del formulario de contacto.

## Agregar un proyecto

1. Copia `content/projects/_plantilla.json` con un nombre nuevo, por ejemplo `content/projects/bot-consultas.json`. Los archivos que empiezan con `_` se ignoran.
2. Cambia `id` y `slug` (solo minúsculas, números y guiones).
3. Completa los textos y elimina las secciones que no uses.
4. Cambia `"draft": true` por `"draft": false` cuando quieras publicarlo.
5. Genera el sitio: el proyecto aparece en Proyectos, con su página en ambos idiomas, en el sitemap y en "Otros proyectos" de los demás casos.

### Campos del proyecto

| Campo | Descripción |
|---|---|
| `id` | Identificador único |
| `order` | Posición en la lista (1 aparece primero) |
| `draft` | `true` lo oculta del sitio |
| `slug` | Parte de la URL en cada idioma |
| `previousSlugs` | Opcional: direcciones viejas, por ejemplo `{ "es": ["sistema-pedidos-inventario"], "en": ["order-inventory-system"] }`. Si cambias un `slug` después de publicar, agrega aquí el anterior: Netlify redirige automáticamente a la nueva dirección y no se rompen los enlaces compartidos |
| `status` | `"in-progress"` (En desarrollo) o `"completed"` (Completado). Se muestra como un indicador en la tarjeta y en la página |
| `year` | Año del proyecto |
| `type` | Por ejemplo "Proyecto de portafolio". Si es un trabajo real para un cliente, puedes indicarlo aquí |
| `title`, `summary` | Título y resumen (se ven en la tarjeta y en la página) |
| `company` | Opcional: `{ "name": "NEXORA Real Estate", "note": { "es": "empresa ficticia", "en": "fictional company" } }`. Si la empresa es ficticia, dilo siempre en `note` |
| `category` | Opcional: el área del proyecto, por ejemplo "CRM, automatización comercial e IA" |
| `seo` | Título y descripción para buscadores (opcional) |
| `ogImage` | Opcional: imagen para redes del proyecto, 1200 × 630, guardada en `src/img/`. Ejemplo: `{ "es": "og-ecommerce-es.jpg", "en": "og-ecommerce-en.jpg" }`. Sin este campo se usa la imagen general del sitio |
| `facts` | Opcional: datos extra para el cuadro de la cabecera del caso, por ejemplo `[{ "label": { "es": "Workflows", "en": "Workflows" }, "value": { "es": "4 en n8n", "en": "4 in n8n" } }]` |
| `card` | Opcional: tarjeta de inicio con imagen en lugar de miniatura. `{ "image": { "es": "ecommerce/poster-es.jpg", "en": "ecommerce/poster-en.jpg" }, "width": 1280, "height": 720, "video": "video" }`. `video` es el `id` de la sección de video: la tarjeta muestra la duración y el botón "Ver el video" |
| `stack` | Herramientas usadas: una lista, o `{ "es": [...], "en": [...] }` si algún nombre cambia según el idioma |
| `cover` | Opcional: `"leads"` usa la portada animada de prospectos (consultas que se clasifican en Hot, Warm y Cold). Sin `cover`, la miniatura es un diagrama |
| `coverDiagram` | Qué diagrama se usa como miniatura en la tarjeta (cuando no hay `cover`) |
| `sections` | Secciones del caso de estudio, en orden |
| `cta` | Llamado a la acción del final |
| `diagrams` | Los diagramas del proyecto |

### Tipos de sección

| `type` | Campos | Uso |
|---|---|---|
| `text` | `body`: lista de párrafos | Contexto, problema, aprendizajes |
| `list` | `items`: lista de textos | Objetivos, decisiones técnicas, resultados verificables |
| `diagram` | `diagram`: id del diagrama, `caption` | Un flujo dibujado |
| `modules` | `items`: `icon`, `title`, `body`, `uses` | Partes del sistema |
| `code` | `intro`, `blocks`: `label`, `language`, `code`, y `"layout": "pair"` para mostrar dos bloques lado a lado | Ejemplos JSON o de código |
| `videos` | `intro`, `items`: ver abajo | Demostraciones en video |
| `leadflow` | `stages`, `leads`, `labels` | Simulación del recorrido de cada consulta por los controles hasta el CRM |
| `scoring` | `criteria`, `thresholds`, `classes`, `note` | Simulador de puntaje con controles deslizantes (Hot, Warm, Cold) |
| `pipeline` | `stages`, `deals`, `events`, `logTitle` | CRM simulado: los negocios avanzan entre columnas y cada acción queda registrada |
| `sequence` | `steps`, `replyDay`, `reply`, `intents`, `chosenIntent`, `labels` | Secuencia de seguimiento con y sin respuesta, y el análisis de intención |
| `stack` | `items`: `icon`, `name`, `role` | Tecnologías y para qué se usa cada una |
| `benefits` | `intro`, `items`: `icon`, `title`, `text` | Beneficios esperados (llevan la etiqueta "Esperado") |
| `roadmap` | `intro`, `items`: `workflow`, `title`, `status` | Estado de cada función: ver "Actualizar el avance de un proyecto" |
| `gallery` | `intro`, `items`, `resources` | Capturas reales y documentación técnica. Al tocar una captura se amplía en la misma página |

Todas las secciones llevan `id` (el ancla en la URL) y `title`. El proyecto `content/projects/gestion-leads.json` tiene un ejemplo completo de cada tipo nuevo.

Las secciones `leadflow`, `pipeline`, `sequence` y `scoring` muestran siempre el aviso "Simulación con datos de ejemplo". Usa nombres y montos inventados: nunca datos de clientes reales.

## Actualizar el avance de un proyecto

Todo se cambia en el JSON del proyecto, sin tocar el diseño:

- **Estado de cada función**: en la sección `roadmap`, cambia `status` de cada elemento a `"planned"` (Planificado), `"in-progress"` (En desarrollo) o `"done"` (Listo). La barra y el resumen ("2 de 11 funciones listas…") se calculan solos. `workflow` es el número del workflow (0 para las funciones que abarcan todos).
- **Capturas**: guarda la imagen en `src/img/` y en la sección `gallery` completa `src` con su ruta publicada (por ejemplo, para `src/img/leads-workflow-1.png`, `"src": "assets/img/leads-workflow-1.png"`), su texto alternativo en `alt` y su tamaño en `width` y `height` (en píxeles). Opcional: `"layout": "wide"` para capturas de pantalla completa (ocupan dos columnas) o `"layout": "top"` para capturas altas, que se recortan desde arriba. Mientras `src` esté vacío se muestra "Captura en preparación".
- **Documentación**: en `gallery.resources`, completa `url` (un enlace a GitHub, Notion o un PDF). Sin `url` aparece como "Próximamente".
- **Video de demostración**: en la sección `videos`, completa `id` (ver "Videos" más abajo).
- **Proyecto terminado**: cambia `status` del proyecto a `"completed"` y revisa los textos que hablan en futuro ("se espera", "planificado"). Agrega resultados solo cuando los hayas medido.

### Ejemplos de las secciones nuevas

```json
{ "type": "roadmap", "id": { "es": "estado", "en": "status" }, "title": { "es": "Estado del desarrollo", "en": "Development status" },
  "workflowLabel": { "es": "Workflow", "en": "Workflow" }, "allLabel": { "es": "Todos", "en": "All" },
  "items": [
    { "workflow": 1, "status": "done", "title": { "es": "Captación desde formularios", "en": "Capture from forms" } },
    { "workflow": 2, "status": "in-progress", "title": { "es": "Integración con HubSpot", "en": "HubSpot integration" } }
  ] }
```

En `pipeline`, cada evento mueve un negocio (`deal`, el `id` del negocio) a la columna `to` (0 es la primera) y agrega una línea al registro (`log`). En `leadflow`, el `outcome` de cada consulta es `hot`, `warm`, `cold`, `rejected` (se descarta en la validación, con su `reason`) o `merged` (se une a un registro existente en el control de duplicados). En `scoring`, el puntaje es la suma de cada `weight` por el nivel elegido; `thresholds.hot` y `thresholds.warm` marcan dónde empieza cada clase.

## Dibujar un diagrama

Cada nodo se ubica con dos números:

- `step`: la posición a lo largo del flujo (0, 1, 2…).
- `lane`: el carril. `0` es el camino principal; `1` es el carril de excepciones (errores, alertas o salidas secundarias).

En computadora el flujo se dibuja de izquierda a derecha (el carril 1 queda abajo). En el celular se dibuja de arriba hacia abajo (el carril 1 queda a la derecha).

```json
"nodes": [
  { "id": "entrada", "step": 0, "lane": 0, "kind": "trigger", "icon": "inbox",
    "label": { "es": "Pedido recibido", "en": "Order received" },
    "detail": { "es": "Webhook POST", "en": "Webhook POST" } },
  { "id": "valido", "step": 1, "lane": 0, "kind": "decision", "icon": "shield",
    "label": { "es": "¿Datos válidos?", "en": "Valid data?" } },
  { "id": "error", "step": 1, "lane": 1, "kind": "output", "tone": "fault", "icon": "xcircle",
    "label": { "es": "Responder error", "en": "Return error" } }
],
"edges": [
  { "from": "entrada", "to": "valido" },
  { "from": "valido", "to": "error", "tone": "fault", "label": { "es": "no", "en": "no" } }
]
```

| Campo | Valores |
|---|---|
| `kind` | `trigger` (inicio, con doble anillo), `process`, `decision` (rombo), `storage`, `output` |
| `tone` | `warn` (alerta, ámbar) o `fault` (error, rojo). Sin `tone`, el nodo es normal |
| `icon` | `inbox`, `shield`, `box`, `table`, `mail`, `chart`, `truck`, `xcircle`, `alert`, `check`, `checkcircle`, `code`, `link`, `flow`, `refresh`, `clock`, `user`, `send`, `bolt`, `file`, `database`, `listcheck`, `hash`, `search`, `pencil`, `sliders`, `globe`, `chat`, `briefcase`, `idcard`, `branch` |
| `detail` | Segunda línea más chica (opcional): el nodo de n8n, la hoja, etc. |
| `info` | Solo en los casos de estudio: qué hace el paso. Aparece en la ficha al tocar el nodo |
| `data` | Opcional, en los casos de estudio: un ejemplo de los datos en ese paso, como texto JSON (los saltos de línea se escriben `\n`) |

En los casos de estudio, si algún nodo tiene `info` el diagrama se vuelve interactivo: aparece el botón "Ejecutar flujo" (recorre el camino principal, sin errores ni alertas) y al tocar un paso se marca el camino hasta él y se abre su ficha.

```json
{ "id": "stock", "step": 2, "lane": 0, "kind": "decision", "icon": "box",
  "label": { "es": "¿Stock suficiente?", "en": "Enough stock?" },
  "info": { "es": "Busca el producto en la hoja de inventario…", "en": "Looks up the product in the inventory sheet…" },
  "data": { "es": "{\n  \"producto\": \"SKU-204\",\n  \"disponible\": 12\n}", "en": "{\n  \"product\": \"SKU-204\",\n  \"available\": 12\n}" } }
```

Consejos:

- Usa etiquetas cortas (hasta unos 22 caracteres); los textos largos se cortan en dos líneas.
- Conecta pasos consecutivos o un paso con su excepción en el carril 1. Las conexiones que saltan varios pasos en el mismo carril pasan por encima de otros nodos.
- Para agregar un ícono, suma una entrada en `scripts/lib/icons.mjs` (trazados SVG en una grilla de 24 × 24).

## La simulación de la portada

En `content/home.json` → `demo.cases`, cada caso tiene `steps`. Cada paso:

```json
{ "node": "validar", "state": "fault", "tag": { "es": "validar", "en": "validate" },
  "log": { "es": "falta el email del cliente", "en": "customer email missing" } }
```

- `node` es el `id` de un nodo de `demo.diagram`.
- `state` es `ok`, `warn` o `fault`: el color con que se enciende el nodo.
- `result` del caso (`ok`, `warn` o `fault`) define el estado final que se muestra.

Al aparecer, el tablero hace una prueba de lámparas y después recorre los casos en orden, uno cada pocos segundos, hasta que el visitante elige uno o lo pausa.

## La portada: tarjetas que se ordenan solas

Al cargar, el titular se escribe letra por letra y las tarjetas de trabajo (pedidos, mensajes, facturas, notas) flotan alrededor hasta ordenarse en un tablero de cuatro columnas: llega, se valida, se registra y se avisa. Cada pocos segundos una tarjeta nueva entra y las demás avanzan una columna.

`hero.desk.columns` son las cuatro columnas: `label` es el nombre y `badge` la marca que reciben las tarjetas al pasar por esa columna ("Validado", "Registrado", "Avisado").

`hero.desk.cards` son las tarjetas:

```json
{ "kind": "order", "icon": "inbox",
  "label": { "es": "Pedido", "en": "Order" },
  "title": { "es": "Pedido 1042", "en": "Order 1042" },
  "meta": { "es": "2 unidades de SKU-204", "en": "2 units of SKU-204" } }
```

`kind` define el color y el estilo: `order`, `chat`, `mail`, `lead`, `form`, `invoice`, `calendar`, `alert`, `json` (texto monoespaciado), `note` (nota adhesiva amarilla), `sheet` (con una mini planilla) y `report` (con barras). Conviene tener entre 12 y 16 tarjetas y usar títulos cortos. Sin JavaScript se muestran las primeras ocho en una grilla fija; con "reducir movimiento" el tablero aparece armado y quieto.

## La historia al bajar

Cada capítulo de `story.chapters`:

```json
{ "number": 4, "from": 0, "unit": { "es": "controles", "en": "checks" },
  "title": { "es": "…", "en": "…" }, "text": { "es": "…", "en": "…" },
  "focus": ["validar", "stock"], "light": ["webhook", "validar", "stock"], "card": "checks" }
```

- `number` cuenta desde `from` al aparecer (puede ir hacia abajo, como el 10 a 0 de las copias a mano). `suffix` agrega texto pegado al número, como `/7`. Para una palabra en lugar de un número, usa `text_value`.
- `focus` son los pasos de `demo.diagram` a los que se acerca la cámara y `light` los que quedan encendidos.
- `card` elige la tarjeta de ejemplo de `story.cards`: `order` (JSON), `checks` (lista), `sheet` (tabla), `mail` (email) o `chart` (barras). Las tarjetas llevan la etiqueta "Ejemplo": usa datos de ejemplo, nunca datos de clientes reales.

Los números tienen que ser ciertos para tu sistema: cuentan cómo está construido (cuántos controles tiene, qué avisos envía), no resultados que todavía no mediste.

## Videos

En una sección `videos`, cada video:

```json
{
  "title": { "es": "Recorrido completo del flujo", "en": "Full workflow walkthrough" },
  "description": { "es": "…", "en": "…" },
  "provider": "youtube",
  "id": "ID-DEL-VIDEO"
}
```

| `provider` | De dónde sale el `id` |
|---|---|
| `youtube` | `youtube.com/watch?v=ESTE-ID` o `youtu.be/ESTE-ID` |
| `vimeo` | `vimeo.com/ESTE-NÚMERO` |
| `loom` | `loom.com/share/ESTE-ID` |
| `file` | Usa `"src": "demo.mp4"` en lugar de `id` y pon el archivo en `src/videos/`. Opcional: `"poster": "portada.jpg"` en `src/img/` |

### Video propio (archivo)

Con `"provider": "file"` el video se sirve desde el mismo sitio, con portada, subtítulos y un botón de reproducción propio. Ejemplo (el del caso de e-commerce):

```json
{
  "provider": "file",
  "src": { "es": "ecommerce-operations-automation-es.mp4", "en": "ecommerce-operations-automation-en.mp4" },
  "poster": { "es": "ecommerce/poster-es.jpg", "en": "ecommerce/poster-en.jpg" },
  "captions": {
    "es": { "src": "ecommerce-operations-automation-es.vtt", "srclang": "es", "label": "Español" },
    "en": { "src": "ecommerce-operations-automation-en.vtt", "srclang": "en", "label": "English" }
  },
  "width": 1920, "height": 1080,
  "duration": "1:39",
  "uploadDate": "2026-12-06",
  "title": { "es": "…", "en": "…" },
  "description": { "es": "…", "en": "…" },
  "meta": { "es": "Duración: 1:39 · Con subtítulos en español", "en": "Length: 1:39 · With English captions" }
}
```

- El video (`.mp4`) y los subtítulos (`.vtt`) van en `src/videos/`; la portada, en `src/img/`.
- Comprime el video antes de subirlo (H.264, unos 10 a 25 MB por minuto y medio): Netlify lo sirve sin problema y carga rápido en el celular. Con ffmpeg: `ffmpeg -i original.mp4 -c:v libx264 -preset veryfast -crf 26 -c:a aac -b:a 128k -movflags +faststart video.mp4`.
- `duration` se muestra sobre el botón y en la tarjeta de inicio; junto con `uploadDate` y la portada se usa en los datos para buscadores (VideoObject).

Mientras `id` esté vacío, el video aparece como "en preparación". El reproductor de YouTube, Vimeo o Loom se carga recién cuando el visitante hace clic, así la página sigue siendo liviana. Para YouTube se usa el modo de privacidad mejorada (`youtube-nocookie.com`).

Consejo para Upwork: los videos cortos de Loom (2 a 4 minutos) mostrando el flujo funcionando en n8n suelen ser lo que más ayuda a un cliente a decidir.

## Foto

Pon la imagen en `src/img/` (idealmente vertical, unos 960 × 1120 px, JPG de menos de 200 KB) y escribe su nombre en `site.config.json` → `person.photo`. Aparece en "Sobre mí".

## Agregar un idioma

Por ejemplo, portugués:

1. En `site.config.json`: `"languages": ["es", "en", "pt"]`.
2. Copia `content/i18n/en.json` como `content/i18n/pt.json` y tradúcelo (incluidas las rutas, como `"projects": "projetos"`).
3. Agrega `"pt": "…"` en cada texto de `content/`. El generador lista todos los textos que faltan, con su ubicación exacta.

El selector de idioma, los `hreflang` y el sitemap se actualizan solos.
