# F04 — Categorías, búsqueda y fichas

Implementación del 13/10/2026, pendiente de revisión del usuario. Sin commit, push, PR ni despliegue.

## Base y conservación

- Entorno: Linux cloud, Bash, `/workspace/Quizplay`, rama `work`, remoto `joaaacooo999/Quizplay`. El estado inicial de Git estaba limpio (0 entradas; HEAD `2764707`); no contenía F02/F03. No representa el estado de Windows ni permite verificar allí las 36 entradas informadas previamente.
- Windows sigue siendo una copia independiente: `C:\Users\estudiante\Desktop\pro_quizplay\Quizplay`, rama informada `revision-f02-f03`. No se accedió a ella ni se cambió de rama.
- Se inspeccionó el adjunto vigente `QuizPlay-F03-revision.zip` en una carpeta temporal. Sus rutas usan separadores Windows y están relativas a `frontend`, salvo `AGENTS.md`, que corresponde a la raíz. Se compararon los archivos antes de incorporarlos; las diferencias cloud eran la plantilla anterior, sin trabajo divergente pendiente.
- En la primera entrega se incorporó solo lo incluido en el paquete. Se conservaron configuración, documentación, public y demás archivos externos al ZIP. No se copió ni editó ningún README (incluido el README de fuentes del paquete). Las licencias OFL y fuentes originales sí están presentes.
- Se confirmaron Inicio, Registro, Ingreso, Perfil y Edición de perfil; panel de desarrollo; logo completo y Q original; servicios de cuenta, búsqueda normalizada y pruebas. Access, EditProfile, mockAccountService, escenarios originales de cuenta y recursos originales se conservan.
- `package.json` y `package-lock.json` coinciden **byte por byte** con el ZIP revisado, incluyendo las correcciones previas de dependencias. Se ejecutó `npm ci` para instalar ese lock; no se actualizó ninguna dependencia ni se ejecutó otro audit fix.
- SHA-256: package.json `fec6b6065d0da79f03898d7381e142a24aa65690fb84ce4c8f197da26d53c3b5`; package-lock.json `8419dc47043f1858eca1f4a7a1aac136c374c2bd06494e33d055e1806470c91c`.
- Al cierre hay 48 entradas de archivos modificados/nuevos en cloud, incluyendo la base F02/F03 recuperada; no corresponde a la cantidad de pendientes en Windows.
- El diff contra GitHub incluye la recuperación de F02/F03. Para trasladar F04 a la copia local, usar el incremental corregido y su inventario: React se compara con el ZIP F03; los cuatro archivos de compatibilidad se comparan con los adjuntos locales de Windows. No sustituir toda la carpeta con el checkout cloud.

## Materiales y decisiones

Se leyó el SRS v2.0 adjunto en **PDF** (`SRS_QuizPlay_v2_0 (1).pdf`), la arquitectura v1.0 en DOCX y el PNG del Gantt visible en el mensaje. No fue necesario pedir otra copia. El Gantt separa F04 de F05, juego, resultados y comunidad/administración; sus fechas son planificación, no evidencia de ejecución.

| Referencia | Aplicación en F04 |
| --- | --- |
| RF-03/04 | Tres modos; categorías propias; selección pública y URL recuperable. |
| RF-05 | Tarjeta con título, portada, modo y categoría; ficha con autor, creación, descripción opcional, partidas, media/cantidad e indicador de la cuenta activa. |
| RF-20 | Búsqueda pública general y por modo/categoría; cuatro secciones calculadas. |
| RF-12 | Exclusión de pendientes y descartadas en ambos rankings y en “Ya jugaste”. |
| RF-33 | Comentarios públicos, reacciones emoji y valoración entera de 1–5; requieren sesión simulada. |
| RF-34 | Guardar/retirar por cuenta y consulta desde “Mis guardados” en Perfil; enlace directo disponible a invitados. |
| RF-35 y 2.2 | Reporte público con descripción, identificador, título, modo, categoría y contexto `questionnaire`; sin panel administrativo. |
| Arquitectura | Presentación React, adaptador de catálogo sustituible por API futura; no backend ni almacenamiento real. |

“Jugar” invoca una operación simulada que devuelve un aviso explícito. No crea partidas, resultados, estadísticas ni actividad. No se implementaron F05, desafíos musicales, búsquedas de respuestas durante partidas, moderación ni administración.

## Datos y cálculo de secciones

`src/data/catalog.js` contiene doce cuestionarios públicos (cuatro por modo) y uno no disponible. Cada modo tiene tres categorías ficticias: dos con contenido y una vacía. El cuarto cuestionario no tiene descripción, partidas finalizadas ni valoraciones. Las portadas locales son ejemplos SVG nuevos; no reemplazan logos originales.

La referencia fija es **08/10/2026 23:59:59.999, UTC−3**, coherente con el corte de actividad de la muestra de perfil heredada. Tendencias usa el intervalo `(referencia − 7 × 24 horas, referencia]`: del 02/10 al cierre del 08/10. No usa el reloj real del equipo ni números de tendencia cargados a mano. Cada partida tiene estado y fecha; se cuentan registros `finished` dentro de la ventana. Las fechas posteriores a la referencia se excluyen también del acumulado del ejemplo. Hay pruebas exactas de ambos límites.

Para cada modo, los cuestionarios 1/2/3/4 tienen respectivamente **20/11/6/0** finalizadas acumuladas y **2/8/1/0** durante la ventana. Por eso Populares empieza por el 1 y Tendencias por el 2. Recientes ordena por `addedAt` (4, 3, 2, 1), independiente de `createdAt`. Editor selecciona el 3. Los empates mantienen orden determinista por identificador.

La cuenta de muestra tiene partidas finalizadas asociadas a `sample-player`; las cuentas nuevas usan su identidad independiente y no heredan esa actividad, guardados, reacciones o votos. Los comentarios y agregados de valoraciones/reacciones son públicos. Un voto nuevo aumenta la cantidad; modificar el voto de la misma cuenta recalcula la media sin duplicar la cantidad. Ausencia de votos se expresa como `null`/“Sin valoraciones”, nunca cero estrellas.

## Servicios, rutas y estados

- `mockCatalogService` concentra consultas, filtros, ordenamientos, permisos simulados e interacciones. Los métodos reciben `AbortSignal`. Se valida nuevamente la identidad después de la espera y antes de mutar; un cambio de cuenta invalida la operación.
- La UI cancela operaciones al salir y descarta respuestas antiguas incluso si una futura API ignorase la cancelación. Los errores dejan los datos sin cambios y permiten reintentar; los mensajes de éxito aparecen solo tras una operación exitosa.
- Todo dura en memoria, incluida la cuenta y la sesión. Recargar elimina los cambios. Solo se persiste `quizplay-theme`; no se usa localStorage/sessionStorage para cuentas o interacciones.
- Rutas: `/`, `/modos/music`, `/modos/geo`, `/modos/trivia`, `/cuestionarios/music-1`, etc. `?categoria=rock&q=...` conserva filtros. La búsqueda sigue siendo inmediata y tolera tildes/mayúsculas; `replaceState` actualiza el texto sin crear una entrada por tecla. Cambiar categoría, abrir modo o ficha agrega una entrada de History API. Atrás/adelante y recarga recuperan la selección desde la URL.
- Un enlace compartido utiliza el origen actual y el ID de la ficha. El servidor futuro deberá servir `index.html` para rutas SPA. Se verificó con Vite dev y preview. Compartir un enlace local requiere que el destinatario tenga acceso a ese servidor; no se publicó un sitio.
- Compartir primero ofrece el enlace. “Enlace copiado” aparece solo si Clipboard API resuelve; ante rechazo se mantiene un campo seleccionable para copia manual.
- El panel de desarrollo sigue cerrado inicialmente. F04 añade carga retenida, error de consulta una vez, catálogo vacío y fallo de la próxima interacción. Cambiar estado desmonta/cancela lo pendiente. Producción elimina el panel, módulos de escenarios y credenciales de muestra. El catálogo ficticio sí permanece, porque todavía no existe API.

## Archivos de F04

Rutas relativas a la raíz del repositorio; no incluyen los archivos F02/F03 recuperados sin cambios.

| Archivos | Propósito |
| --- | --- |
| `AGENTS.md` | Aclaración acotada de continuidad, panel autorizado y prohibición vigente de actualizar README. |
| `frontend/src/App.jsx` | History API con query, modos, fichas, títulos y montaje/cancelación por selección/cuenta. |
| `frontend/src/App.css` | Catálogo, portadas, ficha, formularios, reacciones y adaptación a ambos temas/tamaños. |
| `frontend/src/components/Layout.jsx` | Enlaces a modos e identificación activa; referencias de navegación. |
| `frontend/src/components/ui.jsx` | Incluir textarea/select en el ciclo de foco del diálogo compartido. |
| `frontend/src/components/Catalog.jsx` | Tarjetas, secciones, estados de carga/error/vacío y lista de guardados. |
| `frontend/src/hooks/useCatalogRequest.js` | Ciclo cancelable de consulta y reintento. |
| `frontend/src/pages/Home.jsx` | Búsqueda general y tarjetas conectadas al catálogo F04. |
| `frontend/src/pages/Explore.jsx` | Búsqueda específica, categorías y cuatro secciones. |
| `frontend/src/pages/QuizDetail.jsx` | Ficha e interacciones acotadas, permisos, diálogos y feedback. |
| `frontend/src/pages/Profile.jsx` | Consultar los guardados reales de la simulación; evita la lista de guardados estática. |
| `frontend/src/data/catalog.js` | Datos ficticios, partidas fechadas y valoraciones iniciales. |
| `frontend/src/services/mockCatalogService.js` | Contrato y lógica del adaptador en memoria. |
| `frontend/src/services/catalogService.js` | Conexión al servicio de cuenta y escenarios solo DEV. |
| `frontend/src/services/sampleSearch.js` | Reutilizar la normalización original en el nuevo catálogo; conserva el helper anterior. |
| `frontend/src/development/DevPanel.jsx`, `catalogScenarios.js` | Escenarios F04; sin credenciales reales. |
| `frontend/public/covers/music.svg`, `geo.svg`, `trivia.svg` | Portadas de ejemplo locales. |
| `frontend/tests/catalog.test.mjs` | Seis pruebas de servicios F04. |
| `frontend/tests/browser/catalog.spec.js` | Nueve recorridos F04, incluidos temas y emulación. |
| `frontend/tests/browser/flows.spec.js` | Conserva regresiones F02/F03 y adapta las expectativas de “Próximamente” a exploración/ficha. |
| `frontend/scripts/capture.mjs` | **Existente modificado**, fusionado con el adjunto Windows: conserva controles y recorridos F02/F03, añade F04 y convierte rutas con `fileURLToPath`. |
| `frontend/eslint.config.js` | Base local íntegra; agrega un bloque para scripts `.mjs`, reglas recomendadas y globals Node/browser utilizados en `page.evaluate`. |
| `frontend/index.html` | **Conservado sin cambios respecto del adjunto local**: idioma español, favicon PNG, theme-color y título QuizPlay. Solo referencia en `base/`; no se entrega para reemplazarlo. |
| `frontend/.gitignore` | Conserva todas las exclusiones locales, incluidas Playwright; agrega únicamente `artifacts/`. |
| `frontend/docs/F04-verificacion.md` | Evidencia, alcance y pendientes de esta entrega. |

## Comprobaciones de la implementación inicial de F04

Los resultados de esta sección corresponden a la entrega funcional anterior. La revisión de compatibilidad y sus comprobaciones afectadas se detallan al final.

Scripts confirmados: `lint`, `test`, `build`, `test:browser`, `test:visual`.

| Comprobación nueva | Resultado |
| --- | --- |
| `npm run lint` | Aprobado. |
| `npm test` | Ambos archivos aprobados. Además, ejecución directa de los archivos Node: **10 casos** (4 de cuenta heredados y 6 de catálogo F04), todos aprobados. |
| `npm run build` | Aprobado con el lock vigente; Vite 8.3.1. |
| `CHROMIUM_PATH=/usr/bin/chromium npm run test:browser` | **25/25 aprobadas**: 9 casos F04 y 16 regresiones F02/F03. |
| `CHROMIUM_PATH=/usr/bin/chromium npm run test:visual` | **48 capturas de vistas + 4 diálogos**, verificación de producción aprobada, sin errores JS capturados. |
| Producción | No contiene panel, escenarios F04 ni credenciales de muestra en los assets; no muestra panel en navegador. Acceso directo público, aviso de Jugar, permiso de Guardar e inexistencia de la cuenta de desarrollo comprobados en preview. |
| Conservación | Manifests idénticos al ZIP por SHA-256; ningún README modificado; recursos originales conservados. |
| Diff | `git -c core.whitespace=cr-at-eol diff --check` aprobado. La opción solo reconoce CRLF heredados del ZIP, sin convertir manifests. |

F04 se verificó en **320×740, 390×844, 844×390 y 1440×900**, en claro y oscuro. La regresión heredada añade 390×620, 760×900 y 768×900. Los contextos móviles F04 usan emulación táctil y viewport móvil. Se verificaron navegación, foco, cierre con Escape, bucle de teclado en reportes, imágenes cargadas y ausencia de desbordamiento horizontal.

Se inspeccionaron visualmente capturas representativas de: ficha clara de escritorio; Music Quiz oscuro de escritorio (incluida corrección de la tarjeta única del Editor); ficha sin datos clara y Geo Quiz oscuro en 390 px; Trivia clara y ficha oscura en 320 px; Inicio claro y diálogo de reporte oscuro en horizontal. Se revisaron tipografías, acentos, contraste, portadas, distribución y scroll interno del diálogo horizontal. Las capturas completas están en `frontend/artifacts/f04-visual/`, ignoradas por Git y reproducibles por script.

Durante la ejecución se corrigieron expectativas antiguas de “Próximamente”, el recorrido del panel y una carrera del helper de pruebas que disparaba History API antes de montar React. El recorrido largo de ocho combinaciones de diálogo/edición tiene 60 segundos de presupuesto, porque ahora carga exploración y ficha reales. Los fallos iniciales no se omiten de la historia, pero el resultado informado corresponde a la repetición aprobada.

Después de la suite completa se precisó el texto del perfil nuevo a “sin partidas registradas”, porque F04 ya permite guardados/comentarios. Se repitieron las pruebas afectadas de registro y separación/guardados y se reconstruyó la aplicación.

El primer intento de instalación y de arranque del servidor encontró restricciones de red del sandbox. Se repitieron con acceso de red habilitado para instalar desde el lock y arrancar los servidores locales; no quedaron bloqueos en las comprobaciones previstas. No se cambió la configuración de red ni se omitió una prueba por la plantilla de Vite.

Las verificaciones nuevas se ejecutan en Node 24.19.0 y Chromium del entorno cloud, no en el Chrome/PC ni Motorola del usuario. No se atribuyen a F04 las pruebas históricas informadas por él.

## Pendientes para revisión conjunta

1. **Heredado, sin resolver:** ayudas móviles de “Racha global” y “Resultados comparables” como tarjetas compactas superpuestas, con cierre y scroll. Se conservó su comportamiento actual; la mejora de foco para textarea/select se limita a posibilitar los formularios F04.
2. **Heredado, sin resolver:** precisar los recorridos de confirmación de registro, ingreso y guardado y permitir leer el éxito antes de navegar. No se añadieron esperas ni se tocaron esos formularios.
3. **Continuidad aclarada parcialmente:** se corrigieron en AGENTS las dos instrucciones contradictorias (panel y README). Las otras referencias históricas no se presentan como una revisión general completada.
4. **Heredado, pendiente externo:** no se encontró una comprobación de plantilla Vite editable en este checkout; `.codex` y `.agents` visibles están vacíos. Ninguna bloqueó esta validación. Cualquier comprobación externa que exija esa plantilla deberá adaptarse por su propietario; su ausencia no es un fallo de QuizPlay.
5. **Heredado, diferido:** actualización final de README; ninguno se editó.
6. **Nuevo F04:** revisión del usuario del diseño y textos, categorías/portadas ficticias, ventana de ejemplo y ubicación de guardados; no equivalen a contenido definitivo aprobado.
7. **Nuevo F04:** probar en el Windows real y en un celular físico (vertical/horizontal), otros navegadores y lector de pantalla. Se hizo emulación Chromium, no certificación de accesibilidad ni prueba física.
8. **Integración futura:** API Node/Express/PostgreSQL para permisos, cuentas, almacenamiento, catálogo e interacciones; rutas SPA en el hosting definitivo. Ninguna simulación constituye seguridad ni persistencia real.
9. El panel de Perfil conserva otras colecciones y métricas ficticias heredadas de F03; esta tarea conecta los guardados de F04. Una integración global de actividad real corresponde a etapas posteriores, no a un panel de comunidad nuevo.

Orden acordado: **F04 → revisar descripción exacta de F05 → desarrollar y pulir F05 → corregir pendientes en conjunto → actualizar README**.

## Revisión y traslado seguros

El incremental **corregido de compatibilidad** contiene la implementación completa de F04 pendiente de incorporar, un inventario con hashes de base y resultado, y un diff para revisión. No contiene `package.json`, `package-lock.json`, README, `.git`, dependencias ni builds. Las bases de `.gitignore`, `eslint.config.js`, `index.html` y `scripts/capture.mjs` son los cuatro adjuntos locales de Windows de este pedido. El inventario identifica su origen como `local-attachment` y conserva la información de la entrega cloud anterior solo como antecedente, nunca como base para sobrescribir Windows.

Hay 28 entradas en el inventario: 27 archivos a revisar en `cambios/` y un archivo local a preservar (`index.html`, solo en `base/`). El script de capturas tiene acción `modify-existing`, con hash y contenido de su base local. Los demás archivos existentes usan la base F03 verificada por el usuario; los archivos nuevos se identifican como `add-new`.

1. Guardar una copia completa de la carpeta Windows fuera de ella, incluyendo sus archivos pendientes, antes de trasladar nada. No hacer reset, clean, checkout ni descargar GitHub encima.
2. En PowerShell, ubicado en `C:\Users\estudiante\Desktop\pro_quizplay\Quizplay`, ejecutar `git branch --show-current` y `git status --short`. Finalidad: confirmar la rama local y registrar el estado real. Esperado: `revision-f02-f03`; la cantidad de archivos pendientes puede diferir de 36. Si difiere la rama, detener el traslado y revisar, sin cambiarla automáticamente.
3. Extraer el incremental **en otra carpeta**. Leer `inventario.json` y `F04-sobre-bases-verificadas.patch`, comparar cada archivo incluido contra su base, y fusionar divergencias antes de copiar archivos. No reemplazar carpetas completas. El script de comprobación PowerShell incluido solo lee y muestra coincidencias/conflictos; no aplica cambios.
4. Conservar `frontend/index.html`: es idéntico al adjunto local y no tiene payload de reemplazo. Fusionar `scripts/capture.mjs` como archivo existente; conservar los controles documentados más abajo. Los archivos nuevos se agregan únicamente si no existe otra versión local. Para los existentes, conservar cualquier ajuste local posterior al ZIP. Revisar especialmente App, Home, Layout, Profile, CSS, tests y AGENTS. No copiar manifests de dependencias de otro entorno.
5. En PowerShell, rama `revision-f02-f03`, carpeta `C:\Users\estudiante\Desktop\pro_quizplay\Quizplay\frontend`, comprobar primero `Get-Command npm.cmd`. Si está disponible, usar `npm.cmd run lint`, `npm.cmd test` y `npm.cmd run build`: se esperan finalización sin errores, pruebas aprobadas y build en dist. Se usa `.cmd` para no depender de la política de ejecución de npm.ps1; **no se comprobó PowerShell desde cloud**.
6. En esa misma carpeta/terminal/rama, `npm.cmd run test:browser` y después `npm.cmd run test:visual` verifican recorridos/capturas; requieren un Chromium de Playwright ya instalado o una ruta real en `CHROMIUM_PATH`. No usar `/usr/bin/chromium` en Windows. Si falta navegador o aparece otro error, conservar el mensaje y revisar antes de instalar o cambiar dependencias. `npm.cmd run dev` inicia la revisión interactiva; abrir la URL que indique Vite.
7. Revisar el diff y las pantallas antes de cualquier commit futuro. Esta entrega no autoriza ni realiza commit, push, PR o despliegue.

Para repetir en **cloud**, Bash, rama `work`, carpeta `/workspace/Quizplay/frontend`: `npm run lint`, `npm test`, `npm run build`, `CHROMIUM_PATH=/usr/bin/chromium npm run test:browser`, `CHROMIUM_PATH=/usr/bin/chromium npm run test:visual`. Los comandos de navegador necesitan el permiso de red local del sandbox para iniciar Vite/Chromium. `npm ci` ya se ejecutó con el lock del ZIP; no hace falta repetirlo para revisar pantallas.


## Corrección acotada de compatibilidad — 13/10/2026

El usuario aportó cuatro bases locales posteriores a la revisión del incremental. La ausencia de `capture.mjs` en el ZIP F03 original no significaba que fuera nuevo en Windows; esa clasificación se corrigió. Esta revisión solo modifica los cuatro archivos de compatibilidad, esta documentación y el empaquetado. No cambia componentes React, CSS, datos, servicios, pruebas funcionales, dependencias ni README.

- `index.html` se copió **byte por byte** desde el adjunto local. No se sustituye `/src/assets/logo-quizplay.png` por `/favicon.svg`.
- El script conserva `APP_URL`, `CAPTURE_DIR`, `CHROMIUM_PATH`, el manifiesto con dimensiones y fuentes, ambos temas, los cuatro anchos, el horizontal de 844×390, los recorridos de registro/ingreso/perfil/edición, lateral plegado, menú móvil, ayuda y panel. Añade exploración Music/Geo/Trivia, ficha con datos, ficha vacía y reporte; ya no espera un diálogo “Próximamente”.
- `CAPTURE_DIR` admite una carpeta relativa al directorio de ejecución o absoluta. Sin esa variable, la salida se ancla a `frontend/artifacts/f04-visual/`, independientemente de dónde se invoque el script. Los nombres heredados de las pantallas se mantienen; `manifest.json` identifica exclusivamente las capturas de la ejecución actual aunque la carpeta contenga imágenes anteriores.
- Todas las conversiones de URL de archivo usan `fileURLToPath` de `node:url`, incluido el destino que recibe `page.screenshot`. `pathToFileURL` prepara la carpeta nativa de salida sin romper espacios, acentos o `#`. No se utiliza `.pathname` para obtener rutas del sistema de archivos.
- Con `APP_URL`, captura contra el servidor de **desarrollo** ya iniciado, no arranca ni cierra ese servidor y no exige un build local. Informa expresamente que no ejecutó la verificación de producción. Sin `APP_URL`, inicia dev en 5175 y preview en 5176; requiere `npm run build` previo, comprueba producción y cierra únicamente los procesos que creó.
- ESLint conserva las reglas y los bloques locales. Se agrega un bloque limitado a `scripts/**/*.mjs` para revisar el script Node y las funciones ejecutadas en el navegador. `.gitignore` conserva su contenido local completo y suma `artifacts/`.

### Comprobaciones afectadas de esta revisión

Ejecutado en **Linux cloud**, `/workspace/Quizplay`, rama `work`, Node 24.19.0 y Chromium `/usr/bin/chromium`:

| Comprobación | Resultado de esta corrección |
| --- | --- |
| `node --check scripts/capture.mjs` | Aprobado. |
| `npm run lint` | Aprobado, incluyendo las reglas de los scripts `.mjs`. |
| `npm run build` | Aprobado; favicon PNG empaquetado y metadatos locales conservados. |
| `CHROMIUM_PATH=/usr/bin/chromium npm run test:visual` | **108 capturas F02/F03 + F04**, ambos temas y cuatro anchos, sin errores JS. Producción verificada: ausencia de panel/escenarios/credenciales de muestra, ficha pública, permiso de Guardar, aviso de Jugar, favicon PNG servido y metadatos. |
| `APP_URL` + `CAPTURE_DIR` + `CHROMIUM_PATH` | Segunda ejecución: **108 capturas**, contra dev existente en 5177, destino `/tmp/QuizPlay revisión # F04/capturas`. Se verificaron todos los recorridos del manifiesto y que el servidor siguiera respondiendo al terminar. Producción correctamente declarada **no ejecutada** en este modo. |
| Conversión de rutas | Tres casos con `fileURLToPath(url, { windows: true })` ejecutados desde Node/Linux: unidad C, unidad D con espacios/acentos/# y ruta UNC. Revisión del código sin uso de `.pathname` para archivos. |
| Paquete/diff | ZIP íntegro y hashes coincidentes. Diff comprobado y aplicado únicamente en una carpeta temporal con bases LF normalizadas; el resultado coincide con cada payload. Incluye marcadores de fin de archivo para SVG sin salto final. |
| Conservación | Solo cambiaron los cuatro archivos solicitados y esta documentación respecto de la entrega anterior. `index.html` coincide byte por byte con el adjunto; `.gitignore` es el adjunto más `artifacts/`; dependencias, manifests, README, React y CSS intactos. |

Se inspeccionó una captura del perfil móvil para confirmar que el recorrido F03 sigue presente; no se rediseñó ninguna pantalla. `manifest.json` conserva dimensiones, altura total, ancho de scroll y disponibilidad de ambas fuentes. `verification.json` distingue plataforma y verificación de producción realizada/omitida.

**Windows se revisó en código, no se ejecutó.** Los casos con semántica Windows no sustituyen una prueba de Playwright en Windows, y el comprobador PowerShell del paquete tampoco se ejecutó allí. Las pruebas funcionales iniciales se conservan como evidencia anterior; no se presentan como una nueva ejecución completa de 25 pruebas en esta corrección.

### Uso seguro del script corregido

En **PowerShell**, rama local esperada `revision-f02-f03`, carpeta `C:\Users\estudiante\Desktop\pro_quizplay\Quizplay\frontend`:

- Tras comprobar que `npm.cmd` existe, `npm.cmd run build` y luego `npm.cmd run test:visual` verifican el build y capturan todas las pantallas; se esperan 108 imágenes y los manifiestos. Necesita un Chromium de Playwright disponible o `CHROMIUM_PATH` con una ruta Windows real. La variante sin `APP_URL` también verifica producción.
- Para reutilizar el servidor de desarrollo existente: establecer `$env:APP_URL = "http://127.0.0.1:5173"` (si esa es la URL que informó Vite) y ejecutar `npm.cmd run test:visual`. Opcionalmente establecer `$env:CAPTURE_DIR = "C:\Users\estudiante\Downloads\QuizPlay capturas F04"`. Se espera que el servidor siga funcionando al terminar; la salida declara producción no ejecutada. No usar la ruta Linux de Chromium en Windows.
- Si se quiere volver al modo que inicia sus propios servidores, quitar solo esas variables de esta terminal con `Remove-Item Env:APP_URL -ErrorAction SilentlyContinue` y `Remove-Item Env:CAPTURE_DIR -ErrorAction SilentlyContinue`.

Estos comandos son instrucciones para la revisión local: **no se ejecutaron en Windows**. No se incluye un script que aplique los archivos automáticamente. El comprobador PowerShell del paquete sigue siendo solo lectura; ante divergencias indica fusionar, no sobrescribir.
