# Limitaciones y funcionalidades locales

## Rutas guardadas

El backend actual no expone endpoints para guardar o listar rutas guardadas por usuario. Por tanto, esta funcionalidad es local y no debe presentarse como sincronizada con la cuenta.

La implementación prevista es persistir la selección en `localStorage`, con una clave claramente identificada para RouteSv. Si se utiliza únicamente una signal en memoria, las selecciones desaparecerán al recargar.

Cuando un invitado intente guardar una ruta, debe solicitarse autenticación.

## Sugerencias

Las rutas cercanas o sugeridas requieren ubicación y, por decisión de producto, estarán disponibles únicamente para usuarios autenticados. La API puede aceptar técnicamente la consulta sin token, pero el frontend no debe ofrecer esa acción a invitados.

## Paradas

El backend actual no devuelve paradas ni nombres de paradas. El frontend no debe fabricar objetos `BusStop` a partir de la geometría.

## Ubicación simulada actual

El mapa existente usa San Miguel como ubicación fija de fallback y todavía no solicita la posición real del navegador. Esto es una limitación temporal que se resolverá en la fase del mapa.

## Backend fuera de alcance

Estas limitaciones no se resuelven modificando backend en el alcance actual. Si el producto necesita sincronización de rutas guardadas, paradas, aceptación persistida de políticas o restricciones de autorización en rutas cercanas, se debe abrir una tarea backend separada.
