# Contrato frontend-backend de rutas

Este documento describe el contrato que el frontend debe consumir. El backend es la fuente de verdad para estos datos y no debe modificarse como parte de la adaptación frontend.

## Lista de rutas

Endpoint: `GET /api/routes`

Respuesta conceptual:

```ts
interface RouteSummary {
  id: string;
  code: string;
  type: 'BUS' | 'MICROBUS';
  name: string;
  fare: number;
  specialFare: number | null;
  color: string;
  priority: boolean;
}
```

La lista no contiene geometría, paradas ni recorridos. Es adecuada para tarjetas y listados.

## Detalle de ruta

Endpoint: `GET /api/routes/:id`

```ts
interface GeoPoint {
  lat: number;
  lng: number;
}

interface RouteDetail extends RouteSummary {
  description: string;
  outbound: GeoPoint[][];
  inbound: GeoPoint[][];
  source: string;
}
```

`outbound` e `inbound` son listas de segmentos. Cada segmento debe dibujarse por separado. No se debe concatenar todo en un único `path` si eso conecta tramos que no son contiguos.

El backend no devuelve actualmente:

- `stops`.
- Nombres de paradas.
- Horarios de operación.
- Un campo `isActive`.
- Un `path` plano equivalente.

## Rutas cercanas

Endpoint: `GET /api/routes/nearby?lat={lat}&lng={lng}&radius={radius}`

```ts
interface NearbyRoute {
  route: RouteSummary;
  distanceMeters: number;
  nearestPoint: GeoPoint;
  direction: 'outbound' | 'inbound';
}
```

`nearestPoint` es el punto geométrico del recorrido más cercano a la ubicación consultada. No representa necesariamente una parada y no debe mostrarse como si tuviera nombre.

## Implicaciones para el frontend

- Usar modelos separados para resumen, detalle y proximidad.
- Mantener la geometría de ida y regreso.
- No inventar paradas a partir de puntos geométricos.
- No mostrar horarios, estado activo u otros campos que la API no devuelve.
- `priority` puede utilizarse para ordenar o presentar rutas prioritarias.
- `specialFare` puede ser `null` y debe mostrarse de forma condicional.
