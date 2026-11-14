# Plan UX del mapa — Fase 5

## Objetivo

Convertir el mapa en una experiencia comprensible desde el primer momento, sin exigir que el usuario descubra por su cuenta cómo seleccionar una ruta o desplegar información.

## Decisiones confirmadas

- Los invitados pueden explorar el mapa, pero no reciben una solicitud de ubicación.
- Los usuarios autenticados pueden recibir una solicitud de ubicación al entrar a la vista del mapa cuando el permiso del navegador todavía está pendiente.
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

### Panel inferior deslizable — implementado

- Mantener una vista compacta con una parte del panel siempre visible.
- Permitir expandirlo mediante arrastre hasta cubrir casi toda el área del mapa.
- Permitir contraerlo mediante arrastre, sin cerrarlo completamente.
- Usar únicamente la barra superior como indicador y zona de interacción, sin flechas.
- Mantener soporte de teclado y una etiqueta accesible en la barra de interacción.

### Búsqueda — implementada parcialmente

- Mantener la búsqueda de rutas por código y nombre.
- Mostrar estados de carga, resultados vacíos y errores.
- No presentar la búsqueda de destinos como implementada hasta contar con un endpoint o fuente de datos compatible.
- Al seleccionar una ruta, cargar su detalle y enfocar el mapa en el recorrido.
- Usar Home como lanzador hacia el mapa con `q`, `mode=search`, `focus=search` y `panel=collapsed`.
- Mantener la búsqueda real en el mapa para evitar dos experiencias redundantes.

### Exploración de rutas — implementada

- Mostrar rutas cercanas primero cuando el usuario autenticado comparte su ubicación.
- Mostrar también todas las rutas disponibles para invitados y usuarios autenticados.
- Evitar duplicados entre rutas cercanas y rutas explorables.
- Cargar el detalle geométrico únicamente de la ruta seleccionada.

### Encuadre con panel — implementado

- Medir el alto real del panel inferior.
- Usar padding asimétrico de Leaflet para reservar espacio debajo del recorrido.
- Recalcular el encuadre al seleccionar una ruta usando bounds originales y padding seguro.
- No cambiar zoom ni centro solo por expandir o contraer el panel.
- Recalcular el tamaño de Leaflet después de la transición real del panel.
- Mantener la ruta seleccionada como prioridad sobre la ubicación automática.

## Criterios de aceptación

- Un usuario autenticado entiende qué está mostrando el mapa al entrar.
- Existe una ruta seleccionada visible o un estado vacío explicativo.
- El panel inferior puede abrirse y cerrarse sin bloquear el mapa.
- La búsqueda no redirige inesperadamente ni aparenta buscar destinos que el backend no soporta.
- El usuario puede encontrar rutas que no forman parte de las sugerencias cercanas.
- La ruta seleccionada permanece visible por encima del panel inferior.
- Abrir o cerrar el panel no envía la cámara a una ubicación distinta ni produce un zoom extremo.
- El comportamiento de ubicación respeta los estados `prompt`, `granted` y `denied` del navegador.
