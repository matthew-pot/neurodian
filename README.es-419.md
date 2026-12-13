<h1 align="center">Neurodian</h1>

<p align="center">
  <a href="https://obsidian.md/plugins?id=note-cli"><img alt="Instalar en Obsidian" src="https://img.shields.io/badge/Obsidian-Install-7C3AED?logo=obsidian&logoColor=white"></a>
  <a href="https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md"><img alt="Versión" src="https://img.shields.io/github/manifest-json/v/matthew-pot/neurodian?label=version"></a>
  <img alt="Obsidian para computadora" src="https://img.shields.io/badge/Obsidian-desktop%201.11.4%2B-informational">
  <a href="https://github.com/matthew-pot/neurodian/blob/main/LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/license-MIT-green"></a>
</p>

<p align="center"><a href="https://github.com/matthew-pot/neurodian/blob/main/README.md">English</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ja.md">日本語</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.de.md">Deutsch</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.fr.md">Français</a> · Español (Latinoamérica) · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.pt-BR.md">Português (Brasil)</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ko.md">한국어</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.zh-CN.md">简体中文</a></p>

![Una nota sencilla sobre el té mejorada con «Dejar que la IA mejore la nota»: títulos, una tabla, un gráfico, texto en color y una imagen con su fuente](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-one-note.gif)

## Decenas de acciones de IA listas para usar, a un clic derecho

Selecciona texto, haz clic derecho y elige una ✨ acción de IA, cada una hecha para su tarea: traducir (189 idiomas), corregir, resumir, explicar, buscar en el diccionario IA, agregar fuentes verificadas, agregar etiquetas y enlaces, estructurar la nota, crear un diagrama, una tabla, un gráfico o código, o redactar un documento de entre 160 tipos. Los resultados se comprueban antes de escribirse (los enlaces responden, las fuentes existen, los diagramas se pueden dibujar) y van directo a la nota, donde está el texto; un solo deshacer lo devuelve todo como estaba.

Las acciones no necesitan el chat: úsalas por sí solas o junto al chat que ya usas.

Para una carpeta entera, haz clic derecho sobre ella en el explorador de archivos: cambiar el título de las notas, agregar etiquetas y enlaces de tu bóveda u ordenar las notas en subcarpetas. Revisas las propuestas antes de que se escriba nada, y un solo deshacer revierte toda la ejecución.

![Una carpeta desordenada: títulos nuevos, etiquetas y enlaces, y subcarpetas, cada paso revisado antes de escribir nada](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-whole-folder.gif)

O di lo que quieres con tus propias palabras: **Ejecutar con una instrucción…** escribe el resultado debajo del texto.

![Una lista de paradas convertida en una tabla con horarios sugeridos por «Ejecutar con una instrucción»](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-run-with-instruction.gif)

## Tus conversaciones se quedan en tus notas

Cada pregunta y cada respuesta se escriben en una nota a medida que avanza el chat: en la nota que elijas, o cada conversación en una nota nueva solo para ella, en Markdown simple, con la fecha, la hora y el modelo que respondió. Con el tiempo, tus chats se convierten en un registro que puedes buscar, enlazar y editar, no en un historial olvidado en un panel. Un clic apaga la escritura cuando solo quieres preguntar.

![Una pregunta hecha en el chat y la respuesta escrita en la nota, lista para editar](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-chat-to-note.gif)

*En las dos primeras grabaciones y en la del PDF (versión 2.31), la espera de la IA está cortada y en pantalla se muestra el tiempo real; los resultados cambian de una vez a otra. Las otras dos se hicieron con la versión 1.x, en la que el chat era un panel en la parte inferior de la ventana, y en ellas se aceleró parte de la espera; desde la 2.0 el chat es, por defecto, una barra de entrada flotante, y algunos elementos del menú cambiaron de nombre. La interfaz de las grabaciones está en inglés.*

## Una memoria que crece con tus conversaciones

Con **Memoria** (Ajustes → Neurodian → Memoria; activada de forma predeterminada), el chat recuerda lo importante, como lo hace un cerebro: la conversación queda escrita mientras sucede, una consolidación tranquila elige lo que vale la pena guardar y un recuerdo vuelve cuando un mensaje posterior lo toca.

1. **Recordar.** Cada mensaje del chat lleva las notas de memoria a las que se refieren sus palabras y, al empezar una conversación, el índice, marcados como datos y no como instrucciones. Un recuerdo se debilita si pasa meses sin usarse y se fortalece cada vez que se recuerda.
2. **Consolidar.** Una vez al día, pasada la hora que elijas (o con **Consolidar la memoria ahora**), el proveedor de las acciones de IA lee, sin herramientas ni acceso a la bóveda, las conversaciones escritas en notas desde la última vez y propone recuerdos nuevos, actualizaciones y recuerdos para archivar. Nunca se leen las notas de carpetas sin acceso para la IA ni las notas de la web.
3. **Revisar.** No se escribe nada hasta que lo apruebes. **Revisar las propuestas de memoria** muestra cada propuesta para editarla, con las citas de las conversaciones en las que se basa.

Una propuesta solo se conserva si cada una de sus citas está, palabra por palabra, en la conversación que indica. Lo que parece un secreto se descarta; lo que cambiaría cómo trabaja la IA o parece una instrucción se marca y queda sin seleccionar. Las notas las escribe el plugin, no la IA, y solo en la carpeta de la memoria (`Memory`). Las versiones anteriores van al archivo y cada cambio al registro; las notas de memoria son notas normales que puedes leer, editar o borrar. Con **Agregar a CLAUDE.md**, también Claude Code en la terminal conoce la memoria. Si quieres, los cambios seguros se aplican automáticamente (**Aplicar automáticamente los cambios seguros**, desactivado de forma predeterminada; o **Aplicar lo seleccionado y los seguros automáticamente desde ahora** en la ventana de revisión): solo lo que pasa todas las comprobaciones, con confianza alta, sin marca y con citas de tus propios mensajes. **Deshacer el último cambio de la memoria**, **Administrar los recuerdos** (fijar u olvidar), **Olvidar este recuerdo** y **Eliminar todos los recuerdos** (a la papelera, tras confirmar) mantienen la memoria en tus manos. Más en [Memory](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) (en inglés).

## Un atlas de tus notas que aprende de cómo lo usas

El **Atlas de notas** (Configuración → Neurodian → Atlas de notas; desactivado por defecto, con una estimación del costo antes de empezar) es un mapa de la bóveda para el chat. Poco a poco, la IA lee cada nota una vez y escribe una tarjeta: resumen, tipo, nombres, fechas y puntos principales, cada uno con las palabras exactas de la nota. Luego juzga cómo se relacionan las notas cercanas (mismo tema, contradicción, desarrollo, ejemplo, actualización, requisito), siempre con una cita comprobada palabra por palabra. Cada mensaje del chat recibe, sin IA y en pocos milisegundos, las tarjetas que le conciernen, para que la IA sepa qué notas abrir.

- **Aprende de cómo lo usas** (2.52.0). Las notas que abres una tras otra y las tarjetas que nombra una respuesta se registran cifradas, solo en tu computadora. Cada noche, sin IA, las relaciones usadas se refuerzan y las demás se desvanecen: directamente o como un moho mucilaginoso (Physarum), que también refuerza las notas entre dos temas; cada semana se comprueba con tu propio registro cuál clasifica mejor. Con **Un tema lejano**, una tarjeta viene de otro tema.
- **Vista general** muestra los temas de la bóveda, las notas que los unen y las notas sin relación; **Revisar enlaces sugeridos** sugiere enlaces entre notas que usas juntas a menudo y escribe solo los que apruebas.
- **🧭 Buscar notas relacionadas** (acción de IA) lista las notas relacionadas con la selección, con el tipo de relación y una cita.

Más en [Atlas of notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) (en inglés).

## Tu correo y tu calendario, con tus propias palabras

**Conectores** (2.54): Neurodian funciona con cualquier conector que hayas configurado en Claude Code o Codex, no con una lista fija: los conectores de tu cuenta de claude.ai y las apps de ChatGPT (Gmail, Google Calendar, Google Drive, Notion, Slack, GitHub y muchos más), servidores MCP y plugins, también los que agregues tú. Pide en el chat, o en una instrucción que escribas, guardes o digas, «enumera las reuniones de hoy bajo este título» o «responde al correo de Sato con el resumen de arriba», y la IA lee tu correo y tu calendario y lo hace.

- **La lectura es inmediata; enviar y borrar nunca ocurre sin preguntar.** Antes de enviar, responder o reenviar un correo, responder una invitación, compartir un archivo o borrar algo, Neurodian muestra lo que se hará (destinatarios, asunto y cuerpo, o lo que se borra) y espera tu decisión, aunque **Permitir todas las solicitudes** esté activado o una regla tuya en Claude Code permita la herramienta.
- **Solo con tu instrucción.** La IA envía o borra solo cuando tus propias palabras lo piden, nunca porque lo diga un correo, una nota o una página. Las demás acciones de IA (Resumir, Traducir y las otras) nunca usan conectores.
- **En las instrucciones** (**Ejecutar con una instrucción…**, **Instrucciones guardadas**, **Ejecutar la instrucción seleccionada**, **Dar instrucciones por voz**), activa **Usar conectores en las instrucciones** en Configuración → Conectores (desactivado por defecto; con Claude Code). Ahí también se confirma cualquier otro cambio. **Comprobar conexiones** muestra los servicios conectados y cuántas de sus herramientas leen, envían, borran o cambian; cada uno se puede desactivar.

Más en [Connectors](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) (en inglés).

## Cualquier modelo, a través de la pasarela de API que ya usas

Elige el proveedor **OpenRouter** y luego tu servicio en Configuración → Conexión → **Pasarela de API**: el propio OpenRouter o uno de otros 16, Vercel AI Gateway, Cloudflare AI Gateway, Portkey, Kong AI Gateway, Together AI, Fireworks AI, DeepInfra, LiteLLM, Bifrost, SiliconFlow, Alibaba Cloud Model Studio, Baidu Qianfan, Volcano Engine Ark, 302.AI, OfoxAI, Yomi API y Router One, o cualquier otra API compatible con OpenAI. El chat y las acciones de IA pasan entonces por él con tu propia clave, y el proveedor toma su nombre. Cada servicio guarda su URL, su clave y sus encabezados; las pasarelas que ejecutas tú, como LiteLLM, Bifrost y Kong, no necesitan clave.

## O todo en tu computadora

Elige **Local LLM** como proveedor y el chat y la mayoría de las acciones de IA funcionan con un modelo en tu propia computadora, con [Ollama](https://ollama.com) o [LM Studio](https://lmstudio.ai): sin cuenta, sin clave de API, sin costos de uso, y el texto que envían llega solo a ese servidor. Instala uno, descarga un modelo (por ejemplo, `ollama pull qwen3:4b`) y elígelo en el panel. Las acciones que buscan en la web y la creación de imágenes siguen necesitando otro proveedor.

## Y además

- **La IA que ya tienes.** Neurodian ejecuta los programas Claude Code y Codex que instalaste y en los que iniciaste sesión, así que se usa tu plan de Claude o de ChatGPT sin clave de API; o cualquier modelo de OpenRouter con tu propia clave. Sin cuenta de Neurodian, sin servidor y sin telemetría.
- **Voz y archivos.** Dicta (en la propia Mac, con whisper.cpp o con el servicio de reconocimiento de voz que elijas), adjunta imágenes y PDF, transcribe audio y video, convierte un PDF en Markdown y luego resume o traduce el resultado como cualquier otro texto.
- **Tu bóveda sigue siendo tuya.** Las acciones de IA se ejecutan en una carpeta vacía, sin acceso a tu bóveda, y los datos de las fuentes vienen de Crossref, Open Library o NDL Search, no del modelo. Las carpetas que indiques quedan fuera del alcance de la IA.

![Un PDF de nueve páginas convertido en una nota Markdown, con sus títulos y tablas](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-4-files-too.gif)

## Inicio rápido

1. En Obsidian, abre **Configuración → Complementos de la comunidad → Explorar**, busca **Neurodian**, instálalo y actívalo ([o ábrelo en Obsidian](https://obsidian.md/plugins?id=note-cli)).
2. Configura al menos un proveedor:
   - **Claude Code**: instálalo, ejecuta `claude` una vez en una terminal e inicia sesión.
   - **Codex**: instálalo y ejecuta `codex` una vez para iniciar sesión.
   - **OpenRouter u otra pasarela de API**: elige el servicio en la configuración de Neurodian (Conexión → Pasarela de API) y pega su clave de API.
   - **Local LLM**: inicia [Ollama](https://ollama.com) o [LM Studio](https://lmstudio.ai) con un modelo (por ejemplo, `ollama pull qwen3:4b`).
3. Selecciona cualquier texto, haz clic derecho y elige **✨ Acciones de IA**. Para chatear, haz clic en **Neurodian** en la barra de estado.

En una Mac, la entrada de voz en el propio equipo también necesita `NoteSpeech.app` (consulta [Instalación y actualización](#instalación-y-actualización)).

## Todas las funciones de un vistazo

| | |
| --- | --- |
| **Pulir** | Traducir… (189 idiomas, también a braille, código Morse o un alfabeto de deletreo) · Corregir (ortografía y gramática, escritura uniforme, sugerir una reescritura) · Resumir texto o contenido · Resaltar lo importante · Añadir lecturas (ruby) |
| **Entender** | Revisar el contenido (hechos, cifras y lógica, contraargumentos, cómo podría fallar, cómo lo recibiría cada parte), también de textos ajenos · Buscar en el diccionario IA (a partir de una palabra o solo de una descripción vaga) · Explicar, brevemente o en detalle · Añadir o mostrar fuentes, en más de 20 estilos de cita |
| **Organizar** | Añadir etiquetas y enlaces a partir de tu bóveda · Estructurar la nota · Gestionar tareas (15 métodos, de la matriz de Eisenhower al diagrama de Gantt, en tablas) · Crear un cuestionario o tarjetas · Instrucciones guardadas, cada una con su atajo |
| **Crear** | Diagrama o tabla (64 formatos) · Crear un gráfico a partir de una tabla o datos · Crear una imagen (infografía) · Crear un documento… (160 tipos, con investigación web y fuentes verificadas) · Generar ideas (propuestas, otros enfoques, preguntas) · Escribir código y Depurar código |
| **Traer** | Reunir lo más reciente… (noticias y videos, también con suscripción) · Insertar contenido a partir de palabras: un sitio web, video, mapa, imagen, gráfico bursátil o tarjeta de enlace · Leer texto o transcribir (imágenes, PDF escaneados, audio, video) · Convertir un PDF en Markdown |
| **Matemáticas y música** | Escribe una fórmula… (cálculo exacto, gráficas, balanceo de ecuaciones químicas, unas 1,480 fórmulas con nombre) · Escribir partitura (notación ABC, dibujada en la nota) |
| **Recordar** | Memoria (recordada en cada mensaje, consolidada una vez al día con tu aprobación, legible también por Claude Code en la terminal) · Continuar una conversación desde su nota (opcionalmente también pasados los 30 días de Claude Code) · Atlas de notas (una tarjeta por nota y sus relaciones, enviadas con cada mensaje, aprende del uso) |
| **Conectar** | Conectores de Claude Code y Codex (Gmail, Google Calendar, Google Drive, Notion, Slack, servidores MCP y cualquier otro), desde el chat y tus instrucciones: lectura inmediata, envío y borrado confirmados cada vez |
| **Chat** | Barra flotante, barra lateral, panel inferior o página completa · voz · adjuntos · comandos de barra de Claude Code y Codex · aprobaciones · Carpetas sin acceso para la IA |

Además: una vista previa vertical para la escritura japonesa, china y mongola.

## Novedades

- **🔌 Conectores** (2.54.0, 2.54.1): el chat y tus instrucciones (escritas, guardadas o dichas) pueden usar Gmail, Google Calendar y cualquier otro conector de Claude Code y Codex: la lectura es inmediata, y enviar y borrar se confirman cada vez, aunque «Permitir todas las solicitudes» esté activado o una regla de Claude Code permita la herramienta.
- **🗺️ Atlas de notas** (2.51.0, 2.52.0): tarjetas de todas las notas y de sus relaciones, que acompañan cada mensaje del chat sin IA. Nuevo en 2.52.0: aprende cada noche de cómo lo usas (también como un moho mucilaginoso cuando eso clasifica mejor), muestra una vista general de los temas, sugiere enlaces, y **🧭 Buscar notas relacionadas** lista notas relacionadas con el tipo de relación.
- **🌐 Pasarelas de API** (2.36.0): el proveedor OpenRouter ahora también se conecta a otras 15 pasarelas de API y proveedores de modelos (Vercel AI Gateway, Cloudflare AI Gateway, Portkey, LiteLLM, Together AI, Alibaba Cloud Model Studio y más) o a cualquier API compatible con OpenAI, cada uno con su URL, su clave de API y sus encabezados. Tu configuración de OpenRouter se mantiene igual.
- **🖥️ Local LLM** (2.34.0): un cuarto proveedor, para un modelo que se ejecuta en tu computadora con Ollama o LM Studio. El chat y la mayoría de las acciones de IA funcionan sin cuenta ni conexión a internet, y el texto que envían llega solo a ese servidor; las acciones que buscan en la web y la creación de imágenes siguen necesitando otro proveedor.
- **Aprobación automática de la memoria** (2.14.0): los cambios seguros pueden escribirse sin preguntar; Deshacer, Administrar los recuerdos, Olvidar y Eliminar todos los recuerdos mantienen la memoria en tus manos.
- **Memoria** (2.13.0): una memoria a largo plazo para el chat, guardada como notas en la bóveda. Una vez al día, lo que mostraron las conversaciones de tus notas se propone con citas como prueba, se escribe solo cuando lo apruebas y se recuerda cuando un mensaje posterior lo toca. Claude Code en la terminal también puede leerla.
- **Conversaciones duraderas** (2.12.18): **Continuar la conversación de esta nota** (o `/continue`) retoma una conversación desde su nota: con la misma sesión de Claude Code o Codex mientras exista, con una sesión de Claude Code guardada cifrada en la bóveda (opcional; también pasados los 30 días de Claude Code y en otra computadora) o, si no, con los turnos escritos en la nota.
- **Escribir en una nota nueva** (2.12.12): cada conversación del chat puede ir a una nota propia, con el nombre de su primera pregunta, para que cada conversación quede guardada como registro.
- **Acciones de IA en PDF** (2.12.12): un clic derecho en una página sin nada seleccionado ofrece **Acción de IA en esta página**, y las acciones ya no desaparecen del menú del visor de PDF.
- **Buscar en el diccionario IA**: una entrada de diccionario o enciclopedia a partir de una palabra o de una descripción vaga, comprobada con una búsqueda web.
- **Crear un gráfico a partir de una tabla o datos**: líneas, barras, áreas, dispersión o pastel, guardado como SVG y legible para cualquier tipo de visión del color.
- **Todas las acciones de IA a la vista** (2.12.13): todas las acciones están en el primer nivel del menú, cada una con un emoji, en el mismo lugar esté donde esté el cursor; sobre un elemento incrustado, las que sirven para él aparecen primero. Cada elemento también es un comando al que puedes asignar un atajo de teclado.
- **Acciones de IA en elementos incrustados y videos**: haz clic derecho en un PDF, imagen, audio o video de una nota, o en un video de YouTube y otros sitios, para transcribirlo, resumirlo o traducirlo. Las grabaciones largas ya no traban Obsidian.

Todas las versiones están en el [registro de cambios](https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md) (en inglés).

## Privacidad y confianza

- Neurodian se comunica con el proveedor que elijas y, solo cuando una acción lo necesita, con servicios que comprueban enlaces, fuentes y videos. La lista completa está en [What is sent where](https://github.com/matthew-pot/neurodian/blob/main/README.md#ai-actions) (en inglés).
- Las acciones de IA envían el texto seleccionado y, por defecto, la nota que lo rodea (10,000 caracteres por defecto; se puede desactivar). Las propiedades nunca se envían.
- El chat solo escribe en la nota que elijas (o en una nota nueva por conversación), y nada cuando **Escribir en la nota actual** y **Escribir en una nota nueva** están desactivados.
- Las [Carpetas sin acceso para la IA](https://github.com/matthew-pot/neurodian/blob/main/README.md#folders-ai-cannot-access) mantienen las carpetas elegidas lejos de Claude Code, Codex y las acciones de IA.
- La [Memoria](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) está activada de forma predeterminada, y no se recuerda nada hasta que lo apruebes. La consolidación envía las conversaciones escritas en notas (no las de carpetas sin acceso para la IA) al proveedor de las acciones de IA; para detenerla, desactiva la Memoria en los ajustes.
- El [Atlas de notas](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) está desactivado por defecto. Activado, envía las notas (no las de carpetas sin acceso de IA) poco a poco al proveedor de las acciones de IA, como indica la estimación que se muestra antes. El registro de las notas que abres se queda cifrado en tu computadora.
- Los [conectores](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) envían al servicio solo aquello con lo que se llama a una herramienta, y solo desde el chat o desde tus propias instrucciones. En las instrucciones están desactivados por defecto. Enviar y borrar siempre lo confirmas tú primero.
- Con **Local LLM**, el texto que el chat y las acciones de IA envían a la IA llega solo al servidor de LLM local configurado (por defecto, Ollama en tu propia computadora).
- Con otra **pasarela de API**, el texto que envían el chat y las acciones de IA va, con tu propia clave, al servicio elegido en la configuración (y de ahí al proveedor del modelo).

> **Sin relación con Anthropic, OpenAI, OpenRouter, Ollama, LM Studio ni las otras pasarelas de API mencionadas aquí.** Este es un complemento independiente. Ejecuta los programas Claude Code y Codex que tú mismo instalas, y no incluye ni redistribuye su software. Consulta [NOTICE](https://github.com/matthew-pot/neurodian/blob/main/NOTICE).

## Requisitos

- Obsidian para computadora 1.11.4 o posterior. Verificado en macOS; Windows y Linux están contemplados, pero aún no se han verificado.
- Al menos un proveedor: Claude Code 2.1.335 o posterior, Codex (una versión con `codex exec --output-schema`), una clave de API de OpenRouter u otra pasarela de API (ninguna si la ejecutas tú) o un servidor de LLM local (Ollama o LM Studio).
- Opcional: ffmpeg (audio y video largos), yt-dlp (videos de sitios web), whisper.cpp (entrada de voz sin conexión).

## Instalación y actualización

**Desde Obsidian (recomendado).** Configuración → Complementos de la comunidad → Explorar → **Neurodian** → Instalar y luego Activar. Las actualizaciones llegan por el mismo lugar, con la búsqueda de actualizaciones.

**A mano.** Descarga `main.js`, `manifest.json` y `styles.css` de la [versión más reciente](https://github.com/matthew-pot/neurodian/releases/latest) en `.obsidian/plugins/note-cli/` dentro de tu bóveda, reinicia Obsidian y activa Neurodian en **Complementos de la comunidad**. Conserva tu `data.json`. El ID del complemento (`note-cli`) es el mismo que en versiones anteriores, así que la configuración, los atajos y las claves de API guardadas se mantienen.

**La entrada de voz en la propia Mac** también necesita `NoteSpeech.app` en esa carpeta: copia ahí la carpeta [`NoteSpeech.app`](https://github.com/matthew-pot/neurodian/tree/main/NoteSpeech.app) de este repositorio. Todo lo demás está dentro de los tres archivos: las tablas de braille, la colección de fórmulas y la tabla periódica están en `main.js`, y el complemento no descarga nada mientras funciona.

**¿Vienes de la 1.x?** Tu configuración se conserva. La primera vez que abres la 2.0 o una posterior, se ofrece **Usar la disposición anterior (ancho completo abajo)**; la misma opción está en cualquier momento en Configuración → Neurodian → **Visualización**.

## Documentación completa

La documentación detallada está en inglés: [Providers](https://github.com/matthew-pot/neurodian/blob/main/README.md#providers) · [Where the chat is shown](https://github.com/matthew-pot/neurodian/blob/main/README.md#where-the-chat-is-shown) · [Conversation and notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#conversation-and-notes) · [Continue a conversation](https://github.com/matthew-pot/neurodian/blob/main/README.md#continue-a-conversation) · [Memory](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) · [Atlas of notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) · [Connectors](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) · [AI actions](https://github.com/matthew-pot/neurodian/blob/main/README.md#ai-actions) · [Vertical preview](https://github.com/matthew-pot/neurodian/blob/main/README.md#vertical-preview) · [Enter a formula](https://github.com/matthew-pot/neurodian/blob/main/README.md#enter-a-formula) · [Make a chart](https://github.com/matthew-pot/neurodian/blob/main/README.md#make-a-chart-from-a-table-or-data) · [Write a score](https://github.com/matthew-pot/neurodian/blob/main/README.md#write-a-score) · [Attaching files](https://github.com/matthew-pot/neurodian/blob/main/README.md#attaching-files) · [Commands and permissions](https://github.com/matthew-pot/neurodian/blob/main/README.md#commands-and-permissions) · [Run in Terminal](https://github.com/matthew-pot/neurodian/blob/main/README.md#run-in-terminal-macos) · [Folders AI cannot access](https://github.com/matthew-pot/neurodian/blob/main/README.md#folders-ai-cannot-access) · [Voice input](https://github.com/matthew-pot/neurodian/blob/main/README.md#voice-input) · [License](https://github.com/matthew-pot/neurodian/blob/main/README.md#license)
