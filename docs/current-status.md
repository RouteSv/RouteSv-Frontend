# Estado actual del frontend

## Rama y commit de referencia

- Rama: `core/auth-integration`.
- El trabajo acumulado de Auth, acceso, rutas, mapa y documentación se mantiene en esta rama.
- Antes de continuar con cambios mayores, revisar `git status` y conservar el trabajo de la rama `feature/user-profile` separado.

## Implementado

### Auth

- Login conectado a `/api/auth/login`.
- Registro conectado a `/api/auth/register`.
- Validación de formularios y mensajes de error.
- Persistencia de sesión JWT en `localStorage`.
- Guardas e interceptor de autenticación.
- Cierre de sesión disponible desde el header.

### Acceso

- Invitados pueden entrar al mapa y consultar rutas.
- Pago, perfil, guardado y sugerencias requieren autenticación.
- Login y registro conservan `returnUrl` cuando corresponde.
- El bottom bar usa `/home` para Inicio.

### Rutas

- Modelos separados para resumen, detalle y proximidad.
- Integración con `/api/routes`, `/api/routes/:id` y `/api/routes/nearby`.
- `outbound` e `inbound` se conservan como segmentos.
- Rutas guardadas persistidas localmente en `localStorage`.
- Estados de carga, error y reintento.

### Mapa

- Leaflet inicializado con centro inicial en San Miguel.
- Zoom manual con controles `+` y `−`.
- Búsqueda de rutas por código o nombre.
- Selección y dibujo de una ruta inicial.
- Dibujo de ida y regreso con colores diferenciados.
- Ubicación automática al entrar al mapa para usuarios autenticados, respetando el estado de permisos del navegador.
- Rutas cercanas mediante `/api/routes/nearby`.
- Panel inferior con expansión, contracción y arrastre.
- Tile provider principal OpenStreetMap y fallback a CARTO.

### Pago de pasaje

- La pantalla protegida `/payment` identifica la unidad a partir de su QR. Permite usar la cámara o subir una foto.
- El resumen muestra ruta, unidad y tarifa indicada en el QR. La API verifica el precio cuando se crea la orden.
- El botón de PayPal crea la orden en la API y la captura después de la aprobación. El modo `mock` muestra un botón de simulación. Solo se muestra un QR de abordaje cuando el backend devuelve un ticket activo con un QR firmado.
- Para probar, inicia el frontend en desarrollo contra el backend local, escanea el QR de una unidad y selecciona «Continuar al pago». Con `PAYPAL_MODE=mock` pulsa «Simular pago». Con `PAYPAL_MODE=sandbox` y credenciales de prueba en el backend, aprueba con una cuenta personal de Sandbox.

## Pendiente

- Validar visualmente el mapa con backend y tiles disponibles en el entorno final.
- Mejorar el diseño visual del login/register según Figma.
- Crear el contenido navegable de la política de privacidad y enlazarlo desde el registro.
- Añadir persistencia backend para rutas guardadas si dejan de ser una simulación local.
- Añadir paradas y nombres de paradas si el backend los incorpora.
- Implementar búsqueda real de destinos cuando exista un endpoint compatible.
- Revisar UX final del mapa en móvil, especialmente el gesto de arrastre del panel.
- Añadir pruebas de integración con un backend de prueba o mocks de API compartidos.
- Verificar el flujo con el lector del conductor.
- Resolver o documentar el comportamiento del runner completo de Vitest cuando el entorno produzca errores `ENOENT` temporales.

## Pruebas unitarias añadidas

- `AuthService`: login, registro y logout.
- `BusRouteService`: carga, errores, detalle, proximidad y guardado local.
- `HomeViewComponent`: búsqueda, navegación al mapa y errores de detalle.
- `MapViewComponent`: panel, selección de búsqueda y arrastre.
