# Sistema visual

## Idea

El sitio se comporta como una hoja de plano técnico y un tablero de control: los flujos se dibujan sobre papel cuadriculado, cada paso es una luz piloto y los datos de cada pieza se presentan en cajetines, como en un plano. Es el lenguaje de los sistemas que se mantienen funcionando, aplicado a procesos de negocio.

Las luces siguen la convención de los tableros eléctricos:

| Color | Significado en el sitio |
|---|---|
| Verde | Funcionamiento normal, paso completado, disponible |
| Ámbar | Alerta: algo requiere atención (por ejemplo, falta de stock) o proyecto en desarrollo |
| Rojo | Falla detectada: datos rechazados |

El color solo aparece donde informa un estado. El resto del sitio es tinta sobre papel blanco.

## Colores

| Token | Valor | Uso |
|---|---|---|
| `--paper` | `#ffffff` | Fondo |
| `--ink` | `#15202b` | Texto principal, líneas, pie de página |
| `--ink-2` | `#33414f` | Texto secundario largo |
| `--muted` | `#5a6673` | Etiquetas y notas |
| `--signal` | `#ffc21a` | Botones principales y acentos de acción |
| `--run` | `#1f9d55` | Luz verde |
| `--warn` | `#f6b000` | Luz ámbar (líneas y texto en `--warn-line` y `--warn-text`) |
| `--fault` | `#e03a3e` | Luz roja |

Todos los textos cumplen contraste AA (4,5:1 o más) sobre su fondo.

### Modo oscuro (por defecto)

El mismo sistema de noche: se cambian los valores de los tokens en `:root[data-theme="dark"]` y el resto del CSS no se toca. El sitio abre en oscuro; si el visitante elige el claro con el botón del encabezado, se recuerda en su navegador. La portada y la historia usan siempre los tokens oscuros, en los dos temas, porque son el escenario. Al imprimir se usa siempre el tema claro.

| Token | Claro | Oscuro |
|---|---|---|
| `--paper` | `#ffffff` | `#0c141c` |
| `--surface` (hojas, campos) | `#ffffff` | `#111c27` |
| `--ink` | `#15202b` | `#e6edf3` |
| `--muted` | `#5a6673` | `#97a8b8` |
| `--run` | `#1f9d55` | `#2fbf6f` |
| `--fault` | `#e03a3e` | `#f0555a` |

El amarillo de señal no cambia. Si agregas un color nuevo, usa un token y defínelo en los dos temas; evita escribir `#fff` directo en un componente.

## Tipografía

**Fira Sans** en cuatro pesos: 400 (texto), 500 (interfaz y etiquetas), 600 (subtítulos y botones) y 800 (titulares, títulos de sección y números grandes, con interletrado cerrado). Es una tipografía de código abierto creada para Mozilla, pensada para leerse con claridad en pantallas de cualquier tamaño. Los archivos están en `src/fonts/` (recortados a los caracteres latinos para que pesen menos) con su licencia SIL OFL, que permite usarlos y distribuirlos.

El código y el registro de ejecución usan la fuente monoespaciada del sistema operativo.

Escala: números de la historia (hasta 128 px), titular de portada (40–78 px), títulos de sección (35–64 px), subtítulos (20 px), texto (17 px), notas (14 px).

## Componentes

- **Luz piloto** (`.lamp`, `.pilot`, nodos `.dg-node`): círculo con ícono; el rombo indica una decisión.
- **Hoja** (`.sheet`): superficie blanca con borde fino y cuadrícula para diagramas.
- **Cajetín** (`.titleblock`): grilla de etiqueta y valor con borde de tinta.
- **Botón principal** (`.btn--primary`): amarillo de señal con texto en tinta.
- **Etiquetas** (`.tags`): herramientas y tecnologías.
- **Indicador de estado** (`.status-pill`): punto y texto. En desarrollo late en ámbar, Planificado es un aro gris y Listo es verde.
- **Temperatura de un lead** (`.temp`): Hot naranja, Warm ámbar y Cold azul. Son los únicos colores fuera de las luces del tablero, y solo aparecen en el proyecto de gestión de leads.
- **Aviso de simulación** (`.sim-badge`): borde punteado y un rombo amarillo. Acompaña a toda visualización con datos de ejemplo.

## Movimiento

Todo el movimiento cuenta lo mismo: datos que circulan por un circuito y lámparas que se encienden.

- **Portada**: el titular se escribe letra por letra mientras las tarjetas de trabajo (pedidos, mensajes, facturas, notas) flotan en profundidad y se ordenan en un tablero de cuatro columnas. Cada pocos segundos entra una tarjeta, las demás avanzan una columna, se encienden las lámparas y una chispa recorre el riel. Las tarjetas responden un poco al cursor (solo con mouse). Se detiene fuera de pantalla, con la pestaña oculta o con su botón de pausa.
- **Historia al bajar**: el tablero queda fijo, la cámara se acerca a cada parte, los números cuentan, el texto del capítulo activo se enfoca y aparece su tarjeta de ejemplo.
- **Simulación con casos**: prueba de lámparas, pulsos con estela, corriente que sigue fluyendo y ciclo automático por los casos (con botón de pausa).
- **Servicios**: al elegir uno, su mini flujo se enciende paso a paso.
- **Comparación y proceso**: las filas y las etapas se encienden al llegar.
- **Cable conductor**: se carga con el scroll y enciende una lámpara por sección. En el celular se reemplaza por una línea de progreso bajo el encabezado.
- **Cinta de ejemplos**: se mueve despacio, se pausa al pasar el cursor, al enfocarla o con su botón.
- **Casos de estudio**: los diagramas se dibujan una vez al aparecer; "Ejecutar flujo" recorre el camino principal y tocar un paso marca el camino hasta él.
- **Proyecto de leads**: la portada de la tarjeta muestra consultas que se clasifican en Hot, Warm y Cold (se mueve al verse y al pasar el cursor). En el caso de estudio, las consultas recorren los controles hasta el CRM, el pipeline mueve los negocios y escribe el registro, y la secuencia de seguimiento se detiene cuando llega una respuesta. Las simulaciones arrancan al verse, se pausan fuera de pantalla y tienen su botón de pausa; el simulador de puntaje responde a los controles.
- **Cambio de tema**: el nuevo tema se abre en círculo desde el botón.
- **Entre páginas**: fundido corto; la miniatura del proyecto viaja hasta la cabecera del caso.
- Con "reducir movimiento" activado en el sistema, todo aparece en su estado final sin animación: el tablero de la portada armado y quieto, sin ciclo automático, sin cinta en movimiento, sin zoom animado, sin transiciones y con las simulaciones del proyecto de leads en su resultado final (el recorrido de las consultas se muestra como lista).

## Accesibilidad

- Navegación completa con teclado y foco visible.
- Enlace "Saltar al contenido".
- Cada diagrama tiene título, descripción y una versión en texto. En los diagramas interactivos cada paso es un botón: se recorre con Tab, se abre con Enter o Espacio y Escape cierra la ficha.
- El estado de la simulación y los mensajes del formulario se anuncian a lectores de pantalla.
- Todo lo que se mueve solo más de cinco segundos tiene un botón para pausarlo: la portada, la simulación, la cinta y las simulaciones del proyecto de leads.
- Cada simulación del proyecto de leads tiene una versión en texto, y los controles del simulador de puntaje anuncian el nivel elegido.
- Sin JavaScript, el contenido se ve completo: el menú queda abierto, la simulación muestra un caso resuelto y los diagramas se ven estáticos, sin botones que no harían nada.
