# Nihon

Lector de manga para escritorio con una interfaz original azul marino, cian y dorada. Electron ejecuta React y un proceso privado de **Suwayomi-Server v2.4.2366** proporciona el motor de extensiones. El objetivo verificado es Windows x64.

[English](README.md) · [Compilación y lanzamiento](docs/RELEASE.md) · [Limitaciones](docs/KNOWN_ISSUES.md)

## Funciones

- Exploración por fuente, búsqueda y filtros, detalles de manga, biblioteca y categorías.
- Cuatro estilos de lectura, progreso guardado y mejora opcional mediante shaders WebGPU/WebGL.
- Novedades, historial, descargas y lectura de capítulos guardados sin conexión.
- Copias de seguridad con validación y confirmación, ajustes, configuración inicial y diagnósticos.
- Controles de teclado/mando, efectos sintetizados originales y paquetes personales de audio/fondos.
- Servidor/JRE fijados y verificados, dirección local privada y cierre del árbol de procesos.

Marcadores de capturas: menú principal; biblioteca con categorías; lector con páginas de prueba originales; Ajustes y Sound Mapper. No se incluyen capturas de manga de terceros.

## Requisitos e instalación

Necesitas Windows de 64 bits, escritorio interactivo y una carpeta de usuario con permisos de escritura. Los ejecutables distribuidos no necesitan permisos de administrador, Node.js ni Java instalado por separado. La aceleración gráfica es opcional. Linux/macOS tienen configuración, pero no se han compilado ni probado.

| Variante | Archivos                                                                    | Primer inicio                                                 |
| -------- | --------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Online   | `Nihon-1.0.0-online-setup-x64.exe`, `Nihon-1.0.0-online-portable-x64.exe`   | Descarga y verifica un archivo de servidor/JRE de unos 344 MB |
| Offline  | `Nihon-1.0.0-offline-setup-x64.exe`, `Nihon-1.0.0-offline-portable-x64.exe` | Usa el servidor/JRE incluido                                  |

Los archivos se generan en `release/online` y `release/offline`. Ejecuta el instalador y elige la carpeta de instalación para tu usuario. La versión portable no requiere instalación y extrae temporalmente sus archivos en cada inicio. **Ambas guardan los datos persistentes en `%APPDATA%\Nihon`**, no junto al ejecutable. El paquete offline elimina únicamente un tono de llamada sin uso del JAR original; conserva el código y las demás entradas comprimidas. Los hashes y la transformación están documentados en [RELEASE.md](docs/RELEASE.md).

El inicio muestra el progreso real de descarga y los estados del servicio. Usa **Show diagnostics** y **Retry** si falla. El asistente inicial permite elegir un paquete de sonido, añadir un repositorio opcional y definir la visibilidad de contenido. Puedes omitirlo y repetirlo desde Ajustes → Acerca de.

Un perfil nuevo no trae repositorios, manga ni contenido. La fuente Local integrada de Suwayomi es normal. Abre **Extensions → Manage repositories**, introduce la URL del índice de un repositorio en el que confíes y pulsa **Add repository**. Instala una extensión, abre Browse y elige una fuente habilitada. Abre un título para leerlo o añadirlo a una categoría de la biblioteca. Nihon avisa sobre la confianza en código de terceros antes de la primera instalación.

Al cerrar la aplicación también se detiene Java. La desinstalación elimina la aplicación y conserva los datos por defecto; ofrece una confirmación independiente para borrarlos. En modo silencioso conserva los datos salvo que se indique `/DELETEUSERDATA`. Los archivos fuera de la carpeta propia de Nihon se conservan.

## Audio y fondos personales

Abre **Settings → Audio → Open packs folder**. Crea `packs/<nombre>/manifest.json` dentro de esa carpeta de datos, con subcarpetas `music`, `sfx` y `wall`. Consulta el esquema de [AUDIO_PACKS.md](docs/AUDIO_PACKS.md), recarga y selecciona el paquete. Sound Mapper permite escuchar archivos y asignar eventos. Los ajustes incluyen volúmenes, silenciamiento, música por pantalla y fondo con ajuste, oscurecimiento, desenfoque o fotograma estático.

Audio: MP3, Ogg, WAV, FLAC y M4A. Fondos: JPG, PNG, WebP, GIF, MP4 y WebM. El audio comienza tras la primera interacción. Sin música se mantiene el silencio; sin fondo se usa el campo de estrellas original. El sonido al cambiar de página está desactivado por defecto; puede reutilizar el cursor al 15% de volumen.

Desde el código fuente puedes copiar tus archivos con:

```powershell
npm run pack:import -- "C:\ruta con espacios\Mis sonidos" --name "Mi paquete"
```

El importador nunca mueve ni modifica los originales. Durante el uso, la aplicación solo lee su carpeta de paquetes. No se deben subir medios personales al repositorio ni incluirlos en el instalador.

## Controles

| Acción               | Teclado         | Mando estándar              |
| -------------------- | --------------- | --------------------------- |
| Mover foco           | Flechas         | Cruceta / palanca izquierda |
| Confirmar / abrir    | Enter           | A                           |
| Volver / cancelar    | Esc             | B                           |
| Cambiar pestaña      | Re Pág / Av Pág | Botones superiores          |
| Acción de biblioteca | X               | X                           |
| Filtros              | Y               | Y                           |
| Pantalla completa    | F11             | Ajustes / acción asignada   |

Los indicadores siguen el último dispositivo utilizado. Ajustes → Controles permite reasignar y detectar conflictos. Los mandos se han probado mediante simulación; falta verificación con hardware físico. Consulta [READER.md](docs/READER.md), [SETTINGS.md](docs/SETTINGS.md) y [THEMING.md](docs/THEMING.md).

## Desarrollo y pruebas

Usa Node.js 24 LTS, mínimo 22.18.0, y npm 10 o superior desde la raíz:

```powershell
npm ci
npm run dev
npm run check
npm run test:integration
npm run dist -- --variant=all
npm run audit:assets
npm run test:packaged
```

`dist` usa online por defecto; `--variant=offline` incluye el servidor/JRE y `--variant=all` genera ambas variantes con instalador y portable. La auditoría inspecciona los ejecutables reales, ASAR, recursos, JAR e historial Git. Los paquetes excluyen medios personales, pruebas, mapas de código y dependencias de desarrollo.

Las pruebas empaquetadas usan perfiles temporales, instalación silenciosa por usuario, inicio real, recuperación de descarga fallida, persistencia y cierre sin procesos sobrantes. No sobrescriben una instalación existente. `npm run codegen` regenera los tipos desde el servidor fijado en ejecución. [RELEASE.md](docs/RELEASE.md) explica firma, CI y versiones; [PERF.md](docs/PERF.md) contiene mediciones. Las actualizaciones automáticas están desactivadas.

## Preguntas y problemas frecuentes

**El servidor no inicia:** consulta Show diagnostics y Retry. El primer inicio online requiere acceso a GitHub y espacio para el archivo y el JRE extraído. El inicio offline o desde caché no necesita esa descarga.

**Puerto ocupado:** el modo automático busca un puerto libre en `127.0.0.1`. Quita la selección manual en Ajustes avanzados o usa otro puerto y reinicia el servicio.

**SmartScreen o antivirus:** los ejecutables locales no están firmados. Comprueba el SHA-256 con `asset-audit.json` de una fuente confiable y revisa la firma/cuarentena. No desactives el antivirus. No se ha certificado el comportamiento en un equipo realmente limpio.

**No hay sonido:** interactúa una vez, revisa volumen/silencio, recarga el paquete y prueba Sound Mapper. El paquete predeterminado no incluye música; los manifiestos inválidos muestran un error.

**Mando no detectado:** enfoca la ventana, conecta un mando estándar y revisa asignaciones/zona muerta. Puedes editar los controles nativos con teclado. Falta comprobar modelos físicos específicos.

**Vulkan no disponible:** los procesos/modelos externos waifu2x y Real-ESRGAN no están implementados ni se descargan. Usa Off, Fast o Quality con shaders; hay alternativas WebGL/suavizado. Las fuentes con desafíos de WebView pueden no funcionar.

**Restaurar una copia:** Ajustes → Backup valida `.tachibk`/`.proto.gz` y crea una copia de seguridad antes de restaurar con confirmación. El servidor limita cancelación e informes. Falta una copia personal poblada para verificar biblioteca/progreso; véase [BACKUPS.md](docs/BACKUPS.md).

**Prueba de equipo limpio:** es parcial, con carpetas de entorno aisladas, sin administrador ni Windows Sandbox. No cubre Defender/SmartScreen, componentes ausentes ni instalaciones para toda la máquina. La prueba real en otro PC/VM sigue pendiente en [KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

## Licencias y responsabilidad

Ajustes → Acerca de muestra avisos generados de npm y binarios. La distribución incluye los avisos Electron/Chromium, Suwayomi MPL-2.0, componentes del JRE y shaders MIT. [CREDITS.md](docs/CREDITS.md) registra sus fuentes. No se concede ningún derecho sobre medios o extensiones de terceros.

Este proyecto **no proporciona ni respalda extensiones o contenido de terceros**. Cada usuario es responsable de los repositorios, código y contenido que instala o lee. Nihon no está afiliado a **Square Enix, Disney, Tachiyomi/Mihon ni Suwayomi**. El nombre, icono, geometría de interfaz y sonidos sintetizados son originales; no se incluyen logotipos, fuentes, personajes, texturas copiadas ni música de juegos.
