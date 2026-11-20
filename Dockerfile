# Imagen del frontend para producción (Railway u otro hosting con Docker).
# Etapa 1: compila la app de Angular.
FROM node:22-slim AS build
RUN npm install -g pnpm@12.4.2
WORKDIR /app
# Primero solo lo necesario para instalar dependencias (aprovecha la caché de Docker)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# Etapa 2: sirve los archivos compilados con Caddy, en el puerto que da Railway.
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/RouteSv-Frontend/browser /srv
