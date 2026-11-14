# Limitaciones y funcionalidades locales

## Rutas guardadas

El backend actual no expone endpoints para guardar o listar rutas guardadas por usuario. Por tanto, esta funcionalidad es local y no debe presentarse como sincronizada con la cuenta.

La implementación prevista es persistir la selección en `localStorage`, con una clave claramente identificada para RouteSv. Si se utiliza únicamente una signal en memoria, las selecciones desaparecerán al recargar.

Cuando un invitado intente guardar una ruta, debe solicitarse autenticación.

Actualmente el frontend redirige al login con `/routes` como destino de retorno. El estado local de guardado todavía no está sincronizado con backend.

## Sugerencias

Las rutas cercanas o sugeridas requieren ubicación y, por decisión de producto, estarán disponibles únicamente para usuarios autenticados. La API puede aceptar técnicamente la consulta sin token, pero el frontend no debe ofrecer esa acción a invitados.

El filtro de sugeridas también solicita autenticación antes de activarse.

El panel del mapa puede mostrar todas las rutas disponibles mediante `GET /api/routes`, pero las rutas cercanas siguen dependiendo de ubicación y autenticación según las reglas de privacidad.

## Paradas

El backend actual no devuelve paradas ni nombres de paradas. El frontend no debe fabricar objetos `BusStop` a partir de la geometría.

## Ubicación

El mapa inicia centrado en San Miguel para permitir exploración manual. Cuando se obtiene la ubicación de un usuario autenticado, se consulta `/api/routes/nearby` y se muestra un marcador de posición; si ya hay una ruta seleccionada, esa ubicación no reemplaza el enfoque de la ruta.

La ubicación no se solicita a invitados ni durante el arranque, login o registro.

## Backend fuera de alcance

Estas limitaciones no se resuelven modificando backend en el alcance actual. Si el producto necesita sincronización de rutas guardadas, paradas, aceptación persistida de políticas o restricciones de autorización en rutas cercanas, se debe abrir una tarea backend separada.

La búsqueda de destinos tampoco está implementada porque el backend actual no expone un endpoint ni un modelo de destinos. La barra de Home dirige al mapa, donde la búsqueda efectiva continúa limitada a rutas.
