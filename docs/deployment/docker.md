# Despliegue con Docker

Esta guía levanta el API NestJS y PostgreSQL en un servidor. El frontend Angular y el reverse proxy HTTPS quedan fuera de estos contenedores. El puerto de PostgreSQL no se publica.

`docker-compose.yml` es solo para desarrollo local y publica el puerto 5432. En producción usa `docker-compose.prod.yml`.

## 1. Requisitos

- Docker Engine 24 o posterior.
- Docker Compose v2 (`docker compose`).
- Acceso al registro de imágenes de Node.js 22.23.4 y PostgreSQL 16.
- Un archivo `.env.production` que no se sube a Git.

Node dentro de la imagen queda fijado en `22.23.4-bookworm-slim`, la misma línea mayor que usa el proyecto. Prisma es 6.19.3.

## 2. Variables de entorno

```bash
cp .env.production.example .env.production
```

Completa los valores vacíos. `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET` son obligatorios. Los dos secretos JWT deben ser distintos y tener al menos 32 caracteres.

`DATABASE_URL` tiene que usar el hostname `postgres-sifumiga` y la misma clave que `POSTGRES_PASSWORD`. Ejemplo:

```text
postgresql://sifumiga:CLAVE@postgres-sifumiga:5432/sifumiga?schema=public
```

`CORS_ORIGIN` y `FRONTEND_BASE_URL` deben ser el origen público del frontend. Con `NODE_ENV=production` la cookie de refresh se marca `Secure`, así que el API debe quedar detrás de HTTPS.

## 3. Construir la imagen

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml build
```

La imagen final se llama `api-sifumiga:prod`. El proceso de Node no corre como root: el entrypoint ajusta el volumen de firmas y luego ejecuta el comando con el usuario `nestjs`.

## 4. Levantar PostgreSQL y el API

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
```

El orden es:

1. `postgres-sifumiga` queda sano cuando `pg_isready` responde.
2. `migrate-sifumiga` ejecuta `npx prisma migrate deploy` y termina.
3. `api-sifumiga` arranca solo si la migración salió bien.

Si la migración falla, el API no inicia. No uses `prisma migrate dev`, `prisma migrate reset` ni `prisma db push` en este ambiente.

## 5. Migraciones

Se aplican solas al levantar o reconstruir el stack. Para repetirlas a mano:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml run --rm migrate-sifumiga
```

`migrate deploy` solo aplica migraciones pendientes. No borra datos.

## 6. Seed inicial

El seed no corre al reiniciar. Ejecútalo una vez, cuando la base ya migró, y solo si `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD` están definidas. Si el administrador ya existe, el seed no cambia su contraseña.

En local, con el código fuente:

```bash
npx prisma db seed
```

En la imagen de producción el seed ya está compilado. No usa `tsx` ni la carpeta `src`.

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml --profile seed run --rm seed-sifumiga
```

Ese comando ejecuta `npm run seed:prod`, que arranca `dist/prisma/seed.js`.

## 6.1 Railway

Desde la shell del servicio, con la base ya migrada:

```bash
npx prisma migrate deploy
npm run seed:prod
```

`migrate deploy` aplica las migraciones pendientes y no borra datos. `seed:prod` no forma parte del arranque del contenedor. Quita o vacía `SEED_ADMIN_PASSWORD` cuando el administrador ya exista.

## 7. Iniciar el API

`up -d` ya lo deja corriendo. Para arrancarlo de nuevo:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml start api-sifumiga
```

El proceso escucha en `0.0.0.0` y en el `PORT` configurado. Por defecto el host publica ese mismo puerto.

## 8. Logs

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f api-sifumiga
docker compose --env-file .env.production -f docker-compose.prod.yml logs migrate-sifumiga
```

Docker rota los logs a 10 MB, con 3 archivos, en el API y en PostgreSQL.

## 9. Healthcheck

```bash
curl -fsS "http://127.0.0.1:${PORT:-3000}/api/v1/health"
```

Una respuesta `{"status":"ok"}` indica que el proceso responde y que PostgreSQL aceptó `SELECT 1`. Si la base no responde, el endpoint devuelve HTTP 503 y el cuerpo solo dice `unavailable`. No incluye credenciales ni la cadena de conexión.

También puedes ver el estado del contenedor:

```bash
docker inspect --format '{{.State.Health.Status}}' "$(docker compose --env-file .env.production -f docker-compose.prod.yml ps -q api-sifumiga)"
```

## 10. Detener

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml stop
```

`stop` conserva los volúmenes. Para bajar los contenedores sin borrar datos:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml down
```

`down -v` borra `postgres-data` y `signatures-data`. No lo uses en un servidor con información real.

## 11. Actualizar sin perder información

```bash
git pull
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

La imagen se reconstruye, `migrate deploy` aplica lo pendiente y el API se recrea. Los volúmenes `postgres-data` y `signatures-data` se conservan. No borres esos volúmenes durante la actualización.

Al recibir `SIGTERM`, Nest cierra los hooks y Prisma desconecta la base.

## 12. Respaldos y restauración

Los comandos de restauración sustituyen el contenido actual. Hazlos con el API detenido y con una copia del respaldo fuera del servidor.

### Base de datos

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec -T postgres-sifumiga \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom > sifumiga.dump
```

Restaurar:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml stop api-sifumiga
docker compose --env-file .env.production -f docker-compose.prod.yml exec -T postgres-sifumiga \
  pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists < sifumiga.dump
docker compose --env-file .env.production -f docker-compose.prod.yml start api-sifumiga
```

`pg_restore --clean` elimina objetos de la base antes de recrearlos. No lo ejecutes contra otra base por equivocación.

### Firmas

Las firmas viven en el volumen `signatures-data`, montado en `/app/storage/firmas`. El formato sigue siendo `{servicioId}/{sha256}.png`.

```bash
docker run --rm \
  -v sifumiga_signatures-data:/data:ro \
  -v "$(pwd):/backup" \
  alpine:3.20 \
  tar -C /data -czf /backup/firmas.tar.gz .
```

El nombre real del volumen depende del proyecto de Compose. Confírmalo con `docker volume ls`. Si el directorio del proyecto es `api-sifumiga`, Compose suele nombrarlo `api-sifumiga_signatures-data`.

Restaurar:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml stop api-sifumiga
docker run --rm \
  -v NOMBRE_DEL_VOLUMEN:/data \
  -v "$(pwd):/backup" \
  alpine:3.20 \
  tar -C /data -xzf /backup/firmas.tar.gz
docker compose --env-file .env.production -f docker-compose.prod.yml start api-sifumiga
```

### Firmas que ya están en el disco del servidor

Si hoy las firmas están en `storage/firmas` del host, cópialas al volumen antes de retirar esa carpeta:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d postgres-sifumiga
docker compose --env-file .env.production -f docker-compose.prod.yml run --rm --no-deps \
  -v "$(pwd)/storage/firmas:/origen:ro" \
  api-sifumiga \
  sh -c 'cp -a /origen/. /app/storage/firmas/'
```

El entrypoint deja ese directorio escribible por `nestjs`. Las rutas guardadas en la base no cambian.

## 13. Mover la infraestructura a otro servidor

1. En el servidor actual, genera `sifumiga.dump` y `firmas.tar.gz`.
2. Copia esos archivos, el repositorio y `.env.production` por un canal privado. No subas `.env.production` a Git.
3. En el servidor nuevo, instala Docker y coloca el repositorio.
4. Levanta el stack con `up -d --build` para crear la base vacía y aplicar las migraciones.
5. Detén el API, restaura el dump y el tar de firmas, y vuelve a iniciar el API.
6. Comprueba `GET /api/v1/health` y un login.
7. Conserva los respaldos del servidor anterior hasta confirmar que el nuevo responde.

No ejecutes `docker compose down -v` en ninguno de los dos servidores mientras los respaldos no estén verificados.

## Reverse proxy

Publica solo el puerto del API hacia el proxy. Termina TLS en el proxy y reenvía a `http://api-sifumiga:PUERTO`. El contenedor de Angular puede unirse después a la red `sifumiga-network`. PostgreSQL permanece sin puertos publicados.
