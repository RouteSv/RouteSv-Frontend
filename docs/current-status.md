# Estado actual del frontend

## Rama y commit de referencia

- Rama: `chore/user-experience`.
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
- `/terms` es público para consultar los términos desde el registro; `/profile/terms` continúa protegido.
- El registro requiere aceptación explícita de los términos en la interfaz; el backend todavía no persiste esa aceptación.

### Perfil

- Editar nombre y teléfono en `/profile/edit` mediante `PATCH /api/auth/me`; la sesión guardada se actualiza con la respuesta.
- Cambiar contraseña en `/profile/password` mediante `PATCH /api/auth/me/password` (pide la contraseña actual; el backend responde `400` si está mal y `204` si se cambió).
- El perfil muestra el teléfono cuando existe.
- `/profile/payment-methods` muestra los métodos de pago: PayPal disponible (indica si está en modo de prueba según `GET /api/payments/config`) y Wompi como próximamente. Incluye el acceso a pagar con QR y "Mis pagos" (`GET /api/payments/me`), donde se puede volver a ver el QR de los tickets activos.

### Rutas

- Modelos separados para resumen, detalle y proximidad.
- Integración con `/api/routes`, `/api/routes/:id` y `/api/routes/nearby`.
- `outbound` e `inbound` se conservan como segmentos.
- Rutas guardadas sincronizadas con la cuenta (`/api/me/saved-routes`).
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
- El panel muestra rutas cercanas y permite explorar el resto de rutas disponibles sin ubicación.
- La tarjeta de ruta usa una variante visual de mapa; la selección se realiza mediante “Ver en el mapa”.
- El encuadre de la ruta considera el espacio ocupado por el panel inferior sin reajustar la cámara al abrirlo o cerrarlo.
- La ubicación automática agrega el marcador y sugerencias, pero no desplaza la cámara de una ruta seleccionada.
- Tile provider principal OpenStreetMap y fallback a CARTO.

### Búsqueda y Home

- La barra de Home abre el mapa al enfocarse.
- La búsqueda se conserva mediante `q`; Home entra con `mode=search`, `focus=search` y `panel=collapsed`.
- El buscador del mapa recibe el foco al entrar desde Home.
- Las sugerencias estáticas de destinos fueron retiradas porque el backend todavía no expone búsqueda de destinos.

### Pago de pasaje

- La pantalla protegida `/payment` identifica la unidad a partir de su QR. Permite usar la cámara o subir una foto.
- El resumen muestra ruta, unidad y tarifa indicada en el QR. La API verifica el precio cuando se crea la orden.
- El botón de PayPal crea la orden en la API y la captura después de la aprobación. El modo `mock` muestra un botón de simulación. Solo se muestra un QR de abordaje cuando el backend devuelve un ticket activo con un QR firmado.
- El ticket también queda disponible en Mis pagos (`/profile/payment-methods`) si el pasajero sale de la pantalla.
- Para probar, inicia el frontend en desarrollo contra el backend local, escanea el QR de una unidad y selecciona «Continuar al pago». Con `PAYPAL_MODE=mock` pulsa «Simular pago». Con `PAYPAL_MODE=sandbox` y credenciales de prueba en el backend, aprueba con una cuenta personal de Sandbox.

## Pendiente

- Validar visualmente el mapa con backend y tiles disponibles en el entorno final.
- Mejorar el diseño visual del login/register según Figma.
- Crear el contenido navegable de la política de privacidad y enlazarlo desde el registro.
- Revisar el contenido legal de términos y definir versionado/persistencia de aceptación con backend.
- Añadir paradas y nombres de paradas si el backend los incorpora.
- Implementar búsqueda real de destinos cuando exista un endpoint compatible.
- Validar visualmente en móvil el encuadre de rutas, la prioridad frente a ubicación y el gesto de arrastre del panel.
- Añadir pruebas de integración con un backend de prueba o mocks de API compartidos.
- Verificar el flujo con el lector del conductor.
- Resolver o documentar el comportamiento del runner completo de Vitest cuando el entorno produzca errores `ENOENT` temporales.

## Pruebas unitarias añadidas

- `AuthService`: login, registro y logout.
- `BusRouteService`: carga, errores, detalle, proximidad y rutas guardadas en la cuenta (guardar, quitar, revertir si falla).
- `ProfileEditComponent` y `ChangePasswordComponent`: envío, validaciones y errores del backend.
- `HomeViewComponent`: búsqueda, navegación al mapa y errores de detalle.
- `MapViewComponent`: inicialización de Leaflet, capas base y de rutas, dibujo de ida/regreso,
  rutas sin geometría, panel, selección de búsqueda y arrastre.
