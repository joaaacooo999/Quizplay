# Correcciones F03 del 27/11/2026

Trabajo local en el original de Windows, sobre `main` en `3afb07c61299eccaca197a4d7abd496da6bf7811`. Se preservaron el README de fuentes sin seguimiento y la copia de prueba de F04.

## Diagnóstico previo a los cambios

| Observación | Resultado en Chromium y causa en el código |
| --- | --- |
| Nombre vacío | El perfil guardó un nombre vacío y otro ingresado con tres espacios. `EditProfile.jsx` recortaba los extremos y `mockAccountService.js` aplicaba el resultado sin exigir un nombre. |
| Límites de foto | El selector aceptó un PNG decodificable de más de 5 MiB. `EditProfile.jsx` ofrecía `image/*` y leía el archivo entero antes de decodificarlo, sin límites. El rechazo de un PNG corrupto ya funcionaba y estaba cubierto por una prueba que se conservó. |
| Texto alternativo | Renombrar durante la edición mantuvo «Foto de luna_quiz». `Avatar` en `components/ui.jsx` tomaba el nombre guardado de `profile` y Edición solo le pasaba la foto del borrador. |
| Borrador al salir | Inicio navegó desde el menú sin advertencia. `App.jsx` actualizaba la ruta en los enlaces y en `popstate` y desmontaba el formulario. |
| Política de contraseña | El registro aceptó `x`. `Access.jsx` exigía presencia y el servicio guardaba el valor; el formulario, el servicio y el SRS v2.0 carecían de un máximo definido. |

## Implementado

- Formulario y servicio exigen nombre y comparten el recorte de espacios exteriores. El error queda asociado al campo, el foco vuelve al nombre y el borrador se conserva. `Avatar` usa el nombre del borrador o «Foto de perfil» en edición, y el nombre guardado en el perfil. El estado «Sin foto de perfil» sigue accesible.
- Se confirmaron y aplicaron **JPEG o PNG, hasta 5 MiB (5.242.880 bytes) y 4096 px por lado**, sin recorte ni compresión. El peso se comprueba antes de leer. Luego se identifican la firma y las dimensiones antes de decodificar. Los errores mantienen la última foto válida y los demás datos. El límite por lado acota la memoria necesaria para abrir imágenes cuyo tamaño comprimido puede ser pequeño.
- Con un cambio efectivo de nombre normalizado o foto, los enlaces, el menú, Cancelar y los saltos del historial interno ofrecen «Seguir editando» y «Descartar cambios». La primera opción recibe el foco y Escape conserva el borrador. Al intentar salir con un guardado en curso se cancela la operación, que se puede volver a iniciar al quedarse. Al salir se cancela la lectura o decodificación pendiente. Los borradores automáticos del panel pueden reemplazarse para recorrer sus estados. Una edición manual queda protegida también desde ese panel.
- Ante recarga, cierre de pestaña o salida del documento, se solicita el aviso nativo. Su texto depende del navegador, que puede exigir interacción previa y omitir el aviso al cerrar la aplicación desde el sistema, especialmente en celulares. El borrador dura en memoria. [Documentación de beforeunload](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event)
- Se confirmaron y aplicaron **15 a 64 caracteres** al crear la contraseña, con al menos una mayúscula, una minúscula y un número. Se permiten símbolos, espacios, pegado y gestores. Se cuentan puntos de código Unicode y se valida el valor completo para informar el exceso de 64. Iniciar sesión sigue comprobando la credencial guardada. Luna conserva `quizplay` y los registros de muestra cumplen la política.

## Verificación en Windows

Los comandos se ejecutaron desde `frontend`, con las dependencias existentes.

El usuario confirmó que las cinco correcciones funcionaron en su revisión manual antes de autorizar su publicación en `main`.

| Comando | Resultado |
| --- | --- |
| `npm.cmd run lint` | ESLint aprobó. |
| `npm.cmd test` | 12 de 12 pruebas de servicios aprobadas. |
| `npm.cmd run test:browser` | 50 de 50 casos aprobados en Chromium, sin reintentos. Incluye los 37 recorridos existentes y 13 casos nuevos. El proceso terminó con código 0. |
| `npm.cmd run build` | Vite generó el build. Se comprobó la ausencia del panel de desarrollo, la cuenta Luna y la foto de muestra en `dist`. |

- Las pruebas de registro y perfil se ejecutaron en claro y oscuro, a 1440×900 y a 390×844 con emulación táctil. Comprobaron error y foco del nombre, texto alternativo, salida limpia o revertida, permanencia, descarte, guardado, restauración del foco y navegación Atrás/Adelante. También se ejercitaron el aviso nativo al recargar y la cancelación de operaciones retenidas.
- Se comprobaron JPEG y PNG, el borde exacto de 5 MiB, el máximo de 4096 px por lado, un SVG anunciado como PNG y los errores de lectura y decodificación. La prueba contó llamadas al lector y al decodificador para confirmar el orden de los rechazos.
- Se comprobaron 14, 15, 16, 64 y 65 caracteres, mensajes específicos, símbolos, espacios, pegado real desde el portapapeles y coincidencia exacta al volver a ingresar. Para gestores se verificaron los atributos `autocomplete`. La cuenta anterior de Luna pudo iniciar sesión.
- En la primera ejecución focal fallaron dos casos móviles porque el selector de la prueba coincidía tanto con «Cerrar ×» como con «Cerrar sesión». Se usó el nombre exacto en el selector y ambos casos aprobaron en la regresión completa. Se conservaron las aserciones y los plazos anteriores.
- En Windows quedó abierto el Vite que había iniciado Playwright. Tras recibir los 50 resultados, se cerró ese proceso para completar la salida del comando y liberar el puerto 5175. Se conservó la configuración existente.
- Quedan pendientes el celular físico, Safari y Firefox, y la comprobación de la seguridad en la futura API. La emulación de Chromium y las pruebas del servicio simulado constituyen la evidencia de este cambio.

## Texto propuesto para el SRS v2.0

Se consultaron `SRS_QuizPlay_v2_0.docx` y `Arquitectura_QuizPlay_v1_0.docx`, ambos fechados el 15/09/2026. Sus copias numeradas en Descargas coinciden byte a byte. Los apartados e identificadores se verificaron en el SRS vigente. La arquitectura asigna la presentación a React y la lógica de negocio a Node.js con Express. Se conservaron los DOCX originales.

### 3.1 RF-01 Registro de usuarios

> En el registro, el sistema exigirá una contraseña de 15 a 64 caracteres, con al menos una letra mayúscula, una letra minúscula y un número. Admitirá símbolos y espacios sin exigirlos. Permitirá pegar la contraseña y utilizar gestores de contraseñas. Informará las condiciones antes del envío e indicará las reglas incumplidas. Evaluará la contraseña tal como se ingresó, sin recortarla, transformarla ni truncarla.

### 3.1 RF-02 Inicio de sesión

> El inicio de sesión validará la contraseña de la cuenta. Las reglas de creación se aplicarán al registro, con continuidad de acceso para las cuentas existentes que ingresen su credencial válida.

### 3.1 RF-21 Perfil y estadísticas del usuario

> Al guardar la edición, el sistema quitará los espacios exteriores del nombre y exigirá que el resultado contenga al menos un carácter. La foto deberá ser una imagen JPEG o PNG válida, de hasta 5 MiB y 4096 px por lado. El sistema comprobará el peso antes de leer el archivo, verificará su formato y dimensiones antes de decodificarlo y conservará el archivo aceptado sin recortar ni comprimir. Si rechaza un archivo, informará el motivo y conservará los demás datos del borrador y la última foto válida.
>
> Cuando el borrador difiera del perfil guardado, antes de abandonar la edición mediante la navegación interna el sistema ofrecerá «Seguir editando» y «Descartar cambios». La primera opción mantendrá la edición y el borrador. La segunda completará la navegación solicitada sin guardar. Con los cambios revertidos o guardados, se podrá salir directamente. Para recarga y cierre de pestaña, el sistema solicitará el aviso disponible en el navegador.

### 3.2 RNF-03 Seguridad

> El servidor volverá a validar la política de creación de contraseñas. Antes de actualizar un perfil comprobará la sesión, la propiedad del perfil, la presencia del nombre y los límites y el contenido de la foto. Las contraseñas se almacenarán mediante hash, conforme a este requisito.

### 3.2 RNF-04 Usabilidad

> La edición mostrará los errores junto al campo correspondiente y dirigirá el foco al nombre cuando el guardado se rechace por ese campo. El selector de foto informará los formatos y límites admitidos. El texto alternativo de la foto de perfil identificará el nombre vigente en su contexto. La vista previa usará el nombre del borrador y mostrará «Foto de perfil» cuando esté vacío. El diálogo de salida enfocará «Seguir editando» al aparecer y mantendrá el foco dentro de sus acciones mientras esté abierto.

### 6. Trazabilidad

Agregar los criterios siguientes a la celda «Caso de prueba» de las filas existentes, conservando sus identificadores y verificaciones actuales.

| Requisito / caso de uso / historia | Texto para agregar al caso de prueba |
| --- | --- |
| RF-01 / CU-01 / US-01 | Probar longitudes de 14, 15, 16, 64 y 65 caracteres. Omitir por separado mayúscula, minúscula y número y verificar el mensaje correspondiente. Registrar una clave válida pegada con símbolos y espacios y comprobar que se conserva íntegra. |
| RF-02 / CU-02 / US-02 | Comprobar el ingreso con una credencial existente válida creada antes de la política de registro. |
| RF-21 / CU-21 / US-21 | Rechazar el nombre vacío o de solo espacios y guardar uno válido sin espacios exteriores. Verificar el texto alternativo antes y después del guardado. Aceptar JPEG y PNG válidos dentro de los límites y rechazar un formato distinto, un archivo ilegible y archivos que excedan el peso o las dimensiones. Conservar borrador y última foto válida. Verificar salida limpia, permanencia, descarte y ausencia de escritura tardía con el menú de escritorio, menú móvil y navegación Atrás/Adelante. |

RNF-03 y RNF-04 existen en 3.2. La tabla vigente contiene filas RF, por lo que el texto no les asigna CU, US ni números de caso nuevos. El comportamiento de RNF-04 puede comprobarse mediante las filas RF-01 y RF-21. Para RNF-03 quedará pendiente comprobar en la futura API el rechazo de solicitudes directas inválidas, el control de sesión y propiedad y el almacenamiento mediante hash. Las pruebas de esta revisión ejercitan React y el servicio simulado en memoria.
