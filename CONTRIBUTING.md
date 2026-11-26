# Contribuir a Rumbo

1. Haz un fork y crea una rama desde `main`.
2. Escribe la prueba primero, mírala fallar y luego implementa.
3. Corre `pnpm test` antes de abrir el pull request.
4. Usa mensajes de commit con el formato `tipo: descripción`. Tipos: feat, fix, refactor, docs, test, chore, perf, ci.
5. No incluyas claves, CVs reales ni datos personales en el código ni en las pruebas.

## Estructura

- `packages/db`: base de datos SQLite y lógica del CRM, TypeScript puro.
- `apps/desktop`: app Electron con proceso principal, puente IPC y interfaz React.
- `docs`: diseño y planes.

## Reglas de código

- Sin mutación de objetos. Las funciones devuelven copias nuevas.
- Archivos de menos de 400 líneas.
- Errores explícitos y mensajes en español para el usuario.
