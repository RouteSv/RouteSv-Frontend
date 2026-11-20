# RouteSv - Frontend

Sistema web y móvil (_Mobile-First_) para el monitoreo interactivo de rutas de transporte público (microbuses y autobuses) y cobro digital de pasajes en San Salvador, El Salvador.

---

## 📌 Contexto y Propósito del Proyecto

**RouteSv** nace como una solución moderna y accesible para los usuarios del transporte colectivo:

- **Mapa Interactivo de Rutas**: Visualización clara de los recorridos de autobuses y microbuses (cobertura inicial para 3 a 5 rutas en el MVP) utilizando la API de Google Maps.
- **Búsqueda Inteligente de Paradas**: Capacidad de buscar un destino y ubicar qué rutas pasan cerca a distancia caminable (< 500 metros).
- **Pago Digital con Código QR y PayPal**: Los pasajeros pueden escanear con la cámara de su teléfono el código QR asignado a la unidad de transporte para pagar la tarifa autorizada al instante vía PayPal.
- **Diseño Mobile-First**: Desarrollado con interfaz y ergonomía táctil pensada para celulares, preparado para empaquetarse fácilmente como aplicación nativa móvil con **Capacitor** o **Tauri v2**.

---

## 🚀 Tecnologías Principales

- **Framework**: [Angular 22](https://angular.dev/) (Standalone Components, Signals reactivos, lazy loading nativo y aplicación basada en Vite/esbuild).
- **Estilos & UI**: [Tailwind CSS v4](https://tailwindcss.com/) + [DaisyUI v5](https://daisyui.com/) (componentes móviles ágiles y accesibles).
- **Mapas**: [@angular/google-maps](https://www.npmjs.com/package/@angular/google-maps) + `@types/google.maps`.
- **Pasarela de Pagos**: [@paypal/paypal-js](https://www.npmjs.com/package/@paypal/paypal-js).
- **Escaneo QR con Cámara**: [html5-qrcode](https://www.npmjs.com/package/html5-qrcode) y [qrcode](https://www.npmjs.com/package/qrcode).
- **Testing & Calidad**: [Vitest](https://vitest.dev/) y [Prettier](https://prettier.io/).
- **Gestor de Paquetes**: [pnpm](https://pnpm.io/) (v12+).

---

## 🛠️ Cómo Levantar el Proyecto

### 1. Prerrequisitos

Asegúrate de contar con:

- [Node.js](https://nodejs.org/) (versión 20.x o superior).
- [pnpm](https://pnpm.io/installation) instalado globalmente:
  ```bash
  npm install -g pnpm
  ```

### 2. Instalación de Dependencias

Clona el repositorio e instala los paquetes con pnpm:

```bash
pnpm install
```

### 3. Iniciar el Servidor de Desarrollo

Para levantar la aplicación localmente:

```bash
pnpm start
```

Abre tu navegador en [http://localhost:4200](http://localhost:4200). La aplicación se recarga automáticamente ante cualquier cambio de código.

---

## 📜 Scripts Disponibles en `package.json`

| Comando             | Descripción                                                                             |
| :------------------ | :-------------------------------------------------------------------------------------- |
| `pnpm start`        | Inicia el servidor de desarrollo (`ng serve`).                                          |
| `pnpm build`        | Compila la aplicación para producción en la carpeta `dist/`.                            |
| `pnpm test`         | Ejecuta las pruebas unitarias con Vitest en modo interactivo.                           |
| `pnpm test:ci`      | Ejecuta las pruebas unitarias una sola vez (ideal para CI/CD y verificaciones rápidas). |
| `pnpm format`       | Formatea automáticamente todo el código con Prettier.                                   |
| `pnpm format:check` | Comprueba que el código cumpla con el estándar de formateo.                             |

---

## 🚢 Despliegue (Railway)

El repo incluye `Dockerfile`, `Caddyfile` y `.dockerignore`. El `Dockerfile` compila la app con `pnpm build` y la sirve con Caddy en el puerto que asigna Railway (`PORT`, o `8080` si no existe).

- Las rutas de Angular (`/profile`, `/routes`, ...) devuelven `index.html`, así que recargar cualquier pantalla funciona.
- La app compilada usa `src/environments/environment.ts`, cuyo `apiUrl` apunta al backend en Railway.
- La URL pública del frontend debe agregarse a `FRONTEND_URL` del backend (separada por comas) para que el navegador permita las peticiones (CORS).
- Para probar la imagen localmente: `docker build -t routesv-frontend .` y `docker run -p 8080:8080 routesv-frontend`.

## 📁 Estructura del Proyecto

El proyecto sigue una arquitectura modular y escalable recomendada para Angular moderno:

```text
RouteSv-Frontend/
├── public/
│   ├── assets/
│   │   ├── images/              # Logotipos (ej. logo.svg exportado de Figma) y banners
│   │   └── icons/               # Marcadores personalizados para el mapa (paradas, buses)
│   └── favicon.ico              # Favicon
├── src/
│   ├── app/
│   │   ├── core/                # Elementos globales tipo Singleton
│   │   │   ├── guards/          # auth.guard.ts (protección funcional de rutas)
│   │   │   ├── interceptors/    # auth.interceptor.ts (adjunta token JWT a peticiones HTTP)
│   │   │   ├── models/          # Modelos TypeScript (route.model, payment.model, user.model)
│   │   │   └── services/        # Servicios con Signals (auth.service, bus-route.service, payment.service)
│   │   ├── features/            # Módulos de funcionalidad (Lazy Loaded)
│   │   │   ├── auth/            # Inicio de sesión y registro de usuarios
│   │   │   ├── map/             # Visualización del mapa, paradas y rutas
│   │   │   ├── payment/         # Escáner QR de unidad y confirmación de PayPal
│   │   │   └── search/          # Buscador de lugares y paradas cercanas
│   │   ├── shared/              # Componentes visuales reutilizables (modales, alertas, etc.)
│   │   ├── app.config.ts        # Configuración raíz (Router, HttpClient con Fetch e Interceptores)
│   │   ├── app.routes.ts        # Tabla de rutas perezosas (lazy-loaded routes)
│   │   ├── app.html             # Contenedor raíz limpio y desacoplado (<router-outlet />)
│   │   └── app.ts               # Componente principal
│   ├── environments/            # Variables de entorno
│   │   ├── environment.ts             # Configuración para producción
│   │   └── environment.development.ts # Configuración para desarrollo local
│   ├── index.html               # Carga de Google Fonts (Inter, Poppins, Noto Sans) y viewport móvil
│   ├── main.ts                  # Punto de entrada de la aplicación Angular
│   └── styles.css               # Importación de Tailwind v4, DaisyUI v5, @theme y variables de diseño
├── angular.json                 # Configuración de compilación y dev-server de Angular
├── package.json                 # Dependencias y scripts de ejecución
└── tsconfig.json                # Configuración de TypeScript en modo estricto
```

---

## 🎨 Sistema de Diseño y Tipografías

La aplicación cuenta con las 3 fuentes definidas en Figma precargadas y listas para usar tanto en Tailwind como en CSS nativo:

### Tipografías

| Fuente        | Clase en Tailwind | Variable CSS                               |
| :------------ | :---------------- | :----------------------------------------- |
| **Inter**     | `font-inter`      | `var(--inter)` o `var(--font-inter)`       |
| **Poppins**   | `font-poppins`    | `var(--poppins)` o `var(--font-poppins)`   |
| **Noto Sans** | `font-notosans`   | `var(--notosans)` o `var(--font-notosans)` |

### Variables de Color de Marca

Definidas en [src/styles.css](file:///C:/Users/arist/Desktop/RouteSv-Frontend/src/styles.css):

- `--color-primary` / `--brand-primary`: `#0284c7` (Azul transporte)
- `--color-secondary` / `--brand-secondary`: `#0d9488` (Verde ruta)
- `--color-accent` / `--brand-accent`: `#f59e0b` (Amarillo advertencia/bus)
- `--brand-dark`: `#0f172a`
- `--brand-light`: `#f8fafc`

---

## 🖼️ Colocación del Logo Exportado de Figma

Cuando exportes tu logo vectorial desde Figma en formato **SVG**:

1. Guarda el archivo como `public/assets/images/logo.svg`.
2. Consúmelo directamente en cualquier componente HTML:
   ```html
   <img src="assets/images/logo.svg" alt="RouteSv Logo" class="h-10 w-auto" />
   ```
