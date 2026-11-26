# Rumbo

App de escritorio para Mac que te ayuda a conseguir empleo. Subes un CV genérico, un equipo de agentes busca ofertas, adapta tu CV a cada una y postula. Un CRM guarda cada postulación como un lead hasta el resultado final.

Todo vive en tu Mac. Tu CV, tu correo y tus sesiones no salen de él.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | App, CRM (tabla, kanban, detalle), CV y banco de hechos, paleta Cmd+K, onboarding | Hecha |
| 2 | Radar y Brújula: búsqueda y puntaje de ofertas | Pendiente |
| 3 | Sastre: CV adaptado, compatible con ATS, con diff | Pendiente |
| 4 | Piloto: postulación automática | Pendiente |
| 5 | Cartero: lee el correo y actualiza el CRM | Pendiente |
| 6 | Licencia y cobro | Pendiente |

## Los agentes

- **Radar** busca ofertas con tus filtros.
- **Brújula** las puntúa contra tu CV.
- **Sastre** adapta el CV a cada oferta. Nunca inventa experiencia.
- **Piloto** llena y envía la solicitud.
- **Cartero** lee el correo y mueve cada lead en el CRM.

## Cómo correrlo

Necesitas Node 22 o más y pnpm.

```bash
pnpm install
pnpm dev
```

Pruebas:

```bash
pnpm test
```

Instalador para Mac:

```bash
pnpm dist
```

El `.dmg` queda en `apps/desktop/dist`. Ábrelo y arrastra Rumbo al Dock.

## Atajos

- `Cmd+K` abre la paleta de comandos.
- `Cmd+1` a `Cmd+7` cambian de sección.
- En el kanban, `Alt+Flecha` mueve la tarjeta enfocada de etapa.

## Aviso importante

LinkedIn e Indeed prohíben la automatización en sus términos de uso. Si usas Rumbo con esos sitios, tus cuentas pueden recibir avisos o bloqueos. El riesgo es tuyo. Rumbo lo reduce con ritmo humano y topes diarios, y se detiene ante un CAPTCHA o un 2FA para que lo resuelvas tú.

## Diseño

- [Diseño](docs/superpowers/specs/2026-11-26-rumbo-design.md)
- [Plan de la Fase 1](docs/superpowers/plans/2026-11-26-rumbo-fase1-base.md)

## Licencia

MIT
