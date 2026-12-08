# Respaldo y recuperación de Delta Esports

## Copia recuperable de Supabase

1. En el panel de **delta-esports**, abre **Connect** y selecciona la conexión directa o **Session pooler** (puerto 5432). Usa la contraseña de base de datos en tu equipo. Las claves públicas de Vercel sirven a la aplicación. Para la copia necesitas acceso PostgreSQL.
2. Con Docker iniciado, abre PowerShell en un directorio privado y cifrado fuera de Git y de las carpetas sincronizadas. Instala la CLI oficial. Lee la URI con entrada oculta. Si la contraseña contiene caracteres reservados, codifícalos en la URI.
3. Ejecuta los volcados. Detén el proceso ante cualquier error.

```powershell
$secret = Read-Host 'URI PostgreSQL de origen' -AsSecureString
$sourceDb = [Net.NetworkCredential]::new('', $secret).Password
supabase db dump --db-url $sourceDb --role-only -f roles.sql
if ($LASTEXITCODE) { throw 'Error al exportar roles' }
supabase db dump --db-url $sourceDb -f schema.sql
if ($LASTEXITCODE) { throw 'Error al exportar el esquema' }
supabase db dump --db-url $sourceDb --data-only --use-copy -x storage.buckets_vectors -x storage.vector_indexes -f data.sql
if ($LASTEXITCODE) { throw 'Error al exportar los datos' }
Get-FileHash roles.sql,schema.sql,data.sql -Algorithm SHA256
Remove-Variable sourceDb,secret
```

4. Conserva también el historial de migraciones si existe, la configuración de Auth, los ajustes de Realtime y las políticas personalizadas en los esquemas administrados. Exporta por separado los objetos de Storage. Guarda los archivos y sus hashes en almacenamiento cifrado de acceso restringido. Si hay escrituras concurrentes, registra la hora del volcado de datos y reconcilia los cambios posteriores.
5. En una instancia **aislada** de Supabase, habilita las extensiones necesarias. Verifica el host de destino. Restaura roles, esquema y datos usando `psql` en una transacción, con `ON_ERROR_STOP=1`, según el procedimiento oficial. Comprueba usuarios de Auth, recuentos por tabla, relaciones entre eventos, participantes y resultados, permisos de un organizador y acceso anónimo. Desactiva envíos de correo reales en el ensayo.
6. Registra fecha, versión de PostgreSQL, ubicación privada, hashes y resultado del ensayo. Aplica primero la migración incremental de registro rápido en esa copia. Comprueba un reintento y los permisos antes de habilitar `PLAYFORGE_QUICK_REGISTRATION=true` en el entorno correspondiente.

[Procedimiento oficial de volcado y restauración](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) · [Alcance de los backups](https://supabase.com/docs/guides/platform/backups)

## Recuperación de Vercel

En **delta-esportss → Deployments**, abre el despliegue estable del commit `16011fc`, identificado como `HmtuchJ39KunpfB29yrs4oxG2Y5p`, y usa el control de rollback del proyecto. Comprueba el dominio original, login, manifiesto, service worker y una ruta pública. No restaures PostgreSQL por un fallo exclusivamente de interfaz. Una reversión de Vercel deja intactos los datos y migraciones de Supabase. El registro rápido se puede ocultar desactivando su variable y desplegando de nuevo.
