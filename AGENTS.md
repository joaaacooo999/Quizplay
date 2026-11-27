# QuizPlay — contexto para Codex

## Proyecto

QuizPlay es un proyecto académico de Desarrollo de Software de la UTN FRTL: una plataforma web de cuestionarios con los modos Music Quiz, Geo Quiz y Trivia. La interfaz debe funcionar en computadoras y en celulares desde el navegador; no se está desarrollando una aplicación móvil nativa.

## Estructura y arquitectura previstas

- `frontend/`: aplicación de interfaz, iniciada con React y Vite.
- `backend/`: carpeta reservada para el servidor futuro. No asumir que ya existe lógica de backend.
- Arquitectura acordada: capas de presentación, negocio y datos, dentro de un esquema cliente-servidor. React corresponde al cliente; Node.js y Express están previstos para el servidor.

Antes de editar, inspeccioná el contenido real del repositorio y respetá su estructura actual. No supongas que el estado descrito aquí reemplaza al código ni a los documentos vigentes.

## Estado conocido

- F01 — Preparación del entorno y estructura inicial: completada y subida al repositorio `joaaacooo999/Quizplay`, rama `main`.
- El frontend inicial se creó con React y Vite; su pantalla inicial todavía era la plantilla de Vite al cerrar F01.
- `backend/` se agregó como carpeta reservada, con `.gitkeep` para que Git la conserve.
- F02 es el diseño visual y la navegación adaptable. Verificar el estado actual del repositorio antes de continuarla.

## Alcance acordado de F02

Diseñar la maqueta y navegación conforme al SRS vigente; definir identidad visual retro, logo, colores, tipografía y componentes compartidos; preparar un menú lateral plegable; adaptar la interfaz a computadoras y celulares en el navegador; e incorporar selector claro/oscuro en el inicio y los paneles.

El estilo retro y el selector claro/oscuro provienen de la descripción de F02. No atribuir esos requisitos al SRS si el documento no los especifica. Para decisiones funcionales, tomar como referencia el SRS vigente (v2.0), la arquitectura (v1.0) y el Gantt de Frontend. Si esos documentos no están disponibles en el repositorio o en la sesión, pedirlos antes de resolver detalles que dependan de ellos.

## Cómo colaborar con el usuario

- Comunicarse en español rioplatense, con instrucciones claras y amables.
- El usuario está aprendiendo: explicar qué hace cada comando y qué resultado debería ver.
- Agrupar varios pasos seguros para avanzar con agilidad, pero indicar que se detenga y comparta el resultado si algo difiere o aparece un error.
- Revisar primero los archivos existentes y hacer cambios acotados, explicando qué cambió y cómo se comprobó.
- No instalar dependencias, cambiar versiones, borrar archivos, hacer commits ni subir cambios a GitHub sin que la tarea lo requiera claramente.
- Al cambiar de computadora, el código se comparte mediante Git/GitHub. Este archivo conserva instrucciones y contexto útil para Codex; no contiene ni sincroniza el historial completo de conversaciones.
- Actualizar este documento cuando se cierre una actividad importante o cambie una decisión del proyecto.

## Continuidad F02/F03 — 11/10/2026

- Las cinco páginas React, navegación adaptable, tema, componentes y servicios de prueba están implementados en el checkout cloud. Los cambios quedan pendientes de revisión del usuario, sin commit/push/despliegue.
- El ZIP de continuidad se leyó fuera del repositorio; no asumir que existe `referencias-f02-f03/` dentro del checkout. SRS v2.0 y arquitectura v1.0 siguen siendo la autoridad funcional y arquitectónica.
- `frontend/docs/F02-F03-verificacion.md` documenta ejecución, flujos, pruebas y diferencias visuales. Los README se conservan sin editar durante F04 y F05. No reutilizar evidencias del HTML como pruebas de React.
- Los servicios viven en `frontend/src/services/`. Cuentas y sesión ficticias duran en memoria; solo el tema persiste. Muestra: `luna@ejemplo.com` / `quizplay`. Una cuenta nueva no hereda su actividad.
- «Probar la maqueta» y sus escenarios están autorizados solo en desarrollo. El panel empieza cerrado. Los estados también se recorren con formularios y pruebas separadas.
- Las reglas definitivas de autenticación, permisos, puntuación y almacenamiento siguen pendientes del backend. No añadir juegos, administración, recuperación automática ni búsqueda de perfiles como parte de F02/F03.
- Scripts adicionales: `test` (Node), `test:browser` (Playwright) y `test:visual` (capturas). La única dependencia añadida es Playwright de desarrollo; se conservaron las versiones existentes.

## Continuidad F04 — 27/11/2026

- Se incorporó al original de Windows el avance de `Quizplay - prueba - f04`, que se conserva como copia independiente. `frontend/docs/F04-verificacion.md` registra la implementación cloud del 13/10 y `frontend/docs/F04-navegador-windows.md` registra el diagnóstico del 14/10. Las trazas y capturas de esas sesiones quedaron en la copia de prueba.
- Playwright inicia Vite en el puerto estricto 5175 sin reutilizar servidores y usa un trabajador por defecto. En PowerShell, usar `npm.cmd run test:browser` para navegador y `npm.cmd test` para servicios.
- En el original se ajustaron las pruebas de búsqueda y geometría de F04 y se estabilizaron cuatro casos de `flows.spec.js`. Los cuatro casos pasaron dos veces en ejecuciones enfocadas. La regresión final aprobó los 37 casos sin reintentos. También pasaron lint, las 10 pruebas de servicios y el build. Las trazas y los resultados se detallan en `frontend/docs/F04-navegador-windows.md`.
- Las cuentas, la sesión y las interacciones del catálogo se simulan en memoria. Solo el tema persiste. «Jugar» muestra un aviso sin crear partidas ni registrar actividad. La autenticación, los permisos y el almacenamiento definitivos siguen pendientes del backend.
- Siguen pendientes la revisión visual del usuario, las capturas de F04 y la prueba en celular físico. El traslado conserva el alcance de F02/F03/F04.

## Correcciones de F03 — 27/11/2026

- Confirmadas e implementadas en el original de Windows. El nombre es obligatorio y se guarda sin espacios exteriores. El avatar usa el nombre del borrador en edición y el guardado en el perfil.
- Para la foto se aceptan JPEG y PNG de hasta 5 MiB y 4096 px por lado. Se comprueba el peso antes de leer y el formato y las dimensiones antes de decodificar. Se conserva el archivo válido tal como se seleccionó. El error mantiene el borrador y la última foto válida.
- La edición protege cambios efectivos al salir por enlaces, menú, Cancelar e historial interno. Para recargar o cerrar se usa el aviso nativo del navegador. Salir cancela operaciones pendientes. En el panel de desarrollo, los escenarios automáticos pueden reemplazarse entre sí y las ediciones manuales mantienen la protección.
- En el registro se exigen de 15 a 64 caracteres, una mayúscula, una minúscula y un número. Se permiten símbolos, espacios, pegado y gestores. Las credenciales existentes conservan sus reglas de ingreso, incluida la cuenta Luna. El panel de prueba sigue cerrado por defecto y reservado a desarrollo.
- Aprobados lint, build, 12 pruebas de servicios y 50 casos de Chromium, incluidos F04 y los recorridos de F03 en ambos temas en escritorio y emulación móvil.
- El usuario confirmó la revisión manual de las cinco correcciones y autorizó su publicación en `main`. El diagnóstico, las verificaciones y el texto propuesto para el SRS v2.0 quedaron en `frontend/docs/F03-correcciones.md`. Se consultaron el SRS v2.0 y la arquitectura v1.0 sin editar los DOCX. Siguen pendientes la comprobación en celular físico y las validaciones de la API real. La copia de prueba de F04 se conserva intacta.
