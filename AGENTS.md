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
