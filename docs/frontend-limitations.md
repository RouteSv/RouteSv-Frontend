# Limitaciones y funcionalidades locales

## Rutas guardadas

Las rutas guardadas se sincronizan con la cuenta mediante `GET /api/me/saved-routes`, `PUT /api/me/saved-routes/:routeId` y `DELETE /api/me/saved-routes/:routeId`. Ya no se usa `localStorage` para esto.

Cuando un invitado intente guardar una ruta, debe solicitarse autenticación. El frontend redirige al login con `/routes` como destino de retorno.

Al guardar o quitar, la interfaz cambia al instante; si el backend falla, el cambio se revierte y se muestra un aviso. Al iniciar o cerrar sesión se vuelve a cargar la lista con las rutas guardadas del usuario actual.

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

Estas limitaciones no se resuelven modificando backend en el alcance actual. Si el producto necesita paradas, aceptación persistida de políticas o restricciones de autorización en rutas cercanas, se debe abrir una tarea backend separada.

La búsqueda de destinos tampoco está implementada porque el backend actual no expone un endpoint ni un modelo de destinos. La barra de Home dirige al mapa, donde la búsqueda efectiva continúa limitada a rutas.
