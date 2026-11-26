# Rumbo: diseño

Fecha: 2026-11-26
Estado: pendiente de aprobación

## Intención

Rumbo es una app de escritorio para Mac, instalable en el Dock. El usuario sube un CV genérico. Un equipo de agentes busca empleos en muchos sitios, adapta el CV a cada oferta y postula. Un CRM guarda cada aplicación como un lead hasta el resultado final.

Por qué existe: buscar empleo es repetitivo y la mayoría de las postulaciones no recibe respuesta. Rumbo quita el trabajo repetitivo y sube la tasa de respuesta con un CV afinado para cada oferta.

## Metas

- El usuario sube un CV y en minutos ve ofertas relevantes puntuadas.
- Cada postulación lleva un CV adaptado, veraz y compatible con filtros ATS.
- El CRM muestra todo el historial: empresa, cargo, fechas, estado, tiempos, correos.
- El correo actualiza el CRM solo.
- Funciona sin clave de API, con un modelo local.
- La UI se siente impecable y rápida, con atajos de teclado.
- Código abierto al inicio. Después, licencia de 5 dólares por usuario.

## No metas

- No salta CAPTCHAs ni 2FA. Pausa y avisa al usuario.
- No inventa experiencia, títulos ni fechas.
- No es multiusuario en la nube. Todo vive en el Mac del usuario.
- No hay web de cobro en la primera versión.

## Anti metas

- Una cuenta baneada del usuario.
- Un CV con datos falsos que el usuario no revisó.
- Postulaciones masivas sin relación con el perfil.

## Restricciones

- LinkedIn e Indeed prohíben la automatización. El usuario asume ese riesgo con sus cuentas. Rumbo lo reduce con ritmo humano, topes diarios y sesiones reales.
- Gmail por OAuth exige verificación de Google para leer correo. La primera versión usa IMAP con contraseña de aplicación. OAuth queda para después.
- Un modelo local de 8B a 14B necesita un Mac con 16 GB o más.

## Enfoques considerados

- **A. Electron, TypeScript, React, SQLite, Playwright.** Elegido. Un solo lenguaje, Chromium incluido, mejor control del navegador. Pesa unos 200 MB.
- **B. Tauri con proceso Node aparte.** Más liviano. Hay que empaquetar un navegador y coordinar dos mundos.
- **C. Extensión de Chrome.** Menos detectable. No es app de Dock y cobrar es más difícil.

## Los agentes

| Agente | Trabajo |
|---|---|
| **Radar** | Busca ofertas en cada sitio con los filtros del usuario. |
| **Brújula** | Puntúa cada oferta de 0 a 100 contra el CV y explica el porqué. |
| **Sastre** | Adapta el CV a la oferta. Reordena, reescribe y resalta palabras clave. Nunca inventa. |
| **Piloto** | Llena y envía la solicitud en el sitio. |
| **Cartero** | Lee el correo y mueve cada lead en el CRM. |

Reglas del Sastre:
- Parte de un banco de hechos extraído del CV base. Solo usa esos hechos.
- Genera un PDF de una columna, texto plano y secciones estándar, para pasar ATS.
- Muestra un diff contra el CV base. El usuario puede revisar antes de enviar.

Reglas del Piloto:
- Código fijo por sitio. La IA solo lee el formulario y redacta respuestas abiertas.
- Ritmo humano, pausas aleatorias, tope diario por sitio.
- Ante CAPTCHA, 2FA o pregunta desconocida, pausa y pide ayuda en la app.

## Modos de postulación

- **Revisar**: el usuario aprueba cada solicitud con un clic.
- **Automático**: el Piloto envía solo las ofertas con puntaje sobre un umbral.

El modo por defecto es Revisar.

## Fuentes de ofertas

- Primera fase: GetOnBrd, RemoteOK, We Work Remotely, tableros de Greenhouse, Lever y Ashby.
- Segunda fase: LinkedIn e Indeed con sesión del usuario.
- Cada fuente es un módulo con la misma interfaz: buscar, leer oferta, postular.

## Filtros

Fecha de publicación, solicitud sencilla o no, país, empresa, remoto, híbrido o presencial, idiomas, salario mínimo, nivel, tipo de contrato, palabras a incluir y a excluir, empresas bloqueadas.

## Motor de IA

- Selector de proveedor: Ollama local por defecto, o clave de API propia.
- La tarea de IA es texto: leer ofertas, puntuar, reescribir. El control del navegador es código.

## CRM

Etapas: Descubierta, Preparada, Enviada, Vista, Respuesta, Entrevista, Oferta, Contratado, Rechazada, Sin respuesta.

Cada lead guarda: empresa, cargo, enlace, sitio de origen, país, salario, modalidad, puntaje, CV usado, fechas de cada cambio, correos enlazados, notas, contacto del recruiter.

Vistas:
- Kanban arrastrable por etapa.
- Tabla con filtros, orden y búsqueda.
- Detalle del lead con línea de tiempo, CV enviado, correos y notas.
- Métricas: tasa de respuesta, días hasta la primera respuesta, embudo, rendimiento por sitio y por versión de CV.

El Cartero clasifica correos nuevos en: acuse, entrevista, rechazo, oferta. Propone el cambio de etapa. En modo Revisar el usuario lo confirma.

## UI y experiencia

Barra lateral: Inicio, Ofertas, Agentes, CRM, CVs, Correo, Ajustes.

- **Inicio**: resumen del día, ofertas nuevas, pendientes de revisar, respuestas recientes.
- **Ofertas**: lista con puntaje, filtros guardados, vista previa y botón Preparar.
- **Agentes**: tarjeta por agente con estado, registro en vivo, pausa y tope diario.
- **CRM**: las tres vistas de arriba.
- **CVs**: CV base, banco de hechos, versiones adaptadas con diff.
- **Correo**: conexión y clasificación.

Experiencia:
- Onboarding en cinco pasos: subir CV, filtros, conectar sitios, conectar correo, elegir motor de IA.
- Paleta de comandos con Cmd+K.
- Atajos de teclado en todas las listas.
- Modo claro y oscuro.
- Insignia en el Dock con los pendientes.
- Notificaciones del sistema para respuestas y pausas.
- Estados vacíos, de carga y de error cuidados.
- Accesibilidad AA.

## Datos y privacidad

- SQLite local. CV, correos y sesiones nunca salen del Mac, salvo hacia el proveedor de IA que el usuario elija.
- Sesiones de cada sitio en perfiles de navegador separados.
- Credenciales de correo en el llavero de macOS.

## Estructura del proyecto

```
rumbo/
  apps/desktop/        Electron, React, UI
  packages/agents/     Radar, Brújula, Sastre, Piloto, Cartero
  packages/sources/    un módulo por sitio
  packages/db/         esquema SQLite y consultas
  packages/ai/         proveedores: Ollama, API
  docs/
```

## Fases

1. Base: app Electron, base de datos, UI del CRM, carga de CV, banco de hechos.
2. Búsqueda: Radar y Brújula con GetOnBrd y fuentes abiertas.
3. Adaptación: Sastre, PDF compatible con ATS, diff.
4. Postulación: Piloto en fuentes abiertas, luego LinkedIn e Indeed.
5. Correo: Cartero por IMAP y métricas.
6. Lanzamiento: licencia MIT, GitHub, luego web y cobro de 5 dólares.

## Decisiones mías, para revisar

- Nombre Rumbo y nombres de agentes.
- Licencia MIT al inicio. Como dueño del código puedes cambiar la licencia de versiones futuras.
- IMAP antes que Gmail OAuth.
- Modo Revisar por defecto.
- Empezar por fuentes abiertas antes de LinkedIn e Indeed.

## Para el constructor

Se deja a criterio: librerías de UI, de arrastrar y soltar, de PDF, de empaquetado y firma de la app, orden interno de tablas, y esquema de licencias para el cobro.
