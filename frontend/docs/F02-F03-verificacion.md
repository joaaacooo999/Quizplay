# F02/F03 · Revisión del 12/10/2026

El comportamiento vigente de Registro y Editar perfil se documenta en [Correcciones F03 del 27/11/2026](F03-correcciones.md). Los resultados de octubre se conservan como evidencia histórica.

Trabajo realizado en `revision-f02-f03`, creada desde `work` en este checkout. Se conservaron los cambios existentes. `frontend/README.md`, `package.json` y `package-lock.json` mantienen exactamente sus bytes iniciales; no se instalaron dependencias. Sin commit, push ni PR.

## Comportamientos actuales

- Registro crea la cuenta ficticia, inicia su sesión y navega automáticamente al perfil propio vacío. Ingreso también navega al perfil. Los mensajes de éxito se muestran allí.
- Guardar con cambios actualiza mediante el servicio en memoria y vuelve al perfil. Sin cambios (incluidos espacios exteriores del nombre) no invoca actualización: vuelve con «No realizaste cambios». Cancelar descarta el borrador. Un fallo mantiene formulario y valores para reintentar.
- Panel «Probar la maqueta» al pie de las cinco pantallas, cerrado inicialmente y exclusivo de `import.meta.env.DEV`. La nueva decisión del usuario reemplaza la prohibición anterior. La captura nueva mencionada en el pedido no estaba accesible: se consultó el panel del HTML incluido en el ZIP original, sin incorporarlo al repositorio.
- Selectores: Inicio solo Normal; Registro Normal/Campos obligatorios/Correo ya registrado/Carga/Éxito; Ingreso Normal/Campos obligatorios/Credenciales inválidas/Carga/Éxito; Perfil Normal/Carga; Edición Normal/Carga/Éxito/Error de guardado. Este último expone el fallo que ya manejaba el formulario, sin agregar una regla de producto.
- Seleccionar un estado remonta el formulario y, cuando corresponde, lo envía por su validación y servicio. Carga retiene la operación hasta cambiar de estado o navegar; salir la aborta. Éxito completa la operación y navega al perfil: deliberadamente no permanece en la antigua pantalla estática de éxito del HTML.
- «Ver perfil de prueba» inicia sesión como `luna@ejemplo.com` / `quizplay`; «Volver a invitado» cierra sesión; «Restablecer muestra» borra las cuentas simuladas y recrea la muestra original, dejando invitado en Inicio. Las variantes de Perfil/Edición están deshabilitadas para invitado hasta abrir el perfil de prueba.
- Los módulos de `src/development/`, la cuenta Luna, su foto y su actividad no se incluyen en producción. El adaptador de producción sigue siendo **una simulación en memoria sin cuentas precargadas**, no autenticación real ni API. Los cuestionarios públicos de ejemplo y textos funcionales siguen dentro del alcance de maqueta. Nunca usar credenciales reales.
- Logo completo en lateral abierto; al plegarlo se usa `src/assets/Q-logo-original.png`, adjunto original incorporado sin alterar, a 48 px de ancho y altura proporcional. Reemplaza el recorte CSS anterior; nunca se muestran ambos logos juntos. Contenido centrado en el área restante, aviso de modo compacto sobre fondo oscuro y edición móvil con avatar/campos/espacios más pequeños (controles de al menos 44 px). Ayudas móviles siguen ocupando la pantalla. Se conservaron ambos temas.
- No se cambió el comportamiento táctil nativo: los gestos en ambas direcciones de ambos carruseles pasaron en Chromium emulado a 320 y 390 px.

## Recorridos para revisión manual

1. En desarrollo, abrir el panel, elegir pantalla y estado. Probar una carga y salir con Normal o cambiando de pantalla. Abrir la muestra, editarla y restablecerla; comprobar que recupera nombre/foto originales.
2. Desde Registro, enviar campos vacíos y luego un correo ficticio nuevo con contraseña. Debe abrirse su perfil vacío. Cerrar sesión e ingresar con los mismos datos, sin recargar la página.
3. Abrir Mi perfil desde el menú. Editar el nombre o la foto y guardar; comprobar el perfil actualizado. Abrir edición nuevamente y guardar sin tocar nada; debe informar que no hubo cambios. Cambiar datos y cancelar; deben conservarse los anteriores.
4. En el panel de Edición, elegir Error de guardado: debe mostrarse el error y mantenerse la pantalla. Elegir Normal para salir de esa simulación. La prueba automatizada adicional también verifica un fallo transitorio y un reintento exitoso conservando el borrador.
5. Probar ambos temas, menú abierto/plegado, modos públicos, carruseles, ayudas, Tab/Shift+Tab/Enter/Escape y botones atrás/adelante del navegador.

## Ejecución en el celular por Wi-Fi local

En la terminal de **frontend en tu PC Windows**, ejecutar:

```bash
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

Dejar la terminal abierta. En otra terminal ejecutar `ipconfig` y buscar «Dirección IPv4» del adaptador Wi-Fi activo. En Chrome del celular abrir `http://IP-DE-LA-PC:5173/`, reemplazando el texto por esa IPv4 (por ejemplo, `http://192.168.1.25:5173/`). Ambos dispositivos deben estar en la misma Wi-Fi. Si Windows Firewall pregunta, permitir Node.js en **redes privadas**. No desactivar el Firewall ni publicar la aplicación en Internet. Si Vite informa que 5173 está ocupado, detener la otra instancia o informar el error; `--strictPort` evita cambiar de puerto silenciosamente.

La IP del entorno cloud no es la IPv4 de tu PC. Esta prueba física no se ejecutó desde la nube.

## Verificación de esta revisión

Los resultados finales y la evidencia están en `/workspace/work/revision-f02-f03/`, fuera del repositorio. Se usan los scripts existentes: `npm run lint`, `npm test`, `npm run test:browser`, `npm run build` y `npm run test:visual` (este último necesita Vite encendido). En cloud se usó Chromium con `CHROMIUM_PATH=/usr/bin/chromium`. No se requiere esa variable en una PC con el navegador de Playwright instalado.

- Lint y build correctos. `npm test` pasa el archivo de pruebas; la ejecución directa `node tests/account.test.mjs` informa **4 casos aprobados**.
- **16 pruebas de navegador aprobadas**: formularios y sesión, errores/cargas, guardar/cancelar/sin cambios, fallo y reintento, menú/perfil, panel y estados a 320/390/1440, teclado, navegación obsoleta, carruseles táctiles, diálogos y disposición.
- Matriz: cinco páginas, ambos temas y seis tamaños (320×740, 390×844, 844×390, 760×900, 768×900, 1440×900), **60 combinaciones sin desbordamiento horizontal** ni excepciones de página. Verificación adicional de campos/botones sin solapamientos y diálogos centrados menores a 350 px de alto.
- **68 capturas** con manifiesto de fuentes y dimensiones, a anchos 320, 390, 844 y 1440 en ambos temas. Se espera carga explícita de Inter/Press Start 2P. Los avisos de modos se capturan como viewport, no página completa, para no distorsionar su posición al representar contenido desplazado.
- Build inspeccionado y abierto con `npm run preview`: sin panel ni credenciales de Luna, sin su foto ni actividad precargada. Verificados registro/edición ficticios, ausencia de panel en las cinco rutas y pérdida de sesión al recargar. Comprobación guardada en `production-check.json`.
- Una primera ejecución detectó que el diálogo todavía se estiraba por `height: auto` con inset del navegador: corregido a `fit-content` y verificado. Dos pruebas tenían un selector ambiguo entre el menú y el enlace del inicio; se acotaron al diálogo de menú. La inspección del build detectó ejemplos de historial todavía incrustados en el JSX: la rama de actividad completa quedó condicionada a desarrollo.

No se probaron teléfonos físicos, Safari/iOS, Firefox ni la red Wi-Fi del usuario. Las capturas no implican coincidencia píxel a píxel con Figma. La compactación, el centrado y el diálogo siguen las correcciones solicitadas; se conserva la identidad visual y las diferencias ya documentadas. No se implementaron juegos, backend, persistencia permanente ni seguridad de producción.

---

## Registro histórico de la implementación inicial (11/10/2026)

Lo siguiente conserva la evidencia anterior. Las decisiones y resultados de la revisión de arriba prevalecen sobre las menciones antiguas al panel, al README y a los recorridos de éxito.


Fecha: 11/10/2026. Checkout cloud: `/workspace/Quizplay`. Estado inicial de Git limpio. Se conservaron la estructura React/Vite, las versiones existentes y `backend/`. No se realizó commit, push ni despliegue.

## Fuentes consultadas

El ZIP `QuizPlay_Continuidad_React.zip` se descargó y su integridad se comprobó antes de editar. Se extrajo en `/workspace/work/quizplay-references/`, fuera del repositorio. Se leyeron AGENTS.md, especificación, pruebas, revisión del prototipo, SRS v2.0 y arquitectura v1.0. Se inspeccionaron los tres PDF completos, PNG, SVG y las tres capturas de tipografía. Los documentos se trataron como referencias; la petición actual de trabajar en cloud y retirar los controles técnicos prevaleció sobre los pasos antiguos para copiar la carpeta en Windows.

Se incorporaron únicamente los recursos de interfaz solicitados (logo y foto), no la carpeta de referencias ni el prototipo. Inter y Press Start 2P se obtuvieron de Google Fonts, con licencias SIL OFL junto a los binarios. Las fuentes se sirven localmente.

## Implementación

- Cinco rutas: `/`, `/registro`, `/inicio-sesion`, `/perfil`, `/editar-perfil`. Registro e ingreso comparten `Access.jsx`; estados de carga/error/éxito son variantes, no rutas adicionales.
- Componentes compartidos, lateral plegable y menú móvil de 273 px, tema persistente, búsqueda limitada a tres cuestionarios ficticios, carruseles, ayudas y secciones desplegables.
- Formularios con errores por campo, foco útil, bloqueo de doble envío y cancelación de operaciones al desmontarse. Editar mantiene un borrador independiente, valida que la foto se pueda decodificar y no guarda al cancelar.
- Servicios de prueba separados de la presentación. Cuenta de muestra `luna@ejemplo.com` / `quizplay`; una cuenta nueva no hereda actividad. Solo el tema persiste. Contraseñas ficticias y sesión nunca se transportan en URL ni almacenamiento persistente.
- Datos corregidos: Geo de cinco rondas y máximo 30.000; comparaciones musicales comunitarias de diez pares y máximo 1.000; marcas independientes por canciones/artistas/oyentes; reconocimiento diario por nivel; Trivia de diez preguntas y máximo 1.200, con formatos diferenciados. La distribución mantiene 5 de cultura general y 3 de ciencia. No se implementan cálculos reales ni una puntuación global.
- Rachas de muestra: global 4/12 días, 2/3 y Trivia pendiente; musical 6/15 y reconocimiento diario completado. Fecha fija 08/10/2026, sin llamarla «hoy». Historial conserva ejemplos finalizados, pendientes y descartados.
- Se retiraron panel y pie técnicos. No se añadieron juegos, administración, recuperación automática ni búsqueda de perfiles. Los modos públicos responden con un aviso de disponibilidad futura, sin forzar registro.

## Comprobaciones ejecutadas

Entorno: Linux cloud, Node 24, Vite 8, Chromium del sistema mediante Playwright. Son pruebas de navegador automatizadas y emulación, no pruebas en un teléfono físico.

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | Sin errores ni advertencias |
| `npm run build` | Compilación correcta |
| `npm test` y ejecución directa `node tests/account.test.mjs` | Tres casos: aislamiento/unicidad, cancelación y búsqueda, correctos |
| Playwright, siete recorridos principales | Correctos; última ejecución completa 7/7 |
| Playwright, dos casos adicionales | Correctos: teclado con atrás/adelante y gesto táctil emulado |
| `git diff --check` | Sin errores de whitespace |
| Matriz adaptable | Cinco páginas × cinco anchos × dos temas: 50 combinaciones sin desbordamiento horizontal |
| Capturas | 26 PNG, 14 comparaciones con Figma a resolución original y manifiesto de dimensiones/fuentes |

La evidencia de esta sesión está fuera del repositorio: `/workspace/work/visual-final/` contiene las 26 capturas y el manifiesto; `/workspace/work/comparisons/` contiene las 14 parejas Figma/React sin escalar. No se incorporaron las referencias a Git.

Los nueve casos de navegador verifican: campos vacíos, formato de correo, correo duplicado, credenciales incorrectas, cuatro cargas, tres éxitos, cuenta nueva vacía, acceso directo invitado, cierre de sesión, imagen ilegible, vista previa, cancelación y guardado, navegación durante operaciones pendientes, búsqueda sin resultados, avisos de modos públicos, menú por botón/fondo/Escape, Tab/Shift+Tab/Enter, retorno de foco, ayudas a pantalla completa, colecciones/historial, navegación atrás/adelante y desplazamiento táctil dentro del carrusel. También verifican ausencia de controles técnicos, que solo el tema se persista y ausencia de excepciones de página en la matriz.

Se corrigió un fallo real de foco: el comportamiento nativo del diálogo permitía alcanzar la interfaz del navegador con Tab. Ahora la navegación cíclica mantiene el foco dentro. Una aserción de colección se corrigió para localizar el ítem completo, que contiene título y descripción. La inspección de capturas detectó un corte de SESIÓN en dos fragmentos; `RetroTitle` ahora agrupa palabras completas.

Las cargas se observan con un adaptador de un segundo inyectado exclusivamente desde Playwright; la aplicación usa una breve latencia de prueba de 350 ms. No hay variables ni controles de pruebas expuestos en la UI normal. La factoría permite pruebas unitarias sin retraso. Las capturas finales fuerzan `document.fonts.load` para ambas familias, esperan `document.fonts.ready` y confirman que ambas están cargadas en las 26 imágenes.

## Comparación visual y diferencias

Se revisaron colores, fuentes, logo, avatar, jerarquía, campos, tarjetas, lateral, menú móvil y las cinco páginas en claro y oscuro. Referencias de Inicio: 1440×1059 y 390×620, con variantes plegada/superpuesta. Formularios: PC 1440×900; Registro móvil 390×860, Ingreso 390×844 y Edición 390×888. Perfil se capturó completo al ancho original, sin imponer la altura del marco de Figma al viewport.

No se declara coincidencia píxel a píxel:

- El perfil de PC ocupa aproximadamente 3134 px frente a 2707 del original: contiene once grupos comparables corregidos, ayudas y mayor detalle del historial. El móvil compactado ocupa unos 2079 px cerrado, frente a 4828 del marco original. Todo el contenido sigue disponible al desplegar y deslizar.
- F03 no tiene originales oscuros. El oscuro implementado extiende los tokens de F02; se comprobó su consistencia, no una coincidencia contra una captura inexistente.
- La foto `recursos/foto-perfil-muestra.jpg` coincide con el JPEG del SVG de perfil (SHA-256 comienza `ebfa78aa63e24d19`). El SVG de edición contiene otro JPEG (`a411dcd8f67dd703`). Se conserva el recurso pedido y la misma foto entre ambas páginas.
- Se recompusieron Á/É/Í/Ó/Ú con el cuerpo completo de Press Start 2P y un acento en su cuadrícula. El texto accesible conserva las tildes. Esa corrección cambia intencionalmente el contorno y altura del acento respecto del glifo comprimido del original.
- La nota de invitado permanece, pero se retiró «Anotación explicativa · no es un control». Las tarjetas de acceso son algo más cortas por esa eliminación.
- El menú móvil tiene áreas de interacción de al menos 44 px y conserva los iconos de navegación; las filas quedan más espaciadas que en la captura de Figma. Los iconos tipográficos y pequeños detalles de antialiasing pueden diferir de los contornos SVG.
- Edición móvil alcanza unos 890 px de contenido para un viewport de 888 px, una diferencia vertical de 2 px. No hay desbordamiento horizontal. Inicio coincide con la extensión de sus marcos de 1059/620 px.

## Límites pendientes

No se ejecutó en un celular físico ni en Safari/iOS o Firefox. La prueba táctil usa Chromium con `isMobile`/`hasTouch` y eventos táctiles emulados. Tampoco se verificaron lectores de pantalla reales, carga concurrente, disponibilidad ni rendimiento de producción.

La API, hashing de contraseñas, roles, permisos, puntajes y PostgreSQL siguen pendientes del backend. Las validaciones locales facilitan los formularios y no representan seguridad definitiva. La simulación mantiene contraseñas ficticias en memoria para los recorridos: no usar datos reales. No existe persistencia de cuenta entre recargas ni consulta de actividad real.

Los parámetros pendientes de desafíos musicales permanecen identificados como tales; no se inventó una cantidad de intentos ni condición de fin. El historial presentado es una muestra de F03, no la implementación completa de consultas y filtros del backend.

## Reproducir

`frontend/README.md` contiene los comandos, recorridos, cuenta de muestra y pasos de red local. `npm run test:browser` ejecuta los nueve casos. `npm run test:visual`, con Vite encendido, genera capturas y manifiesto fuera del control de versiones. Las referencias se mantienen separadas del repositorio.

Para el celular, ejecutar este checkout en la PC de la misma Wi-Fi con `npm run dev -- --host 0.0.0.0` y abrir la URL Network. La IP privada del entorno cloud no es la IP de esa PC y no sirve como dirección de su red local. No se publicó la aplicación.
