# PESP.GG · PlayForge — PESP Edition

Panama Esports Productions Gaming. Powered by PlayForge. Where competition is built.

Actualización de la aplicación original de Delta Esports. La PWA conserva su dominio, identificador, alcance y rutas públicas. La instalación existente puede recibir la versión 1.0.0 desde el mismo acceso.

## Ejecutar

Utiliza Node.js 22.13 o posterior. Ejecuta `npm ci`, copia `.env.example` a `.env.local` y configura las variables públicas del proyecto Supabase del entorno correspondiente. Inicia Next.js con `npx next dev`. Para Vercel ejecuta `npm run build:vercel`. La orden `npx next start` sirve la compilación nativa.

## Validar

- `npm test` ejecuta pruebas del motor, permisos PostgreSQL, exportaciones y cachés.
- `npm run typecheck`, `npm run lint` y `npm run build:vercel` validan la aplicación.
- El repositorio conserva también la compilación del alojamiento anterior. El paquete comercial utiliza Next.js y Vercel.
- `scripts/test-local-operations.mjs` prueba Auth, permisos, dos altas concurrentes, generación de brackets y cierre de sesión contra Supabase en localhost. Crea datos sintéticos. Requiere `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y una clave de servidor exclusivamente local en `LOCAL_SUPABASE_SECRET`.

## Operación

Los organizadores pueden editar el nombre, sede y descripción de eventos publicados conservando sus enlaces. En **Participantes**, seleccionan el evento y descargan su lista en CSV o XLSX. La API comprueba la sesión y el permiso de gestión del evento.

El registro rápido y el catálogo administrable se activan por entorno con `PLAYFORGE_QUICK_REGISTRATION` y `PLAYFORGE_GAME_CATALOG` después de validar y aplicar sus respectivas migraciones. Los valores predeterminados son compatibles con el esquema original. Los nuevos juegos usan el motor de eliminación y puntuación por series. FC conserva su regla de goles y penaltis.

[Respaldo y recuperación](docs/RESPALDO.md) · [Arquitectura del motor](docs/ARQUITECTURA.md)

© SAYU Proyect · Developed by Ian Polo.
