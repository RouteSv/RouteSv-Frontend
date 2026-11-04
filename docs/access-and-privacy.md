# Acceso, invitados y privacidad

## Capacidades por tipo de usuario

### Invitado

Puede:

- Abrir el mapa.
- Buscar rutas.
- Consultar detalles y recorridos.
- Explorar el mapa manualmente.
- Usar el tema del sistema.

No puede:

- Solicitar o usar la ubicación propia dentro de RouteSv.
- Consultar rutas cercanas o sugeridas basadas en ubicación.
- Guardar rutas.
- Comprar o pagar.
- Ver o editar su perfil.
- Usar preferencias personalizadas que requieran una cuenta.

### Usuario autenticado

Puede utilizar las funciones del invitado y, además:

- Activar su ubicación cuando la necesite.
- Consultar rutas cercanas o sugeridas.
- Guardar rutas localmente.
- Acceder a pago y perfil.
- Usar preferencias personalizadas si se implementan.

## Regla de ubicación

La aplicación no debe solicitar ubicación durante el arranque general, login ni registro. Al entrar a la vista del mapa, puede solicitarla automáticamente a un usuario autenticado, porque el mapa es la función que utiliza esa información.

La ubicación se utilizará para:

- Mostrar la posición actual en el mapa.
- Consultar rutas cercanas mediante el endpoint correspondiente.
- Presentar sugerencias relacionadas con la ubicación actual.

El permiso de sesión y el permiso de ubicación son independientes. Iniciar sesión no concede automáticamente permiso para acceder a la ubicación; el navegador debe mostrar su propio diálogo cuando el estado del permiso todavía sea `prompt`.

Si el usuario ya concedió el permiso, el navegador puede entregar la ubicación sin mostrar otro diálogo. Si lo rechazó, la aplicación debe mostrar instrucciones para habilitarlo manualmente desde los permisos del sitio.

Si el usuario rechaza el permiso, el mapa y la búsqueda manual deben seguir funcionando.

## Aceptación de políticas

- Durante el registro debe existir un enlace visible a las políticas aplicables.
- La aceptación de políticas y el permiso del navegador para ubicación son decisiones separadas.
- El login no debe pedir nuevamente la aceptación en cada acceso.
- Si en el futuro cambia la política, se debe definir un mecanismo para solicitar una nueva aceptación.

En esta etapa, el frontend puede controlar la experiencia de aceptación, pero la persistencia legal de versión, fecha y usuario requeriría soporte explícito del backend.

## Recomendaciones de UX

- Explicar el propósito antes de abrir el diálogo nativo del navegador.
- Mantener un botón explícito como “Usar mi ubicación” para reintentar o centrar el mapa.
- Mostrar un estado para permiso denegado, timeout o ubicación no disponible.
- No bloquear el acceso al mapa por no conceder ubicación.
