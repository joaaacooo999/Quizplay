# Investigación de navegador en Windows — 14/10/2026

Carpeta: `C:\Users\estudiante\Desktop\pro_quizplay\Quizplay - prueba - f04`.
Rama comprobada: `revision-f02-f03`. Se conservaron las modificaciones y archivos
nuevos presentes al empezar. No se aplicaron ZIP, instalaciones ni cambios desde
GitHub. El proyecto original no se utilizó como destino de ninguna operación.

## Evidencia del invitado

Se leyó `test-results-diagnostico/catalog-invitado-ficha-vac-a1799-ortar-y-jugar-sin-actividad/trace.zip`
directamente como ZIP, sin modificarlo. Sus tiempos monotónicos son:

| Evento | Tiempo en la traza original |
| --- | ---: |
| Inicio de navegación | 43911,707 ms |
| Fin de `goto` en el navegador | 48996,191 ms |
| Snapshot posterior: `#root` vacío | 49051,494 ms |
| Inicio de la aserción del texto | 49108,616 ms |
| Aserción agotada | 54264,217 ms |
| Snapshot con aplicación montada y consulta pendiente | 58005,455 ms |
| Solicitud de portada, creada al renderizar la ficha | 61275,379 ms |

Los imports dinámicos de `scenarios.js`, `catalogScenarios.js` y sus dependencias
continúan después del evento `load`. Este evento no garantiza el montaje de React.
La captura de error es posterior al agotamiento de la aserción, por eso contiene
“Sin descripción.”. La traza original no instrumenta el instante exacto del efecto
ni la resolución de la promesa: permite acotarlos, no inventar una marca exacta.
El snapshot de carga demuestra que la consulta seguía pendiente; la solicitud de
portada demuestra que ya se había resuelto y renderizado la ficha.

Se revisaron `QuizDetail`, `useCatalogRequest`, `catalogService`,
`mockCatalogService`, `mockAccountService` y los escenarios de desarrollo. La
consulta normal encadena dos lecturas de cuenta de 350 ms y una espera de catálogo
de 250 ms (950 ms nominales). El hook cancela con AbortController y descarta
respuestas abortadas; la ficha se monta por ruta/cuenta/revisión. No se encontró
evidencia de un texto incorrecto ni se modificó código de aplicación.

## Servidor y entorno

La configuración anterior admitía reutilizar cualquier servidor en 5173 y Vite
podía elegir otro puerto si estaba ocupado. No se pudo establecer qué proceso
sirvió la ejecución histórica. En esta investigación se comprobó por línea de
comandos un Vite de esta copia. La configuración corregida usa 5175,
`--strictPort` y `reuseExistingServer: false`: un puerto ocupado falla en vez de
probar silenciosamente otra copia. Se conserva el modo desarrollo requerido por
las pruebas del panel.

Windows informó 4005532 KiB de memoria física total y 457672 KiB libres durante
el diagnóstico. Se usa un trabajador por defecto; puede sobrescribirse por CLI.
PowerShell bloqueó `npm.ps1`; todos los comandos efectivos usan `npm.cmd`, sin
cambiar la política de ejecución.

Una primera ejecución del invitado pasó sus comprobaciones en 26,8 s pero demoró
en cerrar su Vite bajo el entorno restringido. Se identificó ese servidor por
ruta y proceso padre y se cerró únicamente ese proceso con CIM. La revisión
automática había rechazado terminar el árbol completo; no se hizo esa operación.
Las siguientes ejecuciones se lanzaron con permisos para gestionar sus propios
procesos de navegador/servidor.

En `invitado-corregido`, todas las aserciones terminaron sin error a 111457,626 ms;
el desmontaje del contexto empezó a 111487,023 ms y agotó sus 60 s. El montaje se
detectó a 77107,196 ms y el texto a 79490,972 ms. Esta falla de cierre es distinta
del fallo de montaje original. Se repitió sin grabación de traza para aislarla:
el caso completo pasó en 30,8 s, incluido el cierre.

## Cambios de pruebas

- Espera explícita de `#main` en las cuatro cargas completas del invitado, con 15 s como límite de
  arranque: la traza original registra aproximadamente 9 s hasta el snapshot de
  montaje desde `goto`. La aserción del texto conserva sus 5 s.
- Límite de 60 s solo para el recorrido completo del invitado: incluye cuatro
  navegaciones completas y varias operaciones. Se observaron ejecuciones de
  26,8 s y 30,8 s, y otra que agotó el límite anterior de 30 s.
- Separación de los tres modos, los seis tamaños del recorrido de cinco páginas,
  los dos tamaños de gestos y los cuatro tamaños de diálogos en casos propios.
  Se mantienen las comprobaciones y límites normales por caso; el conjunto pasa
  de 25 a 37 casos. El recorrido de diálogos ya no necesita su límite global de
  60 s para cuatro tamaños.
- La prueba de edición retiene `updateProfile` con una promesa controlada hasta
  comprobar el aviso de guardado y el botón deshabilitado. Después libera la
  operación y comprueba el resultado real. El estado transitorio de 1 s podía
  terminar entre dos aserciones; no se cambió el servicio de aplicación.
- Las trazas conservan snapshots de DOM y red, sin capturas continuas de
  pantalla (`screenshots: false`). Se mantienen las capturas de fallo. La
  grabación completa reprodujo demoras de cierre y fallos de espera; los tres
  casos afectados pasaron con DOM/red activos y sin captura continua. Esta
  comparación es evidencia de impacto del registro en este equipo, no una
  afirmación general sobre Windows ni una medición aislada de CPU.
- El recorrido de cuenta mantiene una sola sesión para comprobar guardados,
  comentarios, reacciones, dos votos y separación entre cuentas. La regresión
  volvió a agotar 30 s al intentar reaccionar, luego de completar guardado y
  comentario. Se asignaron 60 s solo a este caso y se agregó la espera del
  diálogo de Jugar antes de cerrarlo y verificar que no cambia la actividad.

## Ejecuciones

Desde `frontend`, en PowerShell. Las carpetas `test-results` y
`test-results-diagnostico` se conservan. Todas las nuevas salidas están en
`test-results-investigacion/`, con subcarpetas distintas.

- `npm.cmd run test:browser -- --grep "invitado: ficha" --workers=1 --output=test-results-investigacion/invitado-base --trace=on`: 1 aprobado; 26,8 s de prueba, 7,1 min totales por cierre del servidor.
- `npm.cmd run test:browser -- --workers=1 --output=test-results-investigacion/regresion-base --trace=retain-on-failure`: interrumpida tras dos fallos de límite total (modos e invitado); no es una regresión completa.
- `npm.cmd run test:browser -- --grep "invitado: ficha" --workers=1 --output=test-results-investigacion/invitado-corregido --trace=on`: comprobaciones aprobadas; ejecución fallida al cerrar contexto.
- `npm.cmd run test:browser -- --grep "invitado: ficha" --output=test-results-investigacion/invitado-sin-traza --trace=off`: 1 aprobado, 30,8 s; 1,7 min totales.

- `npm.cmd run test:browser -- --output=test-results-investigacion/regresion-corregida --trace=off`: 36 aprobados y 1 fallido (cuenta, límite total anterior de 30 s), 7,5 min. Pasaron las cuatro geometrías, cancelación, guardado, seis anchos de cinco páginas, dos gestos, tres paneles y cuatro diálogos.
- `npm.cmd run lint`: aprobado, salida 0.

- `npm.cmd run test:browser -- --output=test-results-investigacion/regresion-final`: corrida con captura continua interrumpida tras reproducir fallos del invitado (título al reabrir enlace), cuenta (comentario) y geometría. Se conservan las trazas y el log; no es un resultado completo.
- `npm.cmd run test:browser -- --grep "invitado: ficha|cuenta: guardados|geometría 320" --output=test-results-investigacion/traza-sin-captura-continua`: 3 aprobados, 1,1 min. Invitado 17,5 s, cuenta 19,8 s, geometría 19,4 s; cierre correcto. Se ejecutó con DOM/red en traza y captura continua desactivada.

## Verificación final — dos ejecuciones separadas

Los resultados finales corresponden a dos ejecuciones distintas sobre el estado
final de las correcciones:

| Ejecución | Resultado | Evidencia |
| --- | --- | --- |
| `npm.cmd run test:browser -- --output=test-results-investigacion/regresion-verificada` | 27 casos aprobados, sin fallos registrados hasta la interrupción solicitada por el usuario. Los 10 restantes quedaron sin confirmar en esta ejecución. | `test-results-investigacion/regresion-verificada/` y [regresion-verificada.log](../test-results-investigacion/regresion-verificada.log) |
| Selección de los 10 casos restantes, ejecutada posteriormente por el usuario | `10 passed (1.8m)`, según el resultado comunicado por el usuario el 14/10/2026. Se comprobó por lectura que `.last-run.json` registra `status: passed` y ningún caso fallido. | `test-results-investigacion/pendientes-20261014-164539/` |

Los 10 casos de la segunda ejecución corresponden a guardado sin cambios,
reintento de guardado, tres variantes del panel, cuatro variantes de diálogos y
centrado/logo del lateral. Así quedaron aprobados los 27 casos de la ejecución
interrumpida y los 10 restantes de la ejecución posterior. **No se realizó una
única corrida completa de 37 casos aprobados.**

El usuario también ejecutó `npm run lint` sobre el estado final y comunicó que
terminó sin errores. Esta comprobación final es posterior al lint registrado
durante la investigación. Para actualizar esta documentación solo se leyeron los
registros existentes; no se volvieron a ejecutar pruebas ni lint.

## Diagnóstico en el proyecto original — 27/11/2026

La primera corrida del original guardó sus resultados en
`test-results/integracion-2026-11-27-134931/`. Aprobó 33 de 37 casos. Los
cuatro fallos agotaron el límite total de 30 s. Se revisaron las trazas de esa
corrida y se conservó la evidencia en su carpeta original.

| Caso | Lo que muestra la traza |
| --- | --- |
| Búsqueda general e historial | Lanzar Chromium duró 9,1 s y la preparación llegó a unos 14 s. La navegación inicial tardó 27,7 s en el navegador y 29,7 s desde la llamada en el ejecutor. Ninguna de las 45 solicitudes registró un código HTTP de error. El ejecutor ya había iniciado el cierre cuando se invocó `goBack`, después de comprobar el resultado y el título de la ficha. La traza acredita la demora de arranque y la interrupción por el límite total. |
| Geometría 320×740 | La quinta carga directa terminó cerca de los 29,1 s. La ventana restante se agotó entre las aserciones de la ficha y la apertura de «Reportar». El botón llegó a resolverse, estaba visible y habilitado, y el ejecutor terminó mientras Playwright intentaba desplazarlo a la vista. |
| Geometría 390×844 | Pasaron las comprobaciones de foco, dimensiones y ausencia de errores de página cerca de los 29,5 s. El cierre manual del contexto quedó interrumpido por el límite total. |
| Geometría 1440×900 | Pasaron las comprobaciones de foco dentro del diálogo y de dimensiones. Al agotarse el límite, Escape no había terminado y quedó pendiente comprobar el retorno del foco. |

La espera de `load` y las cinco navegaciones directas forman parte de los
recorridos. Las trazas no identificaron una falla funcional de la aplicación.
Para F04 se mantuvieron las rutas y todas las aserciones. La prueba de búsqueda
tiene 60 s por su arranque en frío. La de geometría tiene 45 s por tamaño para
completar su recorrido de cinco rutas y el diálogo. Conserva las dimensiones y
la emulación táctil mediante el fixture `page`, que gestiona el cierre del
contexto en el desmontaje. Los demás casos conservan sus límites anteriores.

### Resultados de Windows después del ajuste

Se usó `npm.cmd run test:browser` con el Chromium instalado, un trabajador y
el Vite de Playwright en 5175. Cada ejecución tiene su propia carpeta ignorada
por Git. La selección de la primera ejecución incluyó únicamente los cuatro
fallos originales.

| Ejecución | Resultado |
| --- | --- |
| `test-results/diagnostico-cuatro-2026-11-27-142614/` | **4 aprobados**. Búsqueda e historial: 13,7 s. Geometría: 19,5 s a 320×740, 16,1 s a 390×844 y 19,9 s a 1440×900. |
| `test-results/regresion-f02-f04-2026-11-27-142804/` | **35 aprobados y 2 fallidos**. Pasaron los cuatro casos corregidos. En `flows.spec.js`, el enlace «Cancelar» salió del DOM durante el intento de clic. El caso de cinco páginas a 320×740 agotó tanto el límite del recorrido como el del desmontaje del contexto. |
| `test-results/regresion-f02-f04-repeticion-2026-11-27-144209/` | **35 aprobados y 2 fallidos**. Pasaron los cuatro casos corregidos y los dos que habían fallado en la regresión anterior. En `flows.spec.js`, el recorrido de ingreso, cierre de sesión y acceso como invitado agotó 30 s. También se agotó ese límite a 390×844 en el caso de diálogos compactos y edición, durante el clic en «Explorar Music Quiz». |

Las dos regresiones todavía usaban los límites anteriores en `flows.spec.js`.
La publicación quedó detenida después de esas ejecuciones.

También pasaron `npm.cmd run lint`, las 10 pruebas de `npm.cmd test` y
`npm.cmd run build`. Los archivos compilados excluyen el panel, los escenarios
y la cuenta de muestra de desarrollo.

## Estabilización de `flows.spec.js` en el original — 27/11/2026

Se leyeron las cuatro trazas de las dos regresiones anteriores. Los tiempos
son relativos al inicio de cada traza. Algunas acciones siguieron
registrándose mientras Playwright ya estaba desmontando el caso.

| Caso | Evidencia y ajuste |
| --- | --- |
| Salir durante registro, ingreso y guardado | El clic en «Guardar cambios» terminó cerca de los 23,1 s. Playwright resolvió «Cancelar» y el enlace salió del DOM antes del clic. El snapshot ya mostraba «Cambios guardados» y el nombre «No debe guardarse». En este caso se quitó la demora fija de un segundo. Ahora se retiene la siguiente operación, se comprueba el estado pendiente, se usa el enlace real y se espera el aborto de la señal original. Al liberar la operación, el servicio devuelve `AbortError`. Se conservan las comprobaciones de que el registro, la sesión y el cambio de perfil no se aplican. El límite del caso sigue en 30 s. |
| Cinco páginas a 320×740 | La espera del formulario de edición empezó a los 28,1 s y terminó a los 35,7 s. Todavía faltaba comprobar la recarga. El ejecutor informó por separado el agotamiento de 30 s del caso y el agotamiento de 30 s del desmontaje del contexto. La recarga se registró mientras ese desmontaje estaba en marcha. Solo este tamaño pasa a 60 s, con la misma navegación y las mismas aserciones. |
| Ingreso, cierre de sesión y acceso directo como invitado | Las tres cargas iniciales y sus comprobaciones precedieron al intento de ingreso. Después de cerrar sesión a los 28,6 s, la cuarta carga empezó a los 28,9 s y la última aserción de invitado terminó cerca de los 33 s. El caso pasa a 45 s y conserva las cuatro cargas directas. |
| Diálogos compactos y edición a 390×844 | El ingreso llegó a la comprobación del perfil a los 21,1 s. En el primer tema, el clic en «Jugar» terminó a los 32 s. El clic en «Explorar Music Quiz» del segundo tema empezó cerca de los 40,4 s, ya durante el desmontaje. Solo este tamaño pasa a 60 s. Se conservaron ambos temas y las verificaciones de posición, tamaño y solapamientos. |

El límite global sigue en 30 s. Las ejecuciones enfocadas usaron un trabajador,
el Chromium ya instalado y `--retries=0`.

| Ejecución enfocada | Resultado |
| --- | --- |
| `test-results/diag-flows-1-2026-11-27-151245/` | **4 aprobados** en 41,7 s. |
| `test-results/diag-flows-2-2026-11-27-151330/` | **4 aprobados** en 52,5 s. |

La regresión final `test-results/regresion-final-f02-f04-2026-11-27-151451/`
aprobó los **37 casos** en 6,6 min con `--retries=0`. Su `report.json`
registra cero fallos, casos omitidos e intermitencias. Después pasaron
`npm.cmd run lint`, las 10 pruebas de `npm.cmd test` y `npm.cmd run build`.
El build excluye el panel, los escenarios y la cuenta de muestra de desarrollo.
Los reportes y trazas se conservan localmente en carpetas ignoradas por Git.

## Pendientes de F04

- Revisión visual del usuario.
- Capturas de F04.
- Prueba en un celular físico desde el navegador.

Los resultados automatizados no cierran estos pendientes. F04 no se declara
terminada.
