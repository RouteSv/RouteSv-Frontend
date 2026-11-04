# Plan UX del mapa — Fase 5

## Objetivo

Convertir el mapa en una experiencia comprensible desde el primer momento, sin exigir que el usuario descubra por su cuenta cómo seleccionar una ruta o desplegar información.

## Decisiones confirmadas

- Los invitados pueden explorar el mapa, pero no reciben una solicitud de ubicación.
- Los usuarios autenticados reciben una solicitud de ubicación al entrar a la vista del mapa cuando el permiso del navegador todavía está pendiente.
- Si el permiso ya fue concedido, se usa la ubicación sin mostrar otro diálogo.
- Si el permiso fue rechazado, se muestra un mensaje con instrucciones para habilitarlo desde los permisos del sitio.
- El botón de ubicación permanece disponible para reintentar o centrar el mapa.

## Trabajo pendiente

Las mejoras descritas abajo ya están implementadas en el componente del mapa. Queda pendiente validarlas visualmente con el backend activo y ajustar detalles de diseño si fuera necesario.

### Ruta inicial seleccionada — implementada

- Cargar la lista de rutas al abrir el mapa.
- Seleccionar una ruta inicial de forma determinista.
- Cargar su detalle y dibujar `outbound` e `inbound`.
- Mostrar claramente qué ruta está seleccionada.
- Evitar cargar el detalle de todas las rutas al mismo tiempo.

### Panel inferior expandible — implementado

- Mantener una vista compacta que no cubra innecesariamente el mapa.
- Permitir expandirlo para consultar rutas y detalles.
- Permitir contraerlo para recuperar espacio visual del mapa.
- Mantener controles accesibles por teclado y botones con etiquetas claras.
- Considerar soporte táctil después de estabilizar la versión con botones.

### Búsqueda — implementada

- Mantener la búsqueda de rutas por código y nombre.
- Mostrar estados de carga, resultados vacíos y errores.
- No presentar la búsqueda de destinos como implementada hasta contar con un endpoint o fuente de datos compatible.
- Al seleccionar una ruta, cargar su detalle y enfocar el mapa en el recorrido.

## Criterios de aceptación

- Un usuario autenticado entiende qué está mostrando el mapa al entrar.
- Existe una ruta seleccionada visible o un estado vacío explicativo.
- El panel inferior puede abrirse y cerrarse sin bloquear el mapa.
- La búsqueda no redirige inesperadamente ni aparenta buscar destinos que el backend no soporta.
- El comportamiento de ubicación respeta los estados `prompt`, `granted` y `denied` del navegador.
