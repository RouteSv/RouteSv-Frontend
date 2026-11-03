# Plan de implementación frontend

## Objetivo

Entregar un flujo frontend funcional para:

1. Registro e inicio de sesión conectados al backend.
2. Navegación pública como invitado para explorar el mapa y las rutas.
3. Funciones exclusivas de usuarios autenticados correctamente protegidas.
4. Rutas conectadas al contrato real del backend.
5. Mapa funcional con zoom, ubicación del usuario y recorridos reales.
6. Rutas cercanas o sugeridas para usuarios autenticados.

## Reglas de alcance

- La rama de trabajo prevista para Auth es `core/auth-integration`, creada desde `develop`.
- No modificar el backend para resolver las diferencias actuales; el frontend debe adaptarse a la API existente.
- No modificar archivos de `src/app/features/profile/`, que pertenecen al trabajo de la rama de perfil.
- No convertir las rutas guardadas en una funcionalidad de backend dentro de este alcance.
- Mantener componentes standalone, templates externos y la arquitectura definida en `AGENTS.md`.
- Usar exclusivamente iconos Lucide.

## Estado inicial relevante

- El login, `AuthService`, `authGuard`, `guestGuard` y el interceptor JWT ya existen parcialmente.
- `/auth/register` ya utiliza un componente propio conectado al backend.
- `/map` y `/routes` son accesibles para invitados; las acciones privadas se redirigen a autenticación.
- El servicio de rutas todavía inicia con datos mock y no actualiza completamente su estado después de cargar la API.
- El mapa usa Leaflet, muestra una ubicación fija de San Miguel y tiene los controles visuales de zoom desactivados.
- La rama `feature/user-profile` solo modifica los archivos del perfil en el estado revisado.

## Progreso implementado

- Fase 1: implementada en `core/auth-integration`.
- Fase 2: implementada parcialmente en esta misma rama: acceso público a mapa/rutas, restricciones de pago/guardado/sugerencias y cierre de sesión desde el header.
- Fase 3: implementada: modelos separados para resumen, detalle y proximidad; servicio conectado al contrato real y sin datos mock como estado normal.
- Fase 4: implementada parcialmente: página de Rutas conectada, filtros compatibles, estados de carga/error y guardado local persistido.
- Fase 5: implementada parcialmente: controles de zoom, búsqueda manual, detalle de recorridos, ubicación autenticada y rutas cercanas. La UX pendiente está documentada en `docs/phase-5-map-ux-plan.md`.
- Pendiente de Fase 2: completar cualquier aviso visual compartido para acciones privadas y revisar el flujo con la UI final.

## Fases

### Fase 1 — Auth completo

Rama sugerida: `core/auth-integration`.

Alcance:

- Crear el componente de registro en su propia carpeta y con template externo.
- Conectar `POST /api/auth/register`.
- Mantener y verificar `POST /api/auth/login`.
- Validar nombre, correo y contraseña según las reglas del backend.
- Manejar respuestas `400`, `401` y `409` con mensajes accesibles.
- Verificar persistencia de sesión, logout, `returnUrl` y guardas.
- Revisar la hidratación de sesión mediante `GET /api/auth/me` como parte de la decisión técnica de esta fase.

Criterios de aceptación:

- Un usuario puede registrarse y queda autenticado con la respuesta del backend.
- Un usuario puede iniciar sesión y acceder a una ruta protegida.
- Un invitado no puede acceder a funciones privadas.
- Un usuario autenticado no puede volver a login/register sin cerrar sesión.
- Los estados de carga y error son visibles y accesibles.

### Fase 2 — Acceso público y límites por sesión

Dependencia: Fase 1.

Alcance:

- Permitir a invitados abrir mapa y rutas.
- Mantener protegidos pago, perfil, guardado y funciones personalizadas.
- Mostrar una acción clara de autenticación cuando un invitado intente una función privada.
- Mantener el tema del sistema disponible para todos; reservar el tema personalizado para usuarios autenticados si se implementa.
- No pedir ubicación ni mostrar rutas sugeridas a invitados.

Criterios de aceptación:

- Un invitado puede explorar el mapa, buscar rutas y ver el detalle de un recorrido.
- Un invitado no puede guardar rutas, pagar, abrir perfil ni usar rutas cercanas/sugeridas.
- La navegación conserva el destino original cuando una función privada redirige a autenticación, cuando aplique.

### Fase 3 — Contrato de rutas y servicio frontend

Dependencia: puede desarrollarse en paralelo con Fase 2, pero debe completarse antes de integrar el mapa real.

Alcance:

- Reemplazar el modelo frontend que depende de `path`, `stops` y `nearestStop`.
- Representar `outbound` e `inbound` como listas de segmentos.
- Diferenciar tipos de respuesta: resumen, detalle y resultado de proximidad.
- Adaptar `BusRouteService` para cargar, guardar en signals y exponer estados de carga/error.
- Eliminar la dependencia funcional de `MOCK_ROUTES`, conservándola solo si se necesita para pruebas explícitas.
- Usar `nearestPoint` y `direction` tal como los devuelve el backend.

Criterios de aceptación:

- La respuesta real de `/api/routes` se puede mostrar sin errores de tipos ni campos inexistentes.
- La respuesta de `/api/routes/:id` conserva todos sus segmentos sin unir artificialmente tramos separados.
- La respuesta de `/api/routes/nearby` se interpreta sin inventar paradas.
- Las capas de UI no dependen de una forma de respuesta distinta a la documentada.

### Fase 4 — Página de Rutas conectada

Dependencia: Fase 3.

Alcance:

- Cargar rutas reales desde `/api/routes`.
- Mantener búsqueda y filtros compatibles con los campos reales.
- Mostrar prioridad, tarifa, tarifa especial y tipo cuando corresponda.
- Cargar el detalle antes de mostrar el recorrido en el mapa.
- Mantener “Guardadas” como estado local/simulado, preferiblemente persistido en `localStorage`.
- No presentar las rutas guardadas locales como sincronizadas con la cuenta.

Criterios de aceptación:

- La lista ya no depende de datos mock para el flujo normal.
- Búsqueda, estados vacíos, carga y errores funcionan.
- Un usuario autenticado puede guardar localmente una ruta y conservarla tras recargar.
- Un invitado puede consultar rutas, pero recibe una solicitud de autenticación al intentar guardarlas.

### Fase 5 — Mapa funcional

Dependencia: Fases 2 y 3.

Alcance:

- Mantener Leaflet como biblioteca de mapas.
- Reactivar controles visuales `+` y `−`.
- Mantener zoom con rueda, doble clic y gestos táctiles.
- Solicitar ubicación únicamente cuando un usuario autenticado active la función.
- Mostrar marcador de ubicación actual y un fallback claro si el permiso se rechaza.
- Consultar rutas cercanas con `/api/routes/nearby`.
- Dibujar cada segmento de `outbound` e `inbound` como una polilínea independiente.
- Ajustar el encuadre al seleccionar una ruta.
- Manejar permisos denegados, timeout, ubicación no disponible, carga y errores de API.

Criterios de aceptación:

- El mapa muestra controles de zoom funcionales.
- Un invitado puede ver y explorar el mapa sin que se solicite ubicación.
- Un usuario autenticado puede activar su ubicación después de aceptar el aviso correspondiente y conceder el permiso del navegador.
- La ubicación propia no se solicita durante login ni al cargar toda la aplicación; se solicita al entrar a la vista del mapa si el usuario está autenticado.
- Las rutas reales se dibujan correctamente por segmentos y sentido.
- Si el usuario no concede ubicación, el mapa sigue siendo usable para búsqueda manual.

### Fase 6 — Documentación, pruebas y entrega

Dependencia: fases funcionales terminadas.

Alcance:

- Actualizar documentación de limitaciones y decisiones si cambió el comportamiento.
- Verificar navegación como invitado y como usuario autenticado.
- Ejecutar build, pruebas disponibles, revisión de accesibilidad y revisión responsive.
- Comprobar que no se tocaron archivos del perfil.
- Revisar el diff y preparar la entrega de la rama.

## Trabajo paralelo y coordinación

Los agentes pueden trabajar en ramas separadas, pero deben respetar estas dependencias:

- Auth puede desarrollarse independientemente de la UI del mapa.
- El contrato de rutas debe acordarse antes de modificar componentes que dibujen recorridos.
- Mapa y rutas pueden dividirse entre agentes después de estabilizar los modelos y servicios.
- Cada agente debe indicar qué archivos modificó, qué fase completó y qué supuestos dejó pendientes.
- Los cambios en archivos compartidos como `app.routes.ts`, `AGENTS.md`, `docs/` y servicios core deben coordinarse antes de integrarse.

## Fuera de alcance por ahora

- Cambios en backend.
- Persistencia de rutas guardadas en base de datos.
- Sistema de destinos avanzado si el backend todavía no lo expone.
- Seguimiento de ubicación en segundo plano.
- Rediseño de la página de perfil.
